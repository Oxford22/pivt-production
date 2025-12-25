// /src/lib/analytics/treasuryAnalytics.ts
// Analytics service for Treasury module data
// Uses mock data since treasury tables don't exist in the schema

// Types
export interface FundMetrics {
  totalAUM: number;
  totalCommitments: number;
  totalContributed: number;
  totalDistributed: number;
  tvpi: number;
  dpi: number;
  rvpi: number;
  activeFunds: number;
}

export interface LPMetrics {
  totalLPs: number;
  verifiedLPs: number;
  pendingVerification: number;
  totalCommitments: number;
  averageCommitment: number;
  lpsByType: Record<string, number>;
}

export interface CashFlowMetrics {
  currentCash: number;
  pendingInflows: number;
  pendingOutflows: number;
  netCashPosition: number;
  capitalCallsPending: number;
  distributionsPending: number;
}

export interface FundPerformance {
  fundId: string;
  fundName: string;
  vintage: number;
  totalCommitments: number;
  calledCapital: number;
  distributions: number;
  nav: number;
  dpi: number;
  tvpi: number;
  status: string;
}

export interface LPSummary {
  lpId: string;
  lpName: string;
  lpType: string;
  totalCommitments: number;
  totalContributed: number;
  totalDistributed: number;
  fundsCount: number;
  verificationStatus: string;
}

export interface CashFlowForecast {
  month: string;
  capitalCalls: number;
  distributions: number;
  netFlow: number;
  cumulativeCash: number;
}

export interface VintagePerformance {
  vintage: number;
  fundCount: number;
  totalCommitments: number;
  calledCapital: number;
  distributions: number;
  nav: number;
  calledPercent: number;
  dpi: number;
  tvpi: number;
}

// Mock data for demo
const mockFunds = [
  { id: 'fund1', fund_name: 'Growth Fund III', vintage_year: 2022, total_commitments: 500000000, called_capital: 350000000, total_distributions: 125000000, nav: 400000000, status: 'active' },
  { id: 'fund2', fund_name: 'Opportunity Fund II', vintage_year: 2021, total_commitments: 300000000, called_capital: 280000000, total_distributions: 150000000, nav: 250000000, status: 'harvesting' },
  { id: 'fund3', fund_name: 'Tech Ventures IV', vintage_year: 2023, total_commitments: 400000000, called_capital: 120000000, total_distributions: 0, nav: 135000000, status: 'investing' },
];

const mockLPs = [
  { id: 'lp1', legal_name: 'State Pension Fund', lp_type: 'pension', kyc_status: 'verified' },
  { id: 'lp2', legal_name: 'University Endowment', lp_type: 'endowment', kyc_status: 'verified' },
  { id: 'lp3', legal_name: 'Family Office Alpha', lp_type: 'family_office', kyc_status: 'pending' },
  { id: 'lp4', legal_name: 'Insurance Corp', lp_type: 'insurance', kyc_status: 'verified' },
];

const mockCommitments = [
  { lp_id: 'lp1', commitment_amount: 75000000, contributed_amount: 50000000, distributed_amount: 20000000 },
  { lp_id: 'lp2', commitment_amount: 50000000, contributed_amount: 35000000, distributed_amount: 15000000 },
  { lp_id: 'lp3', commitment_amount: 25000000, contributed_amount: 18000000, distributed_amount: 5000000 },
  { lp_id: 'lp4', commitment_amount: 100000000, contributed_amount: 70000000, distributed_amount: 30000000 },
];

// Get fund-level metrics
export async function getFundMetrics(): Promise<FundMetrics> {
  const funds = mockFunds;

  if (funds.length === 0) {
    return {
      totalAUM: 0,
      totalCommitments: 0,
      totalContributed: 0,
      totalDistributed: 0,
      tvpi: 0,
      dpi: 0,
      rvpi: 0,
      activeFunds: 0,
    };
  }

  const totalCommitments = funds.reduce((sum, f) => sum + (f.total_commitments || 0), 0);
  const totalContributed = funds.reduce((sum, f) => sum + (f.called_capital || 0), 0);
  const totalDistributed = funds.reduce((sum, f) => sum + (f.total_distributions || 0), 0);
  const totalNAV = funds.reduce((sum, f) => sum + (f.nav || 0), 0);

  const dpi = totalContributed > 0 ? totalDistributed / totalContributed : 0;
  const rvpi = totalContributed > 0 ? totalNAV / totalContributed : 0;
  const tvpi = dpi + rvpi;

  return {
    totalAUM: totalNAV,
    totalCommitments,
    totalContributed,
    totalDistributed,
    tvpi,
    dpi,
    rvpi,
    activeFunds: funds.length,
  };
}

// Get LP metrics
export async function getLPMetrics(): Promise<LPMetrics> {
  const lps = mockLPs;

  if (lps.length === 0) {
    return {
      totalLPs: 0,
      verifiedLPs: 0,
      pendingVerification: 0,
      totalCommitments: 0,
      averageCommitment: 0,
      lpsByType: {},
    };
  }

  const totalCommitments = mockCommitments.reduce((sum, c) => sum + (c.commitment_amount || 0), 0);

  const lpsByType: Record<string, number> = {};
  lps.forEach(lp => {
    const type = lp.lp_type || 'other';
    lpsByType[type] = (lpsByType[type] || 0) + 1;
  });

  return {
    totalLPs: lps.length,
    verifiedLPs: lps.filter(lp => lp.kyc_status === 'verified').length,
    pendingVerification: lps.filter(lp => lp.kyc_status === 'pending').length,
    totalCommitments,
    averageCommitment: lps.length > 0 ? totalCommitments / lps.length : 0,
    lpsByType,
  };
}

