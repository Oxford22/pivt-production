import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WaterfallTier {
  tier_number: number;
  tier_name: string;
  tier_type: string;
  total_amount: number;
  distribution_rule: string;
}

interface GoldenCapTableEntry {
  id: string;
  stakeholder_name: string;
  security_class: string;
  share_count: number;
  vesting_status?: string;
  accelerated_shares?: number;
  exercise_price?: number;
  tax_treatment?: string;
}

interface StakeholderPayout {
  stakeholder_name: string;
  security_class: string;
  shares: number;
  ownership_percentage: number;
  gross_entitlement: number;
  escrow_holdback: number;
  tax_withholding: number;
  net_payout: number;
  payout_tier: string;
}

// Calculate vesting acceleration for M&A change of control
function calculateVestingAcceleration(
  entries: GoldenCapTableEntry[],
  triggerType: 'single' | 'double',
  accelerationPercentage: number = 100
): { entry: GoldenCapTableEntry; acceleratedShares: number; newTotalVested: number }[] {
  const accelerations: { entry: GoldenCapTableEntry; acceleratedShares: number; newTotalVested: number }[] = [];
  
  for (const entry of entries) {
    if (entry.vesting_status === 'partially_vested' || entry.vesting_status === 'unvested') {
      // Parse vesting schedule to determine unvested shares
      const totalShares = entry.share_count;
      const vestedShares = entry.accelerated_shares || Math.floor(totalShares * 0.5); // Default 50% vested
      const unvestedShares = totalShares - vestedShares;
      
      if (unvestedShares > 0) {
        const acceleratedShares = Math.floor(unvestedShares * (accelerationPercentage / 100));
        accelerations.push({
          entry,
          acceleratedShares,
          newTotalVested: vestedShares + acceleratedShares
        });
      }
    }
  }
  
  return accelerations;
}

// Calculate option exercise scenarios
function calculateOptionExercise(
  entries: GoldenCapTableEntry[],
  dealPricePerShare: number,
  exerciseMethod: 'cash' | 'net' | 'cashless' = 'net'
): any[] {
  const optionScenarios: any[] = [];
  
  for (const entry of entries) {
    if (entry.exercise_price && entry.exercise_price > 0) {
      const isITM = dealPricePerShare > entry.exercise_price;
      const spreadPerShare = isITM ? dealPricePerShare - entry.exercise_price : 0;
      const totalSpread = spreadPerShare * entry.share_count;
      
      let cashRequired = 0;
      let sharesAfterExercise = entry.share_count;
      
      if (exerciseMethod === 'cash') {
        cashRequired = entry.exercise_price * entry.share_count;
      } else if (exerciseMethod === 'net') {
        // Net exercise: surrender shares to cover exercise price
        if (isITM) {
          const sharesToSurrender = Math.ceil((entry.exercise_price * entry.share_count) / dealPricePerShare);
          sharesAfterExercise = entry.share_count - sharesToSurrender;
        }
      }
      
      // Calculate tax withholding (simplified)
      const taxType = entry.security_class?.toLowerCase().includes('iso') ? 'ISO' : 'NSO';
      const federalRate = taxType === 'NSO' ? 0.37 : 0; // NSO taxed as ordinary income
      const stateRate = 0.13; // CA rate
      const ficaRate = taxType === 'NSO' ? 0.0765 : 0;
      
      const taxableAmount = taxType === 'NSO' ? totalSpread : 0;
      const federalWithholding = taxableAmount * federalRate;
      const stateWithholding = taxableAmount * stateRate;
      const ficaWithholding = Math.min(taxableAmount * ficaRate, 160200 * 0.062); // SS cap
      
      const netProceeds = (sharesAfterExercise * dealPricePerShare) - cashRequired - federalWithholding - stateWithholding - ficaWithholding;
      
      optionScenarios.push({
        stakeholder_name: entry.stakeholder_name,
        option_shares: entry.share_count,
        exercise_price: entry.exercise_price,
        deal_price_per_share: dealPricePerShare,
        is_in_the_money: isITM,
        spread_per_share: spreadPerShare,
        total_spread_value: totalSpread,
        exercise_method: exerciseMethod,
        cash_required: cashRequired,
        shares_after_exercise: sharesAfterExercise,
        tax_type: taxType,
        federal_withholding: federalWithholding,
        state_withholding: stateWithholding,
        fica_withholding: ficaWithholding,
        net_proceeds: netProceeds
      });
    }
  }
  
  return optionScenarios;
}

