import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SimulationInput {
  dealId: string;
  scenarioType: 'price_change' | 'escrow_claim' | 'regulatory_flag' | 'timeline_delay';
  parameters: Record<string, any>;
}

interface SimulationResult {
  scenarioId: string;
  scenarioName: string;
  originalValues: Record<string, any>;
  simulatedValues: Record<string, any>;
  waterfallImpact: {
    tierName: string;
    originalAmount: number;
    simulatedAmount: number;
    delta: number;
    deltaPercent: number;
  }[];
  recipientImpacts: {
    recipientId: string;
    recipientName: string;
    originalPayout: number;
    simulatedPayout: number;
    delta: number;
    deltaPercent: number;
  }[];
  riskAssessment: string;
}

async function runPriceChangeSimulation(
  supabase: any,
  dealId: string,
  newPrice: number
): Promise<SimulationResult> {
  const { data: deal } = await supabase
    .from('deals')
    .select('*, recipients(*), waterfall_tiers(*)')
    .eq('id', dealId)
    .single();
  
  if (!deal) throw new Error('Deal not found');
  
  const originalPrice = deal.total_consideration;
  const priceRatio = newPrice / originalPrice;
  
  // Calculate waterfall impact
  const waterfallImpact = (deal.waterfall_tiers || []).map((tier: any) => {
    const originalAmount = tier.amount || 0;
    const simulatedAmount = tier.tier_type === 'fixed' 
      ? originalAmount 
      : originalAmount * priceRatio;
    
    return {
      tierName: tier.tier_name,
      originalAmount,
      simulatedAmount: Math.round(simulatedAmount * 100) / 100,
      delta: Math.round((simulatedAmount - originalAmount) * 100) / 100,
      deltaPercent: originalAmount > 0 ? Math.round((simulatedAmount - originalAmount) / originalAmount * 10000) / 100 : 0
    };
  });
  
  // Calculate recipient impacts
  const recipientImpacts = (deal.recipients || []).map((recipient: any) => {
    const originalPayout = recipient.net_proceeds || recipient.gross_entitlement || 0;
    const simulatedPayout = originalPayout * priceRatio;
    
    return {
      recipientId: recipient.id,
      recipientName: recipient.name,
      originalPayout,
      simulatedPayout: Math.round(simulatedPayout * 100) / 100,
      delta: Math.round((simulatedPayout - originalPayout) * 100) / 100,
      deltaPercent: originalPayout > 0 ? Math.round((simulatedPayout - originalPayout) / originalPayout * 10000) / 100 : 0
    };
  });
  
  const riskAssessment = priceRatio < 0.9 
    ? 'High Risk: Significant price reduction may trigger renegotiation clauses'
    : priceRatio < 1 
    ? 'Medium Risk: Price reduction may impact earnout calculations'
    : priceRatio > 1.1
    ? 'Low Risk: Price increase benefits all parties proportionally'
    : 'Minimal Impact: Price change within normal adjustment range';
  
  return {
    scenarioId: crypto.randomUUID(),
    scenarioName: `Price Change: $${(originalPrice / 1000000).toFixed(1)}M → $${(newPrice / 1000000).toFixed(1)}M`,
    originalValues: { total_consideration: originalPrice },
    simulatedValues: { total_consideration: newPrice },
    waterfallImpact,
    recipientImpacts,
    riskAssessment
  };
}

