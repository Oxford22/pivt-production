-- =====================================================
-- PIVT Deal Intelligence Engine - Complete Schema
-- =====================================================

-- 1. Create metric_category enum
DO $$ BEGIN
  CREATE TYPE metric_category AS ENUM (
    'income_statement',
    'balance_sheet', 
    'cash_flow',
    'valuation',
    'transaction',
    'operational',
    'quality_of_earnings',
    'working_capital',
    'debt_equity'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Create metric_definitions table (taxonomy)
CREATE TABLE IF NOT EXISTS public.metric_definitions (
  metric_type TEXT PRIMARY KEY,
  category metric_category NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT,
  typical_sources TEXT[],
  validation_rules JSONB,
  display_format TEXT,
  display_precision INTEGER DEFAULT 0,
  is_additive BOOLEAN DEFAULT true,
  sign_convention TEXT,
  related_metrics TEXT[],
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Create document_trust_hierarchy table
CREATE TABLE IF NOT EXISTS public.document_trust_hierarchy (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_type TEXT NOT NULL UNIQUE,
  trust_priority INTEGER NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT,
  typical_metrics TEXT[],
  extraction_priority INTEGER,
  is_authoritative_for TEXT[],
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Expand deal_financials with all new columns
ALTER TABLE public.deal_financials 
  ADD COLUMN IF NOT EXISTS metric_subtype TEXT,
  ADD COLUMN IF NOT EXISTS value_low DECIMAL,
  ADD COLUMN IF NOT EXISTS value_high DECIMAL,
  ADD COLUMN IF NOT EXISTS original_currency TEXT,
  ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL,
  ADD COLUMN IF NOT EXISTS exchange_rate_date DATE,
  ADD COLUMN IF NOT EXISTS period_type TEXT,
  ADD COLUMN IF NOT EXISTS period_end_date DATE,
  ADD COLUMN IF NOT EXISTS source_page_start INTEGER,
  ADD COLUMN IF NOT EXISTS source_page_end INTEGER,
  ADD COLUMN IF NOT EXISTS source_table_name TEXT,
  ADD COLUMN IF NOT EXISTS source_cell_reference TEXT,
  ADD COLUMN IF NOT EXISTS extraction_model TEXT,
  ADD COLUMN IF NOT EXISTS extraction_timestamp TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS confidence_factors JSONB,
  ADD COLUMN IF NOT EXISTS extraction_notes TEXT,
  ADD COLUMN IF NOT EXISTS canonical_reason TEXT,
  ADD COLUMN IF NOT EXISTS superseded_by UUID REFERENCES deal_financials(id),
  ADD COLUMN IF NOT EXISTS verification_method TEXT,
  ADD COLUMN IF NOT EXISTS verification_notes TEXT,
  ADD COLUMN IF NOT EXISTS is_adjusted BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS adjustment_type TEXT,
  ADD COLUMN IF NOT EXISTS base_metric_id UUID REFERENCES deal_financials(id),
  ADD COLUMN IF NOT EXISTS adjustments_applied JSONB,
  ADD COLUMN IF NOT EXISTS is_derived BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS derivation_formula TEXT,
  ADD COLUMN IF NOT EXISTS source_metric_ids UUID[],
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES profiles(id),
  ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES profiles(id),
  ADD COLUMN IF NOT EXISTS deletion_reason TEXT;

-- 5. Expand deal_multiples with all new columns
ALTER TABLE public.deal_multiples
  ADD COLUMN IF NOT EXISTS numerator_value DECIMAL,
  ADD COLUMN IF NOT EXISTS numerator_metric_type TEXT,
  ADD COLUMN IF NOT EXISTS denominator_value DECIMAL,
  ADD COLUMN IF NOT EXISTS denominator_metric_type TEXT,
  ADD COLUMN IF NOT EXISTS source_document_id UUID REFERENCES deal_documents(id),
  ADD COLUMN IF NOT EXISTS calculation_timestamp TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 6. Expand metric_discrepancies with all new columns
ALTER TABLE public.metric_discrepancies
  ADD COLUMN IF NOT EXISTS period_type TEXT,
  ADD COLUMN IF NOT EXISTS period_end_date DATE,
  ADD COLUMN IF NOT EXISTS primary_metric_id UUID REFERENCES deal_financials(id),
  ADD COLUMN IF NOT EXISTS primary_source_name TEXT,
  ADD COLUMN IF NOT EXISTS conflicting_metric_id UUID REFERENCES deal_financials(id),
  ADD COLUMN IF NOT EXISTS conflicting_source_name TEXT,
  ADD COLUMN IF NOT EXISTS variance_direction TEXT,
  ADD COLUMN IF NOT EXISTS discrepancy_type TEXT,
  ADD COLUMN IF NOT EXISTS likely_explanation TEXT,
  ADD COLUMN IF NOT EXISTS resolution_type TEXT,
  ADD COLUMN IF NOT EXISTS resolved_value DECIMAL,
  ADD COLUMN IF NOT EXISTS detected_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 7. Add document classification columns to deal_documents
ALTER TABLE public.deal_documents
  ADD COLUMN IF NOT EXISTS document_type TEXT,
  ADD COLUMN IF NOT EXISTS auto_classified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS classification_confidence DECIMAL;

-- 8. Create metric_history table for audit trail
CREATE TABLE IF NOT EXISTS public.metric_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_id UUID NOT NULL REFERENCES deal_financials(id),
  deal_id UUID NOT NULL REFERENCES deals(id),
  change_type TEXT NOT NULL,
  field_changed TEXT,
  old_value JSONB,
  new_value JSONB,
  changed_by UUID REFERENCES profiles(id),
  changed_at TIMESTAMPTZ DEFAULT now(),
  change_source TEXT,
  session_id TEXT,
  ip_address INET,
  user_agent TEXT
);

-- 9. Create deal_insights table
CREATE TABLE IF NOT EXISTS public.deal_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  insight_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  severity TEXT,
  confidence_score DECIMAL,
  related_metric_ids UUID[],
  related_discrepancy_ids UUID[],
  related_document_ids UUID[],
  evidence JSONB,
  recommended_action TEXT,
  action_deadline DATE,
  assigned_to UUID REFERENCES profiles(id),
  status TEXT NOT NULL DEFAULT 'active',
  acknowledged_by UUID REFERENCES profiles(id),
  acknowledged_at TIMESTAMPTZ,
  resolution_notes TEXT,
  generated_by TEXT NOT NULL DEFAULT 'system',
  generation_model TEXT,
  generated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 10. Seed metric_definitions taxonomy
INSERT INTO public.metric_definitions (metric_type, category, display_name, description, typical_sources, display_format) VALUES
-- Income Statement
('revenue', 'income_statement', 'Revenue', 'Total top-line revenue/sales', ARRAY['management_financials', 'cim', 'qoe_report'], 'currency'),
('gross_revenue', 'income_statement', 'Gross Revenue', 'Revenue before any deductions', ARRAY['management_financials'], 'currency'),
('net_revenue', 'income_statement', 'Net Revenue', 'Revenue after returns/allowances', ARRAY['management_financials', 'qoe_report'], 'currency'),
('recurring_revenue', 'income_statement', 'Recurring Revenue', 'Contractually recurring portion', ARRAY['cim', 'qoe_report'], 'currency'),
('arr', 'income_statement', 'Annual Recurring Revenue', 'ARR for SaaS businesses', ARRAY['cim', 'management_financials'], 'currency'),
('mrr', 'income_statement', 'Monthly Recurring Revenue', 'MRR for SaaS businesses', ARRAY['management_financials'], 'currency'),
('cogs', 'income_statement', 'Cost of Goods Sold', 'Direct costs of revenue', ARRAY['management_financials', 'qoe_report'], 'currency'),
('gross_profit', 'income_statement', 'Gross Profit', 'Revenue minus COGS', ARRAY['management_financials', 'cim'], 'currency'),
('gross_margin', 'income_statement', 'Gross Margin', 'Gross profit as % of revenue', ARRAY['cim', 'qoe_report'], 'percentage'),
('operating_expenses', 'income_statement', 'Operating Expenses', 'SG&A and other opex', ARRAY['management_financials'], 'currency'),
('ebitda', 'income_statement', 'EBITDA', 'Earnings before interest, taxes, depreciation, amortization', ARRAY['management_financials', 'cim'], 'currency'),
('adjusted_ebitda', 'income_statement', 'Adjusted EBITDA', 'EBITDA with normalization adjustments', ARRAY['qoe_report', 'cim'], 'currency'),
('pro_forma_ebitda', 'income_statement', 'Pro Forma EBITDA', 'EBITDA with pro forma adjustments', ARRAY['qoe_report'], 'currency'),
('run_rate_ebitda', 'income_statement', 'Run Rate EBITDA', 'Annualized EBITDA from partial period', ARRAY['qoe_report', 'cim'], 'currency'),
('ebitda_margin', 'income_statement', 'EBITDA Margin', 'EBITDA as % of revenue', ARRAY['cim', 'qoe_report'], 'percentage'),
('ebit', 'income_statement', 'EBIT', 'Earnings before interest and taxes', ARRAY['management_financials'], 'currency'),
('depreciation', 'income_statement', 'Depreciation', 'Depreciation expense', ARRAY['management_financials'], 'currency'),
('amortization', 'income_statement', 'Amortization', 'Amortization expense', ARRAY['management_financials'], 'currency'),
('da', 'income_statement', 'D&A', 'Combined depreciation and amortization', ARRAY['management_financials', 'qoe_report'], 'currency'),
('interest_expense', 'income_statement', 'Interest Expense', 'Interest on debt', ARRAY['management_financials'], 'currency'),
('net_income', 'income_statement', 'Net Income', 'Bottom line profit', ARRAY['management_financials'], 'currency'),
('owner_compensation', 'income_statement', 'Owner Compensation', 'Total comp to owners/sellers', ARRAY['qoe_report'], 'currency'),
('normalized_owner_comp', 'income_statement', 'Normalized Owner Comp', 'Market-rate replacement comp', ARRAY['qoe_report'], 'currency'),
-- Balance Sheet
('total_assets', 'balance_sheet', 'Total Assets', 'Sum of all assets', ARRAY['management_financials'], 'currency'),
('current_assets', 'balance_sheet', 'Current Assets', 'Assets convertible within 1 year', ARRAY['management_financials'], 'currency'),
('cash', 'balance_sheet', 'Cash', 'Cash and cash equivalents', ARRAY['management_financials', 'spa'], 'currency'),
('accounts_receivable', 'balance_sheet', 'Accounts Receivable', 'AR balance', ARRAY['management_financials', 'qoe_report'], 'currency'),
('inventory', 'balance_sheet', 'Inventory', 'Inventory balance', ARRAY['management_financials', 'qoe_report'], 'currency'),
('prepaid_expenses', 'balance_sheet', 'Prepaid Expenses', 'Prepaid items', ARRAY['management_financials'], 'currency'),
('fixed_assets', 'balance_sheet', 'Fixed Assets', 'PP&E net of depreciation', ARRAY['management_financials'], 'currency'),
('total_liabilities', 'balance_sheet', 'Total Liabilities', 'Sum of all liabilities', ARRAY['management_financials'], 'currency'),
('current_liabilities', 'balance_sheet', 'Current Liabilities', 'Liabilities due within 1 year', ARRAY['management_financials'], 'currency'),
('accounts_payable', 'balance_sheet', 'Accounts Payable', 'AP balance', ARRAY['management_financials', 'qoe_report'], 'currency'),
('accrued_expenses', 'balance_sheet', 'Accrued Expenses', 'Accrued liabilities', ARRAY['management_financials'], 'currency'),
('deferred_revenue', 'balance_sheet', 'Deferred Revenue', 'Unearned revenue liability', ARRAY['management_financials', 'qoe_report'], 'currency'),
('total_debt', 'balance_sheet', 'Total Debt', 'All interest-bearing debt', ARRAY['management_financials', 'spa'], 'currency'),
('senior_debt', 'balance_sheet', 'Senior Debt', 'Senior secured debt', ARRAY['management_financials'], 'currency'),
('subordinated_debt', 'balance_sheet', 'Subordinated Debt', 'Junior/mezzanine debt', ARRAY['management_financials'], 'currency'),
('shareholders_equity', 'balance_sheet', 'Shareholders Equity', 'Book equity', ARRAY['management_financials'], 'currency'),
-- Working Capital
('net_working_capital', 'working_capital', 'Net Working Capital', 'Current assets minus current liabilities', ARRAY['qoe_report', 'spa'], 'currency'),
('target_nwc', 'working_capital', 'Target NWC', 'Contractual NWC target in SPA', ARRAY['spa'], 'currency'),
('nwc_peg', 'working_capital', 'NWC Peg', 'NWC adjustment threshold', ARRAY['spa'], 'currency'),
('nwc_collar_low', 'working_capital', 'NWC Collar Low', 'Lower bound of NWC collar', ARRAY['spa'], 'currency'),
('nwc_collar_high', 'working_capital', 'NWC Collar High', 'Upper bound of NWC collar', ARRAY['spa'], 'currency'),
('closing_nwc', 'working_capital', 'Closing NWC', 'NWC at transaction close', ARRAY['closing_statement'], 'currency'),
('nwc_adjustment', 'working_capital', 'NWC Adjustment', 'Post-close NWC true-up amount', ARRAY['closing_statement'], 'currency'),
-- Transaction
('purchase_price', 'transaction', 'Purchase Price', 'Total transaction value', ARRAY['spa', 'loi'], 'currency'),
('enterprise_value', 'transaction', 'Enterprise Value', 'EV of the target', ARRAY['spa', 'loi', 'cim'], 'currency'),
('equity_value', 'transaction', 'Equity Value', 'Value to equity holders', ARRAY['spa'], 'currency'),
('cash_consideration', 'transaction', 'Cash Consideration', 'Cash portion of purchase price', ARRAY['spa'], 'currency'),
('stock_consideration', 'transaction', 'Stock Consideration', 'Equity portion of purchase price', ARRAY['spa'], 'currency'),
('earnout_potential', 'transaction', 'Earnout Potential', 'Maximum earnout amount', ARRAY['spa', 'loi'], 'currency'),
('earnout_expected', 'transaction', 'Expected Earnout', 'Probability-weighted earnout', ARRAY['internal'], 'currency'),
('escrow_amount', 'transaction', 'Escrow Amount', 'Total held in escrow', ARRAY['spa'], 'currency'),
('indemnity_escrow', 'transaction', 'Indemnity Escrow', 'Rep & warranty escrow', ARRAY['spa'], 'currency'),
('adjustment_escrow', 'transaction', 'Adjustment Escrow', 'NWC/purchase price adjustment escrow', ARRAY['spa'], 'currency'),
('holdback_amount', 'transaction', 'Holdback Amount', 'Non-escrow holdback', ARRAY['spa'], 'currency'),
('transaction_expenses', 'transaction', 'Transaction Expenses', 'Deal costs (legal, advisory, etc.)', ARRAY['spa', 'closing_statement'], 'currency'),
('seller_transaction_expenses', 'transaction', 'Seller Transaction Expenses', 'Seller-side deal costs', ARRAY['spa'], 'currency'),
('debt_payoff', 'transaction', 'Debt Payoff', 'Debt retired at closing', ARRAY['spa', 'closing_statement'], 'currency'),
('closing_cash', 'transaction', 'Closing Cash', 'Cash on balance sheet at close', ARRAY['closing_statement'], 'currency'),
-- Valuation Multiples
('ev_ebitda', 'valuation', 'EV/EBITDA', 'Enterprise value to EBITDA multiple', ARRAY['loi', 'cim'], 'multiple'),
('ev_revenue', 'valuation', 'EV/Revenue', 'Enterprise value to revenue multiple', ARRAY['loi', 'cim'], 'multiple'),
('ev_gross_profit', 'valuation', 'EV/Gross Profit', 'Enterprise value to gross profit multiple', ARRAY['loi'], 'multiple'),
('price_earnings', 'valuation', 'P/E', 'Price to earnings multiple', ARRAY['loi'], 'multiple'),
('ev_arr', 'valuation', 'EV/ARR', 'Enterprise value to ARR (SaaS)', ARRAY['loi', 'cim'], 'multiple'),
-- QoE Adjustments
('qoe_adjustment_total', 'quality_of_earnings', 'Total QoE Adjustments', 'Sum of all QoE adjustments', ARRAY['qoe_report'], 'currency'),
('qoe_addback_nonrecurring', 'quality_of_earnings', 'Non-Recurring Add-backs', 'One-time expense add-backs', ARRAY['qoe_report'], 'currency'),
('qoe_addback_owner', 'quality_of_earnings', 'Owner Add-backs', 'Owner-related normalization', ARRAY['qoe_report'], 'currency'),
('qoe_addback_proforma', 'quality_of_earnings', 'Pro Forma Add-backs', 'Run-rate adjustments', ARRAY['qoe_report'], 'currency'),
('qoe_reduction', 'quality_of_earnings', 'QoE Reductions', 'Negative adjustments to EBITDA', ARRAY['qoe_report'], 'currency'),
-- Operational KPIs
('employee_count', 'operational', 'Employee Count', 'Full-time equivalent employees', ARRAY['cim', 'management_financials'], 'integer'),
('customer_count', 'operational', 'Customer Count', 'Number of active customers', ARRAY['cim'], 'integer'),
('revenue_per_employee', 'operational', 'Revenue per Employee', 'Revenue divided by FTEs', ARRAY['cim'], 'currency'),
('customer_concentration', 'operational', 'Customer Concentration', 'Top 10 customers as % of revenue', ARRAY['cim', 'qoe_report'], 'percentage'),
('churn_rate', 'operational', 'Churn Rate', 'Annual customer/revenue churn', ARRAY['cim'], 'percentage'),
('nrr', 'operational', 'Net Revenue Retention', 'NRR for subscription businesses', ARRAY['cim'], 'percentage'),
('cac', 'operational', 'Customer Acquisition Cost', 'Cost to acquire a customer', ARRAY['cim'], 'currency'),
('ltv', 'operational', 'Customer Lifetime Value', 'LTV of a customer', ARRAY['cim'], 'currency'),
('ltv_cac_ratio', 'operational', 'LTV/CAC Ratio', 'LTV to CAC ratio', ARRAY['cim'], 'multiple')
ON CONFLICT (metric_type) DO NOTHING;

-- 11. Seed document_trust_hierarchy
INSERT INTO public.document_trust_hierarchy (document_type, trust_priority, display_name, description, typical_metrics, is_authoritative_for) VALUES
('closing_statement', 1, 'Closing Statement', 'Final settlement statement', 
  ARRAY['closing_nwc', 'nwc_adjustment', 'closing_cash', 'debt_payoff', 'transaction_expenses'],
  ARRAY['closing_nwc', 'nwc_adjustment', 'closing_cash']),
('spa', 2, 'Stock/Asset Purchase Agreement', 'Signed definitive agreement',
  ARRAY['purchase_price', 'enterprise_value', 'target_nwc', 'escrow_amount', 'earnout_potential', 'indemnity_escrow'],
  ARRAY['purchase_price', 'target_nwc', 'escrow_amount', 'earnout_potential']),
('qoe_report', 3, 'Quality of Earnings Report', 'Third-party financial diligence',
  ARRAY['adjusted_ebitda', 'net_working_capital', 'qoe_adjustment_total', 'normalized_owner_comp'],
  ARRAY['adjusted_ebitda', 'net_working_capital', 'qoe_adjustment_total']),
('audited_financials', 4, 'Audited Financial Statements', 'CPA-audited financials',
  ARRAY['revenue', 'net_income', 'total_assets', 'total_liabilities'],
  ARRAY['revenue', 'net_income']),
('management_financials', 5, 'Management Financials', 'Internal financial statements',
  ARRAY['revenue', 'ebitda', 'gross_profit', 'cash', 'accounts_receivable'],
  ARRAY[]::TEXT[]),
('cim', 6, 'Confidential Information Memorandum', 'Marketing document from sell-side',
  ARRAY['revenue', 'ebitda', 'adjusted_ebitda', 'enterprise_value', 'employee_count'],
  ARRAY[]::TEXT[]),
('loi', 7, 'Letter of Intent', 'Non-binding offer letter',
  ARRAY['purchase_price', 'enterprise_value', 'ev_ebitda'],
  ARRAY[]::TEXT[]),
('teaser', 8, 'Teaser/Executive Summary', 'Initial marketing document',
  ARRAY['revenue', 'ebitda'],
  ARRAY[]::TEXT[]),
('data_room_other', 9, 'Other Data Room Document', 'Miscellaneous supporting docs',
  ARRAY[]::TEXT[],
  ARRAY[]::TEXT[])
ON CONFLICT (document_type) DO NOTHING;

-- 12. Create indexes
CREATE INDEX IF NOT EXISTS idx_deal_financials_metric_type ON deal_financials(metric_type);
CREATE INDEX IF NOT EXISTS idx_deal_financials_period_type ON deal_financials(period_type);
CREATE INDEX IF NOT EXISTS idx_deal_financials_period_end ON deal_financials(period_end_date);
CREATE INDEX IF NOT EXISTS idx_metric_history_metric ON metric_history(metric_id);
CREATE INDEX IF NOT EXISTS idx_metric_history_deal ON metric_history(deal_id);
CREATE INDEX IF NOT EXISTS idx_metric_history_time ON metric_history(changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_deal_insights_deal ON deal_insights(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_insights_active ON deal_insights(deal_id, status) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_metric_discrepancies_severity ON metric_discrepancies(deal_id, severity);

-- 13. Enable RLS on new tables
ALTER TABLE public.metric_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_trust_hierarchy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metric_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_insights ENABLE ROW LEVEL SECURITY;

-- 14. Create RLS policies
CREATE POLICY "Anyone can view metric definitions" ON public.metric_definitions FOR SELECT USING (true);
CREATE POLICY "Anyone can view trust hierarchy" ON public.document_trust_hierarchy FOR SELECT USING (true);

CREATE POLICY "Users can view metric history for their deals" ON public.metric_history
  FOR SELECT USING (is_deal_participant(auth.uid(), deal_id));

CREATE POLICY "Deal admins can manage metric history" ON public.metric_history
  FOR ALL USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

CREATE POLICY "Users can view insights for their deals" ON public.deal_insights
  FOR SELECT USING (is_deal_participant(auth.uid(), deal_id));

CREATE POLICY "Deal admins can manage insights" ON public.deal_insights
  FOR ALL USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- 15. Create views
CREATE OR REPLACE VIEW public.v_deal_canonical_metrics AS
SELECT 
  df.deal_id,
  df.metric_type,
  df.value,
  df.value_low,
  df.value_high,
  df.currency,
  df.period_type,
  df.period as period_label,
  df.period_end_date,
  df.confidence_score,
  df.is_verified,
  df.source_document_id,
  dd.file_name AS source_document_name,
  dd.document_type AS source_document_type,
  df.source_excerpt,
  df.extraction_method,
  df.is_adjusted,
  df.adjustment_type,
  df.is_derived,
  df.derivation_formula,
  df.updated_at,
  df.canonical_reason,
  EXISTS(
    SELECT 1 FROM metric_discrepancies md 
    WHERE md.deal_id = df.deal_id 
    AND md.metric_type = df.metric_type 
    AND md.status = 'open'
  ) AS has_open_discrepancy,
  (
    SELECT COUNT(*) FROM metric_discrepancies md 
    WHERE md.deal_id = df.deal_id 
    AND md.metric_type = df.metric_type 
    AND md.status = 'open'
  ) AS discrepancy_count
FROM deal_financials df
LEFT JOIN deal_documents dd ON df.source_document_id = dd.id
WHERE df.is_canonical = true
AND df.deleted_at IS NULL;

CREATE OR REPLACE VIEW public.v_deal_extraction_coverage AS
WITH expected_metrics AS (
  SELECT unnest(ARRAY[
    'enterprise_value', 'purchase_price', 'adjusted_ebitda', 'ebitda', 
    'revenue', 'gross_profit', 'net_working_capital', 'target_nwc',
    'escrow_amount', 'total_debt', 'cash'
  ]) AS metric_type
),
deal_metrics AS (
  SELECT DISTINCT deal_id, metric_type
  FROM deal_financials
  WHERE is_canonical = true AND deleted_at IS NULL
)
SELECT 
  d.id AS deal_id,
  em.metric_type,
  CASE WHEN dm.metric_type IS NOT NULL THEN true ELSE false END AS is_extracted,
  df.confidence_score,
  df.source_document_id,
  dd.file_name AS source_document_name
FROM deals d
CROSS JOIN expected_metrics em
LEFT JOIN deal_metrics dm ON d.id = dm.deal_id AND em.metric_type = dm.metric_type
LEFT JOIN deal_financials df ON d.id = df.deal_id AND em.metric_type = df.metric_type AND df.is_canonical = true
LEFT JOIN deal_documents dd ON df.source_document_id = dd.id;

-- 16. Create trigger for metric_history audit trail
CREATE OR REPLACE FUNCTION log_metric_change()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO metric_history (metric_id, deal_id, change_type, new_value, changed_by, change_source)
    VALUES (NEW.id, NEW.deal_id, 'created', to_jsonb(NEW), NEW.created_by, NEW.extraction_method);
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.value IS DISTINCT FROM NEW.value THEN
      INSERT INTO metric_history (metric_id, deal_id, change_type, field_changed, old_value, new_value, changed_by, change_source)
      VALUES (NEW.id, NEW.deal_id, 'updated', 'value', to_jsonb(OLD.value), to_jsonb(NEW.value), NEW.updated_by, 'user_action');
    END IF;
    IF OLD.is_verified IS DISTINCT FROM NEW.is_verified AND NEW.is_verified = true THEN
      INSERT INTO metric_history (metric_id, deal_id, change_type, changed_by, change_source)
      VALUES (NEW.id, NEW.deal_id, 'verified', NEW.verified_by, NEW.verification_method);
    END IF;
    IF OLD.is_canonical IS DISTINCT FROM NEW.is_canonical THEN
      INSERT INTO metric_history (metric_id, deal_id, change_type, old_value, new_value, changed_by, change_source)
      VALUES (NEW.id, NEW.deal_id, CASE WHEN NEW.is_canonical THEN 'canonical_set' ELSE 'canonical_removed' END, 
              to_jsonb(OLD.is_canonical), to_jsonb(NEW.is_canonical), NEW.updated_by, NEW.canonical_reason);
    END IF;
    IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
      INSERT INTO metric_history (metric_id, deal_id, change_type, changed_by, change_source)
      VALUES (NEW.id, NEW.deal_id, 'deleted', NEW.deleted_by, NEW.deletion_reason);
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_log_metric_change ON deal_financials;
CREATE TRIGGER trigger_log_metric_change
  AFTER INSERT OR UPDATE ON deal_financials
  FOR EACH ROW EXECUTE FUNCTION log_metric_change();