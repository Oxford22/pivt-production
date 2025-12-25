/**
 * Project FORGE - IronGate Industrial Services Demo Deal Data
 * $175mm Unitranche + $25mm RCF for Industrial Services Company
 * Based on synthetic DealPack and Deal Memo documents (PC-UT-001)
 */

import type { DemoDeal, DemoRecipient, DemoDiscrepancy, DemoDocument, DemoAuditEvent } from '../demoStore';

// Extended types for Credit module
export interface ForgeFacility {
  id: string;
  name: string;
  type: 'unitranche' | 'revolver' | 'ddtl' | 'term_loan';
  commitment: number;
  drawn: number;
  available: number;
  rate: string;
  spread: number;
  floor: number;
  maturity: string;
  amortization: string;
  oid: number;
  status: 'active' | 'pending' | 'closed';
}

export interface ForgeCovenant {
  id: string;
  name: string;
  type: 'financial' | 'reporting' | 'negative';
  threshold: string;
  currentValue: string;
  status: 'compliant' | 'watch' | 'near_breach' | 'breach';
  testFrequency: 'monthly' | 'quarterly' | 'annual';
  nextTestDate: string;
}

export interface ForgeBorrower {
  id: string;
  legalName: string;
  sponsor: string;
  industry: string;
  geography: string;
  description: string;
  metrics: {
    revenueLTM: number;
    ebitdaLTM: number;
    ebitdaMargin: number;
    ev: number;
    newDebt: number;
    leverage: number;
    fieldTechnicians: number;
    utilization: number;
    backlog: number;
  };
  financialProjections: {
    year: string;
    revenue: number;
    ebitda: number;
    ebitdaMargin: number;
  }[];
}

// ============================================
// PROJECT FORGE - DEAL DATA
// ============================================

export const FORGE_DEAL: DemoDeal = {
  id: 'demo_deal_forge',
  name: 'Project FORGE - IronGate Industrial Services',
  type: 'asset_sale',
  description: 'Senior secured unitranche credit facility for IronGate Industrial Services, LLC - industrial services provider serving Texas/Gulf Coast region with stable contracted revenue',
  purchasePrice: 200000000, // Total facility size ($175mm TL + $25mm RCF)
  escrowAmount: 0,
  phase: 'verification',
  status: 'needs_attention',
  buyer: {
    name: 'KKR Private Credit',
    counsel: 'Simpson Thacher & Bartlett LLP',
  },
  seller: {
    name: 'IronGate Industrial Services, LLC',
    counsel: 'Kirkland & Ellis LLP',
  },
};

export const FORGE_BORROWER: ForgeBorrower = {
  id: 'borrower_irongate',
  legalName: 'IronGate Industrial Services, LLC',
  sponsor: 'Summit Ridge Partners',
  industry: 'Industrial Services',
  geography: 'US (Texas / Gulf Coast)',
  description: 'Industrial services provider with stable contracted revenue, defensible market position, and lender-friendly structural protections. Base case de-levers through modest amortization and free cash flow.',
  metrics: {
    revenueLTM: 120400000,
    ebitdaLTM: 22100000,
    ebitdaMargin: 18.4,
    ev: 165000000,
    newDebt: 175000000,
    leverage: 7.9, // $175mm / $22.1mm EBITDA
    fieldTechnicians: 276,
    utilization: 77.5,
    backlog: 48000000,
  },
  financialProjections: [
    { year: 'FY2023', revenue: 103.6, ebitda: 12.4, ebitdaMargin: 12.0 },
    { year: 'FY2024', revenue: 109.7, ebitda: 13.2, ebitdaMargin: 12.0 },
    { year: 'FY2025', revenue: 120.4, ebitda: 14.4, ebitdaMargin: 12.0 },
    { year: 'FY2026', revenue: 126.9, ebitda: 15.2, ebitdaMargin: 12.0 },
    { year: 'FY2027', revenue: 136.5, ebitda: 16.4, ebitdaMargin: 12.0 },
    { year: 'FY2028', revenue: 143.4, ebitda: 17.2, ebitdaMargin: 12.0 },
  ],
};

