/**
 * Project LANTERN - KKR Private Credit Demo Deal Data
 * $525mm senior secured credit facility for Evergreen Compliance Software
 * Based on synthetic Term Sheet and IC Memo documents
 */

import type { DemoDeal, DemoRecipient, DemoDiscrepancy, DemoDocument, DemoAuditEvent } from '../demoStore';

// Extended types for Credit module
export interface CreditFacility {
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
  status: 'active' | 'pending' | 'closed';
}

export interface CreditCovenant {
  id: string;
  name: string;
  type: 'financial' | 'reporting' | 'negative';
  threshold: string;
  currentValue: string;
  status: 'compliant' | 'watch' | 'near_breach' | 'breach';
  testFrequency: 'monthly' | 'quarterly' | 'annual';
  nextTestDate: string;
}

export interface CreditBorrower {
  id: string;
  legalName: string;
  sponsor: string;
  industry: string;
  description: string;
  metrics: {
    arr: number;
    revenue: number;
    ebitda: number;
    ebitdaMargin: number;
    nrr: number;
    grossMargin: number;
    leverage: number;
    fcf: number;
  };
}

// ============================================
// PROJECT LANTERN - CREDIT DEAL DATA
// ============================================

export const KKR_CREDIT_DEAL: DemoDeal = {
  id: 'demo_deal_kkr_credit',
  name: 'Project LANTERN - Evergreen Compliance Software',
  type: 'asset_sale', // Using closest type for credit facility
  description: 'Senior secured credit facility for Evergreen Compliance Software, Inc. - mission-critical GRC SaaS platform serving ~1,250 regulated financial institutions',
  purchasePrice: 525000000, // Total facility size
  escrowAmount: 0,
  phase: 'verification',
  status: 'needs_attention',
  buyer: {
    name: 'KKR Private Credit',
    counsel: 'Simpson Thacher & Bartlett LLP',
  },
  seller: {
    name: 'Evergreen Compliance Software, Inc.',
    counsel: 'Kirkland & Ellis LLP',
  },
};

export const KKR_BORROWER: CreditBorrower = {
  id: 'borrower_ecs',
  legalName: 'Evergreen Compliance Software, Inc.',
  sponsor: 'HarborBridge Capital Partners',
  industry: 'Enterprise SaaS - GRC',
  description: 'Mission-critical GRC SaaS platform for policy management, regulatory change management, vendor risk and audit workflows serving ~1,250 regulated financial institutions',
  metrics: {
    arr: 412000000,
    revenue: 468000000, // LTM Sep-25A
    ebitda: 107000000,
    ebitdaMargin: 22.9,
    nrr: 122,
    grossMargin: 79.0,
    leverage: 5.5,
    fcf: 86000000,
  },
};

export const KKR_FACILITIES: CreditFacility[] = [
  {
    id: 'fac_unitranche',
    name: 'Unitranche Term Loan',
    type: 'unitranche',
    commitment: 450000000,
    drawn: 450000000,
    available: 0,
    rate: 'SOFR + 6.00%',
    spread: 6.00,
    floor: 0.50,
    maturity: '2033-02-13',
    amortization: '1.0% p.a. commencing 2027; bullet at maturity',
    status: 'pending',
  },
  {
    id: 'fac_rcf',
    name: 'Revolving Credit Facility',
    type: 'revolver',
    commitment: 50000000,
    drawn: 0,
    available: 50000000,
    rate: 'SOFR + 4.50%',
    spread: 4.50,
    floor: 0,
    maturity: '2031-02-13',
    amortization: 'N/A - Revolving',
    status: 'pending',
  },
  {
    id: 'fac_ddtl',
    name: 'Delayed Draw Term Loan',
    type: 'ddtl',
    commitment: 25000000,
    drawn: 0,
    available: 25000000,
    rate: 'SOFR + 6.00%',
    spread: 6.00,
    floor: 0.50,
    maturity: '2033-02-13',
    amortization: 'Same as unitranche',
    status: 'pending',
  },
];

