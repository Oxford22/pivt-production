import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WaterfallScenario {
  name: string;
  changeType: string;
  parameters: Record<string, any>;
}

interface StakeholderImpact {
  stakeholder_name: string;
  security_class: string;
  baseline_payout: number;
  projected_payout: number;
  delta: number;
  delta_percent: number;
}

// Calculate waterfall payouts for a given scenario
function calculateScenarioPayouts(
  goldenCapTable: any[],
  totalProceeds: number,
  escrowPercentage: number
): Map<string, number> {
  const payouts = new Map<string, number>();
  const totalShares = goldenCapTable.reduce((sum, e) => sum + Number(e.share_count), 0);
  const distributable = totalProceeds * (1 - escrowPercentage / 100);
  
  for (const entry of goldenCapTable) {
    const ownershipPct = Number(entry.share_count) / totalShares;
    const payout = distributable * ownershipPct;
    payouts.set(entry.stakeholder_name, payout);
  }
  
  return payouts;
}

// Apply scenario changes and recalculate
function applyScenario(
  goldenCapTable: any[],
  deal: any,
  scenario: WaterfallScenario
): { modifiedCapTable: any[]; modifiedDeal: any } {
  let modifiedCapTable = [...goldenCapTable];
  let modifiedDeal = { ...deal };
  
  switch (scenario.changeType) {
    case 'add_stakeholder':
      modifiedCapTable.push({
        stakeholder_name: scenario.parameters.name,
        security_class: scenario.parameters.security_class || 'Common',
        share_count: scenario.parameters.shares,
        entity_type: 'individual'
      });
      break;
      
    case 'modify_shares':
      modifiedCapTable = modifiedCapTable.map(entry => {
        if (entry.stakeholder_name === scenario.parameters.stakeholder_name) {
          return { ...entry, share_count: scenario.parameters.new_shares };
        }
        return entry;
      });
      break;
      
    case 'change_price':
      modifiedDeal.total_consideration = scenario.parameters.new_price;
      break;
      
    case 'adjust_escrow':
      modifiedDeal.escrow_percentage = scenario.parameters.new_percentage;
      break;
      
    case 'remove_stakeholder':
      modifiedCapTable = modifiedCapTable.filter(
        entry => entry.stakeholder_name !== scenario.parameters.stakeholder_name
      );
      break;
      
    case 'change_security_class':
      modifiedCapTable = modifiedCapTable.map(entry => {
        if (entry.stakeholder_name === scenario.parameters.stakeholder_name) {
          return { ...entry, security_class: scenario.parameters.new_class };
        }
        return entry;
      });
      break;
  }
  
  return { modifiedCapTable, modifiedDeal };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, dealId, scenarios } = await req.json();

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

    if (action === 'analyze_impact') {
      // Calculate baseline payouts
      const baselinePayouts = calculateScenarioPayouts(
        goldenCapTable || [],
        deal.total_consideration,
        deal.escrow_percentage || 10
      );

      const scenarioResults: any[] = [];

      for (const scenario of scenarios as WaterfallScenario[]) {
        // Apply scenario changes
        const { modifiedCapTable, modifiedDeal } = applyScenario(
          goldenCapTable || [],
          deal,
          scenario
        );

        // Calculate projected payouts
        const projectedPayouts = calculateScenarioPayouts(
          modifiedCapTable,
          modifiedDeal.total_consideration,
          modifiedDeal.escrow_percentage || 10
        );

        // Calculate impacts
        const impacts: StakeholderImpact[] = [];
        const allStakeholders = new Set([
          ...baselinePayouts.keys(),
          ...projectedPayouts.keys()
        ]);

        for (const stakeholder of allStakeholders) {
          const baseline = baselinePayouts.get(stakeholder) || 0;
          const projected = projectedPayouts.get(stakeholder) || 0;
          const delta = projected - baseline;
          const deltaPercent = baseline > 0 ? (delta / baseline) * 100 : (projected > 0 ? 100 : 0);

          const entry = goldenCapTable?.find(e => e.stakeholder_name === stakeholder) ||
                       modifiedCapTable.find(e => e.stakeholder_name === stakeholder);

          impacts.push({
            stakeholder_name: stakeholder,
            security_class: entry?.security_class || 'Unknown',
            baseline_payout: baseline,
            projected_payout: projected,
            delta,
            delta_percent: deltaPercent
          });
        }

        // Sort by absolute impact
        impacts.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

        // Generate warnings
        const warnings: string[] = [];
        
        const gainers = impacts.filter(i => i.delta > 0);
        const losers = impacts.filter(i => i.delta < 0);
        const newStakeholders = impacts.filter(i => i.baseline_payout === 0 && i.projected_payout > 0);
        const removedStakeholders = impacts.filter(i => i.baseline_payout > 0 && i.projected_payout === 0);

        if (losers.length > 0) {
          const maxLoser = losers.reduce((max, l) => Math.abs(l.delta) > Math.abs(max.delta) ? l : max);
          warnings.push(`${maxLoser.stakeholder_name} will lose $${Math.abs(maxLoser.delta).toLocaleString()} (${Math.abs(maxLoser.delta_percent).toFixed(1)}%)`);
        }

        if (newStakeholders.length > 0) {
          warnings.push(`${newStakeholders.length} new stakeholder(s) will receive payouts`);
        }

        if (removedStakeholders.length > 0) {
          warnings.push(`${removedStakeholders.length} stakeholder(s) will no longer receive payouts`);
        }

        // Calculate totals
        const baselineTotal = Array.from(baselinePayouts.values()).reduce((sum, v) => sum + v, 0);
        const projectedTotal = Array.from(projectedPayouts.values()).reduce((sum, v) => sum + v, 0);

        scenarioResults.push({
          scenario: scenario.name,
          changeType: scenario.changeType,
          parameters: scenario.parameters,
          baselineTotal,
          projectedTotal,
          totalDelta: projectedTotal - baselineTotal,
          impacts: impacts.slice(0, 20), // Top 20 most impacted
          gainers: gainers.length,
          losers: losers.length,
          newStakeholders: newStakeholders.length,
          warnings
        });
      }

      // Store simulation results
      for (const result of scenarioResults) {
        await supabase.from('simulation_scenarios').insert({
          deal_id: dealId,
          scenario_name: result.scenario,
          scenario_type: result.changeType,
          input_parameters: result.parameters,
          output_results: {
            baselineTotal: result.baselineTotal,
            projectedTotal: result.projectedTotal,
            totalDelta: result.totalDelta,
            gainers: result.gainers,
            losers: result.losers
          },
          waterfall_impact: {
            impacts: result.impacts,
            warnings: result.warnings
          },
          recipient_impacts: result.impacts
        });
      }

      return new Response(JSON.stringify({
        success: true,
        baseline: {
          totalProceeds: deal.total_consideration,
          escrowPercentage: deal.escrow_percentage || 10,
          stakeholderCount: goldenCapTable?.length || 0,
          totalDistributed: Array.from(baselinePayouts.values()).reduce((sum, v) => sum + v, 0)
        },
        scenarios: scenarioResults
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (action === 'quick_what_if') {
      // Single scenario quick analysis
      const { changeType, parameters } = await req.json();
      
      const scenario: WaterfallScenario = {
        name: `Quick ${changeType}`,
        changeType,
        parameters
      };

      // Calculate baseline
      const baselinePayouts = calculateScenarioPayouts(
        goldenCapTable || [],
        deal.total_consideration,
        deal.escrow_percentage || 10
      );

      // Apply and calculate projected
      const { modifiedCapTable, modifiedDeal } = applyScenario(
        goldenCapTable || [],
        deal,
        scenario
      );

      const projectedPayouts = calculateScenarioPayouts(
        modifiedCapTable,
        modifiedDeal.total_consideration,
        modifiedDeal.escrow_percentage || 10
      );

      // Quick summary
      const baselineTotal = Array.from(baselinePayouts.values()).reduce((sum, v) => sum + v, 0);
      const projectedTotal = Array.from(projectedPayouts.values()).reduce((sum, v) => sum + v, 0);

      return new Response(JSON.stringify({
        success: true,
        quickAnalysis: {
          baselineTotal,
          projectedTotal,
          delta: projectedTotal - baselineTotal,
          deltaPercent: ((projectedTotal - baselineTotal) / baselineTotal) * 100,
          stakeholdersAffected: goldenCapTable?.length || 0
        }
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (action === 'sensitivity_analysis') {
      // Run multiple price scenarios
      const { priceRange } = await req.json();
      const basePrice = deal.total_consideration;
      const lowPrice = priceRange?.low || basePrice * 0.8;
      const highPrice = priceRange?.high || basePrice * 1.2;
      const steps = priceRange?.steps || 5;
      
      const priceStep = (highPrice - lowPrice) / (steps - 1);
      const sensitivityResults: any[] = [];

      for (let i = 0; i < steps; i++) {
        const testPrice = lowPrice + (priceStep * i);
        const payouts = calculateScenarioPayouts(
          goldenCapTable || [],
          testPrice,
          deal.escrow_percentage || 10
        );

        const totalDistributed = Array.from(payouts.values()).reduce((sum, v) => sum + v, 0);
        const perSharePrice = testPrice / goldenCapTable!.reduce((sum, e) => sum + Number(e.share_count), 0);

        sensitivityResults.push({
          purchasePrice: testPrice,
          perSharePrice,
          totalDistributed,
          percentOfBase: (testPrice / basePrice) * 100,
          topPayouts: Array.from(payouts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([name, amount]) => ({ stakeholder: name, payout: amount }))
        });
      }

      return new Response(JSON.stringify({
        success: true,
        basePrice,
        sensitivityAnalysis: sensitivityResults
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ error: 'Unknown action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Waterfall impact analyzer error:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
