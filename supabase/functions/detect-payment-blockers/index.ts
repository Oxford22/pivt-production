import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Blocker {
  blocker_type: string;
  description: string;
  severity: 'critical' | 'warning' | 'info';
  entity_type?: string;
  entity_id?: string;
  resolution_action?: string;
}

interface BlockerDetectionResult {
  payment_id: string;
  party_id: string;
  blockers: Blocker[];
  is_ready: boolean;
  critical_count: number;
  warning_count: number;
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { payment_id, deal_id, party_id, check_all } = await req.json();

    console.log(`[BlockerDetection] Starting detection for payment=${payment_id}, deal=${deal_id}, party=${party_id}`);

    // If check_all is true, detect blockers for all payments in the deal
    if (check_all && deal_id) {
      const { data: payments, error } = await supabase
        .from('payments')
        .select('id, recipient_id, deal_id, gross_amount, net_amount, withholding_amount')
        .eq('deal_id', deal_id);

      if (error) throw error;

      console.log(`[BlockerDetection] Checking ${payments?.length || 0} payments in deal`);

      const results: BlockerDetectionResult[] = [];
      
      for (const payment of payments || []) {
        const result = await detectBlockersForPayment(supabase, payment.id, payment.recipient_id, deal_id);
        results.push(result);
      }

      return new Response(
        JSON.stringify({ results, total_checked: results.length }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Single payment detection
    if (!payment_id && !party_id) {
      return new Response(
        JSON.stringify({ error: 'payment_id or party_id required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = await detectBlockersForPayment(supabase, payment_id, party_id, deal_id);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('[BlockerDetection] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function detectBlockersForPayment(
  supabase: any,
  paymentId: string | undefined,
  partyId: string | undefined,
  dealId: string | undefined
): Promise<BlockerDetectionResult> {
  const blockers: Blocker[] = [];
  let payment: any = null;
  let party: any = null;
  let effectivePartyId = partyId;
  let effectiveDealId = dealId;

  // Fetch payment if provided
  if (paymentId) {
    const { data, error } = await supabase
      .from('payments')
      .select('*, recipient:recipients(*)')
      .eq('id', paymentId)
      .single();

    if (!error && data) {
      payment = data;
      effectivePartyId = data.recipient?.party_id || partyId;
      effectiveDealId = data.deal_id;
    }
  }

  // Fetch party/recipient information
  if (effectivePartyId) {
    // Try parties table first
    const { data: partyData } = await supabase
      .from('parties')
      .select('*')
      .eq('id', effectivePartyId)
      .single();

    if (partyData) {
      party = partyData;
      effectiveDealId = partyData.deal_id || effectiveDealId;
    }
  }

  console.log(`[BlockerDetection] Checking party ${effectivePartyId} for deal ${effectiveDealId}`);

  // ============= KYC BLOCKERS =============
  if (party) {
    const kycStatus = party.kyc_status;
    
    if (kycStatus === 'not_started' || !kycStatus) {
      blockers.push({
        blocker_type: 'missing_kyc',
        description: 'KYC verification required',
        severity: 'critical',
        entity_type: 'party',
        entity_id: effectivePartyId,
        resolution_action: 'Initiate KYC verification',
      });
    } else if (kycStatus === 'pending') {
      blockers.push({
        blocker_type: 'missing_kyc',
        description: 'KYC verification pending',
        severity: 'warning',
        entity_type: 'party',
        entity_id: effectivePartyId,
        resolution_action: 'Wait for KYC verification to complete',
      });
    } else if (kycStatus === 'expired') {
      blockers.push({
        blocker_type: 'missing_kyc',
        description: 'KYC verification expired - renewal required',
        severity: 'critical',
        entity_type: 'party',
        entity_id: effectivePartyId,
        resolution_action: 'Reinitiate KYC verification',
      });
    } else if (kycStatus === 'failed') {
      blockers.push({
        blocker_type: 'missing_kyc',
        description: 'KYC verification failed - manual review required',
        severity: 'critical',
        entity_type: 'party',
        entity_id: effectivePartyId,
        resolution_action: 'Manual review and resubmission required',
      });
    }
  }

  // ============= TAX DOCUMENT BLOCKERS =============
  if (effectiveDealId && effectivePartyId) {
    const { data: taxDocs } = await supabase
      .from('deal_documents')
      .select('*')
      .eq('deal_id', effectiveDealId)
      .in('category', ['w9', 'w8ben', 'w8bene', 'w8imy', 'w8eci']);

    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    // Check if party has any tax docs
    // Note: In a real system, you'd link docs to specific parties
    if (!taxDocs || taxDocs.length === 0) {
      blockers.push({
        blocker_type: 'missing_tax_doc',
        description: 'Tax documentation required (W-9 or W-8)',
        severity: 'critical',
        entity_type: 'party',
        entity_id: effectivePartyId,
        resolution_action: 'Upload W-9 (US) or W-8BEN/W-8BEN-E (Foreign)',
      });
    } else {
      // Check for expired documents
      const expiredDocs = taxDocs.filter((doc: any) => 
        doc.expires_at && new Date(doc.expires_at) < now
      );
      
      const expiringSoonDocs = taxDocs.filter((doc: any) => {
        if (!doc.expires_at) return false;
        const expiresAt = new Date(doc.expires_at);
        return expiresAt > now && expiresAt < thirtyDaysFromNow;
      });

      if (expiredDocs.length > 0) {
        blockers.push({
          blocker_type: 'missing_tax_doc',
          description: 'Tax document expired - new document required',
          severity: 'critical',
          entity_type: 'document',
          entity_id: expiredDocs[0].id,
          resolution_action: 'Upload updated tax documentation',
        });
      }

      if (expiringSoonDocs.length > 0) {
        blockers.push({
          blocker_type: 'missing_tax_doc',
          description: `Tax document expiring on ${new Date(expiringSoonDocs[0].expires_at).toLocaleDateString()}`,
          severity: 'warning',
          entity_type: 'document',
          entity_id: expiringSoonDocs[0].id,
          resolution_action: 'Request updated tax documentation soon',
        });
      }
    }
  }

  // ============= BANK ACCOUNT BLOCKERS =============
  if (effectivePartyId) {
    const { data: bankAccounts } = await supabase
      .from('bank_accounts')
      .select('*')
      .eq('party_id', effectivePartyId);

    if (!bankAccounts || bankAccounts.length === 0) {
      blockers.push({
        blocker_type: 'missing_bank_info',
        description: 'Bank account required for payment',
        severity: 'critical',
        entity_type: 'party',
        entity_id: effectivePartyId,
        resolution_action: 'Add bank account information',
      });
    } else {
      const verifiedAccounts = bankAccounts.filter((acc: any) => acc.is_verified);
      
      if (verifiedAccounts.length === 0) {
        blockers.push({
          blocker_type: 'missing_bank_info',
          description: 'Bank account not verified',
          severity: 'critical',
          entity_type: 'bank_account',
          entity_id: bankAccounts[0].id,
          resolution_action: 'Verify bank account via Plaid or micro-deposit',
        });
      }
    }
  }

  // ============= SIGNATURE/DOCUMENT BLOCKERS =============
  if (effectiveDealId) {
    const { data: requiredDocs } = await supabase
      .from('deal_documents')
      .select('*')
      .eq('deal_id', effectiveDealId)
      .in('category', ['purchase_agreement', 'consent', 'closing_statement'])
      .neq('status', 'verified');

    if (requiredDocs && requiredDocs.length > 0) {
      const pendingDocs = requiredDocs.filter((doc: any) => 
        doc.status === 'uploaded' || doc.status === 'processing'
      );

      if (pendingDocs.length > 0) {
        blockers.push({
          blocker_type: 'missing_signature',
          description: `${pendingDocs.length} document(s) pending verification`,
          severity: 'warning',
          entity_type: 'document',
          entity_id: pendingDocs[0].id,
          resolution_action: 'Complete document verification',
        });
      }
    }
  }

  // ============= ESCROW BLOCKERS =============
  if (effectiveDealId) {
    const { data: deal } = await supabase
      .from('deals')
      .select('metadata, escrow_percentage')
      .eq('id', effectiveDealId)
      .single();

    if (deal?.escrow_percentage && deal.escrow_percentage > 0) {
      const escrowReleased = deal.metadata?.escrow_released === true;
      
      if (!escrowReleased) {
        blockers.push({
          blocker_type: 'escrow_hold',
          description: `Escrow hold (${deal.escrow_percentage}%) - release pending`,
          severity: 'info',
          entity_type: 'deal',
          entity_id: effectiveDealId,
          resolution_action: 'Escrow release conditions must be met',
        });
      }
    }
  }

  // ============= AMOUNT BLOCKERS =============
  if (payment) {
    if (!payment.net_amount || payment.net_amount <= 0) {
      blockers.push({
        blocker_type: 'other',
        description: 'Invalid payment amount (zero or negative)',
        severity: 'critical',
        entity_type: 'payment',
        entity_id: paymentId,
        resolution_action: 'Recalculate waterfall distribution',
      });
    }

    // Check if amounts are consistent
    const expectedNet = (payment.gross_amount || 0) - (payment.withholding_amount || 0);
    if (payment.net_amount && Math.abs(payment.net_amount - expectedNet) > 0.01) {
      blockers.push({
        blocker_type: 'waterfall_discrepancy',
        description: 'Net amount does not match gross minus withholding',
        severity: 'warning',
        entity_type: 'payment',
        entity_id: paymentId,
        resolution_action: 'Review payment calculation',
      });
    }
  }

  // ============= STORE BLOCKERS IN DATABASE =============
  if (paymentId && blockers.length > 0) {
    // First, clear existing unresolved blockers for this payment
    await supabase
      .from('payment_blockers')
      .delete()
      .eq('payment_id', paymentId)
      .eq('resolved', false);

    // Insert new blockers
    const blockerRecords = blockers.map(b => ({
      payment_id: paymentId,
      blocker_type: b.blocker_type,
      description: b.description,
      severity: b.severity,
      resolved: false,
    }));

    const { error: insertError } = await supabase
      .from('payment_blockers')
      .insert(blockerRecords);

    if (insertError) {
      console.error('[BlockerDetection] Error storing blockers:', insertError);
    }
  }

  // ============= UPDATE PAYMENT STATUS =============
  const criticalBlockers = blockers.filter(b => b.severity === 'critical');
  const warningBlockers = blockers.filter(b => b.severity === 'warning');
  const isReady = criticalBlockers.length === 0;

  if (paymentId && isReady) {
    // Update payment status to ready if no critical blockers
    await supabase
      .from('payments')
      .update({ status: 'ready' })
      .eq('id', paymentId)
      .in('status', ['pending_docs', 'pending_approval', 'calculated']);
  }

  console.log(`[BlockerDetection] Found ${blockers.length} blockers (${criticalBlockers.length} critical, ${warningBlockers.length} warnings)`);

  return {
    payment_id: paymentId || '',
    party_id: effectivePartyId || '',
    blockers,
    is_ready: isReady,
    critical_count: criticalBlockers.length,
    warning_count: warningBlockers.length,
  };
}
