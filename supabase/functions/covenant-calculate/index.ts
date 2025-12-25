/**
 * Covenant Calculate Edge Function
 * 
 * Calculates all covenants for a credit agreement based on financial statements.
 * Triggers alerts for breaches and near-breaches.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CalculationRequest {
  credit_agreement_id: string;
  financial_statement_id: string;
  test_date?: string;
}

interface CovenantResult {
  covenant_id: string;
  covenant_name: string;
  calculated_value: number;
  threshold_value: number;
  pass_fail: 'pass' | 'fail' | 'near_breach';
  cushion_amount: number;
  cushion_percentage: number;
  calculation_details: Record<string, any>;
  trend?: 'improving' | 'declining' | 'stable';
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
      credit_agreement_id, 
      financial_statement_id,
      test_date 
    }: CalculationRequest = await req.json();

    if (!credit_agreement_id || !financial_statement_id) {
      return new Response(
        JSON.stringify({ error: 'credit_agreement_id and financial_statement_id are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get credit agreement
    const { data: creditAgreement } = await supabase
      .from('credit_agreements')
      .select('*')
      .eq('id', credit_agreement_id)
      .single();

    if (!creditAgreement) {
      return new Response(
        JSON.stringify({ error: 'Credit agreement not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get covenants
    const { data: covenants } = await supabase
      .from('credit_covenants')
      .select('*')
      .eq('credit_agreement_id', credit_agreement_id)
      .eq('is_active', true);

    if (!covenants || covenants.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No active covenants found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get financial statement
    const { data: financialStatement } = await supabase
      .from('financial_statements')
      .select('*')
      .eq('id', financial_statement_id)
      .single();

    if (!financialStatement) {
      return new Response(
        JSON.stringify({ error: 'Financial statement not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get prior period for trend analysis
    const { data: priorStatements } = await supabase
      .from('financial_statements')
      .select('*')
      .eq('credit_agreement_id', credit_agreement_id)
      .lt('period_end_date', financialStatement.period_end_date)
      .order('period_end_date', { ascending: false })
      .limit(4);

    // Calculate TTM (trailing twelve months) if we have enough data
    const ttmFinancials = calculateTTM(financialStatement, priorStatements || []);

    // Calculate each covenant
    const results: CovenantResult[] = [];
    const alerts: any[] = [];

    for (const covenant of covenants) {
      const result = calculateCovenant(covenant, ttmFinancials, financialStatement);
      results.push(result);

      // Insert covenant test record
      const { data: covenantTest } = await supabase
        .from('covenant_tests')
        .insert({
          credit_agreement_id,
          covenant_id: covenant.id,
          financial_statement_id,
          test_date: test_date || financialStatement.period_end_date,
          test_period: `${financialStatement.period_type} ending ${financialStatement.period_end_date}`,
          calculated_value: result.calculated_value,
          threshold_value: result.threshold_value,
          cushion_amount: result.cushion_amount,
          cushion_percentage: result.cushion_percentage,
          pass_fail: result.pass_fail,
          calculation_details: result.calculation_details,
          calculation_formula: result.calculation_details.formula,
          inputs_used: result.calculation_details.inputs,
          trend: result.trend,
          is_demo: true,
        })
        .select()
        .single();

      // Create alerts for breaches and near-breaches
      if (result.pass_fail === 'fail') {
        alerts.push({
          credit_agreement_id,
          alert_type: 'covenant_breach',
          severity: 'critical',
          title: `Covenant Breach: ${covenant.covenant_name}`,
          description: `${covenant.covenant_name} is ${result.calculated_value.toFixed(2)} vs threshold of ${result.threshold_value.toFixed(2)}. Breach amount: ${Math.abs(result.cushion_amount).toFixed(2)}`,
          related_entity_type: 'covenant_test',
          related_entity_id: covenantTest?.id,
          is_demo: true,
        });
      } else if (result.pass_fail === 'near_breach') {
        alerts.push({
          credit_agreement_id,
          alert_type: 'near_breach',
          severity: 'high',
          title: `Near Breach Warning: ${covenant.covenant_name}`,
          description: `${covenant.covenant_name} is at ${result.cushion_percentage.toFixed(1)}% of threshold. Current: ${result.calculated_value.toFixed(2)}, Threshold: ${result.threshold_value.toFixed(2)}`,
          related_entity_type: 'covenant_test',
          related_entity_id: covenantTest?.id,
          is_demo: true,
        });
      }
    }

    // Insert alerts
    if (alerts.length > 0) {
      await supabase.from('credit_alerts').insert(alerts);

      // Broadcast real-time notification
      await supabase.channel('credit-alerts').send({
        type: 'broadcast',
        event: 'covenant_alert',
        payload: {
          credit_agreement_id,
          alerts: alerts.map(a => ({
            type: a.alert_type,
            severity: a.severity,
            title: a.title,
          })),
        },
      });
    }

    // Calculate summary metrics
    const summary = {
      total_covenants: results.length,
      passing: results.filter(r => r.pass_fail === 'pass').length,
      near_breach: results.filter(r => r.pass_fail === 'near_breach').length,
      breached: results.filter(r => r.pass_fail === 'fail').length,
      overall_status: results.some(r => r.pass_fail === 'fail') 
        ? 'breach' 
        : results.some(r => r.pass_fail === 'near_breach')
          ? 'warning'
          : 'compliant',
    };

    // Create audit log
    await supabase.from('audit_log').insert({
      deal_id: creditAgreement.deal_id,
      event_type: 'covenants_calculated',
      action: 'calculate',
      details: {
        credit_agreement_id,
        financial_statement_id,
        test_date: test_date || financialStatement.period_end_date,
        summary,
        results: results.map(r => ({
          name: r.covenant_name,
          value: r.calculated_value,
          threshold: r.threshold_value,
          status: r.pass_fail,
        })),
      },
      is_demo: true,
    });

    return new Response(
      JSON.stringify({
        success: true,
        summary,
        results,
        alerts_created: alerts.length,
        test_period: `${financialStatement.period_type} ending ${financialStatement.period_end_date}`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Covenant calculation error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function calculateTTM(current: any, priorPeriods: any[]): any {
  // If quarterly, sum last 4 quarters for income statement items
  if (current.period_type === 'quarterly' && priorPeriods.length >= 3) {
    const quarters = [current, ...priorPeriods.slice(0, 3)];
    return {
      // Sum income statement items
      revenue: quarters.reduce((sum, q) => sum + (q.revenue || 0), 0),
      ebitda: quarters.reduce((sum, q) => sum + (q.ebitda || 0), 0),
      interest_expense: quarters.reduce((sum, q) => sum + (q.interest_expense || 0), 0),
      net_income: quarters.reduce((sum, q) => sum + (q.net_income || 0), 0),
      operating_cash_flow: quarters.reduce((sum, q) => sum + (q.operating_cash_flow || 0), 0),
      capital_expenditures: quarters.reduce((sum, q) => sum + (q.capital_expenditures || 0), 0),
      // Use current period for balance sheet items
      total_debt: current.total_debt,
      total_assets: current.total_assets,
      current_assets: current.current_assets,
      current_liabilities: current.current_liabilities,
      cash_and_equivalents: current.cash_and_equivalents,
      accounts_receivable: current.accounts_receivable,
      inventory: current.inventory,
    };
  }
  
  // For annual or if not enough history, use current period
  // Annualize monthly/quarterly if needed
  let multiplier = 1;
  if (current.period_type === 'monthly') multiplier = 12;
  if (current.period_type === 'quarterly') multiplier = 4;

  return {
    revenue: (current.revenue || 0) * multiplier,
    ebitda: (current.ebitda || 0) * multiplier,
    interest_expense: (current.interest_expense || 0) * multiplier,
    net_income: (current.net_income || 0) * multiplier,
    operating_cash_flow: (current.operating_cash_flow || 0) * multiplier,
    capital_expenditures: (current.capital_expenditures || 0) * multiplier,
    total_debt: current.total_debt,
    total_assets: current.total_assets,
    current_assets: current.current_assets,
    current_liabilities: current.current_liabilities,
    cash_and_equivalents: current.cash_and_equivalents,
    accounts_receivable: current.accounts_receivable,
    inventory: current.inventory,
  };
}

function calculateCovenant(covenant: any, ttm: any, current: any): CovenantResult {
  let calculatedValue = 0;
  let formula = '';
  let inputs: Record<string, number> = {};

  const category = covenant.covenant_category?.toLowerCase();
  const name = covenant.covenant_name?.toLowerCase();

  // Calculate based on covenant category/type
  if (category === 'leverage' || name.includes('leverage')) {
    // Leverage Ratio = Total Debt / EBITDA
    calculatedValue = ttm.total_debt / ttm.ebitda;
    formula = 'Total Debt / TTM EBITDA';
    inputs = {
      total_debt: ttm.total_debt,
      ttm_ebitda: ttm.ebitda,
    };
  } else if (category === 'coverage' || name.includes('coverage') || name.includes('interest')) {
    // Interest Coverage = EBITDA / Interest Expense
    calculatedValue = ttm.ebitda / ttm.interest_expense;
    formula = 'TTM EBITDA / TTM Interest Expense';
    inputs = {
      ttm_ebitda: ttm.ebitda,
      ttm_interest_expense: ttm.interest_expense,
    };
  } else if (category === 'ebitda' || name.includes('ebitda') || name.includes('minimum')) {
    // Minimum EBITDA
    calculatedValue = ttm.ebitda;
    formula = 'TTM EBITDA';
    inputs = {
      ttm_ebitda: ttm.ebitda,
    };
  } else if (category === 'capex' || name.includes('capex') || name.includes('capital expenditure')) {
    // Capital Expenditures
    calculatedValue = ttm.capital_expenditures;
    formula = 'TTM Capital Expenditures';
    inputs = {
      ttm_capex: ttm.capital_expenditures,
    };
  } else if (category === 'liquidity' || name.includes('liquidity') || name.includes('cash')) {
    // Minimum Liquidity = Cash + Available Credit
    // For simplicity, just use cash
    calculatedValue = current.cash_and_equivalents || 0;
    formula = 'Cash and Cash Equivalents';
    inputs = {
      cash: current.cash_and_equivalents,
    };
  } else if (name.includes('current ratio')) {
    // Current Ratio = Current Assets / Current Liabilities
    calculatedValue = ttm.current_assets / ttm.current_liabilities;
    formula = 'Current Assets / Current Liabilities';
    inputs = {
      current_assets: ttm.current_assets,
      current_liabilities: ttm.current_liabilities,
    };
  } else if (name.includes('fixed charge')) {
    // Fixed Charge Coverage = (EBITDA - CapEx) / (Interest + Principal)
    const fixedCharges = ttm.interest_expense + (ttm.total_debt * 0.1); // Assume 10% principal
    calculatedValue = (ttm.ebitda - ttm.capital_expenditures) / fixedCharges;
    formula = '(EBITDA - CapEx) / Fixed Charges';
    inputs = {
      ebitda: ttm.ebitda,
      capex: ttm.capital_expenditures,
      fixed_charges: fixedCharges,
    };
  } else {
    // Default to leverage if unknown
    calculatedValue = ttm.total_debt / ttm.ebitda;
    formula = 'Total Debt / TTM EBITDA (default)';
    inputs = {
      total_debt: ttm.total_debt,
      ttm_ebitda: ttm.ebitda,
    };
  }

  // Handle edge cases
  if (!isFinite(calculatedValue) || isNaN(calculatedValue)) {
    calculatedValue = 0;
  }

  const thresholdValue = covenant.threshold_value || 0;
  const operator = covenant.threshold_operator || 'less_than_or_equal';

  // Determine pass/fail
  let passFail: 'pass' | 'fail' | 'near_breach' = 'pass';
  let cushionAmount = 0;
  let cushionPercentage = 0;

  if (operator === 'less_than' || operator === 'less_than_or_equal') {
    // Lower is better (e.g., leverage)
    cushionAmount = thresholdValue - calculatedValue;
    cushionPercentage = thresholdValue > 0 ? (cushionAmount / thresholdValue) * 100 : 0;
    
    if (calculatedValue > thresholdValue) {
      passFail = 'fail';
    } else if (cushionPercentage < 15) {
      passFail = 'near_breach';
    }
  } else {
    // Higher is better (e.g., coverage, minimum EBITDA)
    cushionAmount = calculatedValue - thresholdValue;
    cushionPercentage = thresholdValue > 0 ? (cushionAmount / thresholdValue) * 100 : 0;
    
    if (calculatedValue < thresholdValue) {
      passFail = 'fail';
    } else if (cushionPercentage < 15) {
      passFail = 'near_breach';
    }
  }

  return {
    covenant_id: covenant.id,
    covenant_name: covenant.covenant_name,
    calculated_value: calculatedValue,
    threshold_value: thresholdValue,
    pass_fail: passFail,
    cushion_amount: cushionAmount,
    cushion_percentage: Math.abs(cushionPercentage),
    calculation_details: {
      formula,
      inputs,
      operator,
      period: 'TTM',
    },
    trend: 'stable', // Would need historical data to calculate
  };
}