export const KKR_COVENANTS: CreditCovenant[] = [
  {
    id: 'cov_leverage',
    name: 'Net Leverage Ratio',
    type: 'financial',
    threshold: 'Springing when RCF > 35%',
    currentValue: '5.5x (closing)',
    status: 'compliant',
    testFrequency: 'quarterly',
    nextTestDate: '2026-03-31',
  },
  {
    id: 'cov_fccr',
    name: 'Fixed Charge Coverage Ratio',
    type: 'financial',
    threshold: 'Springing when RCF > 35%',
    currentValue: 'N/A (RCF undrawn)',
    status: 'compliant',
    testFrequency: 'quarterly',
    nextTestDate: '2026-03-31',
  },
  {
    id: 'cov_liquidity',
    name: 'Minimum Liquidity',
    type: 'financial',
    threshold: '>= $25mm at all times',
    currentValue: '$42mm',
    status: 'compliant',
    testFrequency: 'monthly',
    nextTestDate: '2026-01-31',
  },
  {
    id: 'cov_reporting',
    name: 'Financial Reporting',
    type: 'reporting',
    threshold: 'Monthly (30d), Quarterly (45d), Annual (90d)',
    currentValue: 'Current',
    status: 'compliant',
    testFrequency: 'monthly',
    nextTestDate: '2026-01-30',
  },
];

export const KKR_RECIPIENTS: DemoRecipient[] = [
  {
    id: 'rec_kkr_001',
    legalName: 'KKR Private Credit Fund III, L.P.',
    entityType: 'partnership',
    role: 'Lead Lender',
    ownershipPercentage: 60,
    shareCount: 0,
    grossPayment: 315000000, // 60% of $525mm
    escrowHoldback: 0,
    taxWithholding: 0,
    netPayment: 315000000,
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
    id: 'rec_kkr_002',
    legalName: 'Apollo Direct Lending Fund',
    entityType: 'partnership',
    role: 'Co-Lender',
    ownershipPercentage: 25,
    shareCount: 0,
    grossPayment: 131250000, // 25% of $525mm
    escrowHoldback: 0,
    taxWithholding: 0,
    netPayment: 131250000,
    verificationStatus: {
      identity: 'verified',
      bank: 'verified',
      sanctions: 'clear',
      documents: 'complete',
    },
    bankAccount: {
      bankName: 'Bank of America',
      accountHolder: 'Apollo Direct Lending Fund, L.P.',
      routingNumber: '026009593',
      accountNumber: '****4456',
    },
  },
  {
    id: 'rec_kkr_003',
    legalName: 'Ares Capital Corporation',
    entityType: 'corporation',
    role: 'Co-Lender',
    ownershipPercentage: 15,
    shareCount: 0,
    grossPayment: 78750000, // 15% of $525mm
    escrowHoldback: 0,
    taxWithholding: 0,
    netPayment: 78750000,
    verificationStatus: {
      identity: 'verified',
      bank: 'pending',
      sanctions: 'clear',
      documents: 'partial',
    },
    bankAccount: {
      bankName: 'Citibank',
      accountHolder: 'Ares Capital Corporation',
      routingNumber: '021000089',
      accountNumber: '****7712',
    },
  },
  {
    id: 'rec_kkr_004',
    legalName: 'Evergreen Compliance Software, Inc.',
    entityType: 'corporation',
    role: 'Borrower',
    ownershipPercentage: 0,
    shareCount: 0,
    grossPayment: 525000000, // Receives full facility
    escrowHoldback: 10500000, // 2% OID
    taxWithholding: 0,
    netPayment: 514500000,
    verificationStatus: {
      identity: 'verified',
      bank: 'flagged',
      sanctions: 'clear',
      documents: 'partial',
    },
    bankAccount: {
      bankName: 'Silicon Valley Bank',
      accountHolder: 'ECS Holdings, Inc.', // Name mismatch!
      routingNumber: '121140399',
      accountNumber: '****3345',
    },
  },
  {
    id: 'rec_kkr_005',
    legalName: 'HarborBridge Capital Partners',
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
      bankName: 'Goldman Sachs',
      accountHolder: 'HarborBridge Capital Partners Fund IV, L.P.',
      routingNumber: '021000089',
      accountNumber: '****9901',
    },
  },
];

