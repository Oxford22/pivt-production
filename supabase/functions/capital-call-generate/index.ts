/**
 * Capital Call Generate Edge Function
 * 
 * Generates capital call notices for all LPs in a fund.
 * Calculates pro-rata amounts and applies side letter adjustments.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CapitalCallRequest {
  fund_id: string;
  total_amount: number;
  due_date: string;
  purpose: string;
  investment_name?: string;
  investment_amount?: number;
  management_fee_amount?: number;
  organizational_expense_amount?: number;
  other_amount?: number;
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
      fund_id,
      total_amount,
      due_date,
      purpose,
      investment_name,
      investment_amount,
      management_fee_amount,
      organizational_expense_amount,
      other_amount,
    }: CapitalCallRequest = await req.json();

    if (!fund_id || !total_amount || !due_date || !purpose) {
      return new Response(
        JSON.stringify({ error: 'fund_id, total_amount, due_date, and purpose are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get fund details
    const { data: fund } = await supabase
      .from('funds')
      .select('*')
      .eq('id', fund_id)
      .single();

    if (!fund) {
      return new Response(
        JSON.stringify({ error: 'Fund not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get all active LPs
    const { data: lps } = await supabase
      .from('limited_partners')
      .select('*')
      .eq('fund_id', fund_id)
      .eq('status', 'active');

    if (!lps || lps.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No active LPs found for this fund' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Calculate total commitments
    const totalCommitments = lps.reduce((sum, lp) => sum + (lp.commitment_amount || 0), 0);

    // Get next call number
    const { count: callCount } = await supabase
      .from('capital_calls')
      .select('*', { count: 'exact', head: true })
      .eq('fund_id', fund_id);

    const callNumber = (callCount || 0) + 1;

    // Create capital call record
    const { data: capitalCall, error: callError } = await supabase
      .from('capital_calls')
      .insert({
        fund_id,
        call_number: callNumber,
        call_date: new Date().toISOString().split('T')[0],
        due_date,
        notice_date: new Date().toISOString().split('T')[0],
        total_amount,
        investment_amount: investment_amount || total_amount * 0.85,
        management_fee_amount: management_fee_amount || total_amount * 0.10,
        organizational_expense_amount: organizational_expense_amount || total_amount * 0.03,
        other_amount: other_amount || total_amount * 0.02,
        purpose,
        investment_name,
        status: 'approved',
        approved_at: new Date().toISOString(),
        total_outstanding: total_amount,
        lps_pending: lps.length,
        is_demo: true,
      })
      .select()
      .single();

    if (callError) throw callError;

    // Calculate and create call items for each LP
    const callItems = [];
    const lpSummaries = [];

    for (const lp of lps) {
      const commitmentPercentage = lp.commitment_amount / totalCommitments;
      
      // Calculate base amounts
      const baseCallAmount = total_amount * commitmentPercentage;
      const baseInvestmentAmount = (investment_amount || total_amount * 0.85) * commitmentPercentage;
      const baseMgmtFeeAmount = (management_fee_amount || total_amount * 0.10) * commitmentPercentage;
      const baseOrgExpenseAmount = (organizational_expense_amount || total_amount * 0.03) * commitmentPercentage;
      const baseOtherAmount = (other_amount || total_amount * 0.02) * commitmentPercentage;

      // Apply side letter adjustments
      let feeDiscountAmount = 0;
      if (lp.management_fee_discount) {
        feeDiscountAmount = baseMgmtFeeAmount * lp.management_fee_discount;
      }

      const adjustedCallAmount = baseCallAmount - feeDiscountAmount;

      // Check unfunded commitment
      const unfundedCommitment = lp.commitment_amount - (lp.total_contributions || 0);
      const finalCallAmount = Math.min(adjustedCallAmount, unfundedCommitment);

      callItems.push({
        capital_call_id: capitalCall.id,
        lp_id: lp.id,
        call_amount: baseCallAmount,
        investment_amount: baseInvestmentAmount,
        management_fee_amount: baseMgmtFeeAmount,
        organizational_expense_amount: baseOrgExpenseAmount,
        other_amount: baseOtherAmount,
        fee_discount_amount: feeDiscountAmount,
        adjusted_call_amount: finalCallAmount,
        status: 'pending',
        is_demo: true,
      });

      lpSummaries.push({
        lp_id: lp.id,
        lp_name: lp.legal_name,
        commitment: lp.commitment_amount,
        commitment_percentage: (commitmentPercentage * 100).toFixed(4),
        call_amount: finalCallAmount,
        fee_discount: feeDiscountAmount,
        unfunded_after: unfundedCommitment - finalCallAmount,
      });
    }

    // Insert all call items
    const { error: itemsError } = await supabase
      .from('capital_call_items')
      .insert(callItems);

    if (itemsError) throw itemsError;

    // Update fund totals
    await supabase
      .from('funds')
      .update({
        total_called: (fund.total_called || 0) + total_amount,
      })
      .eq('id', fund_id);

    // Create audit log
    await supabase.from('audit_log').insert({
      event_type: 'capital_call_generated',
      action: 'create',
      details: {
        fund_id,
        fund_name: fund.name,
        capital_call_id: capitalCall.id,
        call_number: callNumber,
        total_amount,
        due_date,
        purpose,
        lp_count: lps.length,
        total_commitments: totalCommitments,
      },
      is_demo: true,
    });

    // Broadcast notification
    await supabase.channel('treasury-events').send({
      type: 'broadcast',
      event: 'capital_call_created',
      payload: {
        fund_id,
        capital_call_id: capitalCall.id,
        call_number: callNumber,
        total_amount,
        due_date,
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        capital_call_id: capitalCall.id,
        call_number: callNumber,
        summary: {
          fund_name: fund.name,
          total_amount,
          due_date,
          purpose,
          lp_count: lps.length,
          total_commitments: totalCommitments,
          call_percentage: ((total_amount / totalCommitments) * 100).toFixed(2),
        },
        lp_breakdown: lpSummaries,
        next_steps: [
          'Review LP call amounts',
          'Generate and send notices',
          'Track incoming contributions',
        ],
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Capital call generation error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
