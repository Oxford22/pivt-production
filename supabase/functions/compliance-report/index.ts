import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ComplianceReportData {
  deal_id: string;
  deal_name: string;
  generated_at: string;
  generated_by: string;
  summary: {
    total_recipients: number;
    compliant: number;
    non_compliant: number;
    pending: number;
    compliance_rate: number;
  };
  kyc_summary: {
    verified: number;
    pending: number;
    failed: number;
    expired: number;
  };
  tax_summary: {
    w9_count: number;
    w8ben_count: number;
    w8bene_count: number;
    missing: number;
    expired: number;
  };
  bank_summary: {
    verified: number;
    unverified: number;
    plaid_verified: number;
    manual_verified: number;
  };
  ofac_summary: {
    clear: number;
    potential_matches: number;
    confirmed_matches: number;
    pending_review: number;
  };
  recipients: Array<{
    id: string;
    name: string;
    email: string;
    amount: number;
    kyc_status: string;
    tax_form_status: string;
    bank_status: string;
    ofac_status: string;
    overall_status: string;
    issues: string[];
  }>;
  audit_trail: Array<{
    timestamp: string;
    action: string;
    user: string;
    details: string;
  }>;
  certificate: {
    certificate_id: string;
    issued_at: string;
    valid_until: string;
    issuer: string;
    attestation: string;
  };
}

