-- ============================================
-- PIVT Enhanced Private Credit & Treasury Schema
-- Migration: 20241223400001
-- ============================================

-- ============================================
-- PRIVATE CREDIT MODULE - ENHANCED TABLES
-- ============================================

-- Drop existing tables if they exist to recreate with enhanced schema
DROP TABLE IF EXISTS credit_draws CASCADE;
DROP TABLE IF EXISTS borrowing_base_calculations CASCADE;
DROP TABLE IF EXISTS covenant_tests CASCADE;
DROP TABLE IF EXISTS financial_statements CASCADE;
DROP TABLE IF EXISTS credit_covenants CASCADE;
DROP TABLE IF EXISTS credit_facilities CASCADE;

-- Credit Facilities (enhanced)
CREATE TABLE IF NOT EXISTS credit_facilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID,
  
  -- Borrower information
  borrower_name TEXT NOT NULL,
  borrower_entity_type TEXT,
  borrower_jurisdiction TEXT,
  borrower_industry TEXT,
  
  -- Facility terms
  facility_type TEXT NOT NULL, -- 'revolver', 'term_loan', 'delayed_draw', 'abl', 'unitranche'
  facility_name TEXT,
  commitment_amount NUMERIC(20,2) NOT NULL,
  funded_amount NUMERIC(20,2) DEFAULT 0,
  available_amount NUMERIC(20,2),
  currency TEXT DEFAULT 'USD',
  
  -- Interest terms
  interest_rate_type TEXT, -- 'fixed', 'floating', 'sofr_plus', 'prime_plus'
  base_rate TEXT, -- 'SOFR', 'Prime', 'LIBOR'
  spread_bps INTEGER, -- basis points
  interest_rate_floor NUMERIC(5,4),
  interest_rate_cap NUMERIC(5,4),
  current_interest_rate NUMERIC(5,4),
  pik_rate NUMERIC(5,4),
  default_rate_spread_bps INTEGER,
  
  -- Dates
  agreement_date DATE,
  effective_date DATE,
  maturity_date DATE,
  
  -- Amortization
  amortization_type TEXT, -- 'bullet', 'amortizing', 'custom'
  amortization_schedule JSONB,
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'defaulted', 'paid_off', 'amended', 'refinanced'
  credit_rating TEXT,
  internal_risk_rating TEXT,
  watchlist_status TEXT,
  
  -- Document reference
  credit_agreement_document_id UUID,
  extracted_terms JSONB,
  extraction_confidence NUMERIC(5,4),
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Credit Covenants (enhanced)
CREATE TABLE IF NOT EXISTS credit_covenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_facility_id UUID NOT NULL REFERENCES credit_facilities(id) ON DELETE CASCADE,
  
  -- Covenant identification
  covenant_name TEXT NOT NULL,
  covenant_type TEXT NOT NULL, -- 'financial', 'affirmative', 'negative', 'reporting'
  covenant_category TEXT, -- 'leverage', 'coverage', 'liquidity', 'capex', 'other'
  
  -- Definition
  definition TEXT,
  calculation_formula JSONB,
  defined_terms JSONB,
  
  -- Threshold
  threshold_type TEXT NOT NULL, -- 'minimum', 'maximum', 'range', 'ratio'
  threshold_value NUMERIC(20,4),
  threshold_value_min NUMERIC(20,4),
  threshold_value_max NUMERIC(20,4),
  threshold_unit TEXT, -- 'ratio', 'percentage', 'dollars', 'multiple'
  
  -- Testing
  testing_frequency TEXT NOT NULL, -- 'monthly', 'quarterly', 'annually', 'event_based'
  testing_period TEXT, -- 'trailing_12_months', 'quarterly', 'ytd'
  first_test_date DATE,
  
  -- Cure provisions
  has_cure_right BOOLEAN DEFAULT false,
  cure_period_days INTEGER,
  cure_description TEXT,
  
  -- Grace period
  grace_period_days INTEGER DEFAULT 0,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Financial Statements (enhanced)