// Calculate liquidation preference waterfall
function calculateLiquidationPreferences(
  entries: GoldenCapTableEntry[],
  totalProceeds: number,
  preferences: { security_class: string; multiple: number; participating: boolean; cap?: number }[]
): { tier: string; class: string; amount: number; remaining: number }[] {
  const payouts: { tier: string; class: string; amount: number; remaining: number }[] = [];
  let remaining = totalProceeds;
  
  // Sort preferences by seniority (typically Series B > A > Seed)
  const sortedPreferences = [...preferences].sort((a, b) => {
    const order: Record<string, number> = { 'Series C': 1, 'Series B': 2, 'Series A': 3, 'Seed': 4 };
    return (order[a.security_class] || 99) - (order[b.security_class] || 99);
  });
  
  // Pay out liquidation preferences first
  for (const pref of sortedPreferences) {
    const classEntries = entries.filter(e => 
      e.security_class.toLowerCase().includes(pref.security_class.toLowerCase())
    );
    const classShares = classEntries.reduce((sum, e) => sum + e.share_count, 0);
    
    // Calculate original investment (simplified: shares * some implied price)
    const originalInvestment = classShares * 1; // Would come from actual data
    const preferenceAmount = originalInvestment * pref.multiple;
    
    const payout = Math.min(preferenceAmount, remaining);
    payouts.push({
      tier: 'Liquidation Preference',
      class: pref.security_class,
      amount: payout,
      remaining: remaining - payout
    });
    remaining -= payout;
    
    if (remaining <= 0) break;
  }
  
  // Remaining to common (pro-rata)
  if (remaining > 0) {
    payouts.push({
      tier: 'Common Distribution',
      class: 'Common',
      amount: remaining,
      remaining: 0
    });
  }
  
  return payouts;
}

