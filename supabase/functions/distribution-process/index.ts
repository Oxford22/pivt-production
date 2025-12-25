/**
 * Distribution Process Edge Function
 * 
 * Executes approved distributions by generating wire instructions
 * and initiating payments to LPs.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ProcessRequest {
  distribution_id: string;
  action: 'approve' | 'process' | 'complete';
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

    const { distribution_id, action }: ProcessRequest = await req.json();

    if (!distribution_id || !action) {
      return new Response(
        JSON.stringify({ error: 'distribution_id and action are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get distribution with items and LP details
    const { data: distribution } = await supabase
      .from('distributions')
      .select(`
        *,
        funds(*),
        distribution_items(*, limited_partners(*))
      `)
      .eq('id', distribution_id)
      .single();

    if (!distribution) {
      return new Response(
        JSON.stringify({ error: 'Distribution not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    switch (action) {
      case 'approve':
        return await approveDistribution(supabase, distribution);
      case 'process':
        return await processDistribution(supabase, distribution);
      case 'complete':
        return await completeDistribution(supabase, distribution);
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

  } catch (error) {
    console.error('Distribution processing error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function approveDistribution(supabase: any, distribution: any) {
  if (distribution.status !== 'draft') {
    return new Response(
      JSON.stringify({ error: 'Distribution must be in draft status to approve' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Verify all LPs have verified bank accounts
  const items = distribution.distribution_items || [];
  const verificationIssues = [];

  for (const item of items) {
    const lp = item.limited_partners;
    if (!lp) continue;

    // Get primary bank account
    const { data: bankAccount } = await supabase
      .from('lp_bank_accounts')
      .select('*')
      .eq('lp_id', lp.id)
      .eq('is_primary', true)
      .single();

    if (!bankAccount) {
      verificationIssues.push({
        lp_id: lp.id,
        lp_name: lp.legal_name,
        issue: 'No primary bank account on file',
      });
    } else if (bankAccount.verification_status !== 'verified') {
      verificationIssues.push({
        lp_id: lp.id,
        lp_name: lp.legal_name,
        issue: `Bank account status: ${bankAccount.verification_status}`,
      });
    }
  }

  if (verificationIssues.length > 0) {
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Cannot approve - LP verification issues found',
        issues: verificationIssues,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Update distribution status
  await supabase
    .from('distributions')
    .update({
      status: 'approved',
      approved_at: new Date().toISOString(),
      approved_by: 'System',
    })
    .eq('id', distribution.id);

  // Create audit log
  await supabase.from('audit_log').insert({
    event_type: 'distribution_approved',
    action: 'approve',
    details: {
      distribution_id: distribution.id,
      distribution_number: distribution.distribution_number,
      fund_id: distribution.fund_id,
      total_amount: distribution.total_amount,
      lp_count: items.length,
    },
    is_demo: true,
  });

  return new Response(
    JSON.stringify({
      success: true,
      distribution_id: distribution.id,
      status: 'approved',
      message: 'Distribution approved and ready for processing',
      next_step: 'Call with action: "process" to generate wire instructions',
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function processDistribution(supabase: any, distribution: any) {
  if (distribution.status !== 'approved') {
    return new Response(
      JSON.stringify({ error: 'Distribution must be approved before processing' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const items = distribution.distribution_items || [];
  const wireInstructions = [];
  const processingResults = [];

  for (const item of items) {
    const lp = item.limited_partners;
    if (!lp || item.net_amount <= 0) continue;

    // Get primary bank account
    const { data: bankAccount } = await supabase
      .from('lp_bank_accounts')
      .select('*')
      .eq('lp_id', lp.id)
      .eq('is_primary', true)
      .single();

    if (!bankAccount) {
      processingResults.push({
        lp_id: lp.id,
        lp_name: lp.legal_name,
        status: 'failed',
        error: 'No bank account found',
      });
      continue;
    }

    // Generate wire reference
    const wireReference = `DIST-${distribution.distribution_number}-${lp.id.slice(-6).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

    // Create wire instruction
    const wireInstruction = {
      distribution_item_id: item.id,
      lp_id: lp.id,
      lp_name: lp.legal_name,
      amount: item.net_amount,
      wire_reference: wireReference,
      bank_name: bankAccount.bank_name,
      routing_number: bankAccount.routing_number,
      account_number_masked: `****${bankAccount.account_number?.slice(-4) || '****'}`,
      account_holder_name: bankAccount.account_holder_name,
      account_type: bankAccount.account_type,
      swift_code: bankAccount.swift_code,
      iban: bankAccount.iban,
      memo: `Distribution #${distribution.distribution_number} - ${distribution.funds?.name || 'Fund'}`,
    };

    wireInstructions.push(wireInstruction);

    // Update distribution item
    await supabase
      .from('distribution_items')
      .update({
        status: 'processing',
        wire_reference: wireReference,
        wire_initiated_at: new Date().toISOString(),
      })
      .eq('id', item.id);

    // Create cash transaction
    await supabase.from('cash_transactions').insert({
      fund_id: distribution.fund_id,
      transaction_date: new Date().toISOString().split('T')[0],
      amount: item.net_amount,
      transaction_type: 'distribution',
      direction: 'outflow',
      reference: wireReference,
      counterparty: lp.legal_name,
      matched_to_type: 'distribution_item',
      matched_to_id: item.id,
      is_matched: true,
      status: 'pending',
      is_demo: true,
    });

    processingResults.push({
      lp_id: lp.id,
      lp_name: lp.legal_name,
      amount: item.net_amount,
      wire_reference: wireReference,
      status: 'initiated',
    });
  }

  // Update distribution status
  await supabase
    .from('distributions')
    .update({
      status: 'processing',
      processed_at: new Date().toISOString(),
    })
    .eq('id', distribution.id);

  // Create audit log
  await supabase.from('audit_log').insert({
    event_type: 'distribution_processing',
    action: 'process',
    details: {
      distribution_id: distribution.id,
      distribution_number: distribution.distribution_number,
      fund_id: distribution.fund_id,
      total_amount: distribution.total_amount,
      wires_initiated: wireInstructions.length,
      wire_references: wireInstructions.map(w => w.wire_reference),
    },
    is_demo: true,
  });

  return new Response(
    JSON.stringify({
      success: true,
      distribution_id: distribution.id,
      status: 'processing',
      message: `Initiated ${wireInstructions.length} wire transfers`,
      wire_instructions: wireInstructions,
      processing_results: processingResults,
      next_step: 'Monitor wire status and call with action: "complete" when all wires settle',
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function completeDistribution(supabase: any, distribution: any) {
  if (distribution.status !== 'processing') {
    return new Response(
      JSON.stringify({ error: 'Distribution must be processing before completing' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const items = distribution.distribution_items || [];
  
  // Update all items to completed
  for (const item of items) {
    if (item.status === 'processing') {
      await supabase
        .from('distribution_items')
        .update({
          status: 'completed',
          wire_completed_at: new Date().toISOString(),
        })
        .eq('id', item.id);

      // Update LP capital account
      const lp = item.limited_partners;
      if (lp) {
        await supabase
          .from('limited_partners')
          .update({
            total_distributions: (lp.total_distributions || 0) + item.net_amount,
          })
          .eq('id', lp.id);
      }

      // Update cash transaction
      await supabase
        .from('cash_transactions')
        .update({ status: 'reconciled' })
        .eq('matched_to_type', 'distribution_item')
        .eq('matched_to_id', item.id);
    }
  }

  // Update distribution status
  await supabase
    .from('distributions')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
    })
    .eq('id', distribution.id);

  // Update fund totals
  await supabase
    .from('funds')
    .update({
      total_distributed: (distribution.funds?.total_distributed || 0) + distribution.total_amount,
    })
    .eq('id', distribution.fund_id);

  // Create audit log
  await supabase.from('audit_log').insert({
    event_type: 'distribution_completed',
    action: 'complete',
    details: {
      distribution_id: distribution.id,
      distribution_number: distribution.distribution_number,
      fund_id: distribution.fund_id,
      total_amount: distribution.total_amount,
      lp_count: items.length,
      completed_at: new Date().toISOString(),
    },
    is_demo: true,
  });

  // Broadcast notification
  await supabase.channel('treasury-events').send({
    type: 'broadcast',
    event: 'distribution_completed',
    payload: {
      fund_id: distribution.fund_id,
      distribution_id: distribution.id,
      distribution_number: distribution.distribution_number,
      total_amount: distribution.total_amount,
    },
  });

  return new Response(
    JSON.stringify({
      success: true,
      distribution_id: distribution.id,
      status: 'completed',
      message: 'Distribution completed successfully',
      summary: {
        distribution_number: distribution.distribution_number,
        total_amount: distribution.total_amount,
        lp_count: items.length,
        completed_at: new Date().toISOString(),
      },
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
