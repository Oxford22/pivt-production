import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PerformanceMetrics {
  irr: number;
  moic: number;
  dpi: number;
  tvpi: number;
  invested: number;
  realized: number;
  unrealized: number;
}

// Newton-Raphson IRR calculation
function calculateIRR(cashFlows: { date: Date; amount: number }[], guess: number = 0.1): number {
  const maxIterations = 100;
  const tolerance = 0.0001;
  
  if (cashFlows.length < 2) return 0;
  
  const sortedFlows = [...cashFlows].sort((a, b) => a.date.getTime() - b.date.getTime());
  const baseDate = sortedFlows[0].date;
  
  const npv = (rate: number): number => {
    return sortedFlows.reduce((sum, cf) => {
      const years = (cf.date.getTime() - baseDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      return sum + cf.amount / Math.pow(1 + rate, years);
    }, 0);
  };
  
  const npvDerivative = (rate: number): number => {
    return sortedFlows.reduce((sum, cf) => {
      const years = (cf.date.getTime() - baseDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
      return sum - years * cf.amount / Math.pow(1 + rate, years + 1);
    }, 0);
  };
  
  let rate = guess;
  for (let i = 0; i < maxIterations; i++) {
    const npvValue = npv(rate);
    if (Math.abs(npvValue) < tolerance) break;
    
    const derivative = npvDerivative(rate);
    if (Math.abs(derivative) < tolerance) break;
    
    rate = rate - npvValue / derivative;
  }
  
  return Math.round(rate * 10000) / 100; // Return as percentage
}

async function calculateDealPerformance(supabase: any, dealId: string): Promise<PerformanceMetrics> {
  const { data: deal } = await supabase
    .from('deals')
    .select('total_consideration, closing_date, created_at')
    .eq('id', dealId)
    .single();
  
  if (!deal) throw new Error('Deal not found');
  
  // Get all payments for this deal
  const { data: payments } = await supabase
    .from('payments')
    .select('amount, status, created_at')
    .eq('deal_id', dealId);
  
  const invested = deal.total_consideration || 0;
  const realized = (payments || [])
    .filter((p: any) => p.status === 'completed')
    .reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
  
  // Estimate unrealized based on deal status
  const unrealized = invested - realized;
  
  // Build cash flows for IRR
  const cashFlows = [
    { date: new Date(deal.created_at), amount: -invested }
  ];
  
  for (const payment of payments || []) {
    if (payment.status === 'completed') {
      cashFlows.push({ date: new Date(payment.created_at), amount: payment.amount });
    }
  }
  
  // Add current unrealized value
  if (unrealized > 0) {
    cashFlows.push({ date: new Date(), amount: unrealized });
  }
  
  const irr = calculateIRR(cashFlows);
  const moic = invested > 0 ? (realized + unrealized) / invested : 0;
  const dpi = invested > 0 ? realized / invested : 0;
  const tvpi = moic;
  
  return { irr, moic, dpi, tvpi, invested, realized, unrealized };
}

async function calculatePortfolioPerformance(supabase: any, filters?: any): Promise<any> {
  let query = supabase.from('deals').select('id, name, total_consideration, closing_date, status, created_at');
  
  if (filters?.status) {
    query = query.eq('status', filters.status);
  }
  if (filters?.minConsideration) {
    query = query.gte('total_consideration', filters.minConsideration);
  }
  
  const { data: deals } = await query;
  
  const dealPerformances = [];
  let totalInvested = 0;
  let totalRealized = 0;
  let totalUnrealized = 0;
  
  for (const deal of deals || []) {
    try {
      const perf = await calculateDealPerformance(supabase, deal.id);
      dealPerformances.push({
        dealId: deal.id,
        dealName: deal.name,
        closingDate: deal.closing_date,
        ...perf
      });
      
      totalInvested += perf.invested;
      totalRealized += perf.realized;
      totalUnrealized += perf.unrealized;
    } catch (error) {
      console.error(`Error calculating performance for deal ${deal.id}:`, error);
    }
  }
  
  // Calculate portfolio-level metrics
  const portfolioMoic = totalInvested > 0 ? (totalRealized + totalUnrealized) / totalInvested : 0;
  const portfolioDpi = totalInvested > 0 ? totalRealized / totalInvested : 0;
  
  // Determine quartiles
  const sortedByMoic = [...dealPerformances].sort((a, b) => b.moic - a.moic);
  const dealsWithQuartile = sortedByMoic.map((deal, index) => {
    const percentile = (index + 1) / sortedByMoic.length;
    return { ...deal, quartile: percentile <= 0.25 ? 1 : percentile <= 0.5 ? 2 : percentile <= 0.75 ? 3 : 4 };
  });
  
  return {
    portfolio: {
      totalDeals: deals?.length || 0,
      totalInvested,
      totalRealized,
      totalUnrealized,
      moic: Math.round(portfolioMoic * 100) / 100,
      dpi: Math.round(portfolioDpi * 100) / 100,
      tvpi: Math.round(portfolioMoic * 100) / 100
    },
    deals: dealsWithQuartile
  };
}

async function storePerformanceSnapshot(supabase: any, dealId: string): Promise<any> {
  const perf = await calculateDealPerformance(supabase, dealId);
  
  const { data: deal } = await supabase
    .from('deals')
    .select('closing_date, target_company')
    .eq('id', dealId)
    .single();
  
  const vintageYear = deal?.closing_date ? new Date(deal.closing_date).getFullYear() : new Date().getFullYear();
  
  const { data } = await supabase
    .from('lp_performance')
    .insert({
      deal_id: dealId,
      vintage_year: vintageYear,
      invested_capital: perf.invested,
      realized_value: perf.realized,
      unrealized_value: perf.unrealized,
      irr: perf.irr,
      moic: perf.moic,
      dpi: perf.dpi,
      tvpi: perf.tvpi,
      performance_quartile: null // Will be calculated in portfolio context
    })
    .select()
    .single();
  
  return data;
}

async function getPerformanceByVintage(supabase: any): Promise<any> {
  const { data } = await supabase
    .from('lp_performance')
    .select('vintage_year, irr, moic, dpi, invested_capital, realized_value')
    .order('vintage_year', { ascending: false });
  
  // Group by vintage year
  const vintages: Record<number, any[]> = {};
  for (const record of data || []) {
    if (!vintages[record.vintage_year]) {
      vintages[record.vintage_year] = [];
    }
    vintages[record.vintage_year].push(record);
  }
  
  // Calculate averages per vintage
  const result = [];
  for (const [year, records] of Object.entries(vintages)) {
    const avgIrr = records.reduce((sum, r) => sum + (r.irr || 0), 0) / records.length;
    const avgMoic = records.reduce((sum, r) => sum + (r.moic || 0), 0) / records.length;
    const totalInvested = records.reduce((sum, r) => sum + (r.invested_capital || 0), 0);
    const totalRealized = records.reduce((sum, r) => sum + (r.realized_value || 0), 0);
    
    result.push({
      vintage_year: parseInt(year),
      deal_count: records.length,
      avg_irr: Math.round(avgIrr * 100) / 100,
      avg_moic: Math.round(avgMoic * 100) / 100,
      total_invested: totalInvested,
      total_realized: totalRealized
    });
  }
  
  return result.sort((a, b) => b.vintage_year - a.vintage_year);
}

async function getTopPerformers(supabase: any, limit: number = 10): Promise<any[]> {
  const { data } = await supabase
    .from('lp_performance')
    .select(`
      *,
      deals(name, target_company, status)
    `)
    .order('moic', { ascending: false })
    .limit(limit);
  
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

    const { action, deal_id, filters, limit } = await req.json();

    let result;
    switch (action) {
      case 'calculate_deal':
        result = await calculateDealPerformance(supabase, deal_id);
        break;
      case 'calculate_portfolio':
        result = await calculatePortfolioPerformance(supabase, filters);
        break;
      case 'store_snapshot':
        result = await storePerformanceSnapshot(supabase, deal_id);
        break;
      case 'by_vintage':
        result = await getPerformanceByVintage(supabase);
        break;
      case 'top_performers':
        result = await getTopPerformers(supabase, limit);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('LP performance error:', error);
    return new Response(JSON.stringify({ error: error?.message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