CREATE TABLE IF NOT EXISTS financial_statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_facility_id UUID NOT NULL REFERENCES credit_facilities(id) ON DELETE CASCADE,
  
  -- Period information
  period_type TEXT NOT NULL, -- 'monthly', 'quarterly', 'annual'
  period_end_date DATE NOT NULL,
  fiscal_year INTEGER,
  fiscal_quarter INTEGER,
  fiscal_month INTEGER,
  
  -- Document reference
  document_id UUID,
  document_filename TEXT,
  
  -- Extracted financial data
  income_statement JSONB,
  balance_sheet JSONB,
  cash_flow_statement JSONB,
  
  -- Key metrics (denormalized)
  revenue NUMERIC(20,2),
  gross_profit NUMERIC(20,2),
  ebitda NUMERIC(20,2),
  ebitda_adjusted NUMERIC(20,2),
  net_income NUMERIC(20,2),
  total_assets NUMERIC(20,2),
  total_liabilities NUMERIC(20,2),
  total_debt NUMERIC(20,2),
  senior_debt NUMERIC(20,2),
  cash_and_equivalents NUMERIC(20,2),
  accounts_receivable NUMERIC(20,2),
  inventory NUMERIC(20,2),
  accounts_payable NUMERIC(20,2),
  capital_expenditures NUMERIC(20,2),
  interest_expense NUMERIC(20,2),
  depreciation_amortization NUMERIC(20,2),
  
  -- Extraction metadata
  extraction_status TEXT DEFAULT 'pending',
  extraction_confidence NUMERIC(5,4),
  extraction_warnings JSONB,
  
  -- Compliance
  compliance_certificate_received BOOLEAN DEFAULT false,
  compliance_certificate_date DATE,
  
  -- Review
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  
  -- Import tracking
  import_id UUID,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(credit_facility_id, period_type, period_end_date)
);

-- Covenant Tests (enhanced)
CREATE TABLE IF NOT EXISTS covenant_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_facility_id UUID NOT NULL REFERENCES credit_facilities(id) ON DELETE CASCADE,
  covenant_id UUID NOT NULL REFERENCES credit_covenants(id) ON DELETE CASCADE,
  financial_statement_id UUID REFERENCES financial_statements(id),
  
  -- Test period
  test_date DATE NOT NULL,
  period_end_date DATE NOT NULL,
  
  -- Calculation
  calculated_value NUMERIC(20,4),
  threshold_value NUMERIC(20,4),
  
  -- Result
  test_result TEXT NOT NULL, -- 'pass', 'fail', 'near_breach', 'waived', 'cured'
  cushion_amount NUMERIC(20,4),
  cushion_percentage NUMERIC(5,4),
  
  -- Calculation details
  calculation_inputs JSONB,
  calculation_steps JSONB,
  adjustments_applied JSONB,
  
  -- Prior period comparison
  prior_period_value NUMERIC(20,4),
  trend_direction TEXT, -- 'improving', 'stable', 'declining'
  
  -- If breached
  breach_detected_at TIMESTAMPTZ,
  breach_notification_sent BOOLEAN DEFAULT false,
  cure_deadline DATE,
  cure_received BOOLEAN,
  cure_amount NUMERIC(20,2),
  
  -- Waiver
  waiver_received BOOLEAN DEFAULT false,
  waiver_document_id UUID,
  waiver_expiration DATE,
  
  -- Review
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  
  -- Import tracking
  import_id UUID,
  is_imported BOOLEAN DEFAULT false,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Borrowing Base Calculations (enhanced)
