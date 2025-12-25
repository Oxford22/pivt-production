/**
 * Sample Data for Credit and Treasury Modules
 * 
 * Realistic demo data for private credit facilities,
 * funds, LPs, capital calls, and distributions.
 */

// ============================================
// PRIVATE CREDIT SAMPLE DATA
// ============================================

export const SAMPLE_CREDIT_AGREEMENTS = [
  {
    id: 'ca_apex_001',
    borrower_name: 'Apex Manufacturing Co.',
    borrower_type: 'portfolio_company',
    facility_type: 'abl_revolver',
    principal_amount: 25000000,
    current_outstanding: 18500000,
    interest_rate: 0.085, // SOFR + 350bps
    interest_rate_type: 'floating',
    base_rate: 'SOFR',
    spread: 0.035,
    origination_date: '2023-06-15',
    maturity_date: '2026-06-30',
    status: 'active',
    covenants: [
      { name: 'Fixed Charge Coverage Ratio', type: 'financial', minimum: 1.10, current_value: 1.25, status: 'compliant' },
      { name: 'Leverage Ratio', type: 'financial', maximum: 4.0, current_value: 3.2, status: 'compliant' },
      { name: 'Minimum EBITDA', type: 'financial', minimum: 5000000, current_value: 6200000, status: 'compliant' },
    ],
    borrowing_base: {
      ar_eligible: 12500000,
      ar_advance_rate: 0.85,
      ar_availability: 10625000,
      inventory_eligible: 8000000,
      inventory_advance_rate: 0.50,
      inventory_availability: 4000000,
      total_availability: 14625000,
      less_outstanding: 18500000,
      net_availability: -3875000, // Overadvance
      last_certificate_date: '2024-12-15',
    },
  },
  {
    id: 'ca_techflow_002',
    borrower_name: 'TechFlow Solutions',
    borrower_type: 'portfolio_company',
    facility_type: 'term_loan',
    principal_amount: 15000000,
    current_outstanding: 12000000,
    interest_rate: 0.095,
    interest_rate_type: 'floating',
    base_rate: 'SOFR',
    spread: 0.045,
    origination_date: '2024-03-15',
    maturity_date: '2027-03-15',
    status: 'active',
    covenants: [
      { name: 'Leverage Ratio', type: 'financial', maximum: 4.0, current_value: 3.8, status: 'near_breach' },
      { name: 'Interest Coverage Ratio', type: 'financial', minimum: 2.0, current_value: 2.3, status: 'compliant' },
      { name: 'Minimum Liquidity', type: 'financial', minimum: 2000000, current_value: 2500000, status: 'compliant' },
    ],
    amortization_schedule: [
      { date: '2025-03-15', principal: 750000, interest: 285000 },
      { date: '2025-09-15', principal: 750000, interest: 267750 },
      { date: '2026-03-15', principal: 750000, interest: 250500 },
      { date: '2026-09-15', principal: 750000, interest: 233250 },
      { date: '2027-03-15', principal: 9000000, interest: 216000 }, // Balloon
    ],
  },
  {
    id: 'ca_healthcare_003',
    borrower_name: 'Healthcare Partners LLC',
    borrower_type: 'portfolio_company',
    facility_type: 'abl_revolver',
    principal_amount: 35000000,
    current_outstanding: 22000000,
    interest_rate: 0.08,
    interest_rate_type: 'floating',
    base_rate: 'SOFR',
    spread: 0.03,
    origination_date: '2022-12-31',
    maturity_date: '2025-12-31',
    status: 'active',
    covenants: [
      { name: 'Fixed Charge Coverage Ratio', type: 'financial', minimum: 1.15, current_value: 1.45, status: 'compliant' },
      { name: 'Leverage Ratio', type: 'financial', maximum: 3.5, current_value: 2.8, status: 'compliant' },
    ],
    borrowing_base: {
      ar_eligible: 28000000,
      ar_advance_rate: 0.85,
      ar_availability: 23800000,
      inventory_eligible: 12000000,
      inventory_advance_rate: 0.50,
      inventory_availability: 6000000,
      total_availability: 29800000,
      less_outstanding: 22000000,
      net_availability: 7800000,
      last_certificate_date: '2024-12-10',
    },
  },
  {
    id: 'ca_precision_004',
    borrower_name: 'Precision Components Inc.',
    borrower_type: 'portfolio_company',
    facility_type: 'term_loan',
    principal_amount: 8000000,
    current_outstanding: 6500000,
    interest_rate: 0.10,
    interest_rate_type: 'fixed',
    origination_date: '2023-09-30',
    maturity_date: '2026-09-30',
    status: 'active',
    covenants: [
      { name: 'Fixed Charge Coverage Ratio', type: 'financial', minimum: 1.10, current_value: 0.95, status: 'breach' },
      { name: 'Leverage Ratio', type: 'financial', maximum: 4.5, current_value: 4.2, status: 'compliant' },
    ],
    breach_details: {
      covenant_name: 'Fixed Charge Coverage Ratio',
      required: 1.10,
      actual: 0.95,
      breach_date: '2024-12-01',
      cure_period_days: 30,
      cure_deadline: '2024-12-31',
      remediation_plan: 'Equity cure of $500K from sponsor',
    },
  },
];

