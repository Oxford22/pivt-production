/**
 * Project CLOCK - M&A Buy-side Demo Data
 * 
 * Deal: Northstar Workforce Technologies acquires Clockwise Timekeeping, Inc.
 * Type: Strategic M&A Buy-side
 * Source: MA-BUY-005 synthetic test data package
 */

export interface ClockDealData {
  dealInfo: {
    dealId: string;
    projectName: string;
    dealType: string;
    buyer: string;
    target: string;
    sector: string;
    currency: string;
    preparedDate: string;
    targetClose: string;
  };
  financials: {
    purchasePrice: number;
    targetARR: number;
    targetRevenueLTM: number;
    targetEBITDALTM: number;
    evRevenue: number;
    evEBITDA: number;
  };
  projections: Array<{
    year: string;
    revenue: number;
    ebitda: number;
    ebitdaMargin: number;
  }>;
  dcfValuation: {
    wacc: number;
    terminalGrowth: number;
    fcfProjections: Array<{
      year: number;
      fcf: number;
      discountFactor: number;
      pv: number;
    }>;
    impliedEV: number;
  };
  synergies: {
    summary: Array<{
      workstream: string;
      type: string;
      year1: number;
      year2: number;
      year3: number;
      runRate: number;
    }>;
    totalRunRate: number;
    totalNPV: number;
  };
  parties: Array<{
    role: string;
    name: string;
    type: string;
  }>;
  timeline: Array<{
    milestone: string;
    targetDate: string;
    status: string;
  }>;
  diligenceStatus: {
    total: number;
    complete: number;
    inProgress: number;
    notStarted: number;
    issuesFlagged: number;
  };
  risks: string[];
  discrepancies: Array<{
    id: string;
    type: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    field: string;
    source1: { document: string; value: string | number };
    source2: { document: string; value: string | number };
    description: string;
    status: 'open' | 'resolved' | 'acknowledged';
  }>;
  documents: Array<{
    id: string;
    name: string;
    type: string;
    category: string;
    uploadedAt: string;
    status: string;
    confidence?: number;
  }>;
}