async function generateComplianceReport(
  supabase: any,
  dealId: string,
  userId: string
): Promise<ComplianceReportData> {
  // Fetch deal info
  const { data: deal, error: dealError } = await supabase
    .from('deals')
    .select('*')
    .eq('id', dealId)
    .single();

  if (dealError || !deal) {
    throw new Error('Deal not found');
  }

  // Fetch user info
  const { data: user } = await supabase
    .from('profiles')
    .select('full_name, email')
    .eq('id', userId)
    .single();

  // Fetch all recipients for the deal
  const { data: recipients, error: recipientsError } = await supabase
    .from('recipients')
    .select('*')
    .eq('deal_id', dealId);

  if (recipientsError) {
    throw new Error('Failed to fetch recipients');
  }

  const recipientList = (recipients || []) as any[];

  // Fetch KYC data for all recipients
  const recipientIds = recipientList.map(r => r.id);
  const { data: kycData } = await supabase
    .from('kyc_data')
    .select('*')
    .in('recipient_id', recipientIds);

  const kycMap = new Map(((kycData || []) as any[]).map(k => [k.recipient_id, k]));

  // Fetch audit logs for the deal
  const { data: auditLogs } = await supabase
    .from('audit_log')
    .select('*')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false })
    .limit(50);

  // Fetch user profiles for audit logs
  const auditUserIds = [...new Set(((auditLogs || []) as any[]).map(log => log.user_id))];
  const { data: auditUsers } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', auditUserIds);

  const userMap = new Map(((auditUsers || []) as any[]).map(u => [u.id, u.full_name]));

  // Calculate summaries
  let compliant = 0;
  let nonCompliant = 0;
  let pending = 0;

  let kycVerified = 0, kycPending = 0, kycFailed = 0, kycExpired = 0;
  let w9Count = 0, w8benCount = 0, w8beneCount = 0, taxMissing = 0, taxExpired = 0;
  let bankVerified = 0, bankUnverified = 0, plaidVerified = 0, manualVerified = 0;
  let ofacClear = 0, ofacPotential = 0, ofacMatch = 0, ofacPendingReview = 0;

  const detailedRecipients = recipientList.map((recipient: any) => {
    const kyc = kycMap.get(recipient.id) as any;
    const issues: string[] = [];

    // KYC status
    const kycStatus = kyc?.verification_status || recipient.kyc_status || 'pending';
    if (kycStatus === 'verified') kycVerified++;
    else if (kycStatus === 'pending') kycPending++;
    else if (kycStatus === 'failed') { kycFailed++; issues.push('KYC verification failed'); }
    else if (kycStatus === 'expired') { kycExpired++; issues.push('KYC verification expired'); }

    // Tax form status
    const taxFormType = kyc?.tax_form_type || '';
    if (taxFormType === 'W-9') w9Count++;
    else if (taxFormType === 'W-8BEN') w8benCount++;
    else if (taxFormType === 'W-8BEN-E') w8beneCount++;
    else { taxMissing++; issues.push('Missing tax form'); }

    // Bank verification
    const bankStatus = recipient.bank_verified ? 'verified' : 'unverified';
    if (recipient.bank_verified) {
      bankVerified++;
      if (recipient.verification_method === 'plaid') plaidVerified++;
      else manualVerified++;
    } else {
      bankUnverified++;
      issues.push('Bank account not verified');
    }

    // OFAC status
    const ofacStatus = recipient.ofac_status || 'pending';
    if (ofacStatus === 'clear') ofacClear++;
    else if (ofacStatus === 'potential_match') { ofacPotential++; issues.push('Potential OFAC match - review required'); }
    else if (ofacStatus === 'match') { ofacMatch++; issues.push('OFAC match - payment blocked'); }
    else ofacPendingReview++;

    // Overall status
    let overallStatus = 'compliant';
    if (issues.length > 0) {
      if (issues.some(i => i.includes('blocked') || i.includes('failed'))) {
        overallStatus = 'non_compliant';
        nonCompliant++;
      } else if (issues.some(i => i.includes('Missing') || i.includes('not verified'))) {
        overallStatus = 'pending';
        pending++;
      }
    } else {
      compliant++;
    }

    return {
      id: recipient.id,
      name: recipient.name || 'Unknown',
      email: recipient.email || '',
      amount: recipient.amount || 0,
      kyc_status: kycStatus,
      tax_form_status: taxFormType || 'missing',
      bank_status: bankStatus,
      ofac_status: ofacStatus,
      overall_status: overallStatus,
      issues,
    };
  });

  const totalRecipients = recipientList.length;
  const complianceRate = totalRecipients > 0 ? Math.round((compliant / totalRecipients) * 100) : 0;

  // Generate certificate
  const certificateId = crypto.randomUUID();
  const issuedAt = new Date().toISOString();
  const validUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const report: ComplianceReportData = {
    deal_id: dealId,
    deal_name: (deal as any).name,
    generated_at: new Date().toISOString(),
    generated_by: (user as any)?.full_name || (user as any)?.email || 'System',
    summary: {
      total_recipients: totalRecipients,
      compliant,
      non_compliant: nonCompliant,
      pending,
      compliance_rate: complianceRate,
    },
    kyc_summary: {
      verified: kycVerified,
      pending: kycPending,
      failed: kycFailed,
      expired: kycExpired,
    },
    tax_summary: {
      w9_count: w9Count,
      w8ben_count: w8benCount,
      w8bene_count: w8beneCount,
      missing: taxMissing,
      expired: taxExpired,
    },
    bank_summary: {
      verified: bankVerified,
      unverified: bankUnverified,
      plaid_verified: plaidVerified,
      manual_verified: manualVerified,
    },
    ofac_summary: {
      clear: ofacClear,
      potential_matches: ofacPotential,
      confirmed_matches: ofacMatch,
      pending_review: ofacPendingReview,
    },
    recipients: detailedRecipients,
    audit_trail: ((auditLogs || []) as any[]).map(log => ({
      timestamp: log.created_at,
      action: log.action_type,
      user: userMap.get(log.user_id) || 'Unknown',
      details: log.action_description,
    })),
    certificate: {
      certificate_id: certificateId,
      issued_at: issuedAt,
      valid_until: validUntil,
      issuer: 'PIVT Compliance Engine',
      attestation: `This certificate attests that compliance verification was performed for deal "${(deal as any).name}" on ${new Date(issuedAt).toLocaleDateString()}. ${compliant} of ${totalRecipients} recipients (${complianceRate}%) are fully compliant.`,
    },
  };

  return report;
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

    const { action, dealId, format } = await req.json();

    console.log(`[ComplianceReport] Action: ${action}, Deal: ${dealId}`);

    switch (action) {
      case 'generate': {
        if (!dealId) {
          return new Response(JSON.stringify({ error: 'dealId required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const report = await generateComplianceReport(supabase, dealId, user.id);

        // Log report generation
        await supabase.from('audit_log').insert({
          user_id: user.id,
          action_type: 'compliance_report_generated',
          action_description: `Compliance report generated for deal: ${report.deal_name}`,
          entity_type: 'deal',
          entity_id: dealId,
          deal_id: dealId,
          metadata: {
            certificate_id: report.certificate.certificate_id,
            compliance_rate: report.summary.compliance_rate,
            total_recipients: report.summary.total_recipients,
          },
        });

        return new Response(JSON.stringify(report), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_certificate': {
        if (!dealId) {
          return new Response(JSON.stringify({ error: 'dealId required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const report = await generateComplianceReport(supabase, dealId, user.id);

        return new Response(JSON.stringify(report.certificate), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_summary': {
        if (!dealId) {
          return new Response(JSON.stringify({ error: 'dealId required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const report = await generateComplianceReport(supabase, dealId, user.id);

        return new Response(JSON.stringify({
          deal_id: report.deal_id,
          deal_name: report.deal_name,
          summary: report.summary,
          kyc_summary: report.kyc_summary,
          tax_summary: report.tax_summary,
          bank_summary: report.bank_summary,
          ofac_summary: report.ofac_summary,
        }), {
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
    console.error('[ComplianceReport] Error:', error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