export const SAMPLE_CREDIT_DRAWS = [
  {
    id: 'draw_001',
    credit_agreement_id: 'ca_apex_001',
    draw_number: 'DRW-2024-015',
    request_date: '2024-12-18',
    amount_requested: 2500000,
    approved_amount: 2500000,
    purpose: 'Working capital for seasonal inventory build',
    status: 'funded',
    funded_date: '2024-12-20',
    wire_reference: 'APEX-DRW-2024-015-WF',
  },
  {
    id: 'draw_002',
    credit_agreement_id: 'ca_healthcare_003',
    draw_number: 'DRW-2024-016',
    request_date: '2024-12-22',
    amount_requested: 3000000,
    approved_amount: null,
    purpose: 'Equipment acquisition',
    status: 'pending_approval',
    validation_results: {
      availability_check: 'pass',
      covenant_check: 'pass',
      documentation_check: 'pending',
    },
  },
];

// ============================================
// TREASURY SAMPLE DATA
// ============================================

export const SAMPLE_FUNDS = [
  {
    id: 'fund_gep_vii',
    name: 'Growth Equity Partners VII',
    fund_type: 'private_equity',
    vintage_year: 2022,
    total_commitments: 500000000,
    total_called: 325000000,
    total_distributed: 85000000,
    nav: 380000000,
    management_fee_rate: 0.02,
    carried_interest_rate: 0.20,
    preferred_return: 0.08,
    status: 'active',
    investment_period_end: '2027-06-30',
    fund_term_end: '2032-06-30',
    gp_commitment: 10000000,
    lp_count: 42,
  },
  {
    id: 'fund_gep_vi',
    name: 'Growth Equity Partners VI',
    fund_type: 'private_equity',
    vintage_year: 2019,
    total_commitments: 400000000,
    total_called: 380000000,
    total_distributed: 220000000,
    nav: 420000000,
    management_fee_rate: 0.02,
    carried_interest_rate: 0.20,
    preferred_return: 0.08,
    status: 'active',
    investment_period_end: '2024-03-31',
    fund_term_end: '2029-03-31',
    gp_commitment: 8000000,
    lp_count: 38,
  },
  {
    id: 'fund_credit_ii',
    name: 'Direct Lending Fund II',
    fund_type: 'private_credit',
    vintage_year: 2023,
    total_commitments: 300000000,
    total_called: 180000000,
    total_distributed: 25000000,
    nav: 185000000,
    management_fee_rate: 0.015,
    carried_interest_rate: 0.15,
    preferred_return: 0.07,
    status: 'active',
    investment_period_end: '2026-12-31',
    fund_term_end: '2030-12-31',
    gp_commitment: 6000000,
    lp_count: 28,
  },
  {
    id: 'fund_gep_v',
    name: 'Growth Equity Partners V',
    fund_type: 'private_equity',
    vintage_year: 2016,
    total_commitments: 350000000,
    total_called: 350000000,
    total_distributed: 520000000,
    nav: 45000000,
    management_fee_rate: 0.02,
    carried_interest_rate: 0.20,
    preferred_return: 0.08,
    status: 'harvesting',
    investment_period_end: '2021-06-30',
    fund_term_end: '2026-06-30',
    gp_commitment: 7000000,
    lp_count: 35,
  },
];

