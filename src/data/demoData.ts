// Central Demo Data Store - Summit Credit Opportunities II

import {
  DemoFund,
  DemoLP,
  DemoBorrower,
  DemoCapitalCall,
  DemoDrawdown,
  DemoScenario,
  DemoTourStep,
} from './demoTypes';

// Fund Configuration
export const DEMO_FUND: DemoFund = {
  id: 'summit-credit-opp-ii',
  name: 'Summit Credit Opportunities II',
  aum: 500_000_000,
  strategy: 'Direct Lending / Private Credit',
  vintage: 2024,
  status: 'Active',
};

// 8 Limited Partners
export const DEMO_LPS: DemoLP[] = [
  // Tier 1 (90% advance rate)
  { id: 'calpers', name: 'CalPERS', commitment: 75_000_000, funded: 0.60, tier: 1, advanceRate: 0.90 },
  { id: 'texas-teachers', name: 'Texas Teachers Retirement', commitment: 50_000_000, funded: 0.60, tier: 1, advanceRate: 0.90 },
  { id: 'harvard-mc', name: 'Harvard Management Company', commitment: 40_000_000, funded: 0.60, tier: 1, advanceRate: 0.90 },
  { id: 'adia', name: 'Abu Dhabi Investment Authority', commitment: 100_000_000, funded: 0.60, tier: 1, advanceRate: 0.90, fundingStatus: 'overdue' },
  { id: 'gic-singapore', name: 'Singapore GIC', commitment: 60_000_000, funded: 0.60, tier: 1, advanceRate: 0.90 },
  // Tier 2 (65% advance rate)
  { id: 'acme-family', name: 'Acme Family Office', commitment: 25_000_000, funded: 0.60, tier: 2, advanceRate: 0.65 },
  { id: 'smith-trust', name: 'Smith Family Trust', commitment: 15_000_000, funded: 0.60, tier: 2, advanceRate: 0.65 },
  // Excluded (0%)
  { id: 'employee-pool', name: 'Employee Investment Pool', commitment: 5_000_000, funded: 0.60, tier: 'excluded', advanceRate: 0 },
];

