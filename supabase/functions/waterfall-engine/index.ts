import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// TYPES (duplicated for edge function context)
// ============================================

interface CashFlow {
  date: Date;
  amount: number;
  description: string;
  dealId?: string;
}

interface WaterfallParticipant {
  id: string;
  name: string;
  type: 'lp' | 'gp';
  commitmentAmount: number;
  contributedCapital: number;
  distributedCapital: number;
  ownershipPercentage: number;
  cashFlows: CashFlow[];
}

interface TierInput {
  type: string;
  priority: number;
  hurdleRate?: number;
  catchupPercentage?: number;
  targetCarryPercentage?: number;
  carryPercentage?: number;
  lpAllocation?: number;
  gpAllocation?: number;
  name?: string;
  targetAmount?: number;
}

interface WaterfallInput {
  model: 'american' | 'european';
  tiers: TierInput[];
  participants: WaterfallParticipant[];
  clawbackEnabled?: boolean;
}

// ============================================
// IRR CALCULATION
// ============================================

const MAX_IRR_ITERATIONS = 100;
const IRR_TOLERANCE = 1e-10;
const DAYS_PER_YEAR = 365.25;

function calculateIRR(
  cashFlows: Array<{ years: number; amount: number }>
): { irr: number; converged: boolean } {
  if (cashFlows.length < 2) {
    return { irr: 0, converged: false };
  }

  let rate = 0.1;
  let converged = false;

  for (let i = 0; i < MAX_IRR_ITERATIONS; i++) {
    let npv = 0;
    let derivative = 0;

    for (const flow of cashFlows) {
      const discountFactor = Math.pow(1 + rate, -flow.years);
      npv += flow.amount * discountFactor;
      derivative -= flow.years * flow.amount * discountFactor / (1 + rate);
    }

    if (Math.abs(npv) < IRR_TOLERANCE) {
      converged = true;
      break;
    }

    if (Math.abs(derivative) < IRR_TOLERANCE) break;

    rate = rate - npv / derivative;
    rate = Math.max(-0.99, Math.min(10, rate));
  }

  return { irr: converged ? rate : 0, converged };
}

// ============================================
// WATERFALL EXECUTOR
// ============================================