export const FORGE_FACILITIES: ForgeFacility[] = [
  {
    id: 'fac_forge_unitranche',
    name: 'Unitranche Term Loan',
    type: 'unitranche',
    commitment: 175000000,
    drawn: 175000000,
    available: 0,
    rate: 'SOFR 1M + 5.75%',
    spread: 5.75,
    floor: 1.00,
    maturity: '2033-02-14',
    amortization: '1.0% p.a.',
    oid: 2.00,
    status: 'pending',
  },
  {
    id: 'fac_forge_rcf',
    name: 'Revolving Credit Facility',
    type: 'revolver',
    commitment: 25000000,
    drawn: 5000000,
    available: 20000000,
    rate: 'SOFR 1M + 3.50%',
    spread: 3.50,
    floor: 1.00,
    maturity: '2031-02-14',
    amortization: 'N/A - Revolving',
    oid: 0,
    status: 'pending',
  },
];

export const FORGE_COVENANTS: ForgeCovenant[] = [
  {
    id: 'cov_forge_leverage',
    name: 'Net Leverage Ratio',
    type: 'financial',
    threshold: 'Max 6.5x (stepping down)',
    currentValue: '7.9x (closing)',
    status: 'near_breach',
    testFrequency: 'quarterly',
    nextTestDate: '2026-03-31',
  },
  {
    id: 'cov_forge_fccr',
    name: 'Fixed Charge Coverage Ratio',
    type: 'financial',
    threshold: 'Min 1.10x',
    currentValue: '0.85x (projected)',
    status: 'breach',
    testFrequency: 'quarterly',
    nextTestDate: '2026-03-31',
  },
  {
    id: 'cov_forge_liquidity',
    name: 'Minimum Liquidity',
    type: 'financial',
    threshold: '>= $10mm at all times',
    currentValue: '$25mm (RCF availability + cash)',
    status: 'compliant',
    testFrequency: 'monthly',
    nextTestDate: '2026-01-31',
  },
  {
    id: 'cov_forge_reporting',
    name: 'Financial Reporting',
    type: 'reporting',
    threshold: 'Monthly (30d), Quarterly (45d), Annual (90d)',
    currentValue: 'Current',
    status: 'compliant',
    testFrequency: 'monthly',
    nextTestDate: '2026-01-30',
  },
  {
    id: 'cov_forge_capex',
    name: 'Capital Expenditure Limit',
    type: 'negative',
    threshold: 'Max $8mm annually without consent',
    currentValue: '$5.2mm YTD',
    status: 'compliant',
    testFrequency: 'annual',
    nextTestDate: '2026-12-31',
  },
];

