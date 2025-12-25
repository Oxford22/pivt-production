// /src/lib/analytics/creditAnalytics.ts
// Analytics service for Private Credit module
// Uses mock data since credit tables don't exist in the schema

export interface PortfolioMetrics {
  totalCommitments: number;
  totalFunded: number;
  totalAvailable: number;
  utilizationRate: number;
  facilityCount: number;
  averageSpread: number;
  weightedAverageMaturity: number;
  concentrationByType: Record<string, number>;
  concentrationByIndustry: Record<string, number>;
}

export interface CovenantMetrics {
  totalCovenants: number;
  passRate: number;
  failedCount: number;
  watchlistCount: number;
  averageCushion: number;
  trendingNegative: number;
  upcomingTests: number;
}

export interface CovenantTrend {
  period: string;
  covenantName: string;
  calculatedValue: number;
  threshold: number;
  cushion: number;
  status: 'pass' | 'fail' | 'warning';
}

export interface MaturitySchedule {
  year: number;
  quarter: string;
  amount: number;
  facilityCount: number;
}

export interface FacilityPerformance {
  facilityId: string;
  borrowerName: string;
  commitment: number;
  funded: number;
  utilization: number;
  spread: number;
  covenantStatus: 'compliant' | 'watch' | 'breach';
  lastTestDate: string;
  nextTestDate: string;
}

// Mock data for demo purposes
const mockFacilities = [
  { id: 'f1', borrower_name: 'ABC Corp', facility_type: 'term_loan', borrower_industry: 'Technology', commitment_amount: 50000000, funded_amount: 40000000, spread_bps: 350, maturity_date: '2026-06-15' },
  { id: 'f2', borrower_name: 'XYZ Holdings', facility_type: 'revolver', borrower_industry: 'Healthcare', commitment_amount: 75000000, funded_amount: 45000000, spread_bps: 275, maturity_date: '2025-12-31' },
  { id: 'f3', borrower_name: 'Delta Industries', facility_type: 'term_loan', borrower_industry: 'Manufacturing', commitment_amount: 30000000, funded_amount: 28000000, spread_bps: 400, maturity_date: '2027-03-20' },
];

const mockCovenantTests = [
  { id: 't1', credit_facility_id: 'f1', test_result: 'pass', calculated_value: 2.8, threshold_value: 3.5, cushion_amount: 0.7, test_date: '2024-09-30' },
  { id: 't2', credit_facility_id: 'f2', test_result: 'pass', calculated_value: 1.2, threshold_value: 1.5, cushion_amount: 0.3, test_date: '2024-09-30' },
  { id: 't3', credit_facility_id: 'f3', test_result: 'warning', calculated_value: 2.9, threshold_value: 3.0, cushion_amount: 0.1, test_date: '2024-09-30' },
];