function executeWaterfall(input: WaterfallInput, distributionAmount: number, asOfDate: Date) {
  const auditTrail: Array<{ step: string; tier: string; formula: string; result: number }> = [];
  const tierAllocations: Array<{
    tierType: string;
    priority: number;
    amountAllocated: number;
    lpShare: number;
    gpShare: number;
    isFilled: boolean;
    formula: string;
  }> = [];

  const lpParticipants = input.participants.filter(p => p.type === 'lp');
  const gpParticipants = input.participants.filter(p => p.type === 'gp');
  
  const totalLPContributed = lpParticipants.reduce((sum, p) => sum + p.contributedCapital, 0);
  const totalLPDistributed = lpParticipants.reduce((sum, p) => sum + p.distributedCapital, 0);

  let remaining = distributionAmount;
  const sortedTiers = [...input.tiers].sort((a, b) => a.priority - b.priority);

  for (const tier of sortedTiers) {
    if (remaining <= 0) {
      tierAllocations.push({
        tierType: tier.type,
        priority: tier.priority,
        amountAllocated: 0,
        lpShare: 0,
        gpShare: 0,
        isFilled: false,
        formula: 'No funds remaining',
      });
      continue;
    }

    let allocated = 0;
    let lpShare = 0;
    let gpShare = 0;
    let isFilled = true;
    let formula = '';

    switch (tier.type.toLowerCase().replace(/[_\s-]/g, '')) {
      case 'roc':
      case 'returnofcapital': {
        const stillNeeded = Math.max(0, totalLPContributed - totalLPDistributed);
        allocated = Math.min(remaining, stillNeeded);
        lpShare = allocated;
        gpShare = 0;
        isFilled = allocated >= stillNeeded;
        formula = `min(${remaining.toLocaleString()}, ${totalLPContributed.toLocaleString()} - ${totalLPDistributed.toLocaleString()}) = ${allocated.toLocaleString()}`;
        break;
      }

      case 'preferredreturn':
      case 'hurdle': {
        const hurdleRate = tier.hurdleRate || 0.08;
        const yearsHeld = 2; // Simplified - would calculate from cash flows
        const targetValue = totalLPContributed * Math.pow(1 + hurdleRate, yearsHeld);
        const preferredOwed = Math.max(0, targetValue - totalLPContributed - totalLPDistributed);
        allocated = Math.min(remaining, preferredOwed);
        lpShare = allocated;
        gpShare = 0;
        isFilled = allocated >= preferredOwed;
        formula = `${(hurdleRate * 100).toFixed(1)}% IRR hurdle: ${allocated.toLocaleString()} of ${preferredOwed.toLocaleString()} owed`;
        break;
      }

      case 'gpcatchup':
      case 'catchup': {
        const catchupPct = tier.catchupPercentage || 1.0;
        const targetCarry = tier.targetCarryPercentage || 0.20;
        const totalProfit = (totalLPDistributed + remaining) - totalLPContributed;
        const targetGPProfit = totalProfit * targetCarry / (1 - targetCarry);
        const currentGPDist = gpParticipants.reduce((sum, p) => sum + p.distributedCapital, 0);
        const catchupNeeded = Math.max(0, targetGPProfit - currentGPDist);
        allocated = Math.min(remaining, catchupNeeded);
        lpShare = allocated * (1 - catchupPct);
        gpShare = allocated * catchupPct;
        isFilled = allocated >= catchupNeeded;
        formula = `${(catchupPct * 100).toFixed(0)}% catch-up to GP: ${allocated.toLocaleString()}`;
        break;
      }

      case 'carriedinterest':
      case 'carry':
      case 'promote': {
        const carryPct = tier.carryPercentage || 0.20;
        allocated = remaining;
        lpShare = allocated * (1 - carryPct);
        gpShare = allocated * carryPct;
        isFilled = true;
        formula = `${((1 - carryPct) * 100).toFixed(0)}% LP / ${(carryPct * 100).toFixed(0)}% GP split`;
        break;
      }

      default: {
        const lpAlloc = (tier.lpAllocation || 50) / 100;
        const gpAlloc = (tier.gpAllocation || 50) / 100;
        allocated = tier.targetAmount ? Math.min(remaining, tier.targetAmount) : remaining;
        lpShare = allocated * lpAlloc;
        gpShare = allocated * gpAlloc;
        isFilled = !tier.targetAmount || allocated >= tier.targetAmount;
        formula = `Custom: ${(lpAlloc * 100).toFixed(0)}% LP / ${(gpAlloc * 100).toFixed(0)}% GP`;
      }
    }

    tierAllocations.push({
      tierType: tier.type,
      priority: tier.priority,
      amountAllocated: allocated,
      lpShare,
      gpShare,
      isFilled,
      formula,
    });

    remaining -= allocated;

    auditTrail.push({
      step: `Tier ${tier.priority}`,
      tier: tier.type,
      formula,
      result: allocated,
    });
  }

  // Calculate per-participant distributions
  const totalLPCommitment = lpParticipants.reduce((sum, p) => sum + p.commitmentAmount, 0);
  const totalGPCommitment = gpParticipants.reduce((sum, p) => sum + p.commitmentAmount, 0) || 1;

  const participantDistributions = input.participants.map(participant => {
    const isLP = participant.type === 'lp';
    const proRataShare = isLP
      ? participant.commitmentAmount / totalLPCommitment
      : participant.commitmentAmount / totalGPCommitment;

    let grossDistribution = 0;
    let carriedInterestEarned = 0;

    for (const tier of tierAllocations) {
      const pool = isLP ? tier.lpShare : tier.gpShare;
      const amount = pool * proRataShare;
      grossDistribution += amount;

      if (!isLP && (tier.tierType.includes('carry') || tier.tierType.includes('catchup'))) {
        carriedInterestEarned += amount;
      }
    }

    return {
      participantId: participant.id,
      participantName: participant.name,
      participantType: participant.type,
      proRataShare,
      grossDistribution,
      carriedInterestEarned,
      netDistribution: grossDistribution,
    };
  });

  // Clawback tracking for American waterfall
  const clawbackLedger: Array<{
    gpId: string;
    carryReceived: number;
    potentialClawback: number;
  }> = [];

  if (input.model === 'american' && (input.clawbackEnabled ?? true)) {
    for (const dist of participantDistributions) {
      if (dist.participantType === 'gp' && dist.carriedInterestEarned > 0) {
        clawbackLedger.push({
          gpId: dist.participantId,
          carryReceived: dist.carriedInterestEarned,
          potentialClawback: dist.carriedInterestEarned,
        });
      }
    }
  }

  return {
    model: input.model,
    totalDistributable: distributionAmount,
    totalAllocated: distributionAmount - remaining,
    tierAllocations,
    participantDistributions,
    clawbackLedger,
    auditTrail,
    executedAt: new Date().toISOString(),
  };
}