export const FORGE_RECIPIENTS: DemoRecipient[] = [
  {
    id: 'rec_forge_001',
    legalName: 'KKR Private Credit Fund III, L.P.',
    entityType: 'partnership',
    role: 'Lead Lender',
    ownershipPercentage: 70,
    shareCount: 0,
    grossPayment: 140000000, // 70% of $200mm
    escrowHoldback: 0,
    taxWithholding: 0,
    netPayment: 140000000,
    verificationStatus: {
      identity: 'verified',
      bank: 'verified',
      sanctions: 'clear',
      documents: 'complete',
    },
    bankAccount: {
      bankName: 'JPMorgan Chase',
      accountHolder: 'KKR Private Credit Fund III, L.P.',
      routingNumber: '021000021',
      accountNumber: '****8821',
    },
  },
  {
    id: 'rec_forge_002',
    legalName: 'U.S. Bank National Association',
    entityType: 'corporation',
    role: 'Administrative Agent',
    ownershipPercentage: 0,
    shareCount: 0,
    grossPayment: 0,
    escrowHoldback: 0,
    taxWithholding: 0,
    netPayment: 0,
    verificationStatus: {
      identity: 'verified',
      bank: 'verified',
      sanctions: 'clear',
      documents: 'complete',
    },
    bankAccount: {
      bankName: 'U.S. Bank',
      accountHolder: 'U.S. Bank National Association - Agency Services',
      routingNumber: '091000022',
      accountNumber: '****5501',
    },
  },
  {
    id: 'rec_forge_003',
    legalName: 'Golub Capital BDC',
    entityType: 'corporation',
    role: 'Co-Lender',
    ownershipPercentage: 20,
    shareCount: 0,
    grossPayment: 40000000, // 20% of $200mm
    escrowHoldback: 0,
    taxWithholding: 0,
    netPayment: 40000000,
    verificationStatus: {
      identity: 'verified',
      bank: 'pending',
      sanctions: 'clear',
      documents: 'partial',
    },
    bankAccount: {
      bankName: 'Bank of America',
      accountHolder: 'Golub Capital BDC, Inc.',
      routingNumber: '026009593',
      accountNumber: '****7234',
    },
  },
  {
    id: 'rec_forge_004',
    legalName: 'Blue Owl Capital Corporation',
    entityType: 'corporation',
    role: 'Co-Lender',
    ownershipPercentage: 10,
    shareCount: 0,
    grossPayment: 20000000, // 10% of $200mm
    escrowHoldback: 0,
    taxWithholding: 0,
    netPayment: 20000000,
    verificationStatus: {
      identity: 'verified',
      bank: 'verified',
      sanctions: 'clear',
      documents: 'complete',
    },
    bankAccount: {
      bankName: 'Citibank',
      accountHolder: 'Blue Owl Capital Corporation',
      routingNumber: '021000089',
      accountNumber: '****9912',
    },
  },
  {
    id: 'rec_forge_005',
    legalName: 'IronGate Industrial Services, LLC',
    entityType: 'llc',
    role: 'Borrower',
    ownershipPercentage: 0,
    shareCount: 0,
    grossPayment: 200000000, // Receives full facility
    escrowHoldback: 3500000, // 2% OID on $175mm TL
    taxWithholding: 0,
    netPayment: 196500000,
    verificationStatus: {
      identity: 'verified',
      bank: 'flagged',
      sanctions: 'clear',
      documents: 'partial',
    },
    bankAccount: {
      bankName: 'Wells Fargo',
      accountHolder: 'IronGate Holdings, Inc.', // Name mismatch!
      routingNumber: '121000248',
      accountNumber: '****4456',
    },
  },
  {
    id: 'rec_forge_006',
    legalName: 'Summit Ridge Partners Fund V, L.P.',
    entityType: 'partnership',
    role: 'Sponsor (Equity Cure Provider)',
    ownershipPercentage: 0,
    shareCount: 0,
    grossPayment: 0,
    escrowHoldback: 0,
    taxWithholding: 0,
    netPayment: 0,
    verificationStatus: {
      identity: 'verified',
      bank: 'verified',
      sanctions: 'clear',
      documents: 'complete',
    },
    bankAccount: {
      bankName: 'Morgan Stanley',
      accountHolder: 'Summit Ridge Partners Fund V, L.P.',
      routingNumber: '021000089',
      accountNumber: '****3378',
    },
  },
];

