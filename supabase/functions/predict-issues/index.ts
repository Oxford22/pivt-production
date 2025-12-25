import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Prediction {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  recipientId?: string;
  recipientName?: string;
  description: string;
  recommendation: string;
  autoAction?: string;
  metadata?: Record<string, unknown>;
}

function emailMatchesEntity(email: string, name: string): boolean {
  if (!email || !name) return true; // Can't verify, assume OK
  
  const emailDomain = email.split('@')[1]?.toLowerCase() || '';
  const nameParts = name.toLowerCase().split(/\s+/);
  
  // Check if any part of name appears in email
  const emailLocal = email.split('@')[0]?.toLowerCase() || '';
  const hasNameInEmail = nameParts.some(part => 
    part.length > 2 && emailLocal.includes(part)
  );
  
  // Check common personal domains
  const personalDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'aol.com'];
  const isPersonalEmail = personalDomains.includes(emailDomain);
  
  // Personal email for a company entity is suspicious
  if (name.toLowerCase().includes('llc') || 
      name.toLowerCase().includes('inc') || 
      name.toLowerCase().includes('corp') ||
      name.toLowerCase().includes('trust')) {
    if (isPersonalEmail) return false;
  }
  
  return hasNameInEmail || isPersonalEmail;
}

function calculateBusinessDays(targetDate: string): number {
  const now = new Date();
  const target = new Date(targetDate);
  let days = 0;
  let current = new Date(now);
  
  while (current < target) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) days++;
    current.setDate(current.getDate() + 1);
  }
  
  return days;
}