// ============================================
// MAIN HANDLER
// ============================================

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, ...params } = await req.json();
    console.log(`[waterfall-engine] Action: ${action}`);

    switch (action) {
      case 'execute': {
        const { waterfallDefinition, distributionAmount, asOfDate } = params;
        
        if (!waterfallDefinition || !distributionAmount) {
          return new Response(
            JSON.stringify({ error: 'Missing waterfallDefinition or distributionAmount' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const result = executeWaterfall(
          waterfallDefinition,
          distributionAmount,
          asOfDate ? new Date(asOfDate) : new Date()
        );

        console.log(`[waterfall-engine] Executed ${result.tierAllocations.length} tiers, ${result.participantDistributions.length} participants`);

        return new Response(
          JSON.stringify(result),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'calculate_irr': {
        const { cashFlows } = params;
        
        if (!cashFlows || !Array.isArray(cashFlows)) {
          return new Response(
            JSON.stringify({ error: 'Missing or invalid cashFlows array' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const firstDate = new Date(cashFlows[0].date);
        const normalizedFlows = cashFlows.map((cf: { date: string; amount: number }) => ({
          years: (new Date(cf.date).getTime() - firstDate.getTime()) / (DAYS_PER_YEAR * 24 * 60 * 60 * 1000),
          amount: cf.amount,
        }));

        const result = calculateIRR(normalizedFlows);

        return new Response(
          JSON.stringify(result),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'load_from_deal': {
        const { dealId } = params;
        
        if (!dealId) {
          return new Response(
            JSON.stringify({ error: 'Missing dealId' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Load deal data
        const { data: deal, error: dealError } = await supabase
          .from('deals')
          .select('*')
          .eq('id', dealId)
          .single();

        if (dealError) throw dealError;

        // Load waterfall tiers
        const { data: tiers, error: tiersError } = await supabase
          .from('waterfall_tiers')
          .select('*')
          .eq('deal_id', dealId)
          .order('tier_number');

        if (tiersError) throw tiersError;

        // Load recipients as participants
        const { data: recipients, error: recipientsError } = await supabase
          .from('recipients')
          .select('*')
          .eq('deal_id', dealId);

        if (recipientsError) throw recipientsError;

        // Transform to waterfall format
        const waterfallDefinition = {
          model: 'european' as const, // Default, could be stored in deal
          tiers: (tiers || []).map(t => ({
            type: t.tier_type,
            priority: t.tier_number,
            lpAllocation: 100, // Simplified
            gpAllocation: 0,
            targetAmount: Number(t.total_amount),
          })),
          participants: (recipients || []).map(r => ({
            id: r.id,
            name: r.name,
            type: 'lp' as const,
            commitmentAmount: Number(r.shares || 0) * Number(deal.per_share_price || 0),
            contributedCapital: Number(r.shares || 0) * Number(deal.per_share_price || 0),
            distributedCapital: 0,
            ownershipPercentage: Number(r.ownership_percentage || 0),
            cashFlows: [],
          })),
          clawbackEnabled: false,
        };

        return new Response(
          JSON.stringify({ deal, waterfallDefinition }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error) {
    console.error('[waterfall-engine] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
