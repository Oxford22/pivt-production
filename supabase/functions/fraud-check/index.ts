/**
 * Fraud Detection Engine Edge Function
 * 
 * Evaluates recipients against fraud rules before payment.
 * Checks name matching, bank change velocity, sanctions, etc.
 * 
 * POST /fraud-check
 * Body: { recipient_id: string, deal_id: string, context?: object }
 * Returns: Fraud check result with rule evaluations
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
  nameMatchScore,
  normalizeName,
  type FraudCheckResult,
  type FraudRuleResult,
} from '../_shared/utils.ts';

// Fraud rule definitions
interface FraudRule {
  id: string;
  name: string;
  description: string;
  weight: number; // 0-100, contribution to overall score
  evaluate: (context: FraudContext) => Promise<FraudRuleResult>;
}

interface FraudContext {
  recipient: any;
  bankAccount: any;
  identity: any;
  deal: any;
  paymentAmount: number;
  supabase: any;
}

// Rule implementations
const FRAUD_RULES: FraudRule[] = [
  {
    id: 'name_match',
    name: 'Name Match Verification',
    description: 'Verify recipient name matches bank account holder name',
    weight: 25,
    evaluate: async (ctx: FraudContext): Promise<FraudRuleResult> => {
      const recipientName = ctx.recipient?.name || '';
      const accountHolder = ctx.bankAccount?.account_holder_name || '';
      
      if (!recipientName || !accountHolder) {
        return {
          rule_id: 'name_match',
          rule_name: 'Name Match Verification',
          status: 'warning',
          score: 50,
          details: 'Missing name data for comparison',
          data: { recipientName, accountHolder },
        };
      }

      const score = nameMatchScore(recipientName, accountHolder);
      
      if (score >= 0.95) {
        return {
          rule_id: 'name_match',
          rule_name: 'Name Match Verification',
          status: 'pass',
          score: 100,
          details: `Names match: "${recipientName}" ≈ "${accountHolder}" (${(score * 100).toFixed(1)}%)`,
          data: { recipientName, accountHolder, matchScore: score },
        };
      } else if (score >= 0.80) {
        return {
          rule_id: 'name_match',
          rule_name: 'Name Match Verification',
          status: 'warning',
          score: 60,
          details: `Partial name match: "${recipientName}" vs "${accountHolder}" (${(score * 100).toFixed(1)}%)`,
          data: { recipientName, accountHolder, matchScore: score },
        };
      } else {
        return {
          rule_id: 'name_match',
          rule_name: 'Name Match Verification',
          status: 'fail',
          score: 0,
          details: `Name mismatch: "${recipientName}" vs "${accountHolder}" (${(score * 100).toFixed(1)}%)`,
          data: { recipientName, accountHolder, matchScore: score },
        };
      }
    },
  },
  {
    id: 'bank_change_velocity',
    name: 'Bank Change Velocity',
    description: 'Check if bank account was changed recently (within 24h of disbursement)',
    weight: 20,
    evaluate: async (ctx: FraudContext): Promise<FraudRuleResult> => {
      const bankAccount = ctx.bankAccount;
      
      if (!bankAccount?.updated_at) {
        return {
          rule_id: 'bank_change_velocity',
          rule_name: 'Bank Change Velocity',
          status: 'pass',
          score: 100,
          details: 'No bank account change history',
        };
      }

      const lastUpdate = new Date(bankAccount.updated_at);
      const now = new Date();
      const hoursSinceUpdate = (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60);

      if (hoursSinceUpdate < 24) {
        return {
          rule_id: 'bank_change_velocity',
          rule_name: 'Bank Change Velocity',
          status: 'fail',
          score: 0,
          details: `Bank account changed ${hoursSinceUpdate.toFixed(1)} hours ago - HIGH RISK`,
          data: { hoursSinceUpdate, lastUpdate: bankAccount.updated_at },
        };
      } else if (hoursSinceUpdate < 72) {
        return {
          rule_id: 'bank_change_velocity',
          rule_name: 'Bank Change Velocity',
          status: 'warning',
          score: 50,
          details: `Bank account changed ${hoursSinceUpdate.toFixed(1)} hours ago - requires review`,
          data: { hoursSinceUpdate, lastUpdate: bankAccount.updated_at },
        };
      }

      return {
        rule_id: 'bank_change_velocity',
        rule_name: 'Bank Change Velocity',
        status: 'pass',
        score: 100,
        details: `Bank account stable for ${hoursSinceUpdate.toFixed(0)} hours`,
        data: { hoursSinceUpdate },
      };
    },
  },
  {
    id: 'country_mismatch',
    name: 'Country Mismatch',
    description: 'Check if recipient country matches bank country',
    weight: 15,
    evaluate: async (ctx: FraudContext): Promise<FraudRuleResult> => {
      const recipientCountry = ctx.recipient?.country || ctx.identity?.country || '';
      const bankCountry = ctx.bankAccount?.bank_country || '';

      if (!recipientCountry || !bankCountry) {
        return {
          rule_id: 'country_mismatch',
          rule_name: 'Country Mismatch',
          status: 'warning',
          score: 70,
          details: 'Missing country data for comparison',
          data: { recipientCountry, bankCountry },
        };
      }

      if (recipientCountry.toLowerCase() === bankCountry.toLowerCase()) {
        return {
          rule_id: 'country_mismatch',
          rule_name: 'Country Mismatch',
          status: 'pass',
          score: 100,
          details: `Countries match: ${recipientCountry}`,
          data: { recipientCountry, bankCountry },
        };
      }

      // Some mismatches are acceptable (US person with international bank)
      const highRiskMismatches = ['RU', 'IR', 'KP', 'CU', 'SY', 'VE'];
      if (highRiskMismatches.includes(bankCountry.toUpperCase())) {
        return {
          rule_id: 'country_mismatch',
          rule_name: 'Country Mismatch',
          status: 'fail',
          score: 0,
          details: `High-risk country mismatch: Recipient in ${recipientCountry}, bank in ${bankCountry}`,
          data: { recipientCountry, bankCountry, highRisk: true },
        };
      }

      return {
        rule_id: 'country_mismatch',
        rule_name: 'Country Mismatch',
        status: 'warning',
        score: 50,
        details: `Country mismatch: Recipient in ${recipientCountry}, bank in ${bankCountry}`,
        data: { recipientCountry, bankCountry },
      };
    },
  },
  {
    id: 'duplicate_bank_account',
    name: 'Duplicate Bank Account',
    description: 'Check if bank account is used by multiple recipients',
    weight: 20,
    evaluate: async (ctx: FraudContext): Promise<FraudRuleResult> => {
      const bankAccount = ctx.bankAccount;
      
      if (!bankAccount?.account_number || !bankAccount?.routing_number) {
        return {
          rule_id: 'duplicate_bank_account',
          rule_name: 'Duplicate Bank Account',
          status: 'warning',
          score: 70,
          details: 'Incomplete bank account data',
        };
      }

      // Check for other recipients with same bank account
      const { data: duplicates, error } = await ctx.supabase
        .from('recipient_bank_accounts')
        .select('recipient_id')
        .eq('account_number_hash', bankAccount.account_number_hash)
        .eq('routing_number', bankAccount.routing_number)
        .neq('recipient_id', ctx.recipient.id);

      if (error) {
        console.error('Duplicate check error:', error);
        return {
          rule_id: 'duplicate_bank_account',
          rule_name: 'Duplicate Bank Account',
          status: 'warning',
          score: 70,
          details: 'Unable to check for duplicates',
        };
      }

      if (duplicates && duplicates.length > 0) {
        return {
          rule_id: 'duplicate_bank_account',
          rule_name: 'Duplicate Bank Account',
          status: 'fail',
          score: 0,
          details: `Bank account used by ${duplicates.length} other recipient(s) - FRAUD RISK`,
          data: { duplicateCount: duplicates.length },
        };
      }

      return {
        rule_id: 'duplicate_bank_account',
        rule_name: 'Duplicate Bank Account',
        status: 'pass',
        score: 100,
        details: 'Bank account is unique to this recipient',
      };
    },
  },
  {
    id: 'kyc_verification',
    name: 'KYC Verification Status',
    description: 'Check if recipient has completed KYC verification',
    weight: 15,
    evaluate: async (ctx: FraudContext): Promise<FraudRuleResult> => {
      const identity = ctx.identity;

      if (!identity) {
        return {
          rule_id: 'kyc_verification',
          rule_name: 'KYC Verification Status',
          status: 'fail',
          score: 0,
          details: 'No KYC verification on file',
        };
      }

      if (identity.verification_status === 'verified') {
        return {
          rule_id: 'kyc_verification',
          rule_name: 'KYC Verification Status',
          status: 'pass',
          score: 100,
          details: `KYC verified via ${identity.verification_provider || 'manual review'}`,
          data: { provider: identity.verification_provider, verifiedAt: identity.verified_at },
        };
      }

      if (identity.verification_status === 'pending') {
        return {
          rule_id: 'kyc_verification',
          rule_name: 'KYC Verification Status',
          status: 'warning',
          score: 30,
          details: 'KYC verification pending',
        };
      }

      return {
        rule_id: 'kyc_verification',
        rule_name: 'KYC Verification Status',
        status: 'fail',
        score: 0,
        details: `KYC verification failed: ${identity.verification_status}`,
        data: { status: identity.verification_status, reason: identity.failure_reason },
      };
    },
  },
  {
    id: 'amount_threshold',
    name: 'Payment Amount Threshold',
    description: 'Flag large payments for additional review',
    weight: 5,
    evaluate: async (ctx: FraudContext): Promise<FraudRuleResult> => {
      const amount = ctx.paymentAmount;

      if (amount >= 10000000) { // $10M+
        return {
          rule_id: 'amount_threshold',
          rule_name: 'Payment Amount Threshold',
          status: 'warning',
          score: 50,
          details: `Large payment ($${amount.toLocaleString()}) requires additional approval`,
          data: { amount, threshold: 10000000 },
        };
      }

      if (amount >= 1000000) { // $1M+
        return {
          rule_id: 'amount_threshold',
          rule_name: 'Payment Amount Threshold',
          status: 'pass',
          score: 80,
          details: `Payment amount ($${amount.toLocaleString()}) within normal range`,
          data: { amount },
        };
      }

      return {
        rule_id: 'amount_threshold',
        rule_name: 'Payment Amount Threshold',
        status: 'pass',
        score: 100,
        details: `Payment amount ($${amount.toLocaleString()}) below threshold`,
        data: { amount },
      };
    },
  },
];

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const { recipient_id, deal_id, payment_amount, context = {} } = await req.json();

    if (!recipient_id || !deal_id) {
      return errorResponse('Missing required fields: recipient_id, deal_id');
    }

    const supabase = getSupabaseClient();

    // Fetch recipient data
    const { data: recipient, error: recipientError } = await supabase
      .from('recipients')
      .select('*')
      .eq('id', recipient_id)
      .single();

    if (recipientError || !recipient) {
      return errorResponse('Recipient not found', 404);
    }

    // Fetch bank account
    const { data: bankAccount } = await supabase
      .from('recipient_bank_accounts')
      .select('*')
      .eq('recipient_id', recipient_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    // Fetch identity/KYC data
    const { data: identity } = await supabase
      .from('recipient_identities')
      .select('*')
      .eq('recipient_id', recipient_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    // Fetch deal data
    const { data: deal } = await supabase
      .from('deals')
      .select('*')
      .eq('id', deal_id)
      .single();

    // Build fraud context
    const fraudContext: FraudContext = {
      recipient,
      bankAccount,
      identity,
      deal,
      paymentAmount: payment_amount || recipient.payment_amount || 0,
      supabase,
    };

    // Evaluate all rules
    const ruleResults: FraudRuleResult[] = [];
    let totalWeightedScore = 0;
    let totalWeight = 0;

    for (const rule of FRAUD_RULES) {
      try {
        const result = await rule.evaluate(fraudContext);
        ruleResults.push(result);
        totalWeightedScore += result.score * rule.weight;
        totalWeight += rule.weight;
      } catch (error) {
        console.error(`Rule ${rule.id} error:`, error);
        ruleResults.push({
          rule_id: rule.id,
          rule_name: rule.name,
          status: 'warning',
          score: 50,
          details: `Rule evaluation error: ${error}`,
        });
        totalWeightedScore += 50 * rule.weight;
        totalWeight += rule.weight;
      }
    }

    // Calculate overall score
    const overallScore = totalWeight > 0 ? totalWeightedScore / totalWeight : 0;

    // Determine overall status
    const failedRules = ruleResults.filter(r => r.status === 'fail');
    const warningRules = ruleResults.filter(r => r.status === 'warning');

    let overallStatus: 'pass' | 'review' | 'fail';
    if (failedRules.length > 0 || overallScore < 50) {
      overallStatus = 'fail';
    } else if (warningRules.length > 0 || overallScore < 80) {
      overallStatus = 'review';
    } else {
      overallStatus = 'pass';
    }

    // Store fraud check result
    const { data: fraudCheck, error: insertError } = await supabase
      .from('fraud_checks')
      .insert({
        recipient_id,
        deal_id,
        overall_status: overallStatus,
        risk_score: Math.round(100 - overallScore), // Convert to risk score (higher = more risk)
        rules_evaluated: ruleResults,
        context: {
          payment_amount: fraudContext.paymentAmount,
          has_kyc: !!identity,
          has_bank: !!bankAccount,
        },
      })
      .select()
      .single();

    if (insertError) {
      console.error('Failed to store fraud check:', insertError);
    }

    // Update recipient fraud status
    await supabase
      .from('recipients')
      .update({
        fraud_check_status: overallStatus,
        fraud_check_score: Math.round(100 - overallScore),
        fraud_checked_at: new Date().toISOString(),
      })
      .eq('id', recipient_id);

    // Create audit event
    await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/audit-create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({
        deal_id,
        event_type: 'fraud_check_completed',
        actor_id: 'system',
        actor_name: 'PIVT Fraud Engine',
        actor_email: 'fraud@pivt.com',
        action: `Fraud check ${overallStatus}: ${recipient.name}`,
        details: `Risk score: ${Math.round(100 - overallScore)}/100. ${failedRules.length} failed rules, ${warningRules.length} warnings.`,
        entity_type: 'recipient',
        entity_id: recipient_id,
        entity_name: recipient.name,
        metadata: {
          overall_status: overallStatus,
          risk_score: Math.round(100 - overallScore),
          failed_rules: failedRules.map(r => r.rule_id),
          warning_rules: warningRules.map(r => r.rule_id),
        },
      }),
    });

    const result: FraudCheckResult = {
      recipient_id,
      deal_id,
      overall_status: overallStatus,
      risk_score: Math.round(100 - overallScore),
      rules_evaluated: ruleResults,
      checked_at: new Date().toISOString(),
    };

    return successResponse({
      success: true,
      fraud_check_id: fraudCheck?.id,
      result,
      summary: {
        passed: ruleResults.filter(r => r.status === 'pass').length,
        warnings: warningRules.length,
        failed: failedRules.length,
        total_rules: ruleResults.length,
      },
      action_required: overallStatus !== 'pass',
      blocking_issues: failedRules.map(r => ({
        rule: r.rule_name,
        details: r.details,
      })),
    });

  } catch (error) {
    console.error('Fraud check error:', error);
    return errorResponse('Internal server error', 500);
  }
});
