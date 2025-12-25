-- =====================================================
-- PIVT Private Credit & Treasury Module Schema
-- Migration: 20241223300001_credit_treasury_schema.sql
-- =====================================================

-- =====================================================
-- PART ONE: PRIVATE CREDIT MODULE TABLES
-- =====================================================

-- Credit Agreements - Extracted terms from credit agreement PDFs
CREATE TABLE IF NOT EXISTS credit_agreements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
    borrower_name TEXT NOT NULL,
    borrower_entity_type TEXT,
    agreement_date DATE,
    effective_date DATE,
    maturity_date DATE,
    facility_type TEXT, -- 'revolver', 'term_loan', 'abl', 'unitranche'
    principal_amount NUMERIC(20, 2),
    currency TEXT DEFAULT 'USD',
    interest_rate_type TEXT, -- 'fixed', 'floating'
    base_rate TEXT, -- 'SOFR', 'Prime', 'LIBOR'
    spread_bps INTEGER, -- basis points over base rate
    floor_rate NUMERIC(6, 4),
    cap_rate NUMERIC(6, 4),
    pik_rate NUMERIC(6, 4),
    current_outstanding NUMERIC(20, 2) DEFAULT 0,
    available_commitment NUMERIC(20, 2),
    extracted_terms JSONB, -- Full extracted terms from AI
    extraction_confidence NUMERIC(5, 2),
    extraction_status TEXT DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed', 'needs_review'
    document_id UUID,
    status TEXT DEFAULT 'active', -- 'active', 'amended', 'matured', 'defaulted', 'terminated'
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Credit Covenants - Individual covenants extracted from agreements
CREATE TABLE IF NOT EXISTS credit_covenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_agreement_id UUID REFERENCES credit_agreements(id) ON DELETE CASCADE,
    covenant_name TEXT NOT NULL,
    covenant_type TEXT NOT NULL, -- 'financial', 'reporting', 'affirmative', 'negative'
    covenant_category TEXT, -- 'leverage', 'coverage', 'liquidity', 'capex', 'ebitda'
    definition JSONB, -- Full definition including calculation methodology
    threshold_value NUMERIC(20, 4),
    threshold_operator TEXT, -- 'less_than', 'greater_than', 'less_than_or_equal', 'greater_than_or_equal', 'between'
    threshold_min NUMERIC(20, 4), -- For 'between' operator
    threshold_max NUMERIC(20, 4), -- For 'between' operator
    testing_frequency TEXT, -- 'monthly', 'quarterly', 'annually'
    reporting_deadline_days INTEGER, -- Days after period end
    cure_period_days INTEGER,
    cure_rights TEXT, -- Description of cure provisions
    grace_period_days INTEGER,
    extraction_confidence NUMERIC(5, 2),
    is_active BOOLEAN DEFAULT true,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Financial Statements - Extracted from uploaded financials
CREATE TABLE IF NOT EXISTS financial_statements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_agreement_id UUID REFERENCES credit_agreements(id) ON DELETE CASCADE,
    document_id UUID,
    period_type TEXT NOT NULL, -- 'monthly', 'quarterly', 'annual'
    period_start_date DATE,
    period_end_date DATE NOT NULL,
    fiscal_year INTEGER,
    fiscal_quarter INTEGER,
    -- Income Statement
    revenue NUMERIC(20, 2),
    cost_of_goods_sold NUMERIC(20, 2),
    gross_profit NUMERIC(20, 2),
    operating_expenses NUMERIC(20, 2),
    operating_income NUMERIC(20, 2),
    depreciation NUMERIC(20, 2),
    amortization NUMERIC(20, 2),
    ebitda NUMERIC(20, 2),
    interest_expense NUMERIC(20, 2),
    tax_expense NUMERIC(20, 2),
    net_income NUMERIC(20, 2),
    -- Balance Sheet
    total_assets NUMERIC(20, 2),
    current_assets NUMERIC(20, 2),
    cash_and_equivalents NUMERIC(20, 2),
    accounts_receivable NUMERIC(20, 2),
    inventory NUMERIC(20, 2),
    total_liabilities NUMERIC(20, 2),
    current_liabilities NUMERIC(20, 2),
    accounts_payable NUMERIC(20, 2),
    total_debt NUMERIC(20, 2),
    senior_debt NUMERIC(20, 2),
    subordinated_debt NUMERIC(20, 2),
    shareholders_equity NUMERIC(20, 2),
    -- Cash Flow
    operating_cash_flow NUMERIC(20, 2),
    capital_expenditures NUMERIC(20, 2),
    free_cash_flow NUMERIC(20, 2),
    -- Full extracted data
    extracted_data JSONB,
    extraction_confidence NUMERIC(5, 2),
    extraction_status TEXT DEFAULT 'pending',
    submitted_at TIMESTAMPTZ,
    due_date DATE,
    is_audited BOOLEAN DEFAULT false,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Covenant Tests - Results of covenant calculations