export const clockDealData: ClockDealData = {
  dealInfo: {
    dealId: 'MA-BUY-005',
    projectName: 'Project CLOCK',
    dealType: 'M&A - Buy-side (Strategic)',
    buyer: 'Northstar Workforce Technologies, Inc.',
    target: 'Clockwise Timekeeping, Inc.',
    sector: 'Vertical SaaS | US (National)',
    currency: 'USD',
    preparedDate: '2025-12-23',
    targetClose: '2026-04-02',
  },

  financials: {
    purchasePrice: 210_000_000, // $210mm
    targetARR: 37_500_000, // $37.5mm
    targetRevenueLTM: 41_200_000, // $41.2mm
    targetEBITDALTM: 9_600_000, // $9.6mm per Deal Memo (discrepancy with model)
    evRevenue: 5.1, // 210 / 41.2
    evEBITDA: 21.9, // 210 / 9.6 (using Deal Memo EBITDA)
  },

  projections: [
    { year: 'FY2023', revenue: 30.31, ebitda: 10.31, ebitdaMargin: 0.34 },
    { year: 'FY2024', revenue: 34.33, ebitda: 11.67, ebitdaMargin: 0.34 },
    { year: 'FY2025', revenue: 41.20, ebitda: 14.01, ebitdaMargin: 0.34 },
    { year: 'FY2026', revenue: 44.85, ebitda: 15.25, ebitdaMargin: 0.34 },
    { year: 'FY2027', revenue: 47.86, ebitda: 16.27, ebitdaMargin: 0.34 },
    { year: 'FY2028', revenue: 53.32, ebitda: 18.13, ebitdaMargin: 0.34 },
  ],

  dcfValuation: {
    wacc: 0.115, // 11.5%
    terminalGrowth: 0.03, // 3%
    fcfProjections: [
      { year: 2026, fcf: 5.85, discountFactor: 0.897, pv: 5.25 },
      { year: 2027, fcf: 5.98, discountFactor: 0.804, pv: 4.81 },
      { year: 2028, fcf: 6.77, discountFactor: 0.721, pv: 4.88 },
      { year: 2029, fcf: 7.86, discountFactor: 0.647, pv: 5.09 },
      { year: 2030, fcf: 7.16, discountFactor: 0.580, pv: 4.15 },
    ],
    impliedEV: 185_000_000, // Sum of PVs + terminal value
  },

  synergies: {
    summary: [
      { workstream: 'G&A', type: 'Cost', year1: 2.1, year2: 3.5, year3: 4.2, runRate: 4.5 },
      { workstream: 'G&A', type: 'Revenue', year1: 0.8, year2: 1.2, year3: 1.8, runRate: 2.0 },
      { workstream: 'Sales', type: 'Cost', year1: 1.5, year2: 2.8, year3: 3.2, runRate: 3.5 },
      { workstream: 'Sales', type: 'Revenue', year1: 3.2, year2: 5.5, year3: 7.8, runRate: 8.5 },
      { workstream: 'Product', type: 'Cost', year1: 0.5, year2: 1.2, year3: 1.8, runRate: 2.0 },
      { workstream: 'Product', type: 'Revenue', year1: 1.8, year2: 3.2, year3: 4.5, runRate: 5.0 },
      { workstream: 'R&D', type: 'Cost', year1: 0.8, year2: 1.5, year3: 2.0, runRate: 2.2 },
      { workstream: 'Procurement', type: 'Cost', year1: 0.3, year2: 0.6, year3: 0.8, runRate: 1.0 },
    ],
    totalRunRate: 28.7, // $28.7mm run-rate synergies by Year 5
    totalNPV: 85.2, // $85.2mm NPV of synergies
  },

  parties: [
    { role: 'Buyer', name: 'Northstar Workforce Technologies, Inc.', type: 'Strategic Acquirer' },
    { role: 'Target', name: 'Clockwise Timekeeping, Inc.', type: 'Target Company' },
    { role: 'Buyer Advisor', name: 'Morgan Stanley', type: 'Investment Bank' },
    { role: 'Target Advisor', name: 'Qatalyst Partners', type: 'Investment Bank' },
    { role: 'Buyer Legal', name: 'Kirkland & Ellis LLP', type: 'Law Firm' },
    { role: 'Target Legal', name: 'Wilson Sonsini Goodrich & Rosati', type: 'Law Firm' },
    { role: 'QoE Provider', name: 'Deloitte', type: 'Accounting Firm' },
  ],

  timeline: [
    { milestone: 'NDA Executed', targetDate: '2025-10-15', status: 'Complete' },
    { milestone: 'CIM Received', targetDate: '2025-10-22', status: 'Complete' },
    { milestone: 'Management Presentation', targetDate: '2025-11-05', status: 'Complete' },
    { milestone: 'IOI Submitted', targetDate: '2025-11-15', status: 'Complete' },
    { milestone: 'Exclusivity Granted', targetDate: '2025-12-01', status: 'Complete' },
    { milestone: 'Confirmatory DD Start', targetDate: '2025-12-10', status: 'Complete' },
    { milestone: 'QoE Draft', targetDate: '2026-01-15', status: 'In Progress' },
    { milestone: 'Definitive Agreement', targetDate: '2026-02-28', status: 'Not Started' },
    { milestone: 'HSR Filing', targetDate: '2026-03-05', status: 'Not Started' },
    { milestone: 'HSR Clearance', targetDate: '2026-03-20', status: 'Not Started' },
    { milestone: 'Closing', targetDate: '2026-04-02', status: 'Not Started' },
  ],

  diligenceStatus: {
    total: 80,
    complete: 24,
    inProgress: 38,
    notStarted: 10,
    issuesFlagged: 8,
  },

  risks: [
    'Integration complexity (systems and product roadmap)',
    'Synergy timing and one-time cost overruns',
    'Key talent retention',
    'Customer churn or competitive response',
  ],

  discrepancies: [
    {
      id: 'CLOCK-DISC-001',
      type: 'amount_mismatch',
      severity: 'critical',
      field: 'EBITDA LTM',
      source1: { document: 'Deal Memo', value: '$9.6mm' },
      source2: { document: 'Financial Model (FY2025)', value: '$14.0mm' },
      description: 'Deal Memo shows Target EBITDA LTM of $9.6mm, but the financial model shows FY2025 EBITDA of $14.0mm. This 46% variance materially impacts valuation multiples (21.9x vs 15.0x EV/EBITDA).',
      status: 'open',
    },
    {
      id: 'CLOCK-DISC-002',
      type: 'valuation_variance',
      severity: 'high',
      field: 'Implied Enterprise Value',
      source1: { document: 'Purchase Price', value: '$210mm' },
      source2: { document: 'DCF Valuation', value: '$185mm' },
      description: 'Purchase price of $210mm represents a 13.5% premium over DCF-implied value of ~$185mm. Premium may be justified by synergies but should be documented.',
      status: 'acknowledged',
    },
    {
      id: 'CLOCK-DISC-003',
      type: 'date_mismatch',
      severity: 'medium',
      field: 'Closing Date',
      source1: { document: 'Deal Memo Header', value: 'April 02, 2026' },
      source2: { document: 'Timeline Milestone', value: '2026-04-02' },
      description: 'Dates match but timeline shows HSR clearance only 13 days before closing. Tight timeline risk if HSR review extends.',
      status: 'open',
    },
    {
      id: 'CLOCK-DISC-004',
      type: 'diligence_gap',
      severity: 'high',
      field: 'Diligence Completion',
      source1: { document: 'Diligence Tracker', value: '8 issues flagged' },
      source2: { document: 'Timeline', value: 'DA target Feb 28' },
      description: '8 diligence items flagged as issues with only 2 months until DA signing. High-risk items in Commercial and Product/Tech workstreams need resolution.',
      status: 'open',
    },
    {
      id: 'CLOCK-DISC-005',
      type: 'synergy_timing',
      severity: 'medium',
      field: 'Synergy Realization',
      source1: { document: 'Deal Memo', value: 'Integration PMO tracking' },
      source2: { document: 'Synergy Model', value: 'Year 1-5 ramp' },
      description: 'Synergy model shows gradual ramp over 5 years, but Deal Memo mentions "identifiable initiatives" without specific timing. Need to validate synergy assumptions.',
      status: 'open',
    },
    {
      id: 'CLOCK-DISC-006',
      type: 'comp_outlier',
      severity: 'low',
      field: 'Comparable Multiples',
      source1: { document: 'Deal Multiple', value: '5.1x EV/Revenue' },
      source2: { document: 'Comps Median', value: '4.8x EV/Revenue' },
      description: 'Deal multiple of 5.1x is slightly above comps median of 4.8x. Within acceptable range but should document strategic premium rationale.',
      status: 'resolved',
    },
  ],

  documents: [
    {
      id: 'doc-001',
      name: 'MA-BUY-005_Deal_Memo.pdf',
      type: 'ic_memo',
      category: 'Deal Terms',
      uploadedAt: '2025-12-23T10:00:00Z',
      status: 'completed',
      confidence: 0.92,
    },
    {
      id: 'doc-002',
      name: 'MA-BUY-005_DealPack.xlsx',
      type: 'financial_model',
      category: 'Financial',
      uploadedAt: '2025-12-23T10:05:00Z',
      status: 'completed',
      confidence: 0.95,
    },
    {
      id: 'doc-003',
      name: 'Clockwise_CIM_v3.pdf',
      type: 'cim',
      category: 'Deal Terms',
      uploadedAt: '2025-10-22T14:30:00Z',
      status: 'completed',
      confidence: 0.88,
    },
    {
      id: 'doc-004',
      name: 'Management_Presentation_Nov2025.pptx',
      type: 'presentation',
      category: 'Deal Terms',
      uploadedAt: '2025-11-05T09:00:00Z',
      status: 'completed',
      confidence: 0.85,
    },
    {
      id: 'doc-005',
      name: 'IOI_Letter_Northstar.pdf',
      type: 'letter_of_intent',
      category: 'Legal',
      uploadedAt: '2025-11-15T16:00:00Z',
      status: 'completed',
      confidence: 0.94,
    },
    {
      id: 'doc-006',
      name: 'Exclusivity_Agreement.pdf',
      type: 'legal_agreement',
      category: 'Legal',
      uploadedAt: '2025-12-01T11:00:00Z',
      status: 'completed',
      confidence: 0.96,
    },
    {
      id: 'doc-007',
      name: 'QoE_Draft_v1.pdf',
      type: 'qoe_report',
      category: 'Financial',
      uploadedAt: '2026-01-10T08:00:00Z',
      status: 'processing',
      confidence: undefined,
    },
  ],
};