export const SAMPLE_LIMITED_PARTNERS = [
  {
    id: 'lp_evergreen_001',
    legal_name: 'Evergreen Capital Partners, LP',
    entity_type: 'limited_partnership',
    investor_type: 'pension_fund',
    contact_name: 'Sarah Johnson',
    contact_email: 'sjohnson@evergreencap.com',
    contact_phone: '+1 (212) 555-0101',
    address: '350 Park Avenue, New York, NY 10022',
    tax_id: '**-***4567',
    kyc_status: 'verified',
    accredited_status: 'qualified_purchaser',
    commitments: [
      { fund_id: 'fund_gep_vii', commitment: 25000000, called: 16250000, distributed: 4250000 },
      { fund_id: 'fund_gep_vi', commitment: 20000000, called: 19000000, distributed: 11000000 },
      { fund_id: 'fund_credit_ii', commitment: 15000000, called: 9000000, distributed: 1250000 },
    ],
    bank_accounts: [
      {
        id: 'ba_001',
        bank_name: 'JPMorgan Chase',
        account_type: 'checking',
        routing_number: '021000021',
        account_number_masked: '****7890',
        account_holder_name: 'Evergreen Capital Partners, LP',
        is_primary: true,
        verification_status: 'verified',
        verified_date: '2024-01-15',
      },
    ],
  },
  {
    id: 'lp_pacific_002',
    legal_name: 'Pacific Institutional Investors',
    entity_type: 'corporation',
    investor_type: 'endowment',
    contact_name: 'Michael Chen',
    contact_email: 'mchen@pacificinst.org',
    contact_phone: '+1 (415) 555-0202',
    address: '100 California Street, San Francisco, CA 94111',
    tax_id: '**-***8901',
    kyc_status: 'verified',
    accredited_status: 'qualified_purchaser',
    commitments: [
      { fund_id: 'fund_gep_vii', commitment: 50000000, called: 32500000, distributed: 8500000 },
      { fund_id: 'fund_gep_vi', commitment: 40000000, called: 38000000, distributed: 22000000 },
    ],
    bank_accounts: [
      {
        id: 'ba_002',
        bank_name: 'Bank of America',
        account_type: 'checking',
        routing_number: '026009593',
        account_number_masked: '****3456',
        account_holder_name: 'Pacific Institutional Investors',
        is_primary: true,
        verification_status: 'verified',
        verified_date: '2024-02-20',
      },
    ],
  },
  {
    id: 'lp_midwest_003',
    legal_name: 'Midwest Family Office LLC',
    entity_type: 'llc',
    investor_type: 'family_office',
    contact_name: 'Robert Williams',
    contact_email: 'rwilliams@midwestfo.com',
    contact_phone: '+1 (312) 555-0303',
    address: '233 S Wacker Drive, Chicago, IL 60606',
    tax_id: '**-***2345',
    kyc_status: 'verified',
    accredited_status: 'accredited_investor',
    commitments: [
      { fund_id: 'fund_gep_vii', commitment: 10000000, called: 6500000, distributed: 1700000 },
      { fund_id: 'fund_credit_ii', commitment: 8000000, called: 4800000, distributed: 670000 },
    ],
    bank_accounts: [
      {
        id: 'ba_003',
        bank_name: 'Northern Trust',
        account_type: 'checking',
        routing_number: '071000152',
        account_number_masked: '****6789',
        account_holder_name: 'Midwest Family Office LLC',
        is_primary: true,
        verification_status: 'verified',
        verified_date: '2024-03-10',
      },
    ],
  },
];

