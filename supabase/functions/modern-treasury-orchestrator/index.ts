import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Modern Treasury API helper
async function callModernTreasury(
  endpoint: string,
  method: string = 'GET',
  body?: Record<string, unknown>
) {
  const apiKey = Deno.env.get('MODERN_TREASURY_API_KEY');
  const orgId = Deno.env.get('MODERN_TREASURY_ORG_ID');
  
  if (!apiKey || !orgId) {
    console.log('Modern Treasury credentials not configured, using mock mode');
    return { mock: true, endpoint, method };
  }

  const response = await fetch(`https://app.moderntreasury.com/api/${endpoint}`, {
    method,
    headers: {
      'Authorization': `Basic ${btoa(`${orgId}:${apiKey}`)}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  return response.json();
}

// Create deal ledger with Sources and Uses structure
async function createDealLedger(supabase: any, dealId: string) {
  console.log(`Creating ledger for deal ${dealId}`);
  
  // Get deal info
  const { data: deal, error: dealError } = await supabase
    .from('deals')
    .select('*, recipients(*), waterfall_tiers(*)')
    .eq('id', dealId)
    .single();

  if (dealError) throw new Error(`Deal not found: ${dealError.message}`);

  // Create ledger in Modern Treasury (or mock)
  const mtLedger = await callModernTreasury('ledgers', 'POST', {
    name: `${deal.name} - Closing Ledger`,
    currency: 'USD',
    description: `Sources and Uses ledger for ${deal.name}`,
  });

  const mtLedgerId = mtLedger.id || `mock_ledger_${dealId.slice(0, 8)}`;

  // Create ledger record
  const { data: ledger, error: ledgerError } = await supabase
    .from('mt_ledgers')
    .insert({
      deal_id: dealId,
      mt_ledger_id: mtLedgerId,
      name: `${deal.name} - Closing Ledger`,
      currency: 'USD',
      total_sources: deal.total_consideration || 0,
      total_uses: 0,
    })
    .select()
    .single();

  if (ledgerError) throw new Error(`Failed to create ledger: ${ledgerError.message}`);

  // Create Source accounts
  const sourceAccounts = [
    { name: 'Buyer Wire', category: 'buyer_funds', amount: deal.total_consideration || 0 },
  ];

  // Check for debt financing
  const debtTier = deal.waterfall_tiers?.find((t: any) => 
    t.tier_name?.toLowerCase().includes('debt') || t.tier_type === 'debt'
  );
  if (debtTier) {
    sourceAccounts.push({ name: 'Debt Financing', category: 'debt', amount: debtTier.total_amount || 0 });
  }

  // Create Use accounts from waterfall tiers
  const useAccounts: any[] = [];
  
  // Transaction expenses
  const expensesTier = deal.waterfall_tiers?.find((t: any) => t.tier_number === 1);
  if (expensesTier) {
    useAccounts.push({ name: 'Transaction Expenses', category: 'expenses', amount: expensesTier.total_amount || 0 });
  }

  // Debt payoff
  const debtPayoffTier = deal.waterfall_tiers?.find((t: any) => t.tier_number === 2);
  if (debtPayoffTier) {
    useAccounts.push({ name: 'Debt Payoff', category: 'debt_payoff', amount: debtPayoffTier.total_amount || 0 });
  }

  // Escrow holdback
  const escrowAmount = deal.total_consideration * (deal.escrow_percentage || 0) / 100;
  if (escrowAmount > 0) {
    useAccounts.push({ name: 'Escrow Holdback', category: 'escrow', amount: escrowAmount });
  }

  // Seller payouts (from recipients)
  const sellerPayouts = deal.recipients?.reduce((sum: number, r: any) => sum + (r.total_payout || 0), 0) || 0;
  if (sellerPayouts > 0) {
    useAccounts.push({ name: 'Seller Payouts', category: 'seller_payout', amount: sellerPayouts });
  }

  // Insert all accounts
  const allAccounts = [
    ...sourceAccounts.map(a => ({ ...a, ledger_id: ledger.id, account_type: 'source' })),
    ...useAccounts.map(a => ({ ...a, ledger_id: ledger.id, account_type: 'use' })),
  ];

  const { error: accountsError } = await supabase
    .from('mt_ledger_accounts')
    .insert(allAccounts);

  if (accountsError) console.error('Failed to create accounts:', accountsError);

  // Calculate totals and balance
  const totalSources = sourceAccounts.reduce((sum, a) => sum + a.amount, 0);
  const totalUses = useAccounts.reduce((sum, a) => sum + a.amount, 0);
  const isBalanced = Math.abs(totalSources - totalUses) < 0.01;

  // Update ledger with totals
  await supabase
    .from('mt_ledgers')
    .update({ total_sources: totalSources, total_uses: totalUses, is_balanced: isBalanced })
    .eq('id', ledger.id);

  return {
    ledger: { ...ledger, total_sources: totalSources, total_uses: totalUses, is_balanced: isBalanced },
    accounts: allAccounts,
    balanced: isBalanced,
    variance: totalSources - totalUses,
  };
}

// Verify Sources = Uses before execution
async function verifySourcesEqualsUses(supabase: any, dealId: string) {
  const { data: ledger, error } = await supabase
    .from('mt_ledgers')
    .select('*, mt_ledger_accounts(*)')
    .eq('deal_id', dealId)
    .single();

  if (error || !ledger) {
    return { verified: false, error: 'No ledger found for deal' };
  }

  const sources = ledger.mt_ledger_accounts
    .filter((a: any) => a.account_type === 'source')
    .reduce((sum: number, a: any) => sum + Number(a.amount), 0);

  const uses = ledger.mt_ledger_accounts
    .filter((a: any) => a.account_type === 'use')
    .reduce((sum: number, a: any) => sum + Number(a.amount), 0);

  const variance = sources - uses;
  const verified = Math.abs(variance) < 0.01;

  // Update ledger
  await supabase
    .from('mt_ledgers')
    .update({ total_sources: sources, total_uses: uses, is_balanced: verified })
    .eq('id', ledger.id);

  return {
    verified,
    sources,
    uses,
    variance,
    accounts: ledger.mt_ledger_accounts,
  };
}

// Sync recipients to MT counterparties
async function syncRecipientCounterparties(supabase: any, dealId: string) {
  const { data: recipients, error } = await supabase
    .from('recipients')
    .select('*, kyc_data(*)')
    .eq('deal_id', dealId);

  if (error) throw new Error(`Failed to fetch recipients: ${error.message}`);

  const results = [];

  for (const recipient of recipients || []) {
    const kycData = recipient.kyc_data;
    
    // Create counterparty in MT
    const counterparty = await callModernTreasury('counterparties', 'POST', {
      name: recipient.name,
      email: recipient.email,
      accounts: kycData ? [{
        account_type: 'checking',
        routing_number: kycData.routing_number,
        account_number: kycData.account_number,
        account_holder_name: kycData.full_name || recipient.name,
      }] : [],
      metadata: {
        deal_id: dealId,
        recipient_id: recipient.id,
      },
    });

    const counterpartyId = counterparty.id || `mock_cp_${recipient.id.slice(0, 8)}`;

    // Update recipient with MT counterparty ID
    await supabase
      .from('recipients')
      .update({
        mt_counterparty_id: counterpartyId,
        mt_verification_status: counterparty.mock ? 'mock' : 'pending',
      })
      .eq('id', recipient.id);

    results.push({
      recipient_id: recipient.id,
      name: recipient.name,
      counterparty_id: counterpartyId,
      status: counterparty.mock ? 'mock' : 'created',
    });
  }

  return { synced: results.length, recipients: results };
}

// Execute conditional wires
async function executeConditionalWires(supabase: any, dealId: string, force: boolean = false) {
  // Verify balance first
  const verification = await verifySourcesEqualsUses(supabase, dealId);
  if (!verification.verified && !force) {
    return {
      executed: false,
      error: 'Sources do not equal Uses',
      variance: verification.variance,
    };
  }

  // Get recipients to pay
  const { data: recipients, error } = await supabase
    .from('recipients')
    .select('*')
    .eq('deal_id', dealId)
    .gt('total_payout', 0);

  if (error) throw new Error(`Failed to fetch recipients: ${error.message}`);

  const payments = [];

  for (const recipient of recipients || []) {
    // Create payment order in MT
    const paymentOrder = await callModernTreasury('payment_orders', 'POST', {
      type: recipient.total_payout >= 100000 ? 'wire' : 'ach',
      amount: Math.round(recipient.total_payout * 100), // cents
      currency: 'USD',
      direction: 'credit',
      counterparty_id: recipient.mt_counterparty_id,
      description: `${dealId} - Payout to ${recipient.name}`,
      metadata: {
        deal_id: dealId,
        recipient_id: recipient.id,
      },
    });

    const paymentId = paymentOrder.id || `mock_po_${recipient.id.slice(0, 8)}`;

    // Create payment record
    const { data: payment } = await supabase
      .from('payments')
      .insert({
        deal_id: dealId,
        recipient_id: recipient.id,
        amount: recipient.total_payout,
        status: 'processing',
        payment_method: recipient.total_payout >= 100000 ? 'wire' : 'ach',
        reference_number: paymentId,
      })
      .select()
      .single();

    payments.push({
      recipient_id: recipient.id,
      name: recipient.name,
      amount: recipient.total_payout,
      payment_id: paymentId,
      status: paymentOrder.mock ? 'mock_created' : 'processing',
    });
  }

  return {
    executed: true,
    total_amount: payments.reduce((sum, p) => sum + p.amount, 0),
    payment_count: payments.length,
    payments,
  };
}

// Get ledger summary
async function getLedgerSummary(supabase: any, dealId: string) {
  const { data: ledger, error } = await supabase
    .from('mt_ledgers')
    .select('*, mt_ledger_accounts(*)')
    .eq('deal_id', dealId)
    .single();

  if (error) {
    return { exists: false, dealId };
  }

  const sources = ledger.mt_ledger_accounts
    .filter((a: any) => a.account_type === 'source')
    .map((a: any) => ({
      id: a.id,
      name: a.name,
      category: a.category,
      amount: Number(a.amount),
      status: a.status,
    }));

  const uses = ledger.mt_ledger_accounts
    .filter((a: any) => a.account_type === 'use')
    .map((a: any) => ({
      id: a.id,
      name: a.name,
      category: a.category,
      amount: Number(a.amount),
      status: a.status,
    }));

  return {
    exists: true,
    ledger_id: ledger.id,
    mt_ledger_id: ledger.mt_ledger_id,
    name: ledger.name,
    currency: ledger.currency,
    sources,
    uses,
    total_sources: sources.reduce((sum: number, s: any) => sum + s.amount, 0),
    total_uses: uses.reduce((sum: number, u: any) => sum + u.amount, 0),
    is_balanced: ledger.is_balanced,
    variance: ledger.total_sources - ledger.total_uses,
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

    const { action, dealId, force } = await req.json();

    console.log(`Modern Treasury Orchestrator: ${action} for deal ${dealId}`);

    let result;

    switch (action) {
      case 'createLedger':
        result = await createDealLedger(supabase, dealId);
        break;

      case 'verifyBalance':
        result = await verifySourcesEqualsUses(supabase, dealId);
        break;

      case 'syncCounterparties':
        result = await syncRecipientCounterparties(supabase, dealId);
        break;

      case 'executeWires':
        result = await executeConditionalWires(supabase, dealId, force);
        break;

      case 'getLedger':
        result = await getLedgerSummary(supabase, dealId);
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Modern Treasury Orchestrator error:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: errorMessage 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});