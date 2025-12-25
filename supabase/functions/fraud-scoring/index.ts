import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FraudFactor {
  name: string;
  score: number;
  weight: number;
  description: string;
}

interface FraudScoreResult {
  recipient_id: string;
  recipient_name: string;
  fraud_score: number;
  risk_level: 'low' | 'medium' | 'high';
  factors: FraudFactor[];
  can_proceed: boolean;
  requires_override: boolean;
}

// Score thresholds
const THRESHOLDS = {
  LOW: 30,
  HIGH: 70,
};

// Calculate fraud score for a recipient
async function calculateFraudScore(supabase: any, recipientId: string, dealId: string): Promise<FraudScoreResult> {
  console.log(`Calculating fraud score for recipient ${recipientId}`);
  
  const factors: FraudFactor[] = [];
  
  // Get recipient data
  const { data: recipient, error } = await supabase
    .from('recipients')
    .select('*, kyc_data(*), payments(*)')
    .eq('id', recipientId)
    .single();

  if (error || !recipient) {
    throw new Error(`Recipient not found: ${error?.message}`);
  }

  const kycData = recipient.kyc_data;
  const payments = recipient.payments || [];

  // Factor 1: Wire amount vs historical average
  const { data: historicalPayments } = await supabase
    .from('payments')
    .select('amount')
    .eq('recipient_id', recipientId)
    .eq('status', 'completed');

  if (historicalPayments && historicalPayments.length > 0) {
    const avgPayment = historicalPayments.reduce((sum: number, p: any) => sum + Number(p.amount), 0) / historicalPayments.length;
    const currentAmount = recipient.total_payout || 0;
    const ratio = currentAmount / avgPayment;

    if (ratio > 10) {
      factors.push({
        name: 'amount_anomaly',
        score: 40,
        weight: 1.5,
        description: `Payment is ${ratio.toFixed(1)}x larger than historical average`,
      });
    } else if (ratio > 5) {
      factors.push({
        name: 'amount_anomaly',
        score: 20,
        weight: 1.0,
        description: `Payment is ${ratio.toFixed(1)}x larger than historical average`,
      });
    }
  } else {
    // First-time recipient
    factors.push({
      name: 'first_time_recipient',
      score: 15,
      weight: 1.0,
      description: 'No payment history for this recipient',
    });
  }

  // Factor 2: Banking info recently changed
  if (kycData) {
    const kycUpdatedAt = new Date(kycData.updated_at || kycData.created_at);
    const daysSinceUpdate = (Date.now() - kycUpdatedAt.getTime()) / (1000 * 60 * 60 * 24);
    
    if (daysSinceUpdate < 7) {
      factors.push({
        name: 'recent_bank_change',
        score: 30,
        weight: 1.5,
        description: `Bank details changed ${Math.round(daysSinceUpdate)} days ago`,
      });
    } else if (daysSinceUpdate < 30) {
      factors.push({
        name: 'recent_bank_change',
        score: 15,
        weight: 1.0,
        description: `Bank details changed ${Math.round(daysSinceUpdate)} days ago`,
      });
    }
  } else {
    // No KYC data
    factors.push({
      name: 'missing_kyc',
      score: 25,
      weight: 1.5,
      description: 'No verified banking information on file',
    });
  }

  // Factor 3: Check for conflicts
  const { data: conflicts } = await supabase
    .from('detected_conflicts')
    .select('*')
    .or(`entity_a_id.eq.${recipientId},entity_b_id.eq.${recipientId}`)
    .eq('status', 'open');

  if (conflicts && conflicts.length > 0) {
    const criticalConflicts = conflicts.filter((c: any) => c.severity === 'critical');
    const highConflicts = conflicts.filter((c: any) => c.severity === 'high');

    if (criticalConflicts.length > 0) {
      factors.push({
        name: 'critical_conflicts',
        score: 50,
        weight: 2.0,
        description: `${criticalConflicts.length} critical conflict(s) detected`,
      });
    }
    
    if (highConflicts.length > 0) {
      factors.push({
        name: 'high_conflicts',
        score: 25,
        weight: 1.5,
        description: `${highConflicts.length} high-severity conflict(s) detected`,
      });
    }
  }

  // Factor 4: OFAC/sanctions flags
  const { data: ofacResults } = await supabase
    .from('ofac_screening_results')
    .select('*')
    .eq('recipient_id', recipientId)
    .order('screened_at', { ascending: false })
    .limit(1);

  if (ofacResults && ofacResults.length > 0) {
    const latest = ofacResults[0];
    if (latest.match_found && latest.review_status !== 'cleared') {
      factors.push({
        name: 'ofac_flag',
        score: 100,
        weight: 3.0,
        description: `OFAC match found: ${latest.matched_entity || 'Unknown'}`,
      });
    }
  }

  // Factor 5: Velocity of changes
  const { data: auditLogs } = await supabase
    .from('audit_log')
    .select('*')
    .eq('entity_type', 'recipient')
    .eq('entity_id', recipientId)
    .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

  if (auditLogs && auditLogs.length > 5) {
    factors.push({
      name: 'high_velocity_changes',
      score: 20,
      weight: 1.0,
      description: `${auditLogs.length} changes in the last 7 days`,
    });
  }

  // Factor 6: International wire
  if (kycData?.swift_bic || kycData?.iban) {
    factors.push({
      name: 'international_wire',
      score: 15,
      weight: 1.0,
      description: 'International wire transfer required',
    });
  }

  // Factor 7: High-value payment
  const totalPayout = recipient.total_payout || 0;
  if (totalPayout > 10000000) { // > $10M
    factors.push({
      name: 'high_value',
      score: 20,
      weight: 1.0,
      description: `High-value payment of $${totalPayout.toLocaleString()}`,
    });
  } else if (totalPayout > 1000000) { // > $1M
    factors.push({
      name: 'high_value',
      score: 10,
      weight: 1.0,
      description: `Significant payment of $${totalPayout.toLocaleString()}`,
    });
  }

  // Calculate weighted score
  let totalScore = 0;
  let totalWeight = 0;

  for (const factor of factors) {
    totalScore += factor.score * factor.weight;
    totalWeight += factor.weight;
  }

  const finalScore = totalWeight > 0 ? Math.min(100, Math.round(totalScore / totalWeight)) : 0;

  // Determine risk level and actions
  const riskLevel = finalScore >= THRESHOLDS.HIGH ? 'high' : finalScore >= THRESHOLDS.LOW ? 'medium' : 'low';
  const canProceed = finalScore < THRESHOLDS.HIGH;
  const requiresOverride = finalScore >= THRESHOLDS.LOW;

  // Update recipient with fraud score
  await supabase
    .from('recipients')
    .update({
      fraud_score: finalScore,
      fraud_score_factors: factors,
      fraud_score_updated_at: new Date().toISOString(),
    })
    .eq('id', recipientId);

  return {
    recipient_id: recipientId,
    recipient_name: recipient.name,
    fraud_score: finalScore,
    risk_level: riskLevel,
    factors,
    can_proceed: canProceed,
    requires_override: requiresOverride,
  };
}