CREATE TABLE IF NOT EXISTS borrowing_base_calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_facility_id UUID NOT NULL REFERENCES credit_facilities(id) ON DELETE CASCADE,
  
  -- Calculation date
  calculation_date DATE NOT NULL,
  effective_date DATE NOT NULL,
  
  -- Accounts Receivable
  gross_ar NUMERIC(20,2),
  ineligible_ar_over_90_days NUMERIC(20,2),
  ineligible_ar_concentration NUMERIC(20,2),
  ineligible_ar_intercompany NUMERIC(20,2),
  ineligible_ar_foreign NUMERIC(20,2),
  ineligible_ar_government NUMERIC(20,2),
  ineligible_ar_contra NUMERIC(20,2),
  ineligible_ar_other NUMERIC(20,2),
  total_ineligible_ar NUMERIC(20,2),
  eligible_ar NUMERIC(20,2),
  ar_advance_rate NUMERIC(5,4),
  ar_availability NUMERIC(20,2),
  
  -- Inventory
  gross_inventory NUMERIC(20,2),
  ineligible_inventory_slow_moving NUMERIC(20,2),
  ineligible_inventory_obsolete NUMERIC(20,2),
  ineligible_inventory_wip NUMERIC(20,2),
  ineligible_inventory_consignment NUMERIC(20,2),
  ineligible_inventory_in_transit NUMERIC(20,2),
  ineligible_inventory_other NUMERIC(20,2),
  total_ineligible_inventory NUMERIC(20,2),
  eligible_inventory NUMERIC(20,2),
  inventory_advance_rate NUMERIC(5,4),
  inventory_availability NUMERIC(20,2),
  
  -- Equipment
  equipment_value NUMERIC(20,2),
  equipment_advance_rate NUMERIC(5,4),
  equipment_availability NUMERIC(20,2),
  
  -- Totals
  gross_borrowing_base NUMERIC(20,2),
  reserves NUMERIC(20,2),
  net_borrowing_base NUMERIC(20,2),
  
  -- Current position
  current_outstanding NUMERIC(20,2),
  excess_availability NUMERIC(20,2),
  utilization_percentage NUMERIC(5,4),
  
  -- Detailed breakdown
  ar_aging_detail JSONB,
  inventory_detail JSONB,
  concentration_analysis JSONB,
  ineligibles_detail JSONB,
  
  -- Source documents
  ar_aging_document_id UUID,
  inventory_report_document_id UUID,
  borrowing_base_certificate_document_id UUID,
  
  -- Extraction
  extraction_status TEXT DEFAULT 'pending',
  extraction_confidence NUMERIC(5,4),
  
  -- Review
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  
  -- Import tracking
  import_id UUID,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Credit Draws (enhanced)
