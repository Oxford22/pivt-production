-- =====================================================
-- PIVT Financial Metrics Infrastructure
-- Migration 1: Metric Definitions (PE Taxonomy)
-- =====================================================

-- Metric definitions table - the taxonomy of all financial metrics
CREATE TABLE IF NOT EXISTS metric_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_type TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  description TEXT,
  unit TEXT NOT NULL DEFAULT 'number', -- 'currency', 'percentage', 'multiple', 'number', 'ratio'
  format_pattern TEXT, -- e.g., '$#,##0', '0.0%', '0.0x'
  
  -- PE thresholds for scoring
  elite_min DECIMAL,
  elite_max DECIMAL,
  strong_min DECIMAL,
  strong_max DECIMAL,
  acceptable_min DECIMAL,
  acceptable_max DECIMAL,
  weak_min DECIMAL,
  weak_max DECIMAL,
  danger_threshold DECIMAL,
  higher_is_better BOOLEAN DEFAULT true,
  
  -- Metadata
  is_core_metric BOOLEAN DEFAULT false, -- PE critical metrics
  sort_order INTEGER DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for fast lookups
CREATE INDEX idx_metric_definitions_type ON metric_definitions(metric_type);
CREATE INDEX idx_metric_definitions_category ON metric_definitions(category);

-- =====================================================
-- Seed PE Metric Taxonomy
-- =====================================================

INSERT INTO metric_definitions (metric_type, display_name, category, subcategory, description, unit, format_pattern, elite_min, strong_min, acceptable_min, weak_min, danger_threshold, higher_is_better, is_core_metric, sort_order) VALUES

-- GROWTH METRICS (Critical)
('revenue', 'Revenue', 'income_statement', 'revenue', 'Total revenue/sales', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, true, 1),
('revenue_growth_yoy', 'Revenue Growth YoY', 'growth', 'revenue', 'Year-over-year revenue growth', 'percentage', '0.0%', 0.20, 0.10, 0.05, 0.00, -0.05, true, true, 2),
('ebitda', 'EBITDA', 'income_statement', 'profitability', 'Earnings before interest, taxes, depreciation, amortization', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, true, 3),
('ebitda_growth_yoy', 'EBITDA Growth YoY', 'growth', 'profitability', 'Year-over-year EBITDA growth', 'percentage', '0.0%', 0.25, 0.15, 0.10, 0.05, 0.00, true, true, 4),

-- LEVERAGE & DEBT METRICS (Critical)
('total_debt', 'Total Debt', 'balance_sheet', 'liabilities', 'Total debt obligations', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, false, true, 10),
('net_debt', 'Net Debt', 'balance_sheet', 'liabilities', 'Total debt minus cash', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, false, true, 11),
('debt_to_ebitda', 'Total Debt/EBITDA', 'leverage', 'debt', 'Leverage ratio', 'multiple', '0.0x', NULL, 2.5, 3.5, 4.5, 5.0, false, true, 12),
('net_debt_to_ebitda', 'Net Debt/EBITDA', 'leverage', 'debt', 'Net leverage ratio', 'multiple', '0.0x', NULL, 2.0, 3.0, 4.0, 4.5, false, true, 13),
('interest_coverage', 'Interest Coverage', 'leverage', 'coverage', 'EBITDA / Interest Expense', 'multiple', '0.0x', 6.0, 4.0, 2.5, 2.0, 1.5, true, true, 14),
('cash_interest_to_ebitda', 'Cash Interest/EBITDA', 'leverage', 'coverage', 'Cash interest as % of EBITDA', 'percentage', '0.0%', NULL, 0.15, 0.20, 0.25, 0.30, false, true, 15),

-- REVENUE QUALITY (Huge Multiple Driver)
('arr', 'ARR', 'revenue_quality', 'recurring', 'Annual Recurring Revenue', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, true, 20),
('arr_growth', 'ARR Growth', 'revenue_quality', 'recurring', 'ARR growth rate', 'percentage', '0.0%', 0.30, 0.15, 0.10, 0.05, 0.00, true, true, 21),
('recurring_revenue_pct', 'Recurring Revenue %', 'revenue_quality', 'recurring', 'Recurring revenue as % of total', 'percentage', '0.0%', 0.70, 0.50, 0.30, 0.15, 0.00, true, true, 22),
('nrr', 'Net Revenue Retention', 'revenue_quality', 'retention', 'Net dollar retention rate', 'percentage', '0.0%', 1.30, 1.10, 1.00, 0.90, 0.80, true, true, 23),
('gross_churn', 'Gross Churn', 'revenue_quality', 'retention', 'Annual gross churn rate', 'percentage', '0.0%', NULL, 0.05, 0.07, 0.10, 0.15, false, true, 24),

-- MARGINS
('gross_margin', 'Gross Margin', 'margins', 'profitability', 'Gross profit / Revenue', 'percentage', '0.0%', 0.70, 0.50, 0.40, 0.30, 0.20, true, true, 30),
('ebitda_margin', 'EBITDA Margin', 'margins', 'profitability', 'EBITDA / Revenue', 'percentage', '0.0%', 0.30, 0.20, 0.15, 0.10, 0.05, true, true, 31),
('net_margin', 'Net Margin', 'margins', 'profitability', 'Net Income / Revenue', 'percentage', '0.0%', 0.20, 0.10, 0.05, 0.00, -0.10, true, false, 32),

