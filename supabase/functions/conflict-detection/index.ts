import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Conflict {
  deal_id: string;
  conflict_type: string;
  severity: string;
  entity_a_type: string;
  entity_a_id: string;
  entity_b_type: string;
  entity_b_id: string;
  description: string;
  evidence: Record<string, unknown>;
}

// Detect shared bank accounts across recipients
async function detectSharedBankAccounts(supabase: any, dealId: string): Promise<Conflict[]> {
  console.log('Detecting shared bank accounts...');
  
  // Get all recipients with KYC data for this deal
  const { data: recipients, error } = await supabase
    .from('recipients')
    .select('id, name, email, deal_id, kyc_data(account_number, routing_number)')
    .eq('deal_id', dealId);

  if (error || !recipients) return [];

  const conflicts: Conflict[] = [];
  const accountMap = new Map<string, { id: string; name: string }[]>();

  // Group recipients by account number
  for (const recipient of recipients) {
    const kycData = recipient.kyc_data;
    if (kycData?.account_number) {
      const accountKey = `${kycData.routing_number}-${kycData.account_number}`;
      if (!accountMap.has(accountKey)) {
        accountMap.set(accountKey, []);
      }
      accountMap.get(accountKey)!.push({ id: recipient.id, name: recipient.name });
    }
  }

  // Find shared accounts
  for (const [accountKey, recipients] of accountMap) {
    if (recipients.length > 1) {
      for (let i = 0; i < recipients.length - 1; i++) {
        for (let j = i + 1; j < recipients.length; j++) {
          conflicts.push({
            deal_id: dealId,
            conflict_type: 'shared_bank_account',
            severity: 'critical',
            entity_a_type: 'recipient',
            entity_a_id: recipients[i].id,
            entity_b_type: 'recipient',
            entity_b_id: recipients[j].id,
            description: `Recipients "${recipients[i].name}" and "${recipients[j].name}" share the same bank account`,
            evidence: { account_key: accountKey.slice(-8), shared_count: recipients.length },
          });
        }
      }
    }
  }

  return conflicts;
}

// Detect email domain matches between buyer/seller
async function detectEmailDomainMatches(supabase: any, dealId: string): Promise<Conflict[]> {
  console.log('Detecting email domain matches...');
  
  const { data: parties, error } = await supabase
    .from('parties')
    .select('id, name, role, contact_email')
    .eq('deal_id', dealId);

  if (error || !parties) return [];

  const conflicts: Conflict[] = [];
  
  // Separate by role
  const buyers = parties.filter((p: any) => p.role === 'buyer' || p.role === 'buyer_counsel');
  const sellers = parties.filter((p: any) => p.role === 'seller' || p.role === 'seller_counsel');

  // Extract domain from email
  const getDomain = (email: string) => email?.split('@')[1]?.toLowerCase();

  // Check for matching domains
  for (const buyer of buyers) {
    for (const seller of sellers) {
      const buyerDomain = getDomain(buyer.contact_email);
      const sellerDomain = getDomain(seller.contact_email);
      
      if (buyerDomain && sellerDomain && buyerDomain === sellerDomain) {
        // Skip common email providers
        const commonProviders = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
        if (commonProviders.includes(buyerDomain)) continue;
        
        conflicts.push({
          deal_id: dealId,
          conflict_type: 'email_domain_match',
          severity: 'high',
          entity_a_type: 'party',
          entity_a_id: buyer.id,
          entity_b_type: 'party',
          entity_b_id: seller.id,
          description: `Buyer "${buyer.name}" and Seller "${seller.name}" share email domain @${buyerDomain}`,
          evidence: { domain: buyerDomain, buyer_email: buyer.contact_email, seller_email: seller.contact_email },
        });
      }
    }
  }

  return conflicts;
}

// Detect cross-deal recipients (same person across multiple deals)
async function detectCrossDealRecipients(supabase: any, dealId: string): Promise<Conflict[]> {
  console.log('Detecting cross-deal recipients...');
  
  // Get recipients for this deal
  const { data: dealRecipients, error } = await supabase
    .from('recipients')
    .select('id, name, email, total_payout')
    .eq('deal_id', dealId);

  if (error || !dealRecipients) return [];

  const conflicts: Conflict[] = [];

  for (const recipient of dealRecipients) {
    // Find matches in other deals by email
    const { data: otherRecipients } = await supabase
      .from('recipients')
      .select('id, name, email, deal_id, total_payout, deals(name)')
      .eq('email', recipient.email)
      .neq('deal_id', dealId);

    if (otherRecipients && otherRecipients.length > 0) {
      for (const other of otherRecipients) {
        const totalExposure = (recipient.total_payout || 0) + (other.total_payout || 0);
        
        conflicts.push({
          deal_id: dealId,
          conflict_type: 'cross_deal_recipient',
          severity: totalExposure > 1000000 ? 'high' : 'medium',
          entity_a_type: 'recipient',
          entity_a_id: recipient.id,
          entity_b_type: 'recipient',
          entity_b_id: other.id,
          description: `"${recipient.name}" appears in multiple deals with combined exposure of $${totalExposure.toLocaleString()}`,
          evidence: { 
            other_deal_id: other.deal_id,
            other_deal_name: other.deals?.name,
            this_payout: recipient.total_payout,
            other_payout: other.total_payout,
            total_exposure: totalExposure,
          },
        });
      }
    }
  }

  return conflicts;
}