export const FORGE_DISCREPANCIES: DemoDiscrepancy[] = [
  {
    id: 'disc_forge_001',
    type: 'amount_mismatch',
    severity: 'critical',
    source1: {
      documentName: 'Deal Memo',
      documentType: 'Investment Committee Memo',
      field: 'EBITDA LTM',
      value: '$22.1mm',
      location: 'Page 1 - Key Sizing Metrics',
    },
    source2: {
      documentName: 'DealPack Financials',
      documentType: 'Financial Model',
      field: 'FY2025 EBITDA',
      value: '$14.4mm',
      location: '2_Financials Tab',
    },
    impactDescription: 'EBITDA figures differ significantly between Deal Memo ($22.1mm) and Financial Model ($14.4mm) - 53% variance',
    potentialConsequence: 'Leverage calculation materially different: 7.9x vs 12.2x. Could impact covenant compliance and credit decision.',
    suggestedResolution: 'Reconcile EBITDA definition - confirm if $22.1mm is adjusted EBITDA with add-backs vs $14.4mm GAAP EBITDA',
    isResolved: false,
  },
  {
    id: 'disc_forge_002',
    type: 'compliance_flag',
    severity: 'critical',
    source1: {
      documentName: 'Covenants Sensitivity',
      documentType: 'Financial Model',
      field: 'FCCR Test Results',
      value: 'FAIL across all projected quarters',
      location: '5_Covenants_Sensitivity Tab',
    },
    source2: {
      documentName: 'Term Sheet',
      documentType: 'Credit Agreement',
      field: 'FCCR Covenant',
      value: 'Min 1.10x',
      location: 'Covenants Section',
    },
    impactDescription: 'Model shows FCCR failing covenant test (0.71-0.88x vs 1.10x required) for all projected quarters through 2028',
    potentialConsequence: 'Borrower will be in technical default from closing. Requires covenant holiday, equity cure mechanism, or restructured terms.',
    suggestedResolution: 'Negotiate FCCR covenant holiday for first 8 quarters or reduce threshold to 0.75x with step-up',
    isResolved: false,
  },
  {
    id: 'disc_forge_003',
    type: 'bank_mismatch',
    severity: 'high',
    source1: {
      documentName: 'Borrower KYC',
      documentType: 'Identity Verification',
      field: 'Legal Name',
      value: 'IronGate Industrial Services, LLC',
      location: 'Corporate Documents',
    },
    source2: {
      documentName: 'Wire Instructions',
      documentType: 'Bank Details',
      field: 'Account Holder',
      value: 'IronGate Holdings, Inc.',
      location: 'Wire Form',
    },
    impactDescription: 'Bank account holder name does not match borrower legal name (LLC vs Inc., different entity name)',
    potentialConsequence: 'Wire may be rejected or sent to wrong entity. Potential fraud risk or incorrect legal entity.',
    suggestedResolution: 'Confirm IronGate Holdings, Inc. is the correct parent/operating entity or update wire instructions',
    isResolved: false,
  },
  {
    id: 'disc_forge_004',
    type: 'amount_mismatch',
    severity: 'high',
    source1: {
      documentName: 'Deal Memo',
      documentType: 'Investment Committee Memo',
      field: 'Net Leverage',
      value: 'Implied ~7.9x ($175mm / $22.1mm)',
      location: 'Page 1 - Key Sizing Metrics',
    },
    source2: {
      documentName: 'Covenants Sensitivity',
      documentType: 'Financial Model',
      field: 'Net Leverage',
      value: '10.8x - 12.0x',
      location: '5_Covenants_Sensitivity Tab',
    },
    impactDescription: 'Net leverage calculation differs materially due to EBITDA discrepancy',
    potentialConsequence: 'Deal may not meet credit committee leverage thresholds. Pricing may be insufficient for actual risk.',
    suggestedResolution: 'Align on EBITDA definition and recalculate leverage metrics',
    isResolved: false,
  },
  {
    id: 'disc_forge_005',
    type: 'date_mismatch',
    severity: 'medium',
    source1: {
      documentName: 'Deal Memo',
      documentType: 'Investment Committee Memo',
      field: 'Target Close',
      value: 'February 14, 2026',
      location: 'Header',
    },
    source2: {
      documentName: 'Debt Schedule',
      documentType: 'Financial Model',
      field: 'First Payment Date',
      value: 'February 1, 2026',
      location: '4_Debt_Schedule Tab',
    },
    impactDescription: 'Debt schedule shows payments starting February 1, 2026 but target close is February 14, 2026',
    potentialConsequence: 'Model may need adjustment for actual close date. Interest calculations may be off.',
    suggestedResolution: 'Update debt schedule to reflect February 14, 2026 close date',
    isResolved: true,
    resolution: {
      resolvedBy: 'Deal Team',
      resolvedAt: new Date('2024-12-23T09:00:00Z'),
      justification: 'Model updated to reflect Feb 14 close. First payment date adjusted to March 1, 2026.',
      approvedBy: 'Credit Committee',
    },
  },
  {
    id: 'disc_forge_006',
    type: 'missing_recipient',
    severity: 'medium',
    source1: {
      documentName: 'Lender Allocation Schedule',
      documentType: 'Syndication',
      field: 'Co-Lender Documentation',
      value: 'Golub Capital BDC',
      location: 'Allocation Table',
    },
    source2: {
      documentName: 'Wire Instructions',
      documentType: 'Bank Details',
      field: 'Golub Wire Details',
      value: 'Pending verification',
      location: 'N/A',
    },
    impactDescription: 'Golub Capital BDC wire instructions received but bank verification pending',
    potentialConsequence: 'Cannot fund Golub allocation ($40mm) without verified wire instructions',
    suggestedResolution: 'Complete bank verification for Golub Capital BDC',
    isResolved: false,
  },
];

