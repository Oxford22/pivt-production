import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ComplianceRule {
  id: string;
  name: string;
  type: 'kyc' | 'tax_form' | 'bank_verification' | 'ofac' | 'aml' | 'custom';
  condition: string;
  action: 'block' | 'warn' | 'require_approval';
  severity: 'critical' | 'high' | 'medium' | 'low';
  enabled: boolean;
}

interface ComplianceCheckResult {
  rule_id: string;
  rule_name: string;
  passed: boolean;
  action: string;
  severity: string;
  message: string;
  details?: Record<string, unknown>;
}

interface RecipientComplianceStatus {
  recipient_id: string;
  recipient_name: string;
  overall_status: 'compliant' | 'blocked' | 'pending_review' | 'warning';
  checks: ComplianceCheckResult[];
  can_proceed: boolean;
  blockers: string[];
  warnings: string[];
}

// Default compliance rules
const DEFAULT_RULES: ComplianceRule[] = [
  {
    id: 'kyc_verified',
    name: 'KYC Verification Required',
    type: 'kyc',
    condition: 'kyc_status === "verified"',
    action: 'block',
    severity: 'critical',
    enabled: true,
  },
  {
    id: 'tax_form_valid',
    name: 'Valid Tax Form Required',
    type: 'tax_form',
    condition: 'tax_form_status === "valid" && !tax_form_expired',
    action: 'block',
    severity: 'critical',
    enabled: true,
  },
  {
    id: 'bank_verified',
    name: 'Bank Account Verification',
    type: 'bank_verification',
    condition: 'bank_verified === true',
    action: 'block',
    severity: 'high',
    enabled: true,
  },
  {
    id: 'ofac_clear',
    name: 'OFAC Screening Clear',
    type: 'ofac',
    condition: 'ofac_status !== "match" && ofac_status !== "potential_match"',
    action: 'block',
    severity: 'critical',
    enabled: true,
  },
  {
    id: 'aml_clear',
    name: 'AML Check Clear',
    type: 'aml',
    condition: 'aml_status !== "flagged"',
    action: 'block',
    severity: 'critical',
    enabled: true,
  },
  {
    id: 'high_value_approval',
    name: 'High Value Transaction Approval',
    type: 'custom',
    condition: 'amount > 1000000',
    action: 'require_approval',
    severity: 'high',
    enabled: true,
  },
  {
    id: 'international_wire_review',
    name: 'International Wire Review',
    type: 'custom',
    condition: 'is_international === true',
    action: 'warn',
    severity: 'medium',
    enabled: true,
  },
];

function evaluateRule(rule: ComplianceRule, recipientData: Record<string, unknown>): ComplianceCheckResult {
  let passed = true;
  let message = '';

  switch (rule.type) {
    case 'kyc':
      passed = recipientData.kyc_status === 'verified';
      message = passed ? 'KYC verification complete' : 'KYC verification incomplete or failed';
      break;
    
    case 'tax_form':
      const taxFormValid = recipientData.tax_form_status === 'valid';
      const taxFormExpired = recipientData.tax_form_expiry 
        ? new Date(recipientData.tax_form_expiry as string) < new Date() 
        : false;
      passed = taxFormValid && !taxFormExpired;
      message = passed 
        ? 'Tax form valid and current' 
        : taxFormExpired 
          ? 'Tax form has expired' 
          : 'Tax form missing or invalid';
      break;
    
    case 'bank_verification':
      passed = recipientData.bank_verified === true;
      message = passed ? 'Bank account verified' : 'Bank account not verified';
      break;
    
    case 'ofac':
      const ofacStatus = recipientData.ofac_status as string;
      passed = ofacStatus !== 'match' && ofacStatus !== 'potential_match';
      message = passed 
        ? 'OFAC screening clear' 
        : ofacStatus === 'match' 
          ? 'OFAC match found - payment blocked' 
          : 'Potential OFAC match - review required';
      break;
    
    case 'aml':
      passed = recipientData.aml_status !== 'flagged';
      message = passed ? 'AML check passed' : 'AML flag detected - review required';
      break;
    
    case 'custom':
      // Evaluate custom conditions
      if (rule.id === 'high_value_approval') {
        const amount = recipientData.amount as number || 0;
        passed = amount <= 1000000;
        message = passed 
          ? 'Transaction within standard limits' 
          : `High value transaction ($${amount.toLocaleString()}) requires additional approval`;
      } else if (rule.id === 'international_wire_review') {
        passed = recipientData.is_international !== true;
        message = passed 
          ? 'Domestic transaction' 
          : 'International wire - additional documentation may be required';
      }
      break;
  }

  return {
    rule_id: rule.id,
    rule_name: rule.name,
    passed,
    action: passed ? 'none' : rule.action,
    severity: rule.severity,
    message,
    details: {
      rule_type: rule.type,
      evaluated_at: new Date().toISOString(),
    },
  };
}