CREATE TABLE IF NOT EXISTS credit_draws (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_facility_id UUID NOT NULL REFERENCES credit_facilities(id) ON DELETE CASCADE,
  
  -- Request details
  request_date TIMESTAMPTZ NOT NULL,
  requested_amount NUMERIC(20,2) NOT NULL,
  requested_funding_date DATE,
  purpose TEXT,
  
  -- Validation
  borrowing_base_at_request NUMERIC(20,2),
  covenant_status_at_request TEXT,
  validation_results JSONB,
  
  -- Approval
  status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'funded', 'rejected', 'cancelled'
  approved_amount NUMERIC(20,2),
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  
  -- Funding
  funded_date DATE,
  funded_amount NUMERIC(20,2),
  wire_reference TEXT,
  wire_confirmation_document_id UUID,
  
  -- Bank details
  funding_bank_name TEXT,
  funding_account_number_masked TEXT,
  funding_routing_number TEXT,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- DATA IMPORT TRACKING
-- ============================================

CREATE TABLE IF NOT EXISTS data_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Import identification
  import_type TEXT NOT NULL, -- 'portfolio', 'financials', 'covenants', 'borrowing_base', 'lps', 'commitments', 'contributions', 'distributions'
  import_name TEXT,
  
  -- Source file
  source_filename TEXT,
  source_document_id UUID,
  
  -- Scope
  credit_facility_id UUID REFERENCES credit_facilities(id),
  fund_id UUID,
  
  -- Column mapping
  column_mapping JSONB,
  
  -- Status
  status TEXT DEFAULT 'pending', -- 'pending', 'processing', 'complete', 'failed', 'partial'
  
  -- Counts
  total_records INTEGER,
  processed_records INTEGER DEFAULT 0,
  success_records INTEGER DEFAULT 0,
  failed_records INTEGER DEFAULT 0,
  
  -- Results
  created_ids JSONB,
  errors JSONB,
  warnings JSONB,
  
  -- User
  imported_by UUID,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Add foreign key reference after table creation
ALTER TABLE financial_statements 
  ADD CONSTRAINT fk_financial_statements_import 
  FOREIGN KEY (import_id) REFERENCES data_imports(id);

ALTER TABLE covenant_tests 
  ADD CONSTRAINT fk_covenant_tests_import 
  FOREIGN KEY (import_id) REFERENCES data_imports(id);

ALTER TABLE borrowing_base_calculations 
  ADD CONSTRAINT fk_borrowing_base_import 
  FOREIGN KEY (import_id) REFERENCES data_imports(id);

-- ============================================
-- TREASURY MODULE - ENHANCED TABLES
-- ============================================

-- Enhanced Funds table
DROP TABLE IF EXISTS distribution_items CASCADE;
DROP TABLE IF EXISTS distributions CASCADE;
DROP TABLE IF EXISTS capital_call_items CASCADE;
DROP TABLE IF EXISTS capital_calls CASCADE;
DROP TABLE IF EXISTS lp_commitments CASCADE;
DROP TABLE IF EXISTS lp_bank_accounts CASCADE;
DROP TABLE IF EXISTS limited_partners CASCADE;
DROP TABLE IF EXISTS funds CASCADE;

CREATE TABLE IF NOT EXISTS funds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Fund identification
  name TEXT NOT NULL,
  legal_name TEXT,
  fund_type TEXT NOT NULL, -- 'private_equity', 'private_credit', 'real_estate', 'infrastructure', 'hedge_fund'
  vintage_year INTEGER,
  
  -- Size and commitments
  target_size NUMERIC(20,2),
  hard_cap NUMERIC(20,2),
  total_commitments NUMERIC(20,2) DEFAULT 0,
  gp_commitment NUMERIC(20,2) DEFAULT 0,
  
  -- Called and distributed
  total_called NUMERIC(20,2) DEFAULT 0,
  total_distributed NUMERIC(20,2) DEFAULT 0,
  
  -- Valuation
  nav NUMERIC(20,2) DEFAULT 0,
  nav_date DATE,
  
  -- Economics
  management_fee_rate NUMERIC(5,4) DEFAULT 0.02,
  management_fee_basis TEXT DEFAULT 'committed', -- 'committed', 'invested', 'nav'
  carried_interest_rate NUMERIC(5,4) DEFAULT 0.20,
  preferred_return NUMERIC(5,4) DEFAULT 0.08,
  catch_up_rate NUMERIC(5,4),
  gp_catch_up_percentage NUMERIC(5,4),
  
  -- Key dates
  first_close_date DATE,
  final_close_date DATE,
  investment_period_end DATE,
  fund_term_end DATE,
  
  -- Status
  status TEXT DEFAULT 'fundraising', -- 'fundraising', 'active', 'harvesting', 'liquidating', 'closed'
  
  -- Documents
  lpa_document_id UUID,
  extracted_terms JSONB,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enhanced Limited Partners table
CREATE TABLE IF NOT EXISTS limited_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- LP identification
  legal_name TEXT NOT NULL,
  short_name TEXT,
  entity_type TEXT, -- 'limited_partnership', 'llc', 'corporation', 'trust', 'individual', 'ira'
  investor_type TEXT, -- 'pension_fund', 'endowment', 'foundation', 'family_office', 'fund_of_funds', 'sovereign_wealth', 'insurance', 'individual'
  
  -- Contact information
  contact_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT DEFAULT 'USA',
  
  -- Tax information
  tax_id_masked TEXT, -- Only store masked version
  tax_id_type TEXT, -- 'ein', 'ssn', 'foreign'
  tax_status TEXT, -- 'us_taxable', 'us_tax_exempt', 'foreign'
  
  -- KYC/AML
  kyc_status TEXT DEFAULT 'pending', -- 'pending', 'in_progress', 'verified', 'expired', 'failed'
  kyc_verified_date DATE,
  kyc_expiration_date DATE,
  accredited_status TEXT, -- 'accredited_investor', 'qualified_purchaser', 'qualified_client'
  aml_status TEXT DEFAULT 'pending',
  
  -- Preferences
  preferred_communication TEXT DEFAULT 'email',
  distribution_preference TEXT DEFAULT 'wire', -- 'wire', 'check', 'reinvest'
  
  -- Portal access
  portal_enabled BOOLEAN DEFAULT false,
  portal_user_id UUID,
  last_portal_login TIMESTAMPTZ,
  
  -- Import tracking
  import_id UUID,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- LP Bank Accounts
CREATE TABLE IF NOT EXISTS lp_bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lp_id UUID NOT NULL REFERENCES limited_partners(id) ON DELETE CASCADE,
  
  -- Bank information
  bank_name TEXT NOT NULL,
  bank_address TEXT,
  account_type TEXT NOT NULL, -- 'checking', 'savings', 'money_market'
  account_holder_name TEXT NOT NULL,
  
  -- Account details (sensitive - consider encryption)
  routing_number TEXT,
  account_number TEXT,
  account_number_masked TEXT,
  
  -- International
  swift_code TEXT,
  iban TEXT,
  intermediary_bank_name TEXT,
  intermediary_swift TEXT,
  
  -- Verification
  verification_status TEXT DEFAULT 'pending', -- 'pending', 'verified', 'failed', 'expired'
  verification_method TEXT, -- 'micro_deposit', 'plaid', 'manual', 'voided_check'
  verified_date DATE,
  verification_document_id UUID,
  
  -- Status
  is_primary BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- LP Commitments
CREATE TABLE IF NOT EXISTS lp_commitments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lp_id UUID NOT NULL REFERENCES limited_partners(id) ON DELETE CASCADE,
  fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
  
  -- Commitment details
  commitment_amount NUMERIC(20,2) NOT NULL,
  commitment_date DATE,
  commitment_percentage NUMERIC(8,6), -- Calculated ownership %
  
  -- Called and distributed
  total_called NUMERIC(20,2) DEFAULT 0,
  total_distributed NUMERIC(20,2) DEFAULT 0,
  unfunded_commitment NUMERIC(20,2),
  
  -- Valuation
  nav NUMERIC(20,2) DEFAULT 0,
  
  -- Side letter provisions
  has_side_letter BOOLEAN DEFAULT false,
  side_letter_terms JSONB,
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'transferred', 'redeemed'
  
  -- Import tracking
  import_id UUID,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(lp_id, fund_id)
);