CREATE TABLE IF NOT EXISTS covenant_tests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_agreement_id UUID REFERENCES credit_agreements(id) ON DELETE CASCADE,
    covenant_id UUID REFERENCES credit_covenants(id) ON DELETE CASCADE,
    financial_statement_id UUID REFERENCES financial_statements(id) ON DELETE CASCADE,
    test_date DATE NOT NULL,
    test_period TEXT, -- 'Q1 2024', 'FY 2024', etc.
    calculated_value NUMERIC(20, 4),
    threshold_value NUMERIC(20, 4),
    cushion_amount NUMERIC(20, 4), -- Absolute difference
    cushion_percentage NUMERIC(8, 4), -- Percentage headroom
    pass_fail TEXT NOT NULL, -- 'pass', 'fail', 'near_breach'
    near_breach_threshold NUMERIC(5, 2) DEFAULT 15.00, -- Percentage threshold for near-breach
    calculation_details JSONB, -- Full breakdown of calculation
    calculation_formula TEXT, -- Human-readable formula
    inputs_used JSONB, -- Which line items were used
    adjustments_applied JSONB, -- Any add-backs or adjustments
    prior_period_value NUMERIC(20, 4),
    trend TEXT, -- 'improving', 'declining', 'stable'
    reviewed_by UUID,
    reviewed_at TIMESTAMPTZ,
    review_notes TEXT,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Borrowing Base Calculations
CREATE TABLE IF NOT EXISTS borrowing_base_calculations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_agreement_id UUID REFERENCES credit_agreements(id) ON DELETE CASCADE,
    calculation_date DATE NOT NULL,
    -- Accounts Receivable
    gross_ar NUMERIC(20, 2),
    ineligible_ar_over_90_days NUMERIC(20, 2),
    ineligible_ar_concentration NUMERIC(20, 2),
    ineligible_ar_intercompany NUMERIC(20, 2),
    ineligible_ar_foreign NUMERIC(20, 2),
    ineligible_ar_government NUMERIC(20, 2),
    ineligible_ar_other NUMERIC(20, 2),
    eligible_ar NUMERIC(20, 2),
    ar_advance_rate NUMERIC(5, 2),
    ar_availability NUMERIC(20, 2),
    -- Inventory
    gross_inventory NUMERIC(20, 2),
    ineligible_inventory_slow_moving NUMERIC(20, 2),
    ineligible_inventory_wip NUMERIC(20, 2),
    ineligible_inventory_obsolete NUMERIC(20, 2),
    ineligible_inventory_other NUMERIC(20, 2),
    eligible_inventory NUMERIC(20, 2),
    inventory_advance_rate NUMERIC(5, 2),
    inventory_availability NUMERIC(20, 2),
    -- Equipment (if applicable)
    equipment_value NUMERIC(20, 2),
    equipment_advance_rate NUMERIC(5, 2),
    equipment_availability NUMERIC(20, 2),
    -- Totals
    gross_availability NUMERIC(20, 2),
    reserves NUMERIC(20, 2),
    net_availability NUMERIC(20, 2),
    current_outstanding NUMERIC(20, 2),
    excess_availability NUMERIC(20, 2),
    -- Details
    calculation_details JSONB,
    ar_aging_data JSONB,
    inventory_data JSONB,
    concentration_analysis JSONB,
    document_id UUID,
    certified_by TEXT,
    certified_at TIMESTAMPTZ,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Credit Draws - Loan draw requests and funding