async function checkRecipientCompliance(
  supabase: any,
  recipientId: string,
  dealId: string,
  rules: ComplianceRule[]
): Promise<RecipientComplianceStatus> {
  // Fetch recipient data
  const { data: recipient, error: recipientError } = await supabase
    .from('recipients')
    .select('*')
    .eq('id', recipientId)
    .single();

  if (recipientError || !recipient) {
    return {
      recipient_id: recipientId,
      recipient_name: 'Unknown',
      overall_status: 'blocked',
      checks: [],
      can_proceed: false,
      blockers: ['Recipient not found'],
      warnings: [],
    };
  }

  // Fetch KYC data if exists
  const { data: kycData } = await supabase
    .from('kyc_data')
    .select('*')
    .eq('recipient_id', recipientId)
    .single();

  // Fetch bank account data
  const { data: bankAccount } = await supabase
    .from('bank_accounts')
    .select('*')
    .eq('party_id', (recipient as any).party_id)
    .single();

  // Compile recipient data for rule evaluation
  const recipientData: Record<string, unknown> = {
    ...(recipient as any),
    kyc_status: (kycData as any)?.verification_status || (recipient as any).kyc_status || 'pending',
    tax_form_status: (kycData as any)?.tax_form_type ? 'valid' : 'missing',
    tax_form_expiry: null,
    bank_verified: (bankAccount as any)?.is_verified || false,
    ofac_status: (recipient as any).ofac_status || 'pending',
    aml_status: (recipient as any).aml_status || 'pending',
    is_international: (recipient as any).is_international || false,
    amount: (recipient as any).amount || 0,
  };

  // Evaluate all rules
  const checks: ComplianceCheckResult[] = [];
  const blockers: string[] = [];
  const warnings: string[] = [];

  for (const rule of rules) {
    if (!rule.enabled) continue;
    
    const result = evaluateRule(rule, recipientData);
    checks.push(result);

    if (!result.passed) {
      if (result.action === 'block') {
        blockers.push(result.message);
      } else if (result.action === 'warn' || result.action === 'require_approval') {
        warnings.push(result.message);
      }
    }
  }

  // Determine overall status
  let overall_status: 'compliant' | 'blocked' | 'pending_review' | 'warning' = 'compliant';
  if (blockers.length > 0) {
    overall_status = 'blocked';
  } else if (checks.some(c => c.action === 'require_approval')) {
    overall_status = 'pending_review';
  } else if (warnings.length > 0) {
    overall_status = 'warning';
  }

  return {
    recipient_id: recipientId,
    recipient_name: (recipient as any).name || 'Unknown',
    overall_status,
    checks,
    can_proceed: blockers.length === 0,
    blockers,
    warnings,
  };
}

async function logComplianceCheck(
  supabase: any,
  userId: string,
  dealId: string,
  recipientId: string,
  status: RecipientComplianceStatus
) {
  await supabase.from('audit_log').insert({
    user_id: userId,
    action_type: 'compliance_check',
    action_description: `Compliance check for recipient: ${status.recipient_name} - Status: ${status.overall_status}`,
    entity_type: 'recipient',
    entity_id: recipientId,
    deal_id: dealId,
    metadata: {
      overall_status: status.overall_status,
      checks_count: status.checks.length,
      blockers_count: status.blockers.length,
      warnings_count: status.warnings.length,
      can_proceed: status.can_proceed,
    },
  });
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { action, dealId, recipientId, recipientIds, rules, overrideData } = await req.json();

    console.log(`[ComplianceEngine] Action: ${action}, Deal: ${dealId}`);

    switch (action) {
      case 'check_recipient': {
        if (!recipientId || !dealId) {
          return new Response(JSON.stringify({ error: 'recipientId and dealId required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const status = await checkRecipientCompliance(
          supabase,
          recipientId,
          dealId,
          rules || DEFAULT_RULES
        );

        await logComplianceCheck(supabase, user.id, dealId, recipientId, status);

        return new Response(JSON.stringify(status), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'check_deal': {
        if (!dealId) {
          return new Response(JSON.stringify({ error: 'dealId required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Get all recipients for the deal
        const { data: recipients, error: recipientsError } = await supabase
          .from('recipients')
          .select('id')
          .eq('deal_id', dealId);

        if (recipientsError) {
          throw new Error(`Failed to fetch recipients: ${recipientsError.message}`);
        }

        const results: RecipientComplianceStatus[] = [];
        for (const recipient of recipients || []) {
          const status = await checkRecipientCompliance(
            supabase,
            recipient.id,
            dealId,
            rules || DEFAULT_RULES
          );
          results.push(status);
          await logComplianceCheck(supabase, user.id, dealId, recipient.id, status);
        }

        const summary = {
          deal_id: dealId,
          total_recipients: results.length,
          compliant: results.filter(r => r.overall_status === 'compliant').length,
          blocked: results.filter(r => r.overall_status === 'blocked').length,
          pending_review: results.filter(r => r.overall_status === 'pending_review').length,
          warning: results.filter(r => r.overall_status === 'warning').length,
          can_proceed_with_deal: results.every(r => r.can_proceed),
          recipients: results,
        };

        return new Response(JSON.stringify(summary), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'override': {
        if (!recipientId || !dealId || !overrideData) {
          return new Response(JSON.stringify({ error: 'recipientId, dealId, and overrideData required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Log the override
        await supabase.from('audit_log').insert({
          user_id: user.id,
          action_type: 'compliance_override',
          action_description: `Compliance override for recipient ${recipientId}: ${overrideData.reason}`,
          entity_type: 'recipient',
          entity_id: recipientId,
          deal_id: dealId,
          metadata: {
            override_type: overrideData.type,
            reason: overrideData.reason,
            rules_overridden: overrideData.rules,
            approved_by: user.id,
            approved_at: new Date().toISOString(),
          },
        });

        return new Response(JSON.stringify({ 
          success: true, 
          message: 'Override recorded',
          override_id: crypto.randomUUID(),
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_rules': {
        return new Response(JSON.stringify({ rules: DEFAULT_RULES }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        return new Response(JSON.stringify({ error: 'Invalid action' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
  } catch (error) {
    console.error('[ComplianceEngine] Error:', error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