-- Capital Calls (enhanced)
CREATE TABLE IF NOT EXISTS capital_calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
  
  -- Call identification
  call_number INTEGER NOT NULL,
  call_name TEXT,
  
  -- Dates
  call_date DATE NOT NULL,
  due_date DATE NOT NULL,
  
  -- Purpose
  purpose TEXT NOT NULL,
  investment_name TEXT,
  
  -- Amounts
  total_amount NUMERIC(20,2) NOT NULL,
  for_investments NUMERIC(20,2),
  for_fees NUMERIC(20,2),
  for_expenses NUMERIC(20,2),
  
  -- Tracking
  total_received NUMERIC(20,2) DEFAULT 0,
  total_outstanding NUMERIC(20,2),
  
  -- Status
  status TEXT DEFAULT 'draft', -- 'draft', 'approved', 'sent', 'partially_received', 'complete', 'cancelled'
  
  -- Documents
  notice_document_id UUID,
  
  -- Import tracking
  import_id UUID,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  approved_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Capital Call Items
CREATE TABLE IF NOT EXISTS capital_call_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  capital_call_id UUID NOT NULL REFERENCES capital_calls(id) ON DELETE CASCADE,
  lp_id UUID NOT NULL REFERENCES limited_partners(id),
  commitment_id UUID REFERENCES lp_commitments(id),
  
  -- Amounts
  call_amount NUMERIC(20,2) NOT NULL,
  
  -- Tracking
  status TEXT DEFAULT 'pending', -- 'pending', 'received', 'partial', 'late', 'defaulted'
  amount_received NUMERIC(20,2) DEFAULT 0,
  received_date DATE,
  wire_reference TEXT,
  
  -- Late payment
  days_late INTEGER,
  late_fee_amount NUMERIC(20,2),
  
  -- Import tracking
  import_id UUID,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Distributions (enhanced)
