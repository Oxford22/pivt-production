/**
 * Cash Forecast Edge Function
 * 
 * Generates cash flow forecasts based on pending capital calls,
 * scheduled distributions, and expected deal activity.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ForecastRequest {
  fund_id?: string;
  start_date?: string;
  end_date?: string;
  include_pending?: boolean;
}

interface CashFlowItem {
  date: string;
  type: 'inflow' | 'outflow';
  category: string;
  description: string;
  amount: number;
  status: 'confirmed' | 'expected' | 'projected';
  source_type?: string;
  source_id?: string;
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
      start_date = new Date().toISOString().split('T')[0],
      end_date = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      include_pending = true,
    }: ForecastRequest = await req.json();

    const cashFlows: CashFlowItem[] = [];

    // Get current cash position
    const { data: accounts } = await supabase
      .from('bank_accounts')
      .select('*')
      .eq(fund_id ? 'fund_id' : 'id', fund_id || 'any');

    const currentBalance = accounts?.reduce((sum, acc) => sum + (acc.current_balance || 0), 0) || 0;

    // Get pending capital calls (inflows)
    const { data: capitalCalls } = await supabase
      .from('capital_calls')
      .select('*, capital_call_items(*)')
      .in('status', ['approved', 'partially_received'])
      .gte('due_date', start_date)
      .lte('due_date', end_date);

    for (const call of capitalCalls || []) {
      const outstanding = call.total_outstanding || (call.total_amount - (call.total_received || 0));
      if (outstanding > 0) {
        cashFlows.push({
          date: call.due_date,
          type: 'inflow',
          category: 'Capital Call',
          description: `Capital Call #${call.call_number} - ${call.purpose}`,
          amount: outstanding,
          status: 'expected',
          source_type: 'capital_call',
          source_id: call.id,
        });
      }
    }

    // Get pending distributions (outflows)
    const { data: distributions } = await supabase
      .from('distributions')
      .select('*')
      .in('status', ['approved', 'processing'])
      .gte('distribution_date', start_date)
      .lte('distribution_date', end_date);

    for (const dist of distributions || []) {
      cashFlows.push({
        date: dist.distribution_date,
        type: 'outflow',
        category: 'Distribution',
        description: `Distribution #${dist.distribution_number}`,
        amount: dist.total_amount,
        status: dist.status === 'processing' ? 'confirmed' : 'expected',
        source_type: 'distribution',
        source_id: dist.id,
      });
    }

    // Get pending credit draws (outflows for lenders)
    const { data: creditDraws } = await supabase
      .from('credit_draws')
      .select('*, credit_agreements(*)')
      .eq('status', 'approved')
      .gte('request_date', start_date)
      .lte('request_date', end_date);

    for (const draw of creditDraws || []) {
      cashFlows.push({
        date: draw.funded_date || draw.request_date,
        type: 'outflow',
        category: 'Credit Draw',
        description: `Draw #${draw.draw_number} - ${draw.credit_agreements?.borrower_name || 'Borrower'}`,
        amount: draw.approved_amount,
        status: 'expected',
        source_type: 'credit_draw',
        source_id: draw.id,
      });
    }

    // Get scheduled interest payments (inflows for lenders)
    const { data: creditAgreements } = await supabase
      .from('credit_agreements')
      .select('*')
      .eq('status', 'active');

    for (const agreement of creditAgreements || []) {
      // Project monthly interest payments
      const monthlyInterest = (agreement.current_outstanding || 0) * (agreement.interest_rate || 0.08) / 12;
      if (monthlyInterest > 0) {
        // Add next 3 months of interest
        for (let i = 1; i <= 3; i++) {
          const paymentDate = new Date();
          paymentDate.setMonth(paymentDate.getMonth() + i);
          paymentDate.setDate(1); // First of month
          
          if (paymentDate.toISOString().split('T')[0] <= end_date) {
            cashFlows.push({
              date: paymentDate.toISOString().split('T')[0],
              type: 'inflow',
              category: 'Interest Payment',
              description: `Interest - ${agreement.borrower_name || 'Borrower'}`,
              amount: monthlyInterest,
              status: 'projected',
              source_type: 'credit_agreement',
              source_id: agreement.id,
            });
          }
        }
      }
    }

    // Get management fee projections (outflows)
    const { data: funds } = await supabase
      .from('funds')
      .select('*')
      .eq('status', 'active');

    for (const fund of funds || []) {
      const quarterlyFee = (fund.total_commitments || 0) * (fund.management_fee_rate || 0.02) / 4;
      if (quarterlyFee > 0) {
        // Next quarter end
        const nextQuarter = new Date();
        nextQuarter.setMonth(Math.ceil((nextQuarter.getMonth() + 1) / 3) * 3);
        nextQuarter.setDate(0);
        
        if (nextQuarter.toISOString().split('T')[0] <= end_date) {
          cashFlows.push({
            date: nextQuarter.toISOString().split('T')[0],
            type: 'outflow',
            category: 'Management Fee',
            description: `Q${Math.ceil((nextQuarter.getMonth() + 1) / 3)} Management Fee - ${fund.name}`,
            amount: quarterlyFee,
            status: 'projected',
            source_type: 'fund',
            source_id: fund.id,
          });
        }
      }
    }

    // Sort by date
    cashFlows.sort((a, b) => a.date.localeCompare(b.date));

    // Calculate running balance
    let runningBalance = currentBalance;
    const forecastWithBalance = cashFlows.map(cf => {
      runningBalance += cf.type === 'inflow' ? cf.amount : -cf.amount;
      return {
        ...cf,
        running_balance: runningBalance,
      };
    });

    // Calculate summary
    const totalInflows = cashFlows
      .filter(cf => cf.type === 'inflow')
      .reduce((sum, cf) => sum + cf.amount, 0);
    
    const totalOutflows = cashFlows
      .filter(cf => cf.type === 'outflow')
      .reduce((sum, cf) => sum + cf.amount, 0);

    const netCashFlow = totalInflows - totalOutflows;
    const endingBalance = currentBalance + netCashFlow;

    // Find minimum balance point
    let minBalance = currentBalance;
    let minBalanceDate = start_date;
    runningBalance = currentBalance;
    
    for (const cf of cashFlows) {
      runningBalance += cf.type === 'inflow' ? cf.amount : -cf.amount;
      if (runningBalance < minBalance) {
        minBalance = runningBalance;
        minBalanceDate = cf.date;
      }
    }

    // Create alerts for low balance
    const alerts = [];
    if (minBalance < 0) {
      alerts.push({
        severity: 'critical',
        message: `Projected negative balance of $${Math.abs(minBalance).toLocaleString()} on ${minBalanceDate}`,
        recommendation: 'Consider accelerating capital calls or delaying distributions',
      });
    } else if (minBalance < currentBalance * 0.1) {
      alerts.push({
        severity: 'warning',
        message: `Projected low balance of $${minBalance.toLocaleString()} on ${minBalanceDate}`,
        recommendation: 'Monitor cash position closely',
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        forecast_period: {
          start_date,
          end_date,
        },
        current_position: {
          balance: currentBalance,
          as_of: new Date().toISOString(),
        },
        summary: {
          total_inflows: totalInflows,
          total_outflows: totalOutflows,
          net_cash_flow: netCashFlow,
          ending_balance: endingBalance,
          minimum_balance: minBalance,
          minimum_balance_date: minBalanceDate,
        },
        by_category: {
          inflows: groupByCategory(cashFlows.filter(cf => cf.type === 'inflow')),
          outflows: groupByCategory(cashFlows.filter(cf => cf.type === 'outflow')),
        },
        cash_flows: forecastWithBalance,
        alerts,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Cash forecast error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function groupByCategory(items: CashFlowItem[]): Record<string, number> {
  return items.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + item.amount;
    return acc;
  }, {} as Record<string, number>);
}
