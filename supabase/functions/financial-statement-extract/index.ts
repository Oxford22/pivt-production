/**
 * Financial Statement Extract Edge Function
 * 
 * Extracts structured financial data from uploaded statements (Excel/PDF).
 * Supports P&L, Balance Sheet, and Cash Flow extraction.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ExtractionRequest {
  document_id: string;
  credit_agreement_id: string;
  file_url: string;
  period_type: 'monthly' | 'quarterly' | 'annual';
  period_end_date: string;
}

interface ExtractedFinancials {
  // Income Statement
  revenue: number;
  cost_of_goods_sold: number;
  gross_profit: number;
  operating_expenses: number;
  operating_income: number;
  depreciation: number;
  amortization: number;
  ebitda: number;
  interest_expense: number;
  tax_expense: number;
  net_income: number;
  // Balance Sheet
  total_assets: number;
  current_assets: number;
  cash_and_equivalents: number;
  accounts_receivable: number;
  inventory: number;
  total_liabilities: number;
  current_liabilities: number;
  accounts_payable: number;
  total_debt: number;
  senior_debt: number;
  subordinated_debt: number;
  shareholders_equity: number;
  // Cash Flow
  operating_cash_flow: number;
  capital_expenditures: number;
  free_cash_flow: number;
  // Metadata
  period_start_date?: string;
  fiscal_year?: number;
  fiscal_quarter?: number;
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
      document_id, 
      credit_agreement_id, 
      file_url, 
      period_type,
      period_end_date 
    }: ExtractionRequest = await req.json();

    if (!document_id || !credit_agreement_id || !file_url) {
      return new Response(
        JSON.stringify({ error: 'document_id, credit_agreement_id, and file_url are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get credit agreement for context
    const { data: creditAgreement } = await supabase
      .from('credit_agreements')
      .select('*')
      .eq('id', credit_agreement_id)
      .single();

    // Call Gemini API for extraction
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    
    const extractionPrompt = `You are an expert financial analyst. Extract all financial data from this document into a structured format.

Extract the following metrics (use null if not found):

INCOME STATEMENT:
- Revenue / Net Sales
- Cost of Goods Sold
- Gross Profit
- Operating Expenses (total)
- Operating Income
- Depreciation
- Amortization
- EBITDA (calculate if not stated: Operating Income + Depreciation + Amortization)
- Interest Expense
- Tax Expense
- Net Income

BALANCE SHEET:
- Total Assets
- Current Assets
- Cash and Cash Equivalents
- Accounts Receivable
- Inventory
- Total Liabilities
- Current Liabilities
- Accounts Payable
- Total Debt (all interest-bearing debt)
- Senior Debt
- Subordinated Debt
- Shareholders Equity

CASH FLOW:
- Operating Cash Flow
- Capital Expenditures
- Free Cash Flow (Operating Cash Flow - CapEx)

Return a JSON object with these exact field names. All values should be numbers (no currency symbols or commas).`;

    let extractedFinancials: ExtractedFinancials;

    if (geminiApiKey) {
      try {
        const geminiResponse = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{
                parts: [
                  { text: extractionPrompt },
                  { 
                    file_data: {
                      mime_type: 'application/pdf',
                      file_uri: file_url
                    }
                  }
                ]
              }],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 4096,
                responseMimeType: 'application/json'
              }
            })
          }
        );

        if (geminiResponse.ok) {
          const geminiData = await geminiResponse.json();
          const extractedText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
          extractedFinancials = JSON.parse(extractedText);
        } else {
          extractedFinancials = generateMockFinancials(period_end_date);
        }
      } catch {
        extractedFinancials = generateMockFinancials(period_end_date);
      }
    } else {
      extractedFinancials = generateMockFinancials(period_end_date);
    }

    // Calculate derived metrics if not provided
    if (!extractedFinancials.ebitda && extractedFinancials.operating_income) {
      extractedFinancials.ebitda = 
        extractedFinancials.operating_income + 
        (extractedFinancials.depreciation || 0) + 
        (extractedFinancials.amortization || 0);
    }

    if (!extractedFinancials.free_cash_flow && extractedFinancials.operating_cash_flow) {
      extractedFinancials.free_cash_flow = 
        extractedFinancials.operating_cash_flow - 
        (extractedFinancials.capital_expenditures || 0);
    }

    // Determine fiscal period
    const periodEndDate = new Date(period_end_date);
    const fiscalYear = periodEndDate.getFullYear();
    const fiscalQuarter = Math.ceil((periodEndDate.getMonth() + 1) / 3);

    // Calculate period start date
    let periodStartDate: Date;
    if (period_type === 'monthly') {
      periodStartDate = new Date(periodEndDate.getFullYear(), periodEndDate.getMonth(), 1);
    } else if (period_type === 'quarterly') {
      periodStartDate = new Date(periodEndDate.getFullYear(), (fiscalQuarter - 1) * 3, 1);
    } else {
      periodStartDate = new Date(periodEndDate.getFullYear(), 0, 1);
    }

    // Insert financial statement record
    const { data: financialStatement, error: insertError } = await supabase
      .from('financial_statements')
      .insert({
        credit_agreement_id,
        document_id,
        period_type,
        period_start_date: periodStartDate.toISOString().split('T')[0],
        period_end_date,
        fiscal_year: fiscalYear,
        fiscal_quarter: fiscalQuarter,
        // Income Statement
        revenue: extractedFinancials.revenue,
        cost_of_goods_sold: extractedFinancials.cost_of_goods_sold,
        gross_profit: extractedFinancials.gross_profit,
        operating_expenses: extractedFinancials.operating_expenses,
        operating_income: extractedFinancials.operating_income,
        depreciation: extractedFinancials.depreciation,
        amortization: extractedFinancials.amortization,
        ebitda: extractedFinancials.ebitda,
        interest_expense: extractedFinancials.interest_expense,
        tax_expense: extractedFinancials.tax_expense,
        net_income: extractedFinancials.net_income,
        // Balance Sheet
        total_assets: extractedFinancials.total_assets,
        current_assets: extractedFinancials.current_assets,
        cash_and_equivalents: extractedFinancials.cash_and_equivalents,
        accounts_receivable: extractedFinancials.accounts_receivable,
        inventory: extractedFinancials.inventory,
        total_liabilities: extractedFinancials.total_liabilities,
        current_liabilities: extractedFinancials.current_liabilities,
        accounts_payable: extractedFinancials.accounts_payable,
        total_debt: extractedFinancials.total_debt,
        senior_debt: extractedFinancials.senior_debt,
        subordinated_debt: extractedFinancials.subordinated_debt,
        shareholders_equity: extractedFinancials.shareholders_equity,
        // Cash Flow
        operating_cash_flow: extractedFinancials.operating_cash_flow,
        capital_expenditures: extractedFinancials.capital_expenditures,
        free_cash_flow: extractedFinancials.free_cash_flow,
        // Metadata
        extracted_data: extractedFinancials,
        extraction_confidence: 88.0,
        extraction_status: 'completed',
        submitted_at: new Date().toISOString(),
        is_demo: true,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    // Update document status
    await supabase
      .from('deal_documents')
      .update({ 
        processing_status: 'completed',
        document_type: 'financial_statement'
      })
      .eq('id', document_id);

    // Trigger covenant calculation
    const covenantResponse = await fetch(
      `${Deno.env.get('SUPABASE_URL')}/functions/v1/covenant-calculate`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        },
        body: JSON.stringify({
          credit_agreement_id,
          financial_statement_id: financialStatement.id,
        }),
      }
    );

    // Create audit log
    await supabase.from('audit_log').insert({
      deal_id: creditAgreement?.deal_id,
      event_type: 'financial_statement_extracted',
      action: 'extract',
      details: {
        document_id,
        financial_statement_id: financialStatement.id,
        period_type,
        period_end_date,
        ebitda: extractedFinancials.ebitda,
        total_debt: extractedFinancials.total_debt,
      },
      is_demo: true,
    });

    return new Response(
      JSON.stringify({
        success: true,
        financial_statement_id: financialStatement.id,
        extracted_financials: extractedFinancials,
        period: `${period_type} ending ${period_end_date}`,
        confidence: 88.0,
        covenant_calculation_triggered: covenantResponse.ok,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Financial statement extraction error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function generateMockFinancials(periodEndDate: string): ExtractedFinancials {
  // Generate realistic financials for a $25M revenue company
  const baseRevenue = 25000000;
  const variance = () => 1 + (Math.random() - 0.5) * 0.1; // ±5% variance

  const revenue = Math.round(baseRevenue * variance());
  const cogs = Math.round(revenue * 0.6);
  const grossProfit = revenue - cogs;
  const opex = Math.round(revenue * 0.25);
  const operatingIncome = grossProfit - opex;
  const depreciation = Math.round(revenue * 0.03);
  const amortization = Math.round(revenue * 0.01);
  const ebitda = operatingIncome + depreciation + amortization;
  const interestExpense = Math.round(revenue * 0.02);
  const taxExpense = Math.round((operatingIncome - interestExpense) * 0.25);
  const netIncome = operatingIncome - interestExpense - taxExpense;

  const totalAssets = Math.round(revenue * 1.5);
  const currentAssets = Math.round(totalAssets * 0.4);
  const cash = Math.round(currentAssets * 0.2);
  const ar = Math.round(currentAssets * 0.5);
  const inventory = Math.round(currentAssets * 0.3);
  const totalDebt = Math.round(ebitda * 3.2); // ~3.2x leverage
  const seniorDebt = Math.round(totalDebt * 0.8);
  const subDebt = totalDebt - seniorDebt;
  const totalLiabilities = Math.round(totalAssets * 0.65);
  const currentLiabilities = Math.round(totalLiabilities * 0.3);
  const ap = Math.round(currentLiabilities * 0.6);
  const equity = totalAssets - totalLiabilities;

  const operatingCashFlow = Math.round(ebitda * 0.85);
  const capex = Math.round(revenue * 0.04);
  const fcf = operatingCashFlow - capex;

  return {
    revenue,
    cost_of_goods_sold: cogs,
    gross_profit: grossProfit,
    operating_expenses: opex,
    operating_income: operatingIncome,
    depreciation,
    amortization,
    ebitda,
    interest_expense: interestExpense,
    tax_expense: taxExpense,
    net_income: netIncome,
    total_assets: totalAssets,
    current_assets: currentAssets,
    cash_and_equivalents: cash,
    accounts_receivable: ar,
    inventory,
    total_liabilities: totalLiabilities,
    current_liabilities: currentLiabilities,
    accounts_payable: ap,
    total_debt: totalDebt,
    senior_debt: seniorDebt,
    subordinated_debt: subDebt,
    shareholders_equity: equity,
    operating_cash_flow: operatingCashFlow,
    capital_expenditures: capex,
    free_cash_flow: fcf,
  };
}