// 15 Borrowers
export const DEMO_BORROWERS: DemoBorrower[] = [
  // HEALTHY (7 companies)
  {
    id: 'techflow',
    name: 'TechFlow Systems',
    sector: 'Software',
    facility: { type: 'Term Loan A', amount: 35_000_000, outstanding: 28_000_000, maturityDate: '2027-12-15', availableCapacity: 4_200_000 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 3.72, limit: 4.0, unit: 'ratio', trend: 'improving', history: [4.1, 3.95, 3.88, 3.82, 3.91, 3.87, 3.72], headroom: 0.28 },
      dscr: { name: 'DSCR', type: 'coverage', current: 1.41, limit: 1.25, unit: 'ratio', trend: 'deteriorating', history: [1.62, 1.58, 1.55, 1.52, 1.48, 1.49, 1.41], headroom: 0.16 },
      liquidity: { name: 'Minimum Liquidity', type: 'liquidity', current: 7_200_000, limit: 5_000_000, unit: 'currency', trend: 'stable', history: [6.8, 6.5, 6.9, 7.1, 7.0, 7.1, 7.2], headroom: 2_200_000 },
      fixedCharge: { name: 'Fixed Charge Coverage', type: 'fixed_charge', current: 1.08, limit: 1.10, unit: 'ratio', trend: 'stable', history: [1.18, 1.15, 1.12, 1.14, 1.11, 1.12, 1.08], headroom: -0.02 },
    },
    status: 'compliant',
    healthScore: 82,
    trend: 'improving',
    hasWireChangeAlert: true,
    waiverStatus: 'granted',
    waiverValidThrough: '2025-03-31',
    alerts: [{ type: 'velocity', title: 'DSCR Declining', message: 'DSCR has declined for 3 consecutive quarters', recommendation: 'Schedule borrower review' }],
  },
  {
    id: 'meridian',
    name: 'Meridian Healthcare Group',
    sector: 'Healthcare Services',
    facility: { type: 'Revolver', amount: 25_000_000, outstanding: 18_000_000, maturityDate: '2026-09-30', availableCapacity: 7_000_000 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 3.1, limit: 4.0, unit: 'ratio', trend: 'stable', history: [3.2, 3.15, 3.1, 3.1, 3.15, 3.1, 3.1], headroom: 0.9 },
      dscr: { name: 'DSCR', type: 'coverage', current: 1.65, limit: 1.25, unit: 'ratio', trend: 'improving', history: [1.45, 1.48, 1.52, 1.55, 1.58, 1.62, 1.65], headroom: 0.4 },
    },
    status: 'compliant',
    healthScore: 88,
    trend: 'improving',
  },
  {
    id: 'atlas',
    name: 'Atlas Manufacturing Co',
    sector: 'Industrial',
    facility: { type: 'Term Loan A/B', amount: 40_000_000, outstanding: 35_000_000, maturityDate: '2028-03-31', availableCapacity: 5_000_000 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 3.4, limit: 4.25, unit: 'ratio', trend: 'stable', history: [3.5, 3.45, 3.42, 3.4, 3.4, 3.38, 3.4], headroom: 0.85 },
    },
    status: 'compliant',
    healthScore: 79,
    trend: 'stable',
  },
  {
    id: 'spectrum',
    name: 'Spectrum Communications',
    sector: 'Telecommunications',
    facility: { type: 'Term Loan A', amount: 30_000_000, outstanding: 24_000_000, maturityDate: '2027-06-30', availableCapacity: 6_000_000 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 3.25, limit: 4.0, unit: 'ratio', trend: 'improving', history: [3.6, 3.5, 3.45, 3.4, 3.35, 3.3, 3.25], headroom: 0.75 },
    },
    status: 'compliant',
    healthScore: 85,
    trend: 'improving',
  },
  {
    id: 'prime-logistics',
    name: 'Prime Logistics Group',
    sector: 'Transportation',
    facility: { type: 'Revolver', amount: 22_000_000, outstanding: 16_000_000, maturityDate: '2026-12-31', availableCapacity: 6_000_000 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 3.0, limit: 3.75, unit: 'ratio', trend: 'stable', history: [3.1, 3.05, 3.0, 3.0, 3.02, 3.0, 3.0], headroom: 0.75 },
    },
    status: 'compliant',
    healthScore: 81,
    trend: 'stable',
  },
  {
    id: 'clearview',
    name: 'ClearView Analytics',
    sector: 'Data Analytics',
    facility: { type: 'Term Loan A', amount: 18_000_000, outstanding: 14_000_000, maturityDate: '2027-09-30', availableCapacity: 4_000_000 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 2.8, limit: 4.0, unit: 'ratio', trend: 'improving', history: [3.2, 3.1, 3.0, 2.95, 2.9, 2.85, 2.8], headroom: 1.2 },
    },
    status: 'compliant',
    healthScore: 92,
    trend: 'improving',
  },
  {
    id: 'horizon-media',
    name: 'Horizon Media Partners',
    sector: 'Media & Entertainment',
    facility: { type: 'Revolver', amount: 12_000_000, outstanding: 8_000_000, maturityDate: '2026-06-30', availableCapacity: 4_000_000 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 2.9, limit: 3.5, unit: 'ratio', trend: 'stable', history: [2.95, 2.92, 2.9, 2.88, 2.9, 2.9, 2.9], headroom: 0.6 },
    },
    status: 'compliant',
    healthScore: 77,
    trend: 'stable',
  },

  // WARNING (5 companies)
  {
    id: 'nexus',
    name: 'Nexus Software Solutions',
    sector: 'Technology',
    facility: { type: 'Delayed Draw', amount: 20_000_000, outstanding: 16_000_000, maturityDate: '2026-12-31', availableCapacity: 4_000_000 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 3.85, limit: 4.0, unit: 'ratio', trend: 'deteriorating', history: [3.4, 3.5, 3.6, 3.65, 3.72, 3.78, 3.85], headroom: 0.15 },
      dscr: { name: 'DSCR', type: 'coverage', current: 1.28, limit: 1.25, unit: 'ratio', trend: 'deteriorating', history: [1.52, 1.48, 1.42, 1.38, 1.34, 1.31, 1.28], headroom: 0.03 },
    },
    status: 'warning',
    healthScore: 45,
    trend: 'deteriorating',
    alerts: [
      { type: 'velocity', title: 'Rapid Deterioration', message: 'Leverage trending toward breach at current velocity', recommendation: 'Restrict further drawdowns' },
      { type: 'threshold', title: 'Near Threshold', message: 'Only 0.15x headroom on leverage covenant', recommendation: 'Request updated projections' },
    ],
  },
  {
    id: 'coastal-logistics',
    name: 'Coastal Logistics Inc',
    sector: 'Transportation',
    facility: { type: 'Term Loan', amount: 30_000_000, outstanding: 25_000_000, maturityDate: '2026-06-30', availableCapacity: 5_000_000 },
    covenants: {
      dscr: { name: 'DSCR', type: 'coverage', current: 1.31, limit: 1.25, unit: 'ratio', trend: 'deteriorating', history: [1.55, 1.52, 1.48, 1.45, 1.42, 1.38, 1.31], headroom: 0.06 },
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 3.35, limit: 3.5, unit: 'ratio', trend: 'deteriorating', history: [2.9, 3.0, 3.1, 3.15, 3.2, 3.2, 3.35], headroom: 0.15 },
    },
    status: 'warning',
    healthScore: 52,
    trend: 'deteriorating',
    alerts: [{ type: 'threshold', title: 'Threshold Alert', message: 'DSCR within 5% of covenant threshold', recommendation: 'Review fuel cost hedging' }],
  },
  {
    id: 'pacific-foods',
    name: 'Pacific Foods Distribution',
    sector: 'Food & Beverage',
    facility: { type: 'ABL Revolver', amount: 15_000_000, outstanding: 12_000_000, maturityDate: '2025-12-31', availableCapacity: 3_000_000 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 3.9, limit: 4.0, unit: 'ratio', trend: 'stable', history: [3.85, 3.88, 3.9, 3.88, 3.9, 3.9, 3.9], headroom: 0.1 },
    },
    status: 'warning',
    healthScore: 48,
    trend: 'stable',
    alerts: [{ type: 'threshold', title: 'Minimal Headroom', message: 'Only 2.5% cushion on leverage covenant', recommendation: 'Monitor monthly' }],
  },
  {
    id: 'summit-steel',
    name: 'Summit Steel Works',
    sector: 'Manufacturing',
    facility: { type: 'Term Loan B', amount: 25_000_000, outstanding: 22_000_000, maturityDate: '2027-03-31', availableCapacity: 3_000_000 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 3.75, limit: 4.0, unit: 'ratio', trend: 'deteriorating', history: [3.4, 3.45, 3.52, 3.58, 3.65, 3.7, 3.75], headroom: 0.25 },
    },
    status: 'warning',
    healthScore: 55,
    trend: 'deteriorating',
  },
  {
    id: 'urban-retail',
    name: 'Urban Retail Group',
    sector: 'Retail',
    facility: { type: 'Revolver', amount: 10_000_000, outstanding: 8_500_000, maturityDate: '2025-09-30', availableCapacity: 1_500_000 },
    covenants: {
      dscr: { name: 'DSCR', type: 'coverage', current: 1.28, limit: 1.2, unit: 'ratio', trend: 'deteriorating', history: [1.45, 1.42, 1.38, 1.35, 1.32, 1.3, 1.28], headroom: 0.08 },
    },
    status: 'warning',
    healthScore: 50,
    trend: 'deteriorating',
  },

  // BREACH (3 companies)
  {
    id: 'retailco',
    name: 'RetailCo Holdings',
    sector: 'Retail',
    facility: { type: 'Revolver', amount: 15_000_000, outstanding: 12_000_000, maturityDate: '2025-12-31', availableCapacity: 0 },
    covenants: {
      leverage: { name: 'Maximum Leverage', type: 'leverage', current: 4.3, limit: 4.0, unit: 'ratio', trend: 'stable', history: [3.6, 3.75, 3.9, 4.0, 4.1, 4.1, 4.3], headroom: -0.3 },
      dscr: { name: 'DSCR', type: 'coverage', current: 1.12, limit: 1.15, unit: 'ratio', trend: 'deteriorating', history: [1.35, 1.3, 1.25, 1.22, 1.2, 1.18, 1.12], headroom: -0.03 },
    },
    status: 'breach',
    healthScore: 18,
    trend: 'stable',
    waiverStatus: 'pending',
    alerts: [{ type: 'breach', title: 'Covenant Breach', message: 'Leverage at 4.3x exceeds 4.0x limit. Waiver submitted Nov 15.', recommendation: 'Block all drawdowns' }],
  },
  {
    id: 'energy-services',
    name: 'Energy Services International',
    sector: 'Energy Services',
    facility: { type: 'Term Loan', amount: 10_000_000, outstanding: 8_500_000, maturityDate: '2026-06-30', availableCapacity: 0 },
    covenants: {
      liquidity: { name: 'Minimum Liquidity', type: 'liquidity', current: 4_200_000, limit: 5_000_000, unit: 'currency', trend: 'deteriorating', history: [6.5, 6.2, 5.8, 5.5, 5.2, 4.8, 4.2], headroom: -800_000 },
    },
    status: 'breach',
    healthScore: 22,
    trend: 'deteriorating',
    waiverStatus: 'none',
    alerts: [{ type: 'breach', title: 'Liquidity Breach', message: 'Liquidity at $4.2M vs $5M minimum. Cure plan in negotiation.', recommendation: 'Require equity injection' }],
  },
  {
    id: 'foodchain',
    name: 'FoodChain Distributors',
    sector: 'Consumer/Food',
    facility: { type: 'ABL Revolver', amount: 18_000_000, outstanding: 15_000_000, maturityDate: '2025-06-30', availableCapacity: 0 },
    covenants: {
      fixedCharge: { name: 'Fixed Charge Coverage', type: 'fixed_charge', current: 1.05, limit: 1.10, unit: 'ratio', trend: 'stable', history: [1.18, 1.15, 1.12, 1.1, 1.08, 1.06, 1.05], headroom: -0.05 },
    },
    status: 'breach',
    healthScore: 25,
    trend: 'stable',
    waiverStatus: 'granted',
    waiverValidThrough: '2025-03-31',
    alerts: [{ type: 'breach', title: 'Fixed Charge Breach', message: 'Fixed Charge at 1.05x vs 1.10x limit. Waiver granted through Q1.', recommendation: 'Monitor cure progress' }],
  },
];

