import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RemediationAction {
  entityType: 'recipient' | 'party';
  entityId: string;
  dealId: string;
  remediationType: 'kyc_reverification' | 'document_request' | 'bank_verification' | 'tax_form_request';
  triggerReason: string;
  autoTriggered: boolean;
}

// Auto-remediation rules
const REMEDIATION_RULES = [
  {
    condition: 'kyc_expired',
    check: (entity: any) => {
      if (!entity.kyc_verified_at) return false;
      const expiryDate = new Date(entity.kyc_verified_at);
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      return new Date() > expiryDate;
    },
    action: 'kyc_reverification',
    reason: 'KYC verification expired (>1 year old)'
  },
  {
    condition: 'missing_tax_form',
    check: (entity: any) => !entity.tax_form_type || entity.tax_form_type === 'none',
    action: 'tax_form_request',
    reason: 'Tax form (W-9/W-8BEN) not on file'
  },
  {
    condition: 'unverified_bank',
    check: (entity: any) => entity.payment_method === 'wire' && !entity.bank_verified,
    action: 'bank_verification',
    reason: 'Bank account not verified via Plaid'
  },
  {
    condition: 'missing_id',
    check: (entity: any) => entity.kyc_status === 'pending' && !entity.id_verified,
    action: 'kyc_reverification',
    reason: 'Identity documents not provided'
  }
];

async function checkAndCreateRemediations(supabase: any, dealId: string): Promise<any[]> {
  const { data: recipients } = await supabase
    .from('recipients')
    .select(`
      id, 
      name, 
      email, 
      kyc_status, 
      payment_method,
      deal_id,
      kyc_data(tax_form_type, verified_at)
    `)
    .eq('deal_id', dealId);
  
  const remediations: any[] = [];
  
  for (const recipient of recipients || []) {
    // Flatten KYC data
    const kycData = recipient.kyc_data?.[0] || {};
    const entity = {
      ...recipient,
      tax_form_type: kycData.tax_form_type,
      kyc_verified_at: kycData.verified_at,
      bank_verified: false, // Would check Plaid status in production
      id_verified: recipient.kyc_status === 'verified'
    };
    
    for (const rule of REMEDIATION_RULES) {
      if (rule.check(entity)) {
        // Check if remediation already exists and is pending
        const { data: existing } = await supabase
          .from('compliance_remediations')
          .select('id')
          .eq('entity_id', recipient.id)
          .eq('remediation_type', rule.action)
          .eq('status', 'pending')
          .single();
        
        if (!existing) {
          const { data: remediation } = await supabase
            .from('compliance_remediations')
            .insert({
              deal_id: dealId,
              entity_type: 'recipient',
              entity_id: recipient.id,
              remediation_type: rule.action,
              trigger_reason: rule.reason,
              auto_triggered: true,
              expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
            })
            .select()
            .single();
          
          remediations.push({
            ...remediation,
            recipient_name: recipient.name,
            recipient_email: recipient.email
          });
        }
      }
    }
  }
  
  return remediations;
}

async function sendRemediationRequest(supabase: any, remediationId: string): Promise<any> {
  const { data: remediation } = await supabase
    .from('compliance_remediations')
    .select(`
      *,
      recipients(name, email)
    `)
    .eq('id', remediationId)
    .single();
  
  if (!remediation) {
    throw new Error('Remediation not found');
  }
  
  // In production, this would send actual emails/links
  const actionLinks: Record<string, string> = {
    kyc_reverification: `https://app.pivt.com/verify/${remediation.id}`,
    document_request: `https://app.pivt.com/upload/${remediation.id}`,
    bank_verification: `https://app.pivt.com/bank-link/${remediation.id}`,
    tax_form_request: `https://app.pivt.com/tax-form/${remediation.id}`
  };
  
  const messageTemplates: Record<string, string> = {
    kyc_reverification: 'Please complete identity verification to proceed with your payment.',
    document_request: 'Please upload the required documents to complete your transaction.',
    bank_verification: 'Please verify your bank account to receive your wire transfer.',
    tax_form_request: 'Please submit your tax form (W-9 or W-8BEN) to comply with IRS regulations.'
  };
  
  // Update status to sent
  await supabase
    .from('compliance_remediations')
    .update({
      status: 'sent',
      sent_at: new Date().toISOString(),
      action_data: {
        link: actionLinks[remediation.remediation_type],
        message: messageTemplates[remediation.remediation_type],
        sent_to: remediation.recipients?.email
      }
    })
    .eq('id', remediationId);
  
  return {
    success: true,
    remediation_id: remediationId,
    sent_to: remediation.recipients?.email,
    action_link: actionLinks[remediation.remediation_type],
    message: messageTemplates[remediation.remediation_type]
  };
}