// Fetch portfolio-level metrics
export async function getPortfolioMetrics(): Promise<PortfolioMetrics> {
  const facilities = mockFacilities;

  const totalCommitments = facilities.reduce((sum, f) => sum + (f.commitment_amount || 0), 0);
  const totalFunded = facilities.reduce((sum, f) => sum + (f.funded_amount || 0), 0);
  const totalAvailable = totalCommitments - totalFunded;
  const utilizationRate = totalCommitments > 0 ? (totalFunded / totalCommitments) * 100 : 0;

  // Calculate weighted average spread
  const weightedSpread = facilities.reduce((sum, f) => {
    return sum + ((f.spread_bps || 0) * (f.funded_amount || 0));
  }, 0);
  const averageSpread = totalFunded > 0 ? weightedSpread / totalFunded : 0;

  // Calculate weighted average maturity (in years)
  const now = new Date();
  const weightedMaturity = facilities.reduce((sum, f) => {
    if (!f.maturity_date) return sum;
    const maturityDate = new Date(f.maturity_date);
    const yearsToMaturity = (maturityDate.getTime() - now.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    return sum + (yearsToMaturity * (f.funded_amount || 0));
  }, 0);
  const weightedAverageMaturity = totalFunded > 0 ? weightedMaturity / totalFunded : 0;

  // Concentration by facility type
  const concentrationByType: Record<string, number> = {};
  facilities.forEach(f => {
    const type = f.facility_type || 'other';
    concentrationByType[type] = (concentrationByType[type] || 0) + (f.funded_amount || 0);
  });

  // Concentration by industry
  const concentrationByIndustry: Record<string, number> = {};
  facilities.forEach(f => {
    const industry = f.borrower_industry || 'Other';
    concentrationByIndustry[industry] = (concentrationByIndustry[industry] || 0) + (f.funded_amount || 0);
  });

  return {
    totalCommitments,
    totalFunded,
    totalAvailable,
    utilizationRate,
    facilityCount: facilities.length,
    averageSpread,
    weightedAverageMaturity,
    concentrationByType,
    concentrationByIndustry,
  };
}

// Fetch covenant metrics
export async function getCovenantMetrics(): Promise<CovenantMetrics> {
  const tests = mockCovenantTests;

  const totalTests = tests.length;
  const passedTests = tests.filter(t => t.test_result === 'pass').length;
  const failedTests = tests.filter(t => t.test_result === 'fail').length;
  const watchlistTests = tests.filter(t => {
    if (!t.cushion_amount || !t.threshold_value) return false;
    const cushionPercent = Math.abs(t.cushion_amount / t.threshold_value) * 100;
    return t.test_result === 'pass' && cushionPercent < 15;
  }).length;

  const passRate = totalTests > 0 ? (passedTests / totalTests) * 100 : 100;

  const cushions = tests.filter(t => t.cushion_amount !== null).map(t => t.cushion_amount);
  const averageCushion = cushions.length > 0 
    ? cushions.reduce((sum, c) => sum + Math.abs(c || 0), 0) / cushions.length 
    : 0;

  return {
    totalCovenants: totalTests,
    passRate,
    failedCount: failedTests,
    watchlistCount: watchlistTests,
    averageCushion,
    trendingNegative: 0,
    upcomingTests: 2,
  };
}

// Fetch covenant trends for a specific facility
export async function getCovenantTrends(facilityId: string, periods: number = 8): Promise<CovenantTrend[]> {
  const tests = mockCovenantTests.filter(t => t.credit_facility_id === facilityId);

  return tests.map(t => ({
    period: t.test_date,
    covenantName: 'Leverage Ratio',
    calculatedValue: t.calculated_value || 0,
    threshold: t.threshold_value || 0,
    cushion: t.cushion_amount || 0,
    status: t.test_result === 'fail' ? 'fail' : 
            (t.cushion_amount && Math.abs(t.cushion_amount / (t.threshold_value || 1)) < 0.15 ? 'warning' : 'pass'),
  }));
}

// Fetch maturity schedule
export async function getMaturitySchedule(): Promise<MaturitySchedule[]> {
  const facilities = mockFacilities;
  const schedule: Record<string, { amount: number; count: number }> = {};

  facilities.forEach(f => {
    if (!f.maturity_date) return;
    const date = new Date(f.maturity_date);
    const year = date.getFullYear();
    const quarter = Math.ceil((date.getMonth() + 1) / 3);
    const key = `${year}-Q${quarter}`;

    if (!schedule[key]) {
      schedule[key] = { amount: 0, count: 0 };
    }
    schedule[key].amount += f.funded_amount || 0;
    schedule[key].count += 1;
  });

  return Object.entries(schedule)
    .map(([key, value]) => {
      const [year, quarter] = key.split('-');
      return {
        year: parseInt(year),
        quarter,
        amount: value.amount,
        facilityCount: value.count,
      };
    })
    .sort((a, b) => a.year - b.year || a.quarter.localeCompare(b.quarter));
}

// Fetch facility performance summary
export async function getFacilityPerformance(): Promise<FacilityPerformance[]> {
  const facilities = mockFacilities;
  const testsByFacility: Record<string, any> = {};
  mockCovenantTests.forEach(t => {
    if (!testsByFacility[t.credit_facility_id]) {
      testsByFacility[t.credit_facility_id] = t;
    }
  });

  return facilities.map(f => {
    const latestTest = testsByFacility[f.id];
    const utilization = f.commitment_amount > 0 
      ? (f.funded_amount / f.commitment_amount) * 100 
      : 0;

    let covenantStatus: 'compliant' | 'watch' | 'breach' = 'compliant';
    if (latestTest?.test_result === 'fail') {
      covenantStatus = 'breach';
    } else if (latestTest?.test_result === 'warning') {
      covenantStatus = 'watch';
    }

    return {
      facilityId: f.id,
      borrowerName: f.borrower_name,
      commitment: f.commitment_amount || 0,
      funded: f.funded_amount || 0,
      utilization,
      spread: f.spread_bps || 0,
      covenantStatus,
      lastTestDate: latestTest?.test_date || 'N/A',
      nextTestDate: 'TBD',
    };
  });
}

// Generate portfolio summary for reporting
export async function generatePortfolioSummary() {
  const [metrics, covenantMetrics, maturitySchedule, facilityPerformance] = await Promise.all([
    getPortfolioMetrics(),
    getCovenantMetrics(),
    getMaturitySchedule(),
    getFacilityPerformance(),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    portfolio: metrics,
    covenants: covenantMetrics,
    maturities: maturitySchedule,
    facilities: facilityPerformance,
  };
}