// Helper functions for demo
export function getClockDealSummary() {
  const { dealInfo, financials } = clockDealData;
  return {
    projectName: dealInfo.projectName,
    dealType: dealInfo.dealType,
    buyer: dealInfo.buyer,
    target: dealInfo.target,
    purchasePrice: `$${(financials.purchasePrice / 1_000_000).toFixed(0)}mm`,
    evRevenue: `${financials.evRevenue.toFixed(1)}x`,
    evEBITDA: `${financials.evEBITDA.toFixed(1)}x`,
    targetClose: dealInfo.targetClose,
  };
}

export function getClockDiscrepancySummary() {
  const { discrepancies } = clockDealData;
  return {
    total: discrepancies.length,
    critical: discrepancies.filter(d => d.severity === 'critical').length,
    high: discrepancies.filter(d => d.severity === 'high').length,
    medium: discrepancies.filter(d => d.severity === 'medium').length,
    low: discrepancies.filter(d => d.severity === 'low').length,
    open: discrepancies.filter(d => d.status === 'open').length,
    resolved: discrepancies.filter(d => d.status === 'resolved').length,
  };
}

export function getClockDiligenceProgress() {
  const { diligenceStatus } = clockDealData;
  return {
    ...diligenceStatus,
    completionRate: Math.round((diligenceStatus.complete / diligenceStatus.total) * 100),
  };
}

export default clockDealData;