export const SAMPLE_CAPITAL_CALLS = [
  {
    id: 'cc_gep_vii_013',
    fund_id: 'fund_gep_vii',
    call_number: 13,
    call_date: '2024-12-15',
    due_date: '2025-01-15',
    purpose: 'Investment in TechCo Holdings acquisition',
    total_amount: 25000000,
    total_received: 0,
    status: 'approved',
    items: [
      { lp_id: 'lp_evergreen_001', amount: 1250000, status: 'pending' },
      { lp_id: 'lp_pacific_002', amount: 2500000, status: 'pending' },
      { lp_id: 'lp_midwest_003', amount: 500000, status: 'pending' },
      // ... more LPs
    ],
  },
  {
    id: 'cc_credit_ii_008',
    fund_id: 'fund_credit_ii',
    call_number: 8,
    call_date: '2024-12-01',
    due_date: '2024-12-20',
    purpose: 'New loan origination - Healthcare Services Co.',
    total_amount: 15000000,
    total_received: 12500000,
    status: 'partially_received',
    items: [
      { lp_id: 'lp_evergreen_001', amount: 750000, status: 'received', received_date: '2024-12-18' },
      { lp_id: 'lp_midwest_003', amount: 400000, status: 'received', received_date: '2024-12-19' },
      // ... more LPs
    ],
  },
];

export const SAMPLE_DISTRIBUTIONS = [
  {
    id: 'dist_gep_vi_007',
    fund_id: 'fund_gep_vi',
    distribution_number: 7,
    distribution_date: '2024-12-15',
    distribution_type: 'proceeds',
    source: 'Sale of Portfolio Company - DataTech Inc.',
    gross_amount: 45000000,
    management_fee_offset: 0,
    carried_interest: 7200000, // 20% of profits above pref
    net_amount: 37800000,
    status: 'completed',
    completed_date: '2024-12-18',
    items: [
      { lp_id: 'lp_evergreen_001', gross: 2250000, carried: 360000, net: 1890000, status: 'completed' },
      { lp_id: 'lp_pacific_002', gross: 4500000, carried: 720000, net: 3780000, status: 'completed' },
      // ... more LPs
    ],
  },
  {
    id: 'dist_gep_vii_003',
    fund_id: 'fund_gep_vii',
    distribution_number: 3,
    distribution_date: '2024-12-20',
    distribution_type: 'recapitalization',
    source: 'Dividend recap - HealthTech Solutions',
    gross_amount: 12000000,
    management_fee_offset: 0,
    carried_interest: 0, // No carry yet - still below pref
    net_amount: 12000000,
    status: 'approved',
    items: [
      { lp_id: 'lp_evergreen_001', gross: 600000, carried: 0, net: 600000, status: 'pending' },
      { lp_id: 'lp_pacific_002', gross: 1200000, carried: 0, net: 1200000, status: 'pending' },
      { lp_id: 'lp_midwest_003', gross: 240000, carried: 0, net: 240000, status: 'pending' },
      // ... more LPs
    ],
  },
];

// ============================================
// UNIFIED SAMPLE DATA EXPORT
// ============================================

export const CREDIT_TREASURY_SAMPLE_DATA = {
  credit: {
    agreements: SAMPLE_CREDIT_AGREEMENTS,
    draws: SAMPLE_CREDIT_DRAWS,
  },
  treasury: {
    funds: SAMPLE_FUNDS,
    limitedPartners: SAMPLE_LIMITED_PARTNERS,
    capitalCalls: SAMPLE_CAPITAL_CALLS,
    distributions: SAMPLE_DISTRIBUTIONS,
  },
};

export default CREDIT_TREASURY_SAMPLE_DATA;