CREATE TABLE IF NOT EXISTS distributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
  
  -- Distribution identification
  distribution_number INTEGER NOT NULL,
  distribution_name TEXT,
  
  -- Dates
  distribution_date DATE NOT NULL,
  record_date DATE,
  
  -- Type and source
  distribution_type TEXT NOT NULL, -- 'proceeds', 'dividend', 'recapitalization', 'return_of_capital', 'interest'
  source TEXT, -- Investment name or description
  
  -- Amounts
  gross_amount NUMERIC(20,2) NOT NULL,
  management_fee_offset NUMERIC(20,2) DEFAULT 0,
  carried_interest NUMERIC(20,2) DEFAULT 0,
  clawback_reserve NUMERIC(20,2) DEFAULT 0,
  net_amount NUMERIC(20,2),
  
  -- Waterfall calculation
  waterfall_calculation JSONB,
  
  -- Status
  status TEXT DEFAULT 'draft', -- 'draft', 'approved', 'processing', 'completed', 'cancelled'
  
  -- Documents
  notice_document_id UUID,
  
  -- Import tracking
  import_id UUID,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  approved_at TIMESTAMPTZ,
  approved_by TEXT,
  processed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Distribution Items
CREATE TABLE IF NOT EXISTS distribution_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  distribution_id UUID NOT NULL REFERENCES distributions(id) ON DELETE CASCADE,
  lp_id UUID NOT NULL REFERENCES limited_partners(id),
  commitment_id UUID REFERENCES lp_commitments(id),
  
  -- Amounts
  gross_amount NUMERIC(20,2) NOT NULL,
  carried_interest NUMERIC(20,2) DEFAULT 0,
  withholding NUMERIC(20,2) DEFAULT 0,
  net_amount NUMERIC(20,2),
  
  -- Wire details
  status TEXT DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
  wire_reference TEXT,
  wire_initiated_at TIMESTAMPTZ,
  wire_completed_at TIMESTAMPTZ,
  
  -- Import tracking
  import_id UUID,
  
  -- Demo flag
  is_demo BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- INDEXES
-- ============================================