// Get cash flow metrics
export async function getCashFlowMetrics(): Promise<CashFlowMetrics> {
  const currentCash = 45000000; // Mock value
  const pendingInflows = 12000000; // Mock pending capital calls
  const pendingOutflows = 8000000; // Mock pending distributions

  return {
    currentCash,
    pendingInflows,
    pendingOutflows,
    netCashPosition: currentCash + pendingInflows - pendingOutflows,
    capitalCallsPending: 3,
    distributionsPending: 1,
  };
}

// Get fund performance data
export async function getFundPerformance(): Promise<FundPerformance[]> {
  const funds = mockFunds;

  return funds.map(f => {
    const calledCapital = f.called_capital || 0;
    const distributions = f.total_distributions || 0;
    const nav = f.nav || 0;
    const dpi = calledCapital > 0 ? distributions / calledCapital : 0;
    const tvpi = calledCapital > 0 ? (distributions + nav) / calledCapital : 0;

    return {
      fundId: f.id,
      fundName: f.fund_name,
      vintage: f.vintage_year || new Date().getFullYear(),
      totalCommitments: f.total_commitments || 0,
      calledCapital,
      distributions,
      nav,
      dpi,
      tvpi,
      status: f.status || 'active',
    };
  });
}

// Get LP summary
export async function getLPSummary(): Promise<LPSummary[]> {
  return mockLPs.map(lp => {
    const commitments = mockCommitments.filter(c => c.lp_id === lp.id);
    const totalCommitments = commitments.reduce((sum, c) => sum + (c.commitment_amount || 0), 0);
    const totalContributed = commitments.reduce((sum, c) => sum + (c.contributed_amount || 0), 0);
    const totalDistributed = commitments.reduce((sum, c) => sum + (c.distributed_amount || 0), 0);

    return {
      lpId: lp.id,
      lpName: lp.legal_name,
      lpType: lp.lp_type || 'other',
      totalCommitments,
      totalContributed,
      totalDistributed,
      fundsCount: commitments.length,
      verificationStatus: lp.kyc_status || 'pending',
    };
  });
}

// Get cash flow forecast
export async function getCashFlowForecast(months: number = 12): Promise<CashFlowForecast[]> {
  const forecast: CashFlowForecast[] = [];
  const now = new Date();
  let cumulativeCash = 45000000; // Starting cash

  for (let i = 0; i < months; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const monthStr = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

    // Simulate forecast
    const capitalCalls = Math.random() * 5000000 + 1000000;
    const distributions = Math.random() * 3000000 + 500000;
    const netFlow = capitalCalls - distributions;
    cumulativeCash += netFlow;

    forecast.push({
      month: monthStr,
      capitalCalls,
      distributions,
      netFlow,
      cumulativeCash,
    });
  }

  return forecast;
}

// Get vintage performance
export async function getVintagePerformance(): Promise<VintagePerformance[]> {
  const funds = mockFunds;

  // Group by vintage
  const vintageMap = new Map<number, FundPerformance[]>();
  
  funds.forEach(f => {
    const vintage = f.vintage_year || new Date().getFullYear();
    const calledCapital = f.called_capital || 0;
    const distributions = f.total_distributions || 0;
    const nav = f.nav || 0;
    
    if (!vintageMap.has(vintage)) {
      vintageMap.set(vintage, []);
    }
    
    vintageMap.get(vintage)!.push({
      fundId: f.id,
      fundName: f.fund_name,
      vintage,
      totalCommitments: f.total_commitments || 0,
      calledCapital,
      distributions,
      nav,
      dpi: calledCapital > 0 ? distributions / calledCapital : 0,
      tvpi: calledCapital > 0 ? (distributions + nav) / calledCapital : 0,
      status: f.status || 'active',
    });
  });

  return Array.from(vintageMap.entries())
    .map(([vintage, funds]) => {
      const totalCommitments = funds.reduce((sum, f) => sum + f.totalCommitments, 0);
      const calledCapital = funds.reduce((sum, f) => sum + f.calledCapital, 0);
      const distributions = funds.reduce((sum, f) => sum + f.distributions, 0);
      const nav = funds.reduce((sum, f) => sum + f.nav, 0);

      return {
        vintage,
        fundCount: funds.length,
        totalCommitments,
        calledCapital,
        distributions,
        nav,
        calledPercent: totalCommitments > 0 ? (calledCapital / totalCommitments) * 100 : 0,
        dpi: calledCapital > 0 ? distributions / calledCapital : 0,
        tvpi: calledCapital > 0 ? (distributions + nav) / calledCapital : 0,
      };
    })
    .sort((a, b) => b.vintage - a.vintage);
}

// Generate treasury summary for reports
export async function generateTreasurySummary() {
  const [funds, lps, cashFlow, fundPerformance, lpSummary, vintagePerformance] = await Promise.all([
    getFundMetrics(),
    getLPMetrics(),
    getCashFlowMetrics(),
    getFundPerformance(),
    getLPSummary(),
    getVintagePerformance(),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    funds,
    lps,
    cashFlow,
    fundPerformance,
    lpSummary,
    vintagePerformance,
  };
}
