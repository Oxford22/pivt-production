/**
 * Capital Call Track Edge Function
 * 
 * Matches incoming wire transfers to expected capital call contributions.
 * Updates LP capital accounts and flags discrepancies.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TrackingRequest {
  capital_call_id?: string;
  lp_id?: string;
  wire_reference: string;
  received_amount: number;
  received_date: string;
  sender_name?: string;
  sender_account_last4?: string;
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

    const {
      capital_call_id,
      lp_id,
      wire_reference,
      received_amount,
      received_date,
      sender_name,
      sender_account_last4,
    }: TrackingRequest = await req.json();

    if (!wire_reference || !received_amount || !received_date) {
      return new Response(
        JSON.stringify({ error: 'wire_reference, received_amount, and received_date are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Try to match the wire to a pending capital call item
    let matchedItem = null;
    let matchMethod = '';
    let matchConfidence = 0;

    // Method 1: Direct match by capital_call_id and lp_id
    if (capital_call_id && lp_id) {
      const { data } = await supabase
        .from('capital_call_items')
        .select('*, capital_calls(*), limited_partners(*)')
        .eq('capital_call_id', capital_call_id)
        .eq('lp_id', lp_id)
        .eq('status', 'pending')
        .single();
      
      if (data) {
        matchedItem = data;
        matchMethod = 'direct_match';
        matchConfidence = 100;
      }
    }

    // Method 2: Match by amount (fuzzy)
    if (!matchedItem) {
      const tolerance = 0.01; // 1% tolerance
      const minAmount = received_amount * (1 - tolerance);
      const maxAmount = received_amount * (1 + tolerance);

      const { data: potentialMatches } = await supabase
        .from('capital_call_items')
        .select('*, capital_calls(*), limited_partners(*)')
        .gte('adjusted_call_amount', minAmount)
        .lte('adjusted_call_amount', maxAmount)
        .eq('status', 'pending')
        .order('adjusted_call_amount', { ascending: true });

      if (potentialMatches && potentialMatches.length > 0) {
        // If sender name provided, try to match
        if (sender_name) {
          const nameMatch = potentialMatches.find(m => {
            const lpName = m.limited_partners?.legal_name?.toLowerCase() || '';
            const senderLower = sender_name.toLowerCase();
            return lpName.includes(senderLower) || senderLower.includes(lpName);
          });
          
          if (nameMatch) {
            matchedItem = nameMatch;
            matchMethod = 'amount_and_name';
            matchConfidence = 90;
          }
        }

        // If still no match, take closest amount
        if (!matchedItem) {
          matchedItem = potentialMatches[0];
          matchMethod = 'amount_only';
          matchConfidence = 70;
        }
      }
    }

    // Method 3: Match by LP bank account
    if (!matchedItem && sender_account_last4) {
      const { data: bankAccounts } = await supabase
        .from('lp_bank_accounts')
        .select('*, limited_partners(*)')
        .ilike('account_number', `%${sender_account_last4}`);

      if (bankAccounts && bankAccounts.length === 1) {
        const lpId = bankAccounts[0].lp_id;
        
        const { data: pendingItems } = await supabase
          .from('capital_call_items')
          .select('*, capital_calls(*), limited_partners(*)')
          .eq('lp_id', lpId)
          .eq('status', 'pending')
          .order('created_at', { ascending: false })
          .limit(1);

        if (pendingItems && pendingItems.length > 0) {
          matchedItem = pendingItems[0];
          matchMethod = 'bank_account';
          matchConfidence = 85;
        }
      }
    }

    if (!matchedItem) {
      // Create unmatched transaction record
      await supabase.from('cash_transactions').insert({
        transaction_date: received_date,
        amount: received_amount,
        transaction_type: 'contribution',
        direction: 'inflow',
        reference: wire_reference,
        counterparty: sender_name,
        is_matched: false,
        status: 'pending',
        is_demo: true,
      });

      // Create alert
      await supabase.from('credit_alerts').insert({
        alert_type: 'unmatched_contribution',
        severity: 'medium',
        title: 'Unmatched Capital Contribution',
        description: `Received $${received_amount.toLocaleString()} from "${sender_name || 'Unknown'}" (Ref: ${wire_reference}) - unable to match to pending capital call`,
        is_demo: true,
      });

      return new Response(
        JSON.stringify({
          success: false,
          matched: false,
          message: 'Unable to match wire to pending capital call',
          wire_details: {
            reference: wire_reference,
            amount: received_amount,
            date: received_date,
            sender: sender_name,
          },
          recommendation: 'Manual review required - check LP name and capital call status',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Calculate variance
    const expectedAmount = matchedItem.adjusted_call_amount;
    const variance = received_amount - expectedAmount;
    const variancePercentage = (variance / expectedAmount) * 100;

    // Determine status
    let newStatus = 'received';
    let varianceReason = null;

    if (Math.abs(variancePercentage) > 1) {
      if (received_amount < expectedAmount) {
        newStatus = 'partial';
        varianceReason = 'Underpayment';
      } else {
        varianceReason = 'Overpayment';
      }
    }

    // Update capital call item
    await supabase
      .from('capital_call_items')
      .update({
        status: newStatus,
        received_amount,
        received_at: received_date,
        wire_reference,
        variance,
        variance_reason: varianceReason,
      })
      .eq('id', matchedItem.id);

    // Update LP capital account
    const lp = matchedItem.limited_partners;
    await supabase
      .from('limited_partners')
      .update({
        total_contributions: (lp.total_contributions || 0) + received_amount,
        unfunded_commitment: (lp.unfunded_commitment || lp.commitment_amount) - received_amount,
      })
      .eq('id', lp.id);

    // Update capital call totals
    const capitalCall = matchedItem.capital_calls;
    const { data: allItems } = await supabase
      .from('capital_call_items')
      .select('status, received_amount')
      .eq('capital_call_id', capitalCall.id);

    const totalReceived = allItems?.reduce((sum, item) => sum + (item.received_amount || 0), 0) || 0;
    const pendingCount = allItems?.filter(item => item.status === 'pending').length || 0;
    const receivedCount = allItems?.filter(item => ['received', 'partial'].includes(item.status)).length || 0;
    const overdueCount = allItems?.filter(item => item.status === 'overdue').length || 0;

    let callStatus = capitalCall.status;
    if (pendingCount === 0 && totalReceived >= capitalCall.total_amount * 0.99) {
      callStatus = 'fully_received';
    } else if (receivedCount > 0) {
      callStatus = 'partially_received';
    }

    await supabase
      .from('capital_calls')
      .update({
        total_received: totalReceived,
        total_outstanding: capitalCall.total_amount - totalReceived,
        lps_pending: pendingCount,
        lps_received: receivedCount,
        lps_overdue: overdueCount,
        status: callStatus,
      })
      .eq('id', capitalCall.id);

    // Create cash transaction record
    await supabase.from('cash_transactions').insert({
      transaction_date: received_date,
      amount: received_amount,
      transaction_type: 'contribution',
      direction: 'inflow',
      reference: wire_reference,
      counterparty: lp.legal_name,
      matched_to_type: 'capital_call_item',
      matched_to_id: matchedItem.id,
      matched_at: new Date().toISOString(),
      is_matched: true,
      status: 'reconciled',
      is_demo: true,
    });

    // Create audit log
    await supabase.from('audit_log').insert({
      event_type: 'capital_contribution_received',
      action: 'match',
      details: {
        capital_call_id: capitalCall.id,
        call_number: capitalCall.call_number,
        lp_id: lp.id,
        lp_name: lp.legal_name,
        expected_amount: expectedAmount,
        received_amount,
        variance,
        variance_percentage: variancePercentage.toFixed(2),
        wire_reference,
        match_method: matchMethod,
        match_confidence: matchConfidence,
      },
      is_demo: true,
    });

    // Create alert for significant variance
    if (Math.abs(variancePercentage) > 5) {
      await supabase.from('credit_alerts').insert({
        alert_type: 'contribution_variance',
        severity: 'medium',
        title: `Contribution Variance: ${lp.legal_name}`,
        description: `Received $${received_amount.toLocaleString()} vs expected $${expectedAmount.toLocaleString()} (${variancePercentage > 0 ? '+' : ''}${variancePercentage.toFixed(1)}%)`,
        related_entity_type: 'capital_call_item',
        related_entity_id: matchedItem.id,
        is_demo: true,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        matched: true,
        match_details: {
          method: matchMethod,
          confidence: matchConfidence,
          capital_call_id: capitalCall.id,
          call_number: capitalCall.call_number,
          lp_id: lp.id,
          lp_name: lp.legal_name,
        },
        amounts: {
          expected: expectedAmount,
          received: received_amount,
          variance,
          variance_percentage: variancePercentage.toFixed(2),
        },
        status: newStatus,
        capital_call_status: callStatus,
        lp_capital_account: {
          total_contributions: (lp.total_contributions || 0) + received_amount,
          unfunded_commitment: (lp.unfunded_commitment || lp.commitment_amount) - received_amount,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Capital call tracking error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