async function runEscrowClaimSimulation(
  supabase: any,
  dealId: string,
  claimAmount: number,
  claimType: string
): Promise<SimulationResult> {
  const { data: deal } = await supabase
    .from('deals')
    .select('*, recipients(*)')
    .eq('id', dealId)
    .single();
  
  if (!deal) throw new Error('Deal not found');
  
  const escrowAmount = deal.total_consideration * (deal.escrow_percentage || 10) / 100;
  const claimRatio = Math.min(claimAmount / escrowAmount, 1);
  
  // Calculate how claim is distributed among recipients
  const totalRecipientValue = (deal.recipients || []).reduce(
    (sum: number, r: any) => sum + (r.net_proceeds || 0), 0
  );
  
  const recipientImpacts = (deal.recipients || []).map((recipient: any) => {
    const originalPayout = recipient.net_proceeds || 0;
    const recipientShare = totalRecipientValue > 0 ? originalPayout / totalRecipientValue : 0;
    const claimShare = claimAmount * recipientShare;
    const simulatedPayout = originalPayout - claimShare;
    
    return {
      recipientId: recipient.id,
      recipientName: recipient.name,
      originalPayout,
      simulatedPayout: Math.round(Math.max(0, simulatedPayout) * 100) / 100,
      delta: Math.round(-claimShare * 100) / 100,
      deltaPercent: originalPayout > 0 ? Math.round(-claimShare / originalPayout * 10000) / 100 : 0
    };
  });
  
  const riskAssessment = claimRatio > 0.5 
    ? 'Critical: Claim exceeds 50% of escrow, may require additional holdback'
    : claimRatio > 0.25
    ? 'High Risk: Significant claim impact on escrow reserves'
    : 'Moderate: Claim within normal escrow coverage';
  
  return {
    scenarioId: crypto.randomUUID(),
    scenarioName: `Escrow Claim: $${(claimAmount / 1000000).toFixed(2)}M (${claimType})`,
    originalValues: { escrow_available: escrowAmount },
    simulatedValues: { escrow_available: escrowAmount - claimAmount, claim_amount: claimAmount },
    waterfallImpact: [
      {
        tierName: 'Escrow Holdback',
        originalAmount: escrowAmount,
        simulatedAmount: escrowAmount - claimAmount,
        delta: -claimAmount,
        deltaPercent: -claimRatio * 100
      }
    ],
    recipientImpacts,
    riskAssessment
  };
}

async function runRegulatoryFlagSimulation(
  supabase: any,
  dealId: string,
  recipientId: string,
  flagType: string
): Promise<SimulationResult> {
  const { data: deal } = await supabase
    .from('deals')
    .select('*, recipients(*)')
    .eq('id', dealId)
    .single();
  
  if (!deal) throw new Error('Deal not found');
  
  const flaggedRecipient = (deal.recipients || []).find((r: any) => r.id === recipientId);
  if (!flaggedRecipient) throw new Error('Recipient not found');
  
  const flaggedAmount = flaggedRecipient.net_proceeds || 0;
  
  const recipientImpacts = (deal.recipients || []).map((recipient: any) => {
    const isFlagged = recipient.id === recipientId;
    const originalPayout = recipient.net_proceeds || 0;
    
    return {
      recipientId: recipient.id,
      recipientName: recipient.name,
      originalPayout,
      simulatedPayout: isFlagged ? 0 : originalPayout,
      delta: isFlagged ? -originalPayout : 0,
      deltaPercent: isFlagged ? -100 : 0
    };
  });
  
  const riskAssessment = `Critical: ${flaggedRecipient.name} flagged for ${flagType}. Payment of $${(flaggedAmount / 1000000).toFixed(2)}M will be quarantined until cleared. Other recipients can proceed.`;
  
  return {
    scenarioId: crypto.randomUUID(),
    scenarioName: `Regulatory Flag: ${flaggedRecipient.name} (${flagType})`,
    originalValues: { total_disbursable: deal.total_consideration },
    simulatedValues: { 
      total_disbursable: deal.total_consideration - flaggedAmount,
      quarantined_amount: flaggedAmount 
    },
    waterfallImpact: [],
    recipientImpacts,
    riskAssessment
  };
}