CREATE TABLE IF NOT EXISTS credit_draws (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_agreement_id UUID REFERENCES credit_agreements(id) ON DELETE CASCADE,
    draw_number INTEGER,
    request_date DATE NOT NULL,
    requested_amount NUMERIC(20, 2) NOT NULL,
    approved_amount NUMERIC(20, 2),
    purpose TEXT,
    draw_type TEXT, -- 'initial', 'subsequent', 'protective_advance'
    -- Validation
    borrowing_base_id UUID REFERENCES borrowing_base_calculations(id),
    availability_at_request NUMERIC(20, 2),
    passes_availability_test BOOLEAN,
    passes_covenant_test BOOLEAN,
    validation_details JSONB,
    -- Processing
    status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'funded', 'cancelled'
    approved_by UUID,
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    -- Funding
    funded_date DATE,
    funded_amount NUMERIC(20, 2),
    wire_reference TEXT,
    wire_status TEXT,
    bank_account_id UUID,
    -- Audit
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Credit Payments - Interest and principal payments
CREATE TABLE IF NOT EXISTS credit_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_agreement_id UUID REFERENCES credit_agreements(id) ON DELETE CASCADE,
    payment_date DATE NOT NULL,
    due_date DATE,
    payment_type TEXT NOT NULL, -- 'interest', 'principal', 'fee', 'prepayment'
    scheduled_amount NUMERIC(20, 2),
    actual_amount NUMERIC(20, 2),
    -- Interest details
    interest_period_start DATE,
    interest_period_end DATE,
    principal_balance NUMERIC(20, 2),
    interest_rate NUMERIC(8, 4),
    day_count_convention TEXT, -- 'actual/360', 'actual/365', '30/360'
    interest_calculation JSONB,
    -- Payment tracking
    status TEXT DEFAULT 'scheduled', -- 'scheduled', 'due', 'received', 'overdue', 'waived'
    received_date DATE,
    received_amount NUMERIC(20, 2),
    variance NUMERIC(20, 2),
    wire_reference TEXT,
    applied_to JSONB, -- How payment was applied
    -- Audit
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Credit Alerts - Automated alerts for credit events
CREATE TABLE IF NOT EXISTS credit_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_agreement_id UUID REFERENCES credit_agreements(id) ON DELETE CASCADE,
    alert_type TEXT NOT NULL, -- 'covenant_breach', 'near_breach', 'payment_due', 'payment_overdue', 'reporting_due', 'reporting_overdue', 'maturity_approaching'
    severity TEXT NOT NULL, -- 'critical', 'high', 'medium', 'low'
    title TEXT NOT NULL,
    description TEXT,
    related_entity_type TEXT, -- 'covenant_test', 'payment', 'financial_statement'
    related_entity_id UUID,
    due_date DATE,
    days_until_due INTEGER,
    is_acknowledged BOOLEAN DEFAULT false,
    acknowledged_by UUID,
    acknowledged_at TIMESTAMPTZ,
    is_resolved BOOLEAN DEFAULT false,
    resolved_by UUID,
    resolved_at TIMESTAMPTZ,
    resolution_notes TEXT,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- PART TWO: TREASURY MODULE TABLES
-- =====================================================

-- Funds - Private equity/credit funds
CREATE TABLE IF NOT EXISTS funds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    legal_name TEXT,
    fund_type TEXT, -- 'private_equity', 'private_credit', 'venture', 'real_estate', 'hedge'
    vintage_year INTEGER,
    target_size NUMERIC(20, 2),
    hard_cap NUMERIC(20, 2),
    total_commitments NUMERIC(20, 2) DEFAULT 0,
    total_called NUMERIC(20, 2) DEFAULT 0,
    total_distributed NUMERIC(20, 2) DEFAULT 0,
    total_nav NUMERIC(20, 2) DEFAULT 0,
    status TEXT DEFAULT 'fundraising', -- 'fundraising', 'investing', 'harvesting', 'liquidating', 'closed'
    investment_period_end DATE,
    fund_term_end DATE,
    -- LPA terms
    lpa_document_id UUID,
    extracted_terms JSONB,
    management_fee_rate NUMERIC(5, 4),
    carried_interest_rate NUMERIC(5, 4),
    preferred_return_rate NUMERIC(5, 4),
    gp_commitment_percentage NUMERIC(5, 4),
    waterfall_structure JSONB, -- Full waterfall definition
    -- Contacts
    gp_entity_name TEXT,
    administrator_name TEXT,
    custodian_name TEXT,
    legal_counsel TEXT,
    auditor TEXT,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Limited Partners - LP records
CREATE TABLE IF NOT EXISTS limited_partners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fund_id UUID REFERENCES funds(id) ON DELETE CASCADE,
    legal_name TEXT NOT NULL,
    short_name TEXT,
    entity_type TEXT, -- 'individual', 'corporation', 'partnership', 'llc', 'trust', 'pension', 'endowment', 'sovereign_wealth', 'fund_of_funds'
    tax_status TEXT, -- 'us_taxable', 'us_tax_exempt', 'foreign_taxable', 'foreign_tax_exempt'
    tax_id TEXT, -- Encrypted
    erisa_status TEXT, -- 'erisa', 'non_erisa', 'benefit_plan_investor'
    erisa_percentage NUMERIC(5, 2),
    -- Commitment
    commitment_amount NUMERIC(20, 2) NOT NULL,
    commitment_date DATE,
    commitment_percentage NUMERIC(8, 6), -- Calculated
    -- Capital account
    total_contributions NUMERIC(20, 2) DEFAULT 0,
    total_distributions NUMERIC(20, 2) DEFAULT 0,
    unfunded_commitment NUMERIC(20, 2),
    current_nav NUMERIC(20, 2) DEFAULT 0,
    preferred_return_accrued NUMERIC(20, 2) DEFAULT 0,
    -- Side letter
    has_side_letter BOOLEAN DEFAULT false,
    side_letter_terms JSONB,
    management_fee_discount NUMERIC(5, 4),
    -- Contact
    primary_contact_name TEXT,
    primary_contact_email TEXT,
    primary_contact_phone TEXT,
    contact_info JSONB,
    mailing_address JSONB,
    -- Status
    status TEXT DEFAULT 'active', -- 'active', 'defaulted', 'transferred', 'redeemed'
    onboarding_status TEXT DEFAULT 'pending', -- 'pending', 'documents_pending', 'verification_pending', 'complete'
    kyc_status TEXT DEFAULT 'pending',
    kyc_completed_at TIMESTAMPTZ,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- LP Bank Accounts - Bank details for distributions
CREATE TABLE IF NOT EXISTS lp_bank_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lp_id UUID REFERENCES limited_partners(id) ON DELETE CASCADE,
    account_holder_name TEXT NOT NULL,
    bank_name TEXT NOT NULL,
    bank_address TEXT,
    routing_number TEXT, -- Should be encrypted in production
    account_number TEXT, -- Should be encrypted in production
    account_type TEXT, -- 'checking', 'savings', 'money_market'
    swift_code TEXT,
    iban TEXT,
    currency TEXT DEFAULT 'USD',
    -- Verification
    verification_status TEXT DEFAULT 'pending', -- 'pending', 'verified', 'failed', 'expired'
    verification_method TEXT, -- 'micro_deposit', 'voided_check', 'bank_letter', 'plaid'
    verified_at TIMESTAMPTZ,
    verified_by UUID,
    verification_details JSONB,
    -- Name matching
    name_match_score NUMERIC(5, 2),
    name_match_status TEXT, -- 'exact', 'close', 'mismatch', 'pending'
    name_match_details JSONB,
    -- Status
    is_primary BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    last_used_at TIMESTAMPTZ,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- LP Documents - Required documents for each LP
CREATE TABLE IF NOT EXISTS lp_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lp_id UUID REFERENCES limited_partners(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL, -- 'subscription_agreement', 'side_letter', 'w9', 'w8ben', 'w8bene', 'accredited_investor', 'aml_kyc', 'bank_verification', 'k1'
    document_id UUID, -- Reference to deal_documents
    file_name TEXT,
    file_url TEXT,
    -- Status
    status TEXT DEFAULT 'pending', -- 'pending', 'received', 'approved', 'rejected', 'expired'
    expiration_date DATE,
    is_expired BOOLEAN DEFAULT false,
    -- Review
    reviewed_by UUID,
    reviewed_at TIMESTAMPTZ,
    review_notes TEXT,
    rejection_reason TEXT,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Capital Calls - Fund-level capital calls
CREATE TABLE IF NOT EXISTS capital_calls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fund_id UUID REFERENCES funds(id) ON DELETE CASCADE,
    call_number INTEGER,
    call_date DATE NOT NULL,
    due_date DATE NOT NULL,
    notice_date DATE,
    -- Amounts
    total_amount NUMERIC(20, 2) NOT NULL,
    investment_amount NUMERIC(20, 2),
    management_fee_amount NUMERIC(20, 2),
    organizational_expense_amount NUMERIC(20, 2),
    other_amount NUMERIC(20, 2),
    -- Purpose
    purpose TEXT,
    investment_name TEXT, -- If for specific investment
    investment_id UUID,
    -- Status
    status TEXT DEFAULT 'draft', -- 'draft', 'approved', 'notices_sent', 'partially_received', 'fully_received', 'closed'
    -- Tracking
    total_received NUMERIC(20, 2) DEFAULT 0,
    total_outstanding NUMERIC(20, 2),
    lps_pending INTEGER DEFAULT 0,
    lps_received INTEGER DEFAULT 0,
    lps_overdue INTEGER DEFAULT 0,
    -- Approval
    approved_by UUID,
    approved_at TIMESTAMPTZ,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Capital Call Items - Per-LP capital call details
CREATE TABLE IF NOT EXISTS capital_call_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    capital_call_id UUID REFERENCES capital_calls(id) ON DELETE CASCADE,
    lp_id UUID REFERENCES limited_partners(id) ON DELETE CASCADE,
    -- Calculated amounts
    call_amount NUMERIC(20, 2) NOT NULL,
    investment_amount NUMERIC(20, 2),
    management_fee_amount NUMERIC(20, 2),
    organizational_expense_amount NUMERIC(20, 2),
    other_amount NUMERIC(20, 2),
    -- Side letter adjustments
    fee_discount_amount NUMERIC(20, 2),
    adjusted_call_amount NUMERIC(20, 2),
    -- Notice
    notice_sent_at TIMESTAMPTZ,
    notice_document_id UUID,
    -- Status
    status TEXT DEFAULT 'pending', -- 'pending', 'notice_sent', 'received', 'partial', 'overdue', 'defaulted'
    -- Receipt
    received_amount NUMERIC(20, 2),
    received_at TIMESTAMPTZ,
    wire_reference TEXT,
    variance NUMERIC(20, 2),
    variance_reason TEXT,
    -- Reminders
    reminder_count INTEGER DEFAULT 0,
    last_reminder_at TIMESTAMPTZ,
    notes TEXT,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Distributions - Fund-level distributions
CREATE TABLE IF NOT EXISTS distributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fund_id UUID REFERENCES funds(id) ON DELETE CASCADE,
    distribution_number INTEGER,
    distribution_date DATE NOT NULL,
    record_date DATE,
    -- Amounts
    total_amount NUMERIC(20, 2) NOT NULL,
    return_of_capital_amount NUMERIC(20, 2),
    preferred_return_amount NUMERIC(20, 2),
    profit_amount NUMERIC(20, 2),
    -- Source
    distribution_type TEXT, -- 'exit_proceeds', 'dividend', 'interest', 'recapitalization', 'partial_exit'
    source_investment_name TEXT,
    source_investment_id UUID,
    -- Waterfall
    waterfall_calculation JSONB, -- Full waterfall breakdown
    gp_carry_amount NUMERIC(20, 2),
    lp_total_amount NUMERIC(20, 2),
    -- Status
    status TEXT DEFAULT 'draft', -- 'draft', 'calculated', 'approved', 'notices_sent', 'processing', 'completed'
    -- Approval
    approved_by UUID,
    approved_at TIMESTAMPTZ,
    -- Processing
    wires_initiated_at TIMESTAMPTZ,
    wires_completed_at TIMESTAMPTZ,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Distribution Items - Per-LP distribution details
CREATE TABLE IF NOT EXISTS distribution_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    distribution_id UUID REFERENCES distributions(id) ON DELETE CASCADE,
    lp_id UUID REFERENCES limited_partners(id) ON DELETE CASCADE,
    -- Amounts
    gross_amount NUMERIC(20, 2) NOT NULL,
    return_of_capital NUMERIC(20, 2),
    preferred_return NUMERIC(20, 2),
    profit_share NUMERIC(20, 2),
    -- Withholding
    tax_withholding NUMERIC(20, 2),
    withholding_rate NUMERIC(5, 4),
    withholding_type TEXT, -- 'federal', 'state', 'foreign'
    -- Net
    net_amount NUMERIC(20, 2) NOT NULL,
    -- Notice
    notice_sent_at TIMESTAMPTZ,
    notice_document_id UUID,
    -- Wire
    bank_account_id UUID REFERENCES lp_bank_accounts(id),
    wire_status TEXT DEFAULT 'pending', -- 'pending', 'initiated', 'sent', 'confirmed', 'failed', 'returned'
    wire_reference TEXT,
    wire_initiated_at TIMESTAMPTZ,
    wire_confirmed_at TIMESTAMPTZ,
    wire_failure_reason TEXT,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Fund Bank Accounts - Fund's own bank accounts
CREATE TABLE IF NOT EXISTS fund_bank_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fund_id UUID REFERENCES funds(id) ON DELETE CASCADE,
    account_name TEXT NOT NULL,
    account_type TEXT NOT NULL, -- 'operating', 'investment', 'escrow', 'distribution', 'capital_call'
    bank_name TEXT NOT NULL,
    routing_number TEXT,
    account_number TEXT,
    swift_code TEXT,
    currency TEXT DEFAULT 'USD',
    current_balance NUMERIC(20, 2),
    available_balance NUMERIC(20, 2),
    last_balance_update TIMESTAMPTZ,
    is_primary BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cash Transactions - All cash movements
CREATE TABLE IF NOT EXISTS cash_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fund_bank_account_id UUID REFERENCES fund_bank_accounts(id) ON DELETE CASCADE,
    transaction_date DATE NOT NULL,
    value_date DATE,
    amount NUMERIC(20, 2) NOT NULL,
    transaction_type TEXT NOT NULL, -- 'contribution', 'distribution', 'investment', 'exit_proceeds', 'management_fee', 'expense', 'interest', 'dividend', 'transfer'
    direction TEXT NOT NULL, -- 'inflow', 'outflow'
    reference TEXT,
    description TEXT,
    counterparty TEXT,
    -- Matching
    matched_to_type TEXT, -- 'capital_call_item', 'distribution_item', 'credit_draw', 'credit_payment'
    matched_to_id UUID,
    matched_at TIMESTAMPTZ,
    is_matched BOOLEAN DEFAULT false,
    -- Status
    status TEXT DEFAULT 'posted', -- 'pending', 'posted', 'reconciled'
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cash Forecasts - Projected cash flows
CREATE TABLE IF NOT EXISTS cash_forecasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fund_id UUID REFERENCES funds(id) ON DELETE CASCADE,
    forecast_date DATE NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    -- Inflows
    expected_contributions NUMERIC(20, 2),
    expected_interest_income NUMERIC(20, 2),
    expected_principal_payments NUMERIC(20, 2),
    expected_exit_proceeds NUMERIC(20, 2),
    expected_other_inflows NUMERIC(20, 2),
    total_expected_inflows NUMERIC(20, 2),
    -- Outflows
    expected_investments NUMERIC(20, 2),
    expected_distributions NUMERIC(20, 2),
    expected_management_fees NUMERIC(20, 2),
    expected_expenses NUMERIC(20, 2),
    expected_other_outflows NUMERIC(20, 2),
    total_expected_outflows NUMERIC(20, 2),
    -- Position
    beginning_cash NUMERIC(20, 2),
    net_cash_flow NUMERIC(20, 2),
    ending_cash NUMERIC(20, 2),
    minimum_required_balance NUMERIC(20, 2),
    surplus_shortfall NUMERIC(20, 2),
    -- Details
    forecast_details JSONB,
    assumptions TEXT,
    is_demo BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Credit module indexes
CREATE INDEX IF NOT EXISTS idx_credit_agreements_deal_id ON credit_agreements(deal_id);
CREATE INDEX IF NOT EXISTS idx_credit_agreements_status ON credit_agreements(status);
CREATE INDEX IF NOT EXISTS idx_credit_agreements_is_demo ON credit_agreements(is_demo);
CREATE INDEX IF NOT EXISTS idx_credit_covenants_agreement_id ON credit_covenants(credit_agreement_id);
CREATE INDEX IF NOT EXISTS idx_financial_statements_agreement_id ON financial_statements(credit_agreement_id);
CREATE INDEX IF NOT EXISTS idx_financial_statements_period_end ON financial_statements(period_end_date);
CREATE INDEX IF NOT EXISTS idx_covenant_tests_agreement_id ON covenant_tests(credit_agreement_id);
CREATE INDEX IF NOT EXISTS idx_covenant_tests_covenant_id ON covenant_tests(covenant_id);
CREATE INDEX IF NOT EXISTS idx_covenant_tests_pass_fail ON covenant_tests(pass_fail);
CREATE INDEX IF NOT EXISTS idx_borrowing_base_agreement_id ON borrowing_base_calculations(credit_agreement_id);
CREATE INDEX IF NOT EXISTS idx_credit_draws_agreement_id ON credit_draws(credit_agreement_id);
CREATE INDEX IF NOT EXISTS idx_credit_draws_status ON credit_draws(status);
CREATE INDEX IF NOT EXISTS idx_credit_payments_agreement_id ON credit_payments(credit_agreement_id);
CREATE INDEX IF NOT EXISTS idx_credit_payments_status ON credit_payments(status);
CREATE INDEX IF NOT EXISTS idx_credit_alerts_agreement_id ON credit_alerts(credit_agreement_id);
CREATE INDEX IF NOT EXISTS idx_credit_alerts_severity ON credit_alerts(severity);

-- Treasury module indexes
CREATE INDEX IF NOT EXISTS idx_funds_status ON funds(status);
CREATE INDEX IF NOT EXISTS idx_funds_is_demo ON funds(is_demo);
CREATE INDEX IF NOT EXISTS idx_limited_partners_fund_id ON limited_partners(fund_id);
CREATE INDEX IF NOT EXISTS idx_limited_partners_status ON limited_partners(status);
CREATE INDEX IF NOT EXISTS idx_limited_partners_is_demo ON limited_partners(is_demo);
CREATE INDEX IF NOT EXISTS idx_lp_bank_accounts_lp_id ON lp_bank_accounts(lp_id);
CREATE INDEX IF NOT EXISTS idx_lp_bank_accounts_verification_status ON lp_bank_accounts(verification_status);
CREATE INDEX IF NOT EXISTS idx_lp_documents_lp_id ON lp_documents(lp_id);
CREATE INDEX IF NOT EXISTS idx_lp_documents_status ON lp_documents(status);
CREATE INDEX IF NOT EXISTS idx_capital_calls_fund_id ON capital_calls(fund_id);
CREATE INDEX IF NOT EXISTS idx_capital_calls_status ON capital_calls(status);
CREATE INDEX IF NOT EXISTS idx_capital_call_items_call_id ON capital_call_items(capital_call_id);
CREATE INDEX IF NOT EXISTS idx_capital_call_items_lp_id ON capital_call_items(lp_id);
CREATE INDEX IF NOT EXISTS idx_capital_call_items_status ON capital_call_items(status);
CREATE INDEX IF NOT EXISTS idx_distributions_fund_id ON distributions(fund_id);
CREATE INDEX IF NOT EXISTS idx_distributions_status ON distributions(status);
CREATE INDEX IF NOT EXISTS idx_distribution_items_distribution_id ON distribution_items(distribution_id);
CREATE INDEX IF NOT EXISTS idx_distribution_items_lp_id ON distribution_items(lp_id);
CREATE INDEX IF NOT EXISTS idx_distribution_items_wire_status ON distribution_items(wire_status);
CREATE INDEX IF NOT EXISTS idx_fund_bank_accounts_fund_id ON fund_bank_accounts(fund_id);
CREATE INDEX IF NOT EXISTS idx_cash_transactions_account_id ON cash_transactions(fund_bank_account_id);
CREATE INDEX IF NOT EXISTS idx_cash_transactions_date ON cash_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_cash_transactions_is_matched ON cash_transactions(is_matched);
CREATE INDEX IF NOT EXISTS idx_cash_forecasts_fund_id ON cash_forecasts(fund_id);

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS on all new tables
ALTER TABLE credit_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_covenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE covenant_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE borrowing_base_calculations ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_draws ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE funds ENABLE ROW LEVEL SECURITY;
ALTER TABLE limited_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE lp_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE lp_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE capital_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE capital_call_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE distribution_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE fund_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_forecasts ENABLE ROW LEVEL SECURITY;

-- Demo data policies (allow all for demo data)
CREATE POLICY "Allow all for demo credit_agreements" ON credit_agreements FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo credit_covenants" ON credit_covenants FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo financial_statements" ON financial_statements FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo covenant_tests" ON covenant_tests FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo borrowing_base_calculations" ON borrowing_base_calculations FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo credit_draws" ON credit_draws FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo credit_payments" ON credit_payments FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo credit_alerts" ON credit_alerts FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo funds" ON funds FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo limited_partners" ON limited_partners FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo lp_bank_accounts" ON lp_bank_accounts FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo lp_documents" ON lp_documents FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo capital_calls" ON capital_calls FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo capital_call_items" ON capital_call_items FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo distributions" ON distributions FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo distribution_items" ON distribution_items FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo fund_bank_accounts" ON fund_bank_accounts FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo cash_transactions" ON cash_transactions FOR ALL USING (is_demo = true);
CREATE POLICY "Allow all for demo cash_forecasts" ON cash_forecasts FOR ALL USING (is_demo = true);

-- =====================================================
-- TRIGGERS FOR UPDATED_AT
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to all new tables
CREATE TRIGGER update_credit_agreements_updated_at BEFORE UPDATE ON credit_agreements FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_credit_covenants_updated_at BEFORE UPDATE ON credit_covenants FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_financial_statements_updated_at BEFORE UPDATE ON financial_statements FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_covenant_tests_updated_at BEFORE UPDATE ON covenant_tests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_borrowing_base_calculations_updated_at BEFORE UPDATE ON borrowing_base_calculations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_credit_draws_updated_at BEFORE UPDATE ON credit_draws FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_credit_payments_updated_at BEFORE UPDATE ON credit_payments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_credit_alerts_updated_at BEFORE UPDATE ON credit_alerts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_funds_updated_at BEFORE UPDATE ON funds FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_limited_partners_updated_at BEFORE UPDATE ON limited_partners FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_lp_bank_accounts_updated_at BEFORE UPDATE ON lp_bank_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_lp_documents_updated_at BEFORE UPDATE ON lp_documents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_capital_calls_updated_at BEFORE UPDATE ON capital_calls FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_capital_call_items_updated_at BEFORE UPDATE ON capital_call_items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_distributions_updated_at BEFORE UPDATE ON distributions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_distribution_items_updated_at BEFORE UPDATE ON distribution_items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_fund_bank_accounts_updated_at BEFORE UPDATE ON fund_bank_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_cash_transactions_updated_at BEFORE UPDATE ON cash_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_cash_forecasts_updated_at BEFORE UPDATE ON cash_forecasts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