-- Credit indexes
CREATE INDEX IF NOT EXISTS idx_credit_facilities_borrower ON credit_facilities(borrower_name);
CREATE INDEX IF NOT EXISTS idx_credit_facilities_status ON credit_facilities(status);
CREATE INDEX IF NOT EXISTS idx_credit_facilities_maturity ON credit_facilities(maturity_date);
CREATE INDEX IF NOT EXISTS idx_credit_covenants_facility ON credit_covenants(credit_facility_id);
CREATE INDEX IF NOT EXISTS idx_financial_statements_facility ON financial_statements(credit_facility_id);
CREATE INDEX IF NOT EXISTS idx_financial_statements_period ON financial_statements(period_end_date);
CREATE INDEX IF NOT EXISTS idx_covenant_tests_facility ON covenant_tests(credit_facility_id);
CREATE INDEX IF NOT EXISTS idx_covenant_tests_result ON covenant_tests(test_result);
CREATE INDEX IF NOT EXISTS idx_borrowing_base_facility ON borrowing_base_calculations(credit_facility_id);
CREATE INDEX IF NOT EXISTS idx_credit_draws_facility ON credit_draws(credit_facility_id);
CREATE INDEX IF NOT EXISTS idx_credit_draws_status ON credit_draws(status);

-- Treasury indexes
CREATE INDEX IF NOT EXISTS idx_funds_status ON funds(status);
CREATE INDEX IF NOT EXISTS idx_funds_vintage ON funds(vintage_year);
CREATE INDEX IF NOT EXISTS idx_limited_partners_name ON limited_partners(legal_name);
CREATE INDEX IF NOT EXISTS idx_limited_partners_kyc ON limited_partners(kyc_status);
CREATE INDEX IF NOT EXISTS idx_lp_bank_accounts_lp ON lp_bank_accounts(lp_id);
CREATE INDEX IF NOT EXISTS idx_lp_commitments_lp ON lp_commitments(lp_id);
CREATE INDEX IF NOT EXISTS idx_lp_commitments_fund ON lp_commitments(fund_id);
CREATE INDEX IF NOT EXISTS idx_capital_calls_fund ON capital_calls(fund_id);
CREATE INDEX IF NOT EXISTS idx_capital_calls_status ON capital_calls(status);
CREATE INDEX IF NOT EXISTS idx_capital_call_items_call ON capital_call_items(capital_call_id);
CREATE INDEX IF NOT EXISTS idx_capital_call_items_lp ON capital_call_items(lp_id);
CREATE INDEX IF NOT EXISTS idx_distributions_fund ON distributions(fund_id);
CREATE INDEX IF NOT EXISTS idx_distributions_status ON distributions(status);
CREATE INDEX IF NOT EXISTS idx_distribution_items_dist ON distribution_items(distribution_id);
CREATE INDEX IF NOT EXISTS idx_distribution_items_lp ON distribution_items(lp_id);

-- Import indexes
CREATE INDEX IF NOT EXISTS idx_data_imports_type ON data_imports(import_type);
CREATE INDEX IF NOT EXISTS idx_data_imports_status ON data_imports(status);
CREATE INDEX IF NOT EXISTS idx_data_imports_facility ON data_imports(credit_facility_id);
CREATE INDEX IF NOT EXISTS idx_data_imports_fund ON data_imports(fund_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE credit_facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_covenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE covenant_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE borrowing_base_calculations ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_draws ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE funds ENABLE ROW LEVEL SECURITY;
ALTER TABLE limited_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE lp_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE lp_commitments ENABLE ROW LEVEL SECURITY;
ALTER TABLE capital_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE capital_call_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE distribution_items ENABLE ROW LEVEL SECURITY;

-- Demo data policies (allow all for demo)
CREATE POLICY "Allow all for demo credit_facilities" ON credit_facilities FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo credit_covenants" ON credit_covenants FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo financial_statements" ON financial_statements FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo covenant_tests" ON covenant_tests FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo borrowing_base_calculations" ON borrowing_base_calculations FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo credit_draws" ON credit_draws FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo data_imports" ON data_imports FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo funds" ON funds FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo limited_partners" ON limited_partners FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo lp_bank_accounts" ON lp_bank_accounts FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo lp_commitments" ON lp_commitments FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo capital_calls" ON capital_calls FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo capital_call_items" ON capital_call_items FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo distributions" ON distributions FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo distribution_items" ON distribution_items FOR ALL USING (is_demo = true);
