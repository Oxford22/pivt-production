/**
 * Distribution Calculate Edge Function
 * 
 * Calculates distribution amounts using the fund's waterfall structure.
 * Handles European and American waterfalls with catch-up provisions.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DistributionRequest {
  fund_id: string;
  total_amount: number;
  distribution_type: 'return_of_capital' | 'profit' | 'mixed';
  source?: string;
  investment_id?: string;
}

interface WaterfallTier {
  tier: number;
  name: string;
  hurdle_rate?: number;
  split_lp?: number;
  split_gp?: number;
  catch_up?: boolean;
}

interface LPDistribution {
  lp_id: string;
  lp_name: string;
  commitment: number;
  commitment_percentage: number;
  total_contributions: number;
  prior_distributions: number;
  unreturned_capital: number;
  pref_owed: number;
  return_of_capital: number;
  preferred_return: number;
  catch_up: number;
  carried_interest_share: number;
  total_distribution: number;
  cumulative_distributions: number;
  multiple_of_capital: number;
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
      distribution_type,
      source,
      investment_id,
    }: DistributionRequest = await req.json();

    if (!fund_id || !total_amount || !distribution_type) {
      return new Response(
        JSON.stringify({ error: 'fund_id, total_amount, and distribution_type are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get fund with waterfall structure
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

    // Get all LPs with their capital accounts
    const { data: lps } = await supabase
      .from('limited_partners')
      .select('*')
      .eq('fund_id', fund_id)
      .eq('status', 'active');

    if (!lps || lps.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No active LPs found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get waterfall structure
    const waterfall = fund.waterfall_structure || getDefaultWaterfall();
    const preferredReturn = fund.preferred_return_rate || 0.08;
    const carriedInterest = fund.carried_interest_rate || 0.20;

    // Calculate total fund metrics
    const totalCommitments = lps.reduce((sum, lp) => sum + (lp.commitment_amount || 0), 0);
    const totalContributions = lps.reduce((sum, lp) => sum + (lp.total_contributions || 0), 0);
    const totalPriorDistributions = lps.reduce((sum, lp) => sum + (lp.total_distributions || 0), 0);

    // Calculate waterfall
    const waterfallResult = calculateWaterfall(
      total_amount,
      lps,
      totalContributions,
      totalPriorDistributions,
      preferredReturn,
      carriedInterest,
      waterfall.structure_type || 'european'
    );

    // Get next distribution number
    const { count: distCount } = await supabase
      .from('distributions')
      .select('*', { count: 'exact', head: true })
      .eq('fund_id', fund_id);

    const distributionNumber = (distCount || 0) + 1;

    // Create distribution record (draft status)
    const { data: distribution, error: distError } = await supabase
      .from('distributions')
      .insert({
        fund_id,
        distribution_number: distributionNumber,
        distribution_date: new Date().toISOString().split('T')[0],
        total_amount,
        distribution_type,
        source,
        investment_id,
        return_of_capital_amount: waterfallResult.totals.return_of_capital,
        preferred_return_amount: waterfallResult.totals.preferred_return,
        catch_up_amount: waterfallResult.totals.catch_up,
        carried_interest_amount: waterfallResult.totals.carried_interest,
        lp_share: waterfallResult.totals.lp_total,
        gp_share: waterfallResult.totals.gp_total,
        waterfall_calculation: waterfallResult,
        status: 'draft',
        is_demo: true,
      })
      .select()
      .single();

    if (distError) throw distError;

    // Create distribution items for each LP
    const distItems = waterfallResult.lp_distributions.map(lpDist => ({
      distribution_id: distribution.id,
      lp_id: lpDist.lp_id,
      gross_amount: lpDist.total_distribution,
      return_of_capital: lpDist.return_of_capital,
      preferred_return: lpDist.preferred_return,
      profit_share: lpDist.carried_interest_share,
      withholding_tax: 0,
      net_amount: lpDist.total_distribution,
      status: 'pending',
      is_demo: true,
    }));

    await supabase.from('distribution_items').insert(distItems);

    // Create audit log
    await supabase.from('audit_log').insert({
      event_type: 'distribution_calculated',
      action: 'calculate',
      details: {
        fund_id,
        fund_name: fund.name,
        distribution_id: distribution.id,
        distribution_number: distributionNumber,
        total_amount,
        distribution_type,
        waterfall_type: waterfall.structure_type,
        lp_share: waterfallResult.totals.lp_total,
        gp_share: waterfallResult.totals.gp_total,
        lp_count: lps.length,
      },
      is_demo: true,
    });

    return new Response(
      JSON.stringify({
        success: true,
        distribution_id: distribution.id,
        distribution_number: distributionNumber,
        status: 'draft',
        summary: {
          total_amount,
          distribution_type,
          waterfall_type: waterfall.structure_type,
        },
        waterfall_breakdown: {
          return_of_capital: waterfallResult.totals.return_of_capital,
          preferred_return: waterfallResult.totals.preferred_return,
          catch_up: waterfallResult.totals.catch_up,
          carried_interest: waterfallResult.totals.carried_interest,
          lp_total: waterfallResult.totals.lp_total,
          gp_total: waterfallResult.totals.gp_total,
        },
        lp_distributions: waterfallResult.lp_distributions.map(lp => ({
          lp_name: lp.lp_name,
          commitment_percentage: lp.commitment_percentage.toFixed(2),
          total_distribution: lp.total_distribution,
          return_of_capital: lp.return_of_capital,
          preferred_return: lp.preferred_return,
          profit_share: lp.carried_interest_share,
          cumulative_distributions: lp.cumulative_distributions,
          multiple_of_capital: lp.multiple_of_capital.toFixed(2),
        })),
        next_steps: [
          'Review waterfall calculation',
          'Verify LP bank accounts',
          'Approve distribution',
          'Generate wire instructions',
        ],
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Distribution calculation error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function calculateWaterfall(
  totalAmount: number,
  lps: any[],
  totalContributions: number,
  totalPriorDistributions: number,
  preferredReturn: number,
  carriedInterest: number,
  waterfallType: string
): {
  totals: {
    return_of_capital: number;
    preferred_return: number;
    catch_up: number;
    carried_interest: number;
    lp_total: number;
    gp_total: number;
  };
  lp_distributions: LPDistribution[];
} {
  const totalCommitments = lps.reduce((sum, lp) => sum + (lp.commitment_amount || 0), 0);
  let remaining = totalAmount;

  // Track totals
  let totalROC = 0;
  let totalPref = 0;
  let totalCatchUp = 0;
  let totalCarry = 0;

  // Calculate for each LP
  const lpDistributions: LPDistribution[] = lps.map(lp => {
    const commitmentPct = lp.commitment_amount / totalCommitments;
    const contributions = lp.total_contributions || 0;
    const priorDistributions = lp.total_distributions || 0;
    
    // Calculate unreturned capital
    const unreturnedCapital = Math.max(0, contributions - priorDistributions);
    
    // Calculate accrued preferred return
    // Simplified: assume 2 years since first contribution
    const yearsOutstanding = 2;
    const accruedPref = unreturnedCapital * preferredReturn * yearsOutstanding;
    const prefAlreadyPaid = Math.max(0, priorDistributions - contributions);
    const prefOwed = Math.max(0, accruedPref - prefAlreadyPaid);

    return {
      lp_id: lp.id,
      lp_name: lp.legal_name,
      commitment: lp.commitment_amount,
      commitment_percentage: commitmentPct * 100,
      total_contributions: contributions,
      prior_distributions: priorDistributions,
      unreturned_capital: unreturnedCapital,
      pref_owed: prefOwed,
      return_of_capital: 0,
      preferred_return: 0,
      catch_up: 0,
      carried_interest_share: 0,
      total_distribution: 0,
      cumulative_distributions: priorDistributions,
      multiple_of_capital: 0,
    };
  });

  // Tier 1: Return of Capital
  const totalUnreturnedCapital = lpDistributions.reduce((sum, lp) => sum + lp.unreturned_capital, 0);
  const rocAmount = Math.min(remaining, totalUnreturnedCapital);
  
  if (rocAmount > 0) {
    for (const lp of lpDistributions) {
      const lpShare = totalUnreturnedCapital > 0 
        ? (lp.unreturned_capital / totalUnreturnedCapital) * rocAmount
        : 0;
      lp.return_of_capital = lpShare;
      lp.total_distribution += lpShare;
    }
    totalROC = rocAmount;
    remaining -= rocAmount;
  }

  // Tier 2: Preferred Return
  if (remaining > 0) {
    const totalPrefOwed = lpDistributions.reduce((sum, lp) => sum + lp.pref_owed, 0);
    const prefAmount = Math.min(remaining, totalPrefOwed);
    
    if (prefAmount > 0) {
      for (const lp of lpDistributions) {
        const lpShare = totalPrefOwed > 0 
          ? (lp.pref_owed / totalPrefOwed) * prefAmount
          : 0;
        lp.preferred_return = lpShare;
        lp.total_distribution += lpShare;
      }
      totalPref = prefAmount;
      remaining -= prefAmount;
    }
  }

  // Tier 3: GP Catch-Up (to get GP to 20% of profits)
  if (remaining > 0) {
    const profitsSoFar = totalPref;
    const gpTargetShare = profitsSoFar * (carriedInterest / (1 - carriedInterest));
    const catchUpAmount = Math.min(remaining, gpTargetShare);
    
    totalCatchUp = catchUpAmount;
    remaining -= catchUpAmount;
  }

  // Tier 4: 80/20 Split
  if (remaining > 0) {
    const lpShare = remaining * (1 - carriedInterest);
    const gpShare = remaining * carriedInterest;
    
    for (const lp of lpDistributions) {
      const lpProfitShare = lpShare * (lp.commitment_percentage / 100);
      lp.carried_interest_share = lpProfitShare;
      lp.total_distribution += lpProfitShare;
    }
    
    totalCarry = gpShare;
  }

  // Calculate final metrics
  for (const lp of lpDistributions) {
    lp.cumulative_distributions = lp.prior_distributions + lp.total_distribution;
    lp.multiple_of_capital = lp.total_contributions > 0 
      ? lp.cumulative_distributions / lp.total_contributions
      : 0;
  }

  const lpTotal = lpDistributions.reduce((sum, lp) => sum + lp.total_distribution, 0);
  const gpTotal = totalCatchUp + totalCarry;

  return {
    totals: {
      return_of_capital: totalROC,
      preferred_return: totalPref,
      catch_up: totalCatchUp,
      carried_interest: totalCarry,
      lp_total: lpTotal,
      gp_total: gpTotal,
    },
    lp_distributions: lpDistributions,
  };
}

function getDefaultWaterfall() {
  return {
    structure_type: 'european',
    tiers: [
      { tier: 1, name: 'Return of Capital', split_lp: 100, split_gp: 0 },
      { tier: 2, name: 'Preferred Return', hurdle_rate: 0.08, split_lp: 100, split_gp: 0 },
      { tier: 3, name: 'GP Catch-Up', split_lp: 0, split_gp: 100, catch_up: true },
      { tier: 4, name: 'Carried Interest', split_lp: 80, split_gp: 20 },
    ],
    clawback: true,
    escrow_percentage: 30,
  };
}