export const KKR_DISCREPANCIES: DemoDiscrepancy[] = [
  {
    id: 'disc_kkr_001',
    type: 'amount_mismatch',
    severity: 'critical',
    source1: {
      documentName: 'Term Sheet',
      documentType: 'Indicative Term Sheet',
      field: 'Unitranche Term Loan',
      value: '$450.0mm',
      location: 'Facilities Section, Page 1',
    },
    source2: {
      documentName: 'IC Memo',
      documentType: 'Investment Committee Memo',
      field: 'Facility Package',
      value: 'Unitranche TL $450.0mm; RCF $50.0mm; DDTL $25.0mm',
      location: 'Transaction Overview, Page 1',
    },
    impactDescription: 'Total facility package is $525mm but individual lender allocations sum to different amount',
    potentialConsequence: 'Funding shortfall or over-commitment if allocations not reconciled before closing',
    suggestedResolution: 'Confirm lender allocation schedule matches total facility size of $525mm',
    isResolved: false,
  },
  {
    id: 'disc_kkr_002',
    type: 'date_mismatch',
    severity: 'high',
    source1: {
      documentName: 'Term Sheet',
      documentType: 'Indicative Term Sheet',
      field: 'Maturity',
      value: '7-year maturity',
      location: 'Facilities Section, Page 1',
    },
    source2: {
      documentName: 'IC Memo',
      documentType: 'Investment Committee Memo',
      field: 'Closing date (target)',
      value: '13 Feb 2026',
      location: 'Transaction Overview, Page 1',
    },
    impactDescription: 'Maturity date calculation: 7 years from Feb 13, 2026 = Feb 13, 2033',
    potentialConsequence: 'Legal documentation must specify exact maturity date, not relative term',
    suggestedResolution: 'Confirm maturity date of February 13, 2033 for unitranche and DDTL; February 13, 2031 for RCF (5-year)',
    isResolved: false,
  },
  {
    id: 'disc_kkr_003',
    type: 'bank_mismatch',
    severity: 'high',
    source1: {
      documentName: 'Borrower KYC',
      documentType: 'Identity Verification',
      field: 'Legal Name',
      value: 'Evergreen Compliance Software, Inc.',
      location: 'Corporate Documents',
    },
    source2: {
      documentName: 'Wire Instructions',
      documentType: 'Bank Details',
      field: 'Account Holder',
      value: 'ECS Holdings, Inc.',
      location: 'Wire Form',
    },
    impactDescription: 'Bank account holder name does not match borrower legal name',
    potentialConsequence: 'Wire may be rejected or sent to wrong entity. Potential fraud risk.',
    suggestedResolution: 'Confirm ECS Holdings, Inc. is the correct operating entity or update wire instructions to Evergreen Compliance Software, Inc.',
    isResolved: false,
  },
  {
    id: 'disc_kkr_004',
    type: 'compliance_flag',
    severity: 'high',
    source1: {
      documentName: 'IC Memo - Key Risks',
      documentType: 'Investment Committee Memo',
      field: 'Cybersecurity Requirements',
      value: 'SOC2 evidence and penetration testing required as closing conditions',
      location: 'Section 5, Page 2',
    },
    source2: {
      documentName: 'Closing Checklist',
      documentType: 'Conditions Precedent',
      field: 'Security Validation',
      value: 'Pending',
      location: 'CP List Item 14',
    },
    impactDescription: 'SOC2 Type II report and penetration test results not yet received',
    potentialConsequence: 'Cannot close without satisfying security-related conditions precedent',
    suggestedResolution: 'Request SOC2 Type II report and recent penetration test results from borrower',
    isResolved: false,
  },
  {
    id: 'disc_kkr_005',
    type: 'amount_mismatch',
    severity: 'medium',
    source1: {
      documentName: 'Term Sheet',
      documentType: 'Indicative Term Sheet',
      field: 'OID',
      value: '2.00% on funded amounts',
      location: 'Economics Section, Page 1',
    },
    source2: {
      documentName: 'IC Memo',
      documentType: 'Investment Committee Memo',
      field: 'OID',
      value: '2.00%',
      location: 'Executive Summary, Page 1',
    },
    impactDescription: 'OID of 2.00% applies to funded amounts only - need to clarify if this applies to DDTL when drawn',
    potentialConsequence: 'Potential economics dispute if DDTL OID treatment not specified',
    suggestedResolution: 'Confirm OID applies to unitranche at closing ($9mm) and DDTL when/if drawn',
    isResolved: true,
    resolution: {
      resolvedBy: 'Deal Team',
      resolvedAt: new Date('2024-12-22T10:30:00Z'),
      justification: 'Confirmed: OID of 2.00% applies to unitranche at closing. DDTL will have same OID when drawn.',
      approvedBy: 'Credit Committee',
    },
  },
  {
    id: 'disc_kkr_006',
    type: 'missing_recipient',
    severity: 'medium',
    source1: {
      documentName: 'Lender Allocation Schedule',
      documentType: 'Syndication',
      field: 'Co-Lender Documentation',
      value: 'Ares Capital Corporation',
      location: 'Allocation Table',
    },
    source2: {
      documentName: 'Wire Instructions',
      documentType: 'Bank Details',
      field: 'Ares Wire Details',
      value: null,
      location: 'N/A - NOT FOUND',
    },
    impactDescription: 'Ares Capital Corporation wire instructions not yet received',
    potentialConsequence: 'Cannot fund Ares allocation ($78.75mm) without verified wire instructions',
    suggestedResolution: 'Request wire instructions from Ares Capital Corporation treasury team',
    isResolved: false,
  },
];