export const FORGE_DOCUMENTS: DemoDocument[] = [
  {
    id: 'doc_forge_001',
    filename: 'PC-UT-001_Deal_Memo.pdf',
    type: 'ic_memo',
    uploadedAt: new Date('2024-12-23T08:00:00Z'),
    processingStatus: 'completed',
    extractionConfidence: 0.94,
    extractedData: {
      fields: [
        { fieldName: 'Deal ID', value: 'PC-UT-001', confidence: 0.99, sourceLocation: 'Header', needsReview: false },
        { fieldName: 'Project Name', value: 'Project FORGE', confidence: 0.99, sourceLocation: 'Header', needsReview: false },
        { fieldName: 'Borrower', value: 'IronGate Industrial Services, LLC', confidence: 0.98, sourceLocation: 'Header', needsReview: false },
        { fieldName: 'Deal Type', value: 'Private Credit - Unitranche (Sponsor-backed)', confidence: 0.97, sourceLocation: 'Page 1', needsReview: false },
        { fieldName: 'Sector', value: 'Industrial Services', confidence: 0.96, sourceLocation: 'Page 1', needsReview: false },
        { fieldName: 'Geography', value: 'US (Texas / Gulf Coast)', confidence: 0.96, sourceLocation: 'Page 1', needsReview: false },
        { fieldName: 'Revenue LTM', value: 120400000, confidence: 0.95, sourceLocation: 'Page 1', needsReview: false },
        { fieldName: 'EBITDA LTM', value: 22100000, confidence: 0.94, sourceLocation: 'Page 1', needsReview: true },
        { fieldName: 'Enterprise Value', value: 165000000, confidence: 0.95, sourceLocation: 'Page 1', needsReview: false },
        { fieldName: 'New Debt', value: 175000000, confidence: 0.96, sourceLocation: 'Page 1', needsReview: false },
        { fieldName: 'Target Close', value: '2026-02-14', confidence: 0.97, sourceLocation: 'Header', needsReview: false },
        { fieldName: 'Sponsor', value: 'Summit Ridge Partners', confidence: 0.95, sourceLocation: 'Page 2', needsReview: false },
        { fieldName: 'Lead Lender', value: 'KKR Private Credit', confidence: 0.96, sourceLocation: 'Page 2', needsReview: false },
        { fieldName: 'Agent', value: 'U.S. Bank', confidence: 0.95, sourceLocation: 'Page 2', needsReview: false },
      ],
      recipients: [],
      amounts: [
        { description: 'Revenue LTM', value: 120400000, currency: 'USD', confidence: 0.95 },
        { description: 'EBITDA LTM', value: 22100000, currency: 'USD', confidence: 0.94 },
        { description: 'Enterprise Value', value: 165000000, currency: 'USD', confidence: 0.95 },
        { description: 'New Debt', value: 175000000, currency: 'USD', confidence: 0.96 },
      ],
      processingTimeMs: 1850,
    },
  },
  {
    id: 'doc_forge_002',
    filename: 'PC-UT-001_DealPack.xlsx',
    type: 'other',
    uploadedAt: new Date('2024-12-23T08:05:00Z'),
    processingStatus: 'completed',
    extractionConfidence: 0.92,
    extractedData: {
      fields: [
        { fieldName: 'Unitranche Commitment', value: 175000000, confidence: 0.97, sourceLocation: '4_Debt_Schedule', needsReview: false },
        { fieldName: 'Unitranche Spread', value: 0.0575, confidence: 0.96, sourceLocation: '4_Debt_Schedule', needsReview: false },
        { fieldName: 'Unitranche Floor', value: 0.01, confidence: 0.95, sourceLocation: '4_Debt_Schedule', needsReview: false },
        { fieldName: 'Unitranche OID', value: 0.02, confidence: 0.95, sourceLocation: '4_Debt_Schedule', needsReview: false },
        { fieldName: 'RCF Commitment', value: 25000000, confidence: 0.97, sourceLocation: '4_Debt_Schedule', needsReview: false },
        { fieldName: 'RCF Initial Draw', value: 5000000, confidence: 0.96, sourceLocation: '4_Debt_Schedule', needsReview: false },
        { fieldName: 'RCF Spread', value: 0.035, confidence: 0.95, sourceLocation: '4_Debt_Schedule', needsReview: false },
        { fieldName: 'FY2025 Revenue', value: 120400000, confidence: 0.94, sourceLocation: '2_Financials', needsReview: false },
        { fieldName: 'FY2025 EBITDA', value: 14400000, confidence: 0.93, sourceLocation: '2_Financials', needsReview: true },
        { fieldName: 'Field Technicians', value: 276, confidence: 0.92, sourceLocation: '3_Operating_KPIs', needsReview: false },
        { fieldName: 'Utilization Rate', value: 0.775, confidence: 0.91, sourceLocation: '3_Operating_KPIs', needsReview: false },
      ],
      recipients: [],
      amounts: [
        { description: 'Unitranche Term Loan', value: 175000000, currency: 'USD', confidence: 0.97 },
        { description: 'Revolving Credit Facility', value: 25000000, currency: 'USD', confidence: 0.97 },
        { description: 'Total Facility Package', value: 200000000, currency: 'USD', confidence: 0.98 },
        { description: 'FY2025 Revenue', value: 120400000, currency: 'USD', confidence: 0.94 },
        { description: 'FY2025 EBITDA (Model)', value: 14400000, currency: 'USD', confidence: 0.93 },
      ],
      processingTimeMs: 4200,
    },
  },
];