-- CASH FLOW
('fcf', 'Free Cash Flow', 'cash_flow', 'operations', 'Operating cash flow minus CapEx', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, true, 40),
('fcf_conversion', 'FCF Conversion', 'cash_flow', 'efficiency', 'FCF / EBITDA', 'percentage', '0.0%', 0.80, 0.60, 0.50, 0.40, 0.30, true, true, 41),
('capex', 'CapEx', 'cash_flow', 'investment', 'Capital expenditures', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, false, false, 42),
('capex_to_revenue', 'CapEx/Revenue', 'cash_flow', 'investment', 'CapEx as % of revenue', 'percentage', '0.0%', NULL, 0.03, 0.05, 0.07, 0.10, false, true, 43),

-- CUSTOMER CONCENTRATION
('top_customer_pct', 'Top Customer %', 'concentration', 'customer', 'Largest customer as % of revenue', 'percentage', '0.0%', NULL, 0.10, 0.20, 0.25, 0.30, false, true, 50),
('top_5_customers_pct', 'Top 5 Customers %', 'concentration', 'customer', 'Top 5 customers as % of revenue', 'percentage', '0.0%', NULL, 0.25, 0.40, 0.50, 0.60, false, true, 51),

-- UNIT ECONOMICS
('ltv', 'LTV', 'unit_economics', 'value', 'Customer lifetime value', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, false, 60),
('cac', 'CAC', 'unit_economics', 'cost', 'Customer acquisition cost', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, false, false, 61),
('ltv_to_cac', 'LTV/CAC', 'unit_economics', 'efficiency', 'LTV to CAC ratio', 'multiple', '0.0x', 5.0, 3.0, 2.0, 1.5, 1.0, true, true, 62),
('cac_payback_months', 'CAC Payback', 'unit_economics', 'efficiency', 'Months to recover CAC', 'number', '0', NULL, 12, 18, 24, 36, false, true, 63),

-- WORKING CAPITAL
('nwc', 'Net Working Capital', 'working_capital', 'liquidity', 'Current assets minus current liabilities', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, false, 70),
('dso', 'DSO', 'working_capital', 'efficiency', 'Days sales outstanding', 'number', '0', NULL, 45, 60, 75, 90, false, true, 71),
('dpo', 'DPO', 'working_capital', 'efficiency', 'Days payable outstanding', 'number', '0', 60, 45, 30, 20, 10, true, false, 72),
('dio', 'DIO', 'working_capital', 'efficiency', 'Days inventory outstanding', 'number', '0', NULL, 30, 45, 60, 90, false, false, 73),
('cash_conversion_cycle', 'Cash Conversion Cycle', 'working_capital', 'efficiency', 'DSO + DIO - DPO', 'number', '0', NULL, 30, 45, 60, 90, false, false, 74),

-- TRANSACTION METRICS
('purchase_price', 'Purchase Price', 'transaction', 'valuation', 'Total transaction value', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, true, 80),
('enterprise_value', 'Enterprise Value', 'transaction', 'valuation', 'Equity value plus net debt', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, true, 81),
('equity_value', 'Equity Value', 'transaction', 'valuation', 'Value to equity holders', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, true, 82),

-- VALUATION MULTIPLES
('ev_to_revenue', 'EV/Revenue', 'multiples', 'valuation', 'Enterprise value to revenue', 'multiple', '0.0x', NULL, NULL, NULL, NULL, NULL, true, false, 90),
('ev_to_ebitda', 'EV/EBITDA', 'multiples', 'valuation', 'Enterprise value to EBITDA', 'multiple', '0.0x', NULL, NULL, NULL, NULL, NULL, true, true, 91),
('ev_to_arr', 'EV/ARR', 'multiples', 'valuation', 'Enterprise value to ARR', 'multiple', '0.0x', NULL, NULL, NULL, NULL, NULL, true, false, 92),

-- QoE ADJUSTMENTS
('qoe_adjusted_ebitda', 'QoE Adjusted EBITDA', 'qoe', 'adjustments', 'EBITDA after QoE adjustments', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, true, 100),
('qoe_adjustments_total', 'Total QoE Adjustments', 'qoe', 'adjustments', 'Sum of all QoE adjustments', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, false, false, 101),
('normalized_nwc', 'Normalized NWC', 'qoe', 'working_capital', 'Normalized net working capital', 'currency', '$#,##0', NULL, NULL, NULL, NULL, NULL, true, false, 102)

ON CONFLICT (metric_type) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  category = EXCLUDED.category,
  subcategory = EXCLUDED.subcategory,
  description = EXCLUDED.description,
  unit = EXCLUDED.unit,
  format_pattern = EXCLUDED.format_pattern,
  elite_min = EXCLUDED.elite_min,
  strong_min = EXCLUDED.strong_min,
  acceptable_min = EXCLUDED.acceptable_min,
  weak_min = EXCLUDED.weak_min,
  danger_threshold = EXCLUDED.danger_threshold,
  higher_is_better = EXCLUDED.higher_is_better,
  is_core_metric = EXCLUDED.is_core_metric,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();

-- Enable RLS
ALTER TABLE metric_definitions ENABLE ROW LEVEL SECURITY;

-- Public read access for metric definitions
CREATE POLICY "metric_definitions_public_read" ON metric_definitions
  FOR SELECT USING (true);