async function predictIssues(deal: any, recipients: any[]): Promise<Prediction[]> {
  const predictions: Prediction[] = [];
  
  for (const recipient of recipients) {
    // High-value payments require additional scrutiny
    if ((recipient.net_amount || 0) > 1000000) {
      predictions.push({
        id: `high_value_${recipient.id}`,
        type: 'HIGH_VALUE_PAYMENT',
        severity: 'medium',
        recipientId: recipient.id,
        recipientName: recipient.full_name,
        description: `Payment of $${(recipient.net_amount || 0).toLocaleString()} exceeds $1M threshold`,
        recommendation: 'Require additional verification and dual approval for payments over $1M',
        autoAction: 'ADD_VERIFICATION_STEP',
        metadata: { amount: recipient.net_amount }
      });
    }
    
    // Very large payments
    if ((recipient.net_amount || 0) > 5000000) {
      predictions.push({
        id: `very_high_value_${recipient.id}`,
        type: 'VERY_HIGH_VALUE_PAYMENT',
        severity: 'high',
        recipientId: recipient.id,
        recipientName: recipient.full_name,
        description: `Payment of $${(recipient.net_amount || 0).toLocaleString()} exceeds $5M - requires executive approval`,
        recommendation: 'Route to senior management for approval before disbursement',
        autoAction: 'REQUIRE_EXECUTIVE_APPROVAL'
      });
    }
    
    // Email domain mismatch
    if (!emailMatchesEntity(recipient.email, recipient.full_name)) {
      predictions.push({
        id: `email_mismatch_${recipient.id}`,
        type: 'EMAIL_DOMAIN_MISMATCH',
        severity: 'high',
        recipientId: recipient.id,
        recipientName: recipient.full_name,
        description: `Email "${recipient.email}" doesn't match entity "${recipient.full_name}"`,
        recommendation: 'Verify identity through alternate channel before disbursement',
        autoAction: 'REQUIRE_IDENTITY_CONFIRMATION'
      });
    }
    
    // Missing bank details
    if (!recipient.bank_name || !recipient.routing_number || !recipient.account_number) {
      predictions.push({
        id: `missing_bank_${recipient.id}`,
        type: 'INCOMPLETE_BANKING',
        severity: 'critical',
        recipientId: recipient.id,
        recipientName: recipient.full_name,
        description: 'Bank account information incomplete - cannot disburse',
        recommendation: 'Send bank verification request immediately',
        autoAction: 'SEND_PLAID_VERIFICATION'
      });
    }
    
    // KYC not approved
    if (recipient.kyc_status !== 'approved') {
      predictions.push({
        id: `kyc_incomplete_${recipient.id}`,
        type: 'KYC_INCOMPLETE',
        severity: recipient.kyc_status === 'not_started' ? 'critical' : 'high',
        recipientId: recipient.id,
        recipientName: recipient.full_name,
        description: `KYC status: ${recipient.kyc_status}`,
        recommendation: 'Complete KYC verification before disbursement',
        autoAction: 'SEND_KYC_REMINDER'
      });
    }
  }
  
  // Check for shared bank accounts
  const accountMap = new Map<string, string[]>();
  recipients.forEach(r => {
    if (r.account_number) {
      const key = `${r.routing_number}-${r.account_number}`;
      if (!accountMap.has(key)) accountMap.set(key, []);
      accountMap.get(key)!.push(r.id);
    }
  });
  
  accountMap.forEach((recipientIds, account) => {
    if (recipientIds.length > 1) {
      const names = recipientIds.map(id => 
        recipients.find(r => r.id === id)?.full_name
      ).join(', ');
      
      predictions.push({
        id: `shared_account_${account}`,
        type: 'SHARED_BANK_ACCOUNT',
        severity: 'high',
        description: `Multiple recipients (${names}) share the same bank account`,
        recommendation: 'Verify this is intentional before disbursement',
        autoAction: 'REQUIRE_CONFIRMATION',
        metadata: { recipientIds, accountMasked: `****${account.slice(-4)}` }
      });
    }
  });
  
  // Timeline risk
  if (deal.closing_date) {
    const businessDays = calculateBusinessDays(deal.closing_date);
    const pendingKYC = recipients.filter(r => r.kyc_status !== 'approved').length;
    const missingBank = recipients.filter(r => !r.bank_name).length;
    
    const estimatedHours = (pendingKYC * 24) + (missingBank * 48);
    const availableHours = businessDays * 8;
    
    if (estimatedHours > availableHours && businessDays > 0) {
      predictions.push({
        id: `timeline_risk_${deal.id}`,
        type: 'TIMELINE_AT_RISK',
        severity: 'critical',
        description: `${businessDays} business days until closing but ~${Math.ceil(estimatedHours / 24)} days of work pending`,
        recommendation: 'Initiate all verifications immediately and consider parallel processing',
        autoAction: 'SEND_ALL_VERIFICATION_REQUESTS_NOW',
        metadata: { 
          businessDaysRemaining: businessDays,
          pendingKYC,
          missingBank,
          estimatedHours
        }
      });
    } else if (businessDays <= 2) {
      predictions.push({
        id: `deadline_imminent_${deal.id}`,
        type: 'CLOSING_IMMINENT',
        severity: businessDays === 0 ? 'critical' : 'high',
        description: `Only ${businessDays} business day(s) until closing date`,
        recommendation: 'Prioritize final verifications and prepare disbursement',
        autoAction: 'ESCALATE_PRIORITY'
      });
    }
  }
  
  // Deal-level checks
  const totalAmount = recipients.reduce((sum, r) => sum + (r.net_amount || 0), 0);
  if (deal.total_consideration && Math.abs(totalAmount - deal.total_consideration) > 100) {
    predictions.push({
      id: `amount_mismatch_${deal.id}`,
      type: 'TOTAL_AMOUNT_MISMATCH',
      severity: 'critical',
      description: `Recipient totals ($${totalAmount.toLocaleString()}) don't match deal consideration ($${deal.total_consideration.toLocaleString()})`,
      recommendation: 'Review waterfall calculations before proceeding',
      autoAction: 'BLOCK_DISBURSEMENT',
      metadata: { 
        recipientTotal: totalAmount, 
        dealTotal: deal.total_consideration,
        difference: Math.abs(totalAmount - deal.total_consideration)
      }
    });
  }
  
  return predictions;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { dealId } = await req.json();

    // Fetch deal
    const { data: deal, error: dealError } = await supabase
      .from('deals')
      .select('*')
      .eq('id', dealId)
      .single();

    if (dealError || !deal) {
      throw new Error(`Deal not found: ${dealId}`);
    }

    // Fetch recipients
    const { data: recipients, error: recError } = await supabase
      .from('recipients')
      .select('*')
      .eq('deal_id', dealId);

    if (recError) throw recError;

    const predictions = await predictIssues(deal, recipients || []);

    // Sort by severity
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    predictions.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

    const summary = {
      total: predictions.length,
      critical: predictions.filter(p => p.severity === 'critical').length,
      high: predictions.filter(p => p.severity === 'high').length,
      medium: predictions.filter(p => p.severity === 'medium').length,
      low: predictions.filter(p => p.severity === 'low').length,
      blockers: predictions.filter(p => p.autoAction === 'BLOCK_DISBURSEMENT').length
    };

    return new Response(
      JSON.stringify({
        success: true,
        dealId,
        dealName: deal.name,
        summary,
        predictions
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Predictive analysis error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