// Capital Calls
export const DEMO_CAPITAL_CALLS: DemoCapitalCall[] = [
  {
    id: 'call-2024-007',
    callNumber: '#2024-007',
    amount: 25_000_000,
    dueDate: '2024-12-20',
    fundedPercent: 0.74,
    purpose: 'Portfolio Investment',
    lpStatuses: [
      { lpId: 'calpers', lpName: 'CalPERS', amount: 3_750_000, status: 'funded', fundedAt: '2024-12-12T10:30:00Z' },
      { lpId: 'texas-teachers', lpName: 'Texas Teachers Retirement', amount: 2_500_000, status: 'funded', fundedAt: '2024-12-13T14:15:00Z' },
      { lpId: 'harvard-mc', lpName: 'Harvard Management Company', amount: 2_000_000, status: 'funded', fundedAt: '2024-12-11T09:00:00Z' },
      { lpId: 'adia', lpName: 'Abu Dhabi Investment Authority', amount: 5_000_000, status: 'overdue' },
      { lpId: 'gic-singapore', lpName: 'Singapore GIC', amount: 3_000_000, status: 'pending' },
      { lpId: 'acme-family', lpName: 'Acme Family Office', amount: 1_250_000, status: 'funded', fundedAt: '2024-12-14T11:45:00Z' },
      { lpId: 'smith-trust', lpName: 'Smith Family Trust', amount: 750_000, status: 'pending' },
      { lpId: 'employee-pool', lpName: 'Employee Investment Pool', amount: 250_000, status: 'funded', fundedAt: '2024-12-10T16:00:00Z' },
    ],
  },
  {
    id: 'call-2024-006',
    callNumber: '#2024-006',
    amount: 2_500_000,
    dueDate: '2024-12-15',
    fundedPercent: 1.0,
    purpose: 'Management Fee',
    lpStatuses: DEMO_LPS.map(lp => ({
      lpId: lp.id,
      lpName: lp.name,
      amount: (lp.commitment / 370_000_000) * 2_500_000,
      status: 'funded' as const,
      fundedAt: '2024-12-14T12:00:00Z',
    })),
  },
];