export const FORGE_AUDIT_EVENTS: DemoAuditEvent[] = [
  {
    id: 'evt_forge_001',
    timestamp: new Date('2024-12-23T08:00:00Z'),
    actor: 'System',
    action: 'Deal created',
    category: 'system',
    details: 'Project FORGE - IronGate Industrial Services credit facility initialized',
    hash: 'forge_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6',
  },
  {
    id: 'evt_forge_002',
    timestamp: new Date('2024-12-23T08:00:00Z'),
    actor: 'Sarah Mitchell',
    action: 'Document uploaded',
    category: 'document',
    details: 'PC-UT-001_Deal_Memo.pdf uploaded',
    entityId: 'doc_forge_001',
    entityType: 'document',
    hash: 'forge_b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7',
  },
  {
    id: 'evt_forge_003',
    timestamp: new Date('2024-12-23T08:02:00Z'),
    actor: 'System',
    action: 'Document processed',
    category: 'document',
    details: 'Deal Memo extraction completed with 94% confidence',
    entityId: 'doc_forge_001',
    entityType: 'document',
    hash: 'forge_c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8',
  },
  {
    id: 'evt_forge_004',
    timestamp: new Date('2024-12-23T08:05:00Z'),
    actor: 'Sarah Mitchell',
    action: 'Document uploaded',
    category: 'document',
    details: 'PC-UT-001_DealPack.xlsx uploaded',
    entityId: 'doc_forge_002',
    entityType: 'document',
    hash: 'forge_d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9',
  },
  {
    id: 'evt_forge_005',
    timestamp: new Date('2024-12-23T08:09:00Z'),
    actor: 'System',
    action: 'Document processed',
    category: 'document',
    details: 'DealPack extraction completed with 92% confidence',
    entityId: 'doc_forge_002',
    entityType: 'document',
    hash: 'forge_e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0',
  },
  {
    id: 'evt_forge_006',
    timestamp: new Date('2024-12-23T08:15:00Z'),
    actor: 'System',
    action: 'Cross-validation completed',
    category: 'discrepancy',
    details: '6 discrepancies detected between documents (1 auto-resolved)',
    hash: 'forge_f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1',
  },
  {
    id: 'evt_forge_007',
    timestamp: new Date('2024-12-23T08:20:00Z'),
    actor: 'System',
    action: 'Critical discrepancy flagged',
    category: 'discrepancy',
    details: 'EBITDA mismatch: $22.1mm (Memo) vs $14.4mm (Model) - 53% variance',
    entityId: 'disc_forge_001',
    entityType: 'discrepancy',
    hash: 'forge_g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2',
  },
  {
    id: 'evt_forge_008',
    timestamp: new Date('2024-12-23T08:25:00Z'),
    actor: 'System',
    action: 'Critical discrepancy flagged',
    category: 'discrepancy',
    details: 'FCCR covenant projected to FAIL all quarters through 2028',
    entityId: 'disc_forge_002',
    entityType: 'discrepancy',
    hash: 'forge_h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3',
  },
  {
    id: 'evt_forge_009',
    timestamp: new Date('2024-12-23T09:00:00Z'),
    actor: 'Deal Team',
    action: 'Discrepancy resolved',
    category: 'discrepancy',
    details: 'Date mismatch resolved - debt schedule updated to Feb 14 close',
    entityId: 'disc_forge_005',
    entityType: 'discrepancy',
    hash: 'forge_i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4',
  },
  {
    id: 'evt_forge_010',
    timestamp: new Date('2024-12-23T09:30:00Z'),
    actor: 'System',
    action: 'Lender verification initiated',
    category: 'verification',
    details: 'KYC verification started for 6 parties',
    hash: 'forge_j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5',
  },
  {
    id: 'evt_forge_011',
    timestamp: new Date('2024-12-23T09:45:00Z'),
    actor: 'System',
    action: 'Lender verification completed',
    category: 'verification',
    details: '4 parties verified, 2 require review (Golub bank pending, IronGate name mismatch)',
    hash: 'forge_k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6',
  },
];