export const KKR_DOCUMENTS: DemoDocument[] = [
  {
    id: 'doc_kkr_001',
    filename: 'KKR_Indicative_Term_Sheet.pdf',
    type: 'loi', // Using LOI type for term sheet
    uploadedAt: new Date('2024-12-22T10:30:00Z'),
    processingStatus: 'completed',
    extractionConfidence: 0.95,
    extractedData: {
      fields: [
        { fieldName: 'Project Name', value: 'Project LANTERN', confidence: 0.99, sourceLocation: 'Header', needsReview: false },
        { fieldName: 'Borrower', value: 'Evergreen Compliance Software, Inc.', confidence: 0.98, sourceLocation: 'Header', needsReview: false },
        { fieldName: 'Unitranche Amount', value: 450000000, confidence: 0.97, sourceLocation: 'Facilities Section', needsReview: false },
        { fieldName: 'RCF Amount', value: 50000000, confidence: 0.97, sourceLocation: 'Facilities Section', needsReview: false },
        { fieldName: 'DDTL Amount', value: 25000000, confidence: 0.96, sourceLocation: 'Facilities Section', needsReview: false },
        { fieldName: 'Unitranche Rate', value: 'SOFR + 6.00%', confidence: 0.95, sourceLocation: 'Facilities Section', needsReview: false },
        { fieldName: 'SOFR Floor', value: 0.50, confidence: 0.94, sourceLocation: 'Facilities Section', needsReview: false },
        { fieldName: 'OID', value: 0.02, confidence: 0.96, sourceLocation: 'Economics Section', needsReview: false },
        { fieldName: 'Upfront Fee', value: 0.01, confidence: 0.95, sourceLocation: 'Economics Section', needsReview: false },
        { fieldName: 'Call Protection', value: '102/101/100', confidence: 0.94, sourceLocation: 'Economics Section', needsReview: false },
        { fieldName: 'Governing Law', value: 'New York', confidence: 0.98, sourceLocation: 'Other Section', needsReview: false },
      ],
      recipients: [],
      amounts: [
        { description: 'Unitranche Term Loan', value: 450000000, currency: 'USD', confidence: 0.97 },
        { description: 'Revolving Credit Facility', value: 50000000, currency: 'USD', confidence: 0.97 },
        { description: 'Delayed Draw Term Loan', value: 25000000, currency: 'USD', confidence: 0.96 },
        { description: 'Total Facility Package', value: 525000000, currency: 'USD', confidence: 0.98 },
      ],
      processingTimeMs: 2340,
    },
  },
  {
    id: 'doc_kkr_002',
    filename: 'KKR_Private_Credit_IC_Memo.pdf',
    type: 'ic_memo',
    uploadedAt: new Date('2024-12-22T10:35:00Z'),
    processingStatus: 'completed',
    extractionConfidence: 0.94,
    extractedData: {
      fields: [
        { fieldName: 'Project Name', value: 'Project LANTERN', confidence: 0.99, sourceLocation: 'Header', needsReview: false },
        { fieldName: 'Borrower', value: 'Evergreen Compliance Software, Inc.', confidence: 0.98, sourceLocation: 'Executive Summary', needsReview: false },
        { fieldName: 'Sponsor', value: 'HarborBridge Capital Partners', confidence: 0.97, sourceLocation: 'Transaction Overview', needsReview: false },
        { fieldName: 'Target Closing', value: '2026-02-13', confidence: 0.95, sourceLocation: 'Transaction Overview', needsReview: false },
        { fieldName: 'Ending ARR', value: 412000000, confidence: 0.93, sourceLocation: 'Key Operating Metrics', needsReview: false },
        { fieldName: 'Net Revenue Retention', value: 1.22, confidence: 0.92, sourceLocation: 'Key Operating Metrics', needsReview: true },
        { fieldName: 'Gross Margin', value: 0.79, confidence: 0.94, sourceLocation: 'Key Operating Metrics', needsReview: false },
        { fieldName: 'LTM Revenue', value: 468000000, confidence: 0.93, sourceLocation: 'Financial Summary', needsReview: false },
        { fieldName: 'LTM EBITDA', value: 107000000, confidence: 0.92, sourceLocation: 'Financial Summary', needsReview: false },
        { fieldName: 'Closing Leverage', value: 5.5, confidence: 0.91, sourceLocation: 'Executive Summary', needsReview: true },
        { fieldName: '2028E Revenue', value: 675000000, confidence: 0.90, sourceLocation: 'Financial Summary', needsReview: false },
        { fieldName: '2028E EBITDA', value: 180000000, confidence: 0.89, sourceLocation: 'Financial Summary', needsReview: false },
      ],
      recipients: [],
      amounts: [
        { description: 'Total Facility Package', value: 525000000, currency: 'USD', confidence: 0.97 },
        { description: 'Ending ARR (Q3 2025)', value: 412000000, currency: 'USD', confidence: 0.93 },
        { description: 'LTM Revenue', value: 468000000, currency: 'USD', confidence: 0.93 },
        { description: 'LTM EBITDA', value: 107000000, currency: 'USD', confidence: 0.92 },
        { description: 'LTM Unlevered FCF', value: 86000000, currency: 'USD', confidence: 0.91 },
      ],
      processingTimeMs: 3120,
    },
  },
  {
    id: 'doc_kkr_003',
    filename: 'ECS_Financial_Model_Dec2024.xlsx',
    type: 'other',
    uploadedAt: new Date('2024-12-22T10:40:00Z'),
    processingStatus: 'completed',
    extractionConfidence: 0.92,
    extractedData: {
      fields: [
        { fieldName: 'Model Date', value: 'December 2024', confidence: 0.99, sourceLocation: 'Cover', needsReview: false },
        { fieldName: '2024A Revenue', value: 410000000, confidence: 0.95, sourceLocation: 'P&L Tab', needsReview: false },
        { fieldName: '2024A EBITDA', value: 92000000, confidence: 0.94, sourceLocation: 'P&L Tab', needsReview: false },
        { fieldName: 'Debt Schedule', value: 'Included', confidence: 0.93, sourceLocation: 'Debt Tab', needsReview: false },
      ],
      recipients: [],
      amounts: [
        { description: '2024A Revenue', value: 410000000, currency: 'USD', confidence: 0.95 },
        { description: '2024A EBITDA', value: 92000000, currency: 'USD', confidence: 0.94 },
        { description: '2024A Unlevered FCF', value: 74000000, currency: 'USD', confidence: 0.92 },
      ],
      processingTimeMs: 4560,
    },
  },
];