// Drawdown Requests
export const DEMO_DRAWDOWNS: DemoDrawdown[] = [
  {
    id: 'dr-2024-0847',
    borrowerId: 'techflow',
    borrowerName: 'TechFlow Systems',
    amount: 2_500_000,
    purpose: 'Working Capital',
    status: 'verifying',
    hasWireChange: true,
    submittedAt: '2024-12-14T15:42:00Z',
    riskScore: 72,
  },
  {
    id: 'dr-2024-0848',
    borrowerId: 'meridian',
    borrowerName: 'Meridian Healthcare Group',
    amount: 500_000,
    purpose: 'Equipment Purchase',
    status: 'executing',
    submittedAt: '2024-12-13T11:30:00Z',
    riskScore: 15,
  },
  {
    id: 'dr-2024-0849',
    borrowerId: 'atlas',
    borrowerName: 'Atlas Manufacturing Co',
    amount: 3_000_000,
    purpose: 'Inventory Financing',
    status: 'submitted',
    submittedAt: '2024-12-14T09:15:00Z',
    riskScore: 22,
  },
  {
    id: 'dr-2024-0850',
    borrowerId: 'nexus',
    borrowerName: 'Nexus Software Solutions',
    amount: 1_000_000,
    purpose: 'Product Development',
    status: 'blocked',
    blockReason: 'covenant_warning',
    submittedAt: '2024-12-14T10:00:00Z',
    riskScore: 68,
  },
];