// Risk assessment data
export const FORGE_RISK_FLAGS = {
  customerConcentration: 'Low',
  cyclicality: 'High',
  executionRisk: 'Medium',
  regulatoryCompliance: 'Medium',
  systemsDataQuality: 'Low',
};

// Operating KPIs summary
export const FORGE_OPERATING_KPIS = {
  fieldTechnicians: 276,
  utilizationRate: 77.5,
  revenuePerTechnician: 21500,
  backlog: 48000000,
  safetyIncidentRate: 1.2,
};

// Helper function to initialize demo with FORGE data
export function getForgeDemoData() {
  return {
    deal: FORGE_DEAL,
    borrower: FORGE_BORROWER,
    facilities: FORGE_FACILITIES,
    covenants: FORGE_COVENANTS,
    recipients: FORGE_RECIPIENTS,
    discrepancies: FORGE_DISCREPANCIES,
    documents: FORGE_DOCUMENTS,
    auditEvents: FORGE_AUDIT_EVENTS,
    riskFlags: FORGE_RISK_FLAGS,
    operatingKpis: FORGE_OPERATING_KPIS,
  };
}

// Export individual arrays for direct use
export {
  FORGE_DEAL as IRONGATE_DEAL,
  FORGE_BORROWER as IRONGATE_BORROWER,
  FORGE_FACILITIES as IRONGATE_FACILITIES,
  FORGE_COVENANTS as IRONGATE_COVENANTS,
  FORGE_RECIPIENTS as IRONGATE_RECIPIENTS,
  FORGE_DISCREPANCIES as IRONGATE_DISCREPANCIES,
  FORGE_DOCUMENTS as IRONGATE_DOCUMENTS,
  FORGE_AUDIT_EVENTS as IRONGATE_AUDIT_EVENTS,
};