export const KKR_AUDIT_EVENTS: DemoAuditEvent[] = [
  {
    id: 'evt_kkr_001',
    timestamp: new Date('2024-12-22T10:00:00Z'),
    actor: 'System',
    action: 'Deal created',
    category: 'system',
    details: 'Project LANTERN - Evergreen Compliance Software credit facility initialized',
    hash: 'kkr_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6',
  },
  {
    id: 'evt_kkr_002',
    timestamp: new Date('2024-12-22T10:30:00Z'),
    actor: 'Jennifer Walsh',
    action: 'Document uploaded',
    category: 'document',
    details: 'KKR_Indicative_Term_Sheet.pdf uploaded',
    entityId: 'doc_kkr_001',
    entityType: 'document',
    hash: 'kkr_b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7',
  },
  {
    id: 'evt_kkr_003',
    timestamp: new Date('2024-12-22T10:32:00Z'),
    actor: 'System',
    action: 'Document processed',
    category: 'document',
    details: 'Term Sheet extraction completed with 95% confidence',
    entityId: 'doc_kkr_001',
    entityType: 'document',
    hash: 'kkr_c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8',
  },
  {
    id: 'evt_kkr_004',
    timestamp: new Date('2024-12-22T10:35:00Z'),
    actor: 'Jennifer Walsh',
    action: 'Document uploaded',
    category: 'document',
    details: 'KKR_Private_Credit_IC_Memo.pdf uploaded',
    entityId: 'doc_kkr_002',
    entityType: 'document',
    hash: 'kkr_d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9',
  },
  {
    id: 'evt_kkr_005',
    timestamp: new Date('2024-12-22T10:38:00Z'),
    actor: 'System',
    action: 'Document processed',
    category: 'document',
    details: 'IC Memo extraction completed with 94% confidence',
    entityId: 'doc_kkr_002',
    entityType: 'document',
    hash: 'kkr_e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0',
  },
  {
    id: 'evt_kkr_006',
    timestamp: new Date('2024-12-22T10:45:00Z'),
    actor: 'System',
    action: 'Cross-validation completed',
    category: 'discrepancy',
    details: '6 discrepancies detected between documents (1 auto-resolved)',
    hash: 'kkr_f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1',
  },
  {
    id: 'evt_kkr_007',
    timestamp: new Date('2024-12-22T11:00:00Z'),
    actor: 'System',
    action: 'Lender verification initiated',
    category: 'verification',
    details: 'KYC verification started for 5 parties',
    hash: 'kkr_g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2',
  },
  {
    id: 'evt_kkr_008',
    timestamp: new Date('2024-12-22T11:15:00Z'),
    actor: 'System',
    action: 'Lender verification completed',
    category: 'verification',
    details: '3 parties verified, 2 require review (Ares wire pending, ECS name mismatch)',
    hash: 'kkr_h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3',
  },
  {
    id: 'evt_kkr_009',
    timestamp: new Date('2024-12-22T10:30:00Z'),
    actor: 'Credit Committee',
    action: 'Discrepancy resolved',
    category: 'discrepancy',
    details: 'OID treatment for DDTL confirmed - same 2.00% applies when drawn',
    entityId: 'disc_kkr_005',
    entityType: 'discrepancy',
    hash: 'kkr_i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4',
  },
];

// Helper function to initialize demo with KKR Credit data
export function getKKRCreditDemoData() {
  return {
    deal: KKR_CREDIT_DEAL,
    borrower: KKR_BORROWER,
    facilities: KKR_FACILITIES,
    covenants: KKR_COVENANTS,
    recipients: KKR_RECIPIENTS,
    discrepancies: KKR_DISCREPANCIES,
    documents: KKR_DOCUMENTS,
    auditEvents: KKR_AUDIT_EVENTS,
  };
}

// Export individual arrays for direct use
export {
  KKR_CREDIT_DEAL as LANTERN_DEAL,
  KKR_BORROWER as LANTERN_BORROWER,
  KKR_FACILITIES as LANTERN_FACILITIES,
  KKR_COVENANTS as LANTERN_COVENANTS,
  KKR_RECIPIENTS as LANTERN_RECIPIENTS,
  KKR_DISCREPANCIES as LANTERN_DISCREPANCIES,
  KKR_DOCUMENTS as LANTERN_DOCUMENTS,
  KKR_AUDIT_EVENTS as LANTERN_AUDIT_EVENTS,
};