async function completeRemediation(supabase: any, remediationId: string): Promise<any> {
  const { data, error } = await supabase
    .from('compliance_remediations')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString()
    })
    .eq('id', remediationId)
    .select()
    .single();
  
  if (error) throw error;
  
  // Update recipient KYC status if applicable
  if (data.remediation_type === 'kyc_reverification') {
    await supabase
      .from('recipients')
      .update({ kyc_status: 'verified' })
      .eq('id', data.entity_id);
  }
  
  return data;
}

async function getRemediations(supabase: any, dealId?: string, status?: string): Promise<any[]> {
  let query = supabase
    .from('compliance_remediations')
    .select(`
      *,
      recipients(name, email)
    `)
    .order('created_at', { ascending: false });
  
  if (dealId) {
    query = query.eq('deal_id', dealId);
  }
  if (status) {
    query = query.eq('status', status);
  }
  
  const { data } = await query.limit(100);
  return data || [];
}

async function getRemediationStats(supabase: any, dealId?: string): Promise<any> {
  let query = supabase.from('compliance_remediations').select('status, remediation_type');
  
  if (dealId) {
    query = query.eq('deal_id', dealId);
  }
  
  const { data } = await query;
  
  const stats = {
    total: data?.length || 0,
    byStatus: {
      pending: 0,
      sent: 0,
      completed: 0,
      failed: 0,
      expired: 0
    },
    byType: {
      kyc_reverification: 0,
      document_request: 0,
      bank_verification: 0,
      tax_form_request: 0
    },
    completionRate: 0
  };
  
  for (const item of data || []) {
    if (item.status && stats.byStatus[item.status as keyof typeof stats.byStatus] !== undefined) {
      stats.byStatus[item.status as keyof typeof stats.byStatus]++;
    }
    if (item.remediation_type && stats.byType[item.remediation_type as keyof typeof stats.byType] !== undefined) {
      stats.byType[item.remediation_type as keyof typeof stats.byType]++;
    }
  }
  
  if (stats.total > 0) {
    stats.completionRate = (stats.byStatus.completed / stats.total * 100);
  }
  
  return stats;
}

async function bulkSendRemediations(supabase: any, dealId: string): Promise<any> {
  const { data: pending } = await supabase
    .from('compliance_remediations')
    .select('id')
    .eq('deal_id', dealId)
    .eq('status', 'pending');
  
  const results = [];
  for (const remediation of pending || []) {
    try {
      const result = await sendRemediationRequest(supabase, remediation.id);
      results.push(result);
    } catch (error: any) {
      results.push({ remediation_id: remediation.id, success: false, error: error?.message || 'Unknown error' });
    }
  }
  
  return {
    sent: results.filter(r => r.success).length,
    failed: results.filter(r => !r.success).length,
    results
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

    const { action, deal_id, remediation_id, status } = await req.json();

    let result;
    switch (action) {
      case 'check':
        result = await checkAndCreateRemediations(supabase, deal_id);
        break;
      case 'send':
        result = await sendRemediationRequest(supabase, remediation_id);
        break;
      case 'complete':
        result = await completeRemediation(supabase, remediation_id);
        break;
      case 'list':
        result = await getRemediations(supabase, deal_id, status);
        break;
      case 'stats':
        result = await getRemediationStats(supabase, deal_id);
        break;
      case 'bulk_send':
        result = await bulkSendRemediations(supabase, deal_id);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Compliance remediation error:', error);
    return new Response(JSON.stringify({ error: error?.message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