// Run fraud scoring for all recipients in a deal
async function scoreDealRecipients(supabase: any, dealId: string) {
  console.log(`Scoring all recipients for deal ${dealId}`);
  
  const { data: recipients, error } = await supabase
    .from('recipients')
    .select('id, name')
    .eq('deal_id', dealId)
    .gt('total_payout', 0);

  if (error) throw error;

  const results: FraudScoreResult[] = [];
  let blockedCount = 0;
  let warningCount = 0;

  for (const recipient of recipients || []) {
    const result = await calculateFraudScore(supabase, recipient.id, dealId);
    results.push(result);
    
    if (result.risk_level === 'high') blockedCount++;
    if (result.risk_level === 'medium') warningCount++;
  }

  return {
    deal_id: dealId,
    recipients_scored: results.length,
    blocked: blockedCount,
    warnings: warningCount,
    can_proceed_all: blockedCount === 0,
    results,
  };
}

// Pre-payment fraud check (run before wire execution)
async function prePaymentFraudCheck(supabase: any, dealId: string, recipientIds: string[]) {
  console.log(`Pre-payment fraud check for deal ${dealId}, ${recipientIds.length} recipients`);
  
  const results: FraudScoreResult[] = [];
  const blocked: string[] = [];
  const warnings: string[] = [];

  for (const recipientId of recipientIds) {
    const result = await calculateFraudScore(supabase, recipientId, dealId);
    results.push(result);
    
    if (!result.can_proceed) {
      blocked.push(recipientId);
    } else if (result.requires_override) {
      warnings.push(recipientId);
    }
  }

  const canExecute = blocked.length === 0;

  return {
    can_execute: canExecute,
    blocked_count: blocked.length,
    warning_count: warnings.length,
    blocked_recipients: blocked,
    warning_recipients: warnings,
    results,
    message: canExecute 
      ? warnings.length > 0 
        ? `${warnings.length} recipient(s) require review but can proceed`
        : 'All recipients passed fraud check'
      : `${blocked.length} recipient(s) blocked - manual review required`,
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, dealId, recipientId, recipientIds } = await req.json();

    console.log(`Fraud Scoring: ${action}`);

    let result;

    switch (action) {
      case 'score_recipient':
        result = await calculateFraudScore(supabase, recipientId, dealId);
        break;

      case 'score_deal':
        result = await scoreDealRecipients(supabase, dealId);
        break;

      case 'pre_payment_check':
        result = await prePaymentFraudCheck(supabase, dealId, recipientIds);
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Fraud Scoring error:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: errorMessage 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