// Detect related party relationships
async function detectRelatedParties(supabase: any, dealId: string): Promise<Conflict[]> {
  console.log('Detecting related party relationships...');
  
  const { data: recipients, error } = await supabase
    .from('recipients')
    .select('id, name, email')
    .eq('deal_id', dealId);

  if (error || !recipients) return [];

  const conflicts: Conflict[] = [];

  // Check for same last name (potential family members)
  const getLastName = (name: string) => name?.split(' ').pop()?.toLowerCase();
  
  for (let i = 0; i < recipients.length - 1; i++) {
    for (let j = i + 1; j < recipients.length; j++) {
      const lastName1 = getLastName(recipients[i].name);
      const lastName2 = getLastName(recipients[j].name);
      
      if (lastName1 && lastName2 && lastName1 === lastName2 && lastName1.length > 3) {
        // Check email domains too
        const domain1 = recipients[i].email?.split('@')[1];
        const domain2 = recipients[j].email?.split('@')[1];
        
        const isSameDomain = domain1 && domain2 && domain1 === domain2 && 
          !['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'].includes(domain1);
        
        conflicts.push({
          deal_id: dealId,
          conflict_type: 'related_party',
          severity: isSameDomain ? 'medium' : 'low',
          entity_a_type: 'recipient',
          entity_a_id: recipients[i].id,
          entity_b_type: 'recipient',
          entity_b_id: recipients[j].id,
          description: `Recipients "${recipients[i].name}" and "${recipients[j].name}" may be related (same last name)`,
          evidence: { 
            shared_last_name: lastName1,
            same_email_domain: isSameDomain,
          },
        });
      }
    }
  }

  return conflicts;
}

// Run all conflict detection algorithms
async function runFullConflictDetection(supabase: any, dealId: string) {
  console.log(`Running full conflict detection for deal ${dealId}`);
  
  // Run all detection algorithms in parallel
  const [sharedBankConflicts, emailDomainConflicts, crossDealConflicts, relatedPartyConflicts] = await Promise.all([
    detectSharedBankAccounts(supabase, dealId),
    detectEmailDomainMatches(supabase, dealId),
    detectCrossDealRecipients(supabase, dealId),
    detectRelatedParties(supabase, dealId),
  ]);

  const allConflicts = [
    ...sharedBankConflicts,
    ...emailDomainConflicts,
    ...crossDealConflicts,
    ...relatedPartyConflicts,
  ];

  console.log(`Found ${allConflicts.length} conflicts`);

  // Store conflicts in database
  if (allConflicts.length > 0) {
    const { error } = await supabase
      .from('detected_conflicts')
      .upsert(allConflicts.map(c => ({
        ...c,
        status: 'open',
      })), {
        onConflict: 'deal_id,entity_a_id,entity_b_id,conflict_type',
      });

    if (error) {
      console.error('Failed to store conflicts:', error);
    }
  }

  return {
    total: allConflicts.length,
    by_type: {
      shared_bank_account: sharedBankConflicts.length,
      email_domain_match: emailDomainConflicts.length,
      cross_deal_recipient: crossDealConflicts.length,
      related_party: relatedPartyConflicts.length,
    },
    by_severity: {
      critical: allConflicts.filter(c => c.severity === 'critical').length,
      high: allConflicts.filter(c => c.severity === 'high').length,
      medium: allConflicts.filter(c => c.severity === 'medium').length,
      low: allConflicts.filter(c => c.severity === 'low').length,
    },
    conflicts: allConflicts,
  };
}

// Get conflicts for a deal
async function getConflicts(supabase: any, dealId: string, status?: string) {
  let query = supabase
    .from('detected_conflicts')
    .select('*')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false });

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) throw error;

  return { conflicts: data || [] };
}

// Resolve or dismiss a conflict
async function updateConflictStatus(supabase: any, conflictId: string, status: string, userId?: string) {
  const updateData: Record<string, unknown> = { status };
  
  if (status === 'resolved' || status === 'dismissed') {
    updateData.resolved_at = new Date().toISOString();
    if (userId) updateData.resolved_by = userId;
  }

  const { data, error } = await supabase
    .from('detected_conflicts')
    .update(updateData)
    .eq('id', conflictId)
    .select()
    .single();

  if (error) throw error;

  return { conflict: data };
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

    const { action, dealId, conflictId, status, userId } = await req.json();

    console.log(`Conflict Detection: ${action} for deal ${dealId}`);

    let result;

    switch (action) {
      case 'detect':
        result = await runFullConflictDetection(supabase, dealId);
        break;

      case 'get':
        result = await getConflicts(supabase, dealId, status);
        break;

      case 'update':
        result = await updateConflictStatus(supabase, conflictId, status, userId);
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Conflict Detection error:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: errorMessage 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