async function runTimelineDelaySimulation(
  supabase: any,
  dealId: string,
  delayDays: number,
  delayReason: string
): Promise<SimulationResult> {
  const { data: deal } = await supabase
    .from('deals')
    .select('closing_date, total_consideration')
    .eq('id', dealId)
    .single();
  
  if (!deal) throw new Error('Deal not found');
  
  const originalDate = new Date(deal.closing_date);
  const newDate = new Date(originalDate.getTime() + delayDays * 24 * 60 * 60 * 1000);
  
  // Estimate cost of delay (assume 5% annual cost of capital)
  const dailyCost = deal.total_consideration * 0.05 / 365;
  const totalDelayCost = dailyCost * delayDays;
  
  const riskAssessment = delayDays > 30 
    ? `Critical: ${delayDays}-day delay may trigger MAC clause review. Estimated float cost: $${(totalDelayCost / 1000).toFixed(0)}K`
    : delayDays > 14
    ? `High: ${delayDays}-day delay significant. Float cost: $${(totalDelayCost / 1000).toFixed(0)}K`
    : `Moderate: ${delayDays}-day delay manageable. Float cost: $${(totalDelayCost / 1000).toFixed(0)}K`;
  
  return {
    scenarioId: crypto.randomUUID(),
    scenarioName: `Timeline Delay: ${delayDays} days (${delayReason})`,
    originalValues: { 
      closing_date: originalDate.toISOString().split('T')[0]
    },
    simulatedValues: { 
      closing_date: newDate.toISOString().split('T')[0],
      delay_days: delayDays,
      estimated_float_cost: totalDelayCost
    },
    waterfallImpact: [],
    recipientImpacts: [],
    riskAssessment
  };
}

async function saveScenario(supabase: any, result: SimulationResult, input: SimulationInput, userId?: string): Promise<any> {
  const { data } = await supabase
    .from('simulation_scenarios')
    .insert({
      deal_id: input.dealId,
      scenario_name: result.scenarioName,
      scenario_type: input.scenarioType,
      input_parameters: input.parameters,
      output_results: result.simulatedValues,
      waterfall_impact: result.waterfallImpact,
      recipient_impacts: result.recipientImpacts,
      created_by: userId
    })
    .select()
    .single();
  
  return data;
}

async function getScenarios(supabase: any, dealId: string): Promise<any[]> {
  const { data } = await supabase
    .from('simulation_scenarios')
    .select('*')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false });
  
  return data || [];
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

    const { action, deal_id, scenario_type, parameters, user_id } = await req.json();

    let result;
    switch (action) {
      case 'simulate':
        switch (scenario_type) {
          case 'price_change':
            result = await runPriceChangeSimulation(supabase, deal_id, parameters.new_price);
            break;
          case 'escrow_claim':
            result = await runEscrowClaimSimulation(supabase, deal_id, parameters.claim_amount, parameters.claim_type);
            break;
          case 'regulatory_flag':
            result = await runRegulatoryFlagSimulation(supabase, deal_id, parameters.recipient_id, parameters.flag_type);
            break;
          case 'timeline_delay':
            result = await runTimelineDelaySimulation(supabase, deal_id, parameters.delay_days, parameters.delay_reason);
            break;
          default:
            throw new Error(`Unknown scenario type: ${scenario_type}`);
        }
        break;
      case 'save':
        const simResult = await (async () => {
          switch (scenario_type) {
            case 'price_change':
              return await runPriceChangeSimulation(supabase, deal_id, parameters.new_price);
            case 'escrow_claim':
              return await runEscrowClaimSimulation(supabase, deal_id, parameters.claim_amount, parameters.claim_type);
            case 'regulatory_flag':
              return await runRegulatoryFlagSimulation(supabase, deal_id, parameters.recipient_id, parameters.flag_type);
            case 'timeline_delay':
              return await runTimelineDelaySimulation(supabase, deal_id, parameters.delay_days, parameters.delay_reason);
            default:
              throw new Error(`Unknown scenario type: ${scenario_type}`);
          }
        })();
        result = await saveScenario(supabase, simResult, { dealId: deal_id, scenarioType: scenario_type, parameters }, user_id);
        break;
      case 'list':
        result = await getScenarios(supabase, deal_id);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Simulation engine error:', error);
    return new Response(JSON.stringify({ error: error?.message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