// Main waterfall calculation
function calculateWaterfall(
  goldenCapTable: GoldenCapTableEntry[],
  deal: any,
  tiers: WaterfallTier[]
): StakeholderPayout[] {
  const payouts: StakeholderPayout[] = [];
  
  const totalShares = goldenCapTable.reduce((sum, e) => sum + e.share_count, 0);
  const purchasePrice = deal.total_consideration;
  const escrowPercentage = deal.escrow_percentage || 10;
  const perSharePrice = purchasePrice / totalShares;
  
  // Calculate distributable after expenses and debt
  const transactionExpenses = tiers.find(t => t.tier_type === 'expense')?.total_amount || 0;
  const debtPayoff = tiers.find(t => t.tier_type === 'debt')?.total_amount || 0;
  const distributable = purchasePrice - transactionExpenses - debtPayoff;
  
  for (const entry of goldenCapTable) {
    const ownershipPercentage = (entry.share_count / totalShares) * 100;
    const grossEntitlement = (entry.share_count / totalShares) * distributable;
    const escrowHoldback = grossEntitlement * (escrowPercentage / 100);
    
    // Tax withholding based on tax treatment
    let taxWithholding = 0;
    if (entry.tax_treatment === 'payroll') {
      taxWithholding = grossEntitlement * 0.50; // W-2: high withholding
    } else if (entry.tax_treatment === '1099') {
      taxWithholding = grossEntitlement * 0.28; // 1099: backup withholding
    } else if (entry.tax_treatment === 'foreign_withholding') {
      taxWithholding = grossEntitlement * 0.30; // FIRPTA/treaty
    }
    
    const netPayout = grossEntitlement - escrowHoldback - taxWithholding;
    
    payouts.push({
      stakeholder_name: entry.stakeholder_name,
      security_class: entry.security_class,
      shares: entry.share_count,
      ownership_percentage: ownershipPercentage,
      gross_entitlement: grossEntitlement,
      escrow_holdback: escrowHoldback,
      tax_withholding: taxWithholding,
      net_payout: netPayout,
      payout_tier: 'Equity Distribution'
    });
  }
  
  return payouts;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, dealId, ...params } = await req.json();

    // Fetch deal data
    const { data: deal, error: dealError } = await supabase
      .from('deals')
      .select('*')
      .eq('id', dealId)
      .single();

    if (dealError) throw dealError;

    // Fetch golden cap table
    const { data: goldenCapTable, error: capError } = await supabase
      .from('golden_cap_table')
      .select('*')
      .eq('deal_id', dealId);

    if (capError) throw capError;

    // Fetch waterfall tiers
    const { data: tiers, error: tiersError } = await supabase
      .from('waterfall_tiers')
      .select('*')
      .eq('deal_id', dealId)
      .order('tier_number');

    if (action === 'calculate_full_waterfall') {
      console.log(`Calculating full waterfall for deal ${dealId}`);
      
      const payouts = calculateWaterfall(goldenCapTable || [], deal, tiers || []);
      
      // Calculate totals
      const totalDistributed = payouts.reduce((sum, p) => sum + p.gross_entitlement, 0);
      const totalEscrow = payouts.reduce((sum, p) => sum + p.escrow_holdback, 0);
      const totalWithholding = payouts.reduce((sum, p) => sum + p.tax_withholding, 0);
      const totalNetPayouts = payouts.reduce((sum, p) => sum + p.net_payout, 0);
      
      // Store calculation
      const { data: calculation, error: calcError } = await supabase
        .from('waterfall_calculations')
        .insert({
          deal_id: dealId,
          golden_cap_table_version: 1,
          purchase_price: deal.total_consideration,
          per_share_price: deal.per_share_price,
          escrow_percentage: deal.escrow_percentage,
          escrow_amount: totalEscrow,
          total_distributable: totalDistributed,
          triggered_by: 'manual',
          audit_log: [{
            action: 'waterfall_calculated',
            timestamp: new Date().toISOString(),
            stakeholders: payouts.length,
            total_distributed: totalDistributed
          }]
        })
        .select()
        .single();

      // Update golden cap table with payout amounts
      for (const payout of payouts) {
        await supabase
          .from('golden_cap_table')
          .update({ payout_amount: payout.net_payout })
          .eq('deal_id', dealId)
          .eq('stakeholder_name', payout.stakeholder_name);
      }

      return new Response(JSON.stringify({
        success: true,
        calculationId: calculation?.id,
        waterfall: {
          purchasePrice: deal.total_consideration,
          totalDistributed,
          totalEscrow,
          totalWithholding,
          totalNetPayouts,
          stakeholderPayouts: payouts
        }
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (action === 'calculate_vesting_acceleration') {
      const { triggerType = 'single', accelerationPercentage = 100 } = params;
      
      const accelerations = calculateVestingAcceleration(
        goldenCapTable || [],
        triggerType,
        accelerationPercentage
      );
      
      // Store accelerations
      const accelerationRecords = accelerations.map(a => ({
        deal_id: dealId,
        golden_cap_table_entry_id: a.entry.id,
        stakeholder_name: a.entry.stakeholder_name,
        trigger_type: triggerType,
        original_vested_shares: a.entry.accelerated_shares || Math.floor(a.entry.share_count * 0.5),
        original_unvested_shares: a.entry.share_count - (a.entry.accelerated_shares || Math.floor(a.entry.share_count * 0.5)),
        acceleration_percentage: accelerationPercentage,
        accelerated_shares: a.acceleratedShares,
        new_total_vested: a.newTotalVested,
        acceleration_date: new Date().toISOString().split('T')[0],
        reason: `M&A ${triggerType} trigger acceleration`
      }));

      if (accelerationRecords.length > 0) {
        await supabase.from('vesting_accelerations').insert(accelerationRecords);
        
        // Update golden cap table
        for (const acc of accelerations) {
          await supabase
            .from('golden_cap_table')
            .update({ 
              accelerated_shares: acc.newTotalVested,
              vesting_status: acc.newTotalVested >= acc.entry.share_count ? 'fully_vested' : 'partially_vested'
            })
            .eq('id', acc.entry.id);
        }
      }

      return new Response(JSON.stringify({
        success: true,
        accelerations: accelerations.map(a => ({
          stakeholder: a.entry.stakeholder_name,
          originalVested: a.entry.accelerated_shares || Math.floor(a.entry.share_count * 0.5),
          acceleratedShares: a.acceleratedShares,
          newTotalVested: a.newTotalVested,
          totalShares: a.entry.share_count
        })),
        totalAccelerated: accelerations.reduce((sum, a) => sum + a.acceleratedShares, 0)
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (action === 'calculate_option_exercise') {
      const { exerciseMethod = 'net' } = params;
      const dealPricePerShare = deal.per_share_price || (deal.total_consideration / goldenCapTable!.reduce((sum, e) => sum + Number(e.share_count), 0));
      
      const scenarios = calculateOptionExercise(
        goldenCapTable || [],
        dealPricePerShare,
        exerciseMethod
      );
      
      // Store scenarios
      if (scenarios.length > 0) {
        const scenarioRecords = scenarios.map(s => ({
          deal_id: dealId,
          ...s
        }));
        
        // Clear previous scenarios
        await supabase.from('option_exercise_scenarios').delete().eq('deal_id', dealId);
        await supabase.from('option_exercise_scenarios').insert(scenarioRecords);
      }

      const itmOptions = scenarios.filter(s => s.is_in_the_money);
      const otmOptions = scenarios.filter(s => !s.is_in_the_money);

      return new Response(JSON.stringify({
        success: true,
        dealPricePerShare,
        summary: {
          totalOptionHolders: scenarios.length,
          itmCount: itmOptions.length,
          otmCount: otmOptions.length,
          totalITMValue: itmOptions.reduce((sum, s) => sum + s.total_spread_value, 0),
          totalTaxWithholding: scenarios.reduce((sum, s) => sum + s.federal_withholding + s.state_withholding + s.fica_withholding, 0),
          totalNetProceeds: scenarios.reduce((sum, s) => sum + s.net_proceeds, 0)
        },
        scenarios
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (action === 'analyze_preferred_conversion') {
      // Analyze whether preferred shareholders should participate or convert
      const preferredEntries = goldenCapTable?.filter(e => 
        e.security_class.toLowerCase().includes('preferred') ||
        e.security_class.toLowerCase().includes('series')
      ) || [];

      const commonEntries = goldenCapTable?.filter(e =>
        e.security_class.toLowerCase().includes('common')
      ) || [];

      const totalShares = goldenCapTable!.reduce((sum, e) => sum + Number(e.share_count), 0);
      const purchasePrice = deal.total_consideration;

      const analyses = preferredEntries.map(entry => {
        const shares = Number(entry.share_count);
        const ownershipPct = shares / totalShares;
        
        // Participation scenario: get preference + share of remainder
        const liquidationPreference = shares * 1; // Simplified: 1x preference
        const remainderAfterPreference = purchasePrice - liquidationPreference;
        const participationShare = remainderAfterPreference * ownershipPct;
        const participationTotal = liquidationPreference + participationShare;
        
        // Conversion scenario: convert to common and take pro-rata
        const conversionTotal = purchasePrice * ownershipPct;
        
        const recommendation = participationTotal > conversionTotal ? 'participate' : 'convert';
        const advantage = Math.abs(participationTotal - conversionTotal);

        return {
          stakeholder_name: entry.stakeholder_name,
          security_class: entry.security_class,
          shares,
          ownership_percentage: ownershipPct * 100,
          participation_payout: participationTotal,
          conversion_payout: conversionTotal,
          recommendation,
          advantage,
          advantage_percentage: (advantage / Math.min(participationTotal, conversionTotal)) * 100
        };
      });

      return new Response(JSON.stringify({
        success: true,
        purchasePrice,
        totalShares,
        analyses,
        summary: {
          participateCount: analyses.filter(a => a.recommendation === 'participate').length,
          convertCount: analyses.filter(a => a.recommendation === 'convert').length,
          totalAdvantage: analyses.reduce((sum, a) => sum + a.advantage, 0)
        }
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ error: 'Unknown action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Intelligent waterfall error:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