// Demo Scenarios - M&A Focused
export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'wire-fraud',
    name: 'Wire Fraud Detection',
    description: 'Bank account change flagged on $2.5M payment - suspicious pattern detected',
    path: '/trial',
    category: 'fraud',
  },
  {
    id: 'discrepancy-resolution',
    name: 'Data Discrepancy',
    description: 'Share count mismatch between Carta and Wire Instructions',
    path: '/trial',
    category: 'compliance',
  },
  {
    id: 'ofac-screening',
    name: 'OFAC Match Alert',
    description: 'Potential sanctions match requires manual review',
    path: '/trial',
    category: 'compliance',
  },
  {
    id: 'capital-call-chase',
    name: 'Capital Call Tracking',
    description: 'LP funding tracking with overdue commitments',
    path: '/operations/treasury',
    category: 'capital',
  },
  {
    id: 'kyc-remediation',
    name: 'KYC Remediation',
    description: 'Missing W-9 forms blocking 12 recipient payments',
    path: '/trial',
    category: 'compliance',
  },
];

// Guided Tour Steps - M&A Deal Execution
export const DEMO_TOUR_STEPS: DemoTourStep[] = [
  {
    id: 'dashboard',
    title: 'Deal Dashboard',
    description: 'Welcome to PIVT. See active M&A deals, capital verified, and key execution metrics at a glance.',
    path: '/dashboard',
    duration: 30,
  },
  {
    id: 'deals',
    title: 'Active Deals',
    description: 'View all M&A transactions - from Project Horizon ($247M) to CyberShield Analytics ($28.4B).',
    path: '/deals',
    duration: 45,
  },
  {
    id: 'trial-mode',
    title: 'Deal Intelligence Demo',
    description: 'Experience AI-powered deal graph intelligence. Trace payment blockers, detect conflicts, and analyze impact.',
    path: '/trial',
    duration: 60,
    highlightSelector: '[data-scenario="blockers"]',
  },
  {
    id: 'document-upload',
    title: 'Document Ingestion',
    description: 'Upload SPAs, payout schedules, and wire instructions. AI extracts and cross-validates all data.',
    path: '/new-deal',
    duration: 45,
  },
  {
    id: 'data-lineage',
    title: 'Data Lineage',
    description: 'Visualize how data flows from source documents through calculations to final payments.',
    path: '/lineage',
    duration: 45,
  },
  {
    id: 'newton-ai',
    title: 'NEWTON AI Assistant',
    description: 'Ask Newton anything about your deals. "Why can\'t Rachel Martinez receive her payment?" - instant answers.',
    path: '/newton',
    duration: 30,
  },
];

// Helper functions
export function getDemoBorrowerById(id: string): DemoBorrower | undefined {
  return DEMO_BORROWERS.find(b => b.id === id);
}

export function getDemoLPById(id: string): DemoLP | undefined {
  return DEMO_LPS.find(lp => lp.id === id);
}

export function getPortfolioSummary() {
  const compliant = DEMO_BORROWERS.filter(b => b.status === 'compliant').length;
  const warning = DEMO_BORROWERS.filter(b => b.status === 'warning').length;
  const breach = DEMO_BORROWERS.filter(b => b.status === 'breach').length;
  const totalOutstanding = DEMO_BORROWERS.reduce((sum, b) => sum + b.facility.outstanding, 0);
  const avgHealthScore = DEMO_BORROWERS.reduce((sum, b) => sum + b.healthScore, 0) / DEMO_BORROWERS.length;

  return { compliant, warning, breach, totalOutstanding, avgHealthScore };
}

export function getCapitalCallSummary() {
  const activeCall = DEMO_CAPITAL_CALLS[0];
  const funded = activeCall.lpStatuses.filter(s => s.status === 'funded').length;
  const pending = activeCall.lpStatuses.filter(s => s.status === 'pending').length;
  const overdue = activeCall.lpStatuses.filter(s => s.status === 'overdue').length;
  const fundedAmount = activeCall.lpStatuses.filter(s => s.status === 'funded').reduce((sum, s) => sum + s.amount, 0);

  return { activeCall, funded, pending, overdue, fundedAmount, totalAmount: activeCall.amount };
}
