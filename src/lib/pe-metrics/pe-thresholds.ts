/**
 * PE-Oriented Metrics Framework
 * 
 * This module defines the key metrics that PE funds use to evaluate deals,
 * along with thresholds for scoring and color-coding.
 */

export type MetricRating = 'elite' | 'strong' | 'acceptable' | 'weak' | 'danger';

export interface MetricThreshold {
  metric: string;
  label: string;
  category: string;
  unit: '%' | 'x' | '$' | 'days' | 'months' | 'count';
  thresholds: {
    elite: { min?: number; max?: number };
    strong: { min?: number; max?: number };
    acceptable: { min?: number; max?: number };
    weak: { min?: number; max?: number };
    danger: { min?: number; max?: number };
  };
  higherIsBetter: boolean;
  description: string;
  peImportance: 'critical' | 'high' | 'medium' | 'low';
}

// PE Metric Thresholds based on IC memo standards
export const PE_METRIC_THRESHOLDS: MetricThreshold[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // GROWTH METRICS (Top driver after EBITDA)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    metric: 'revenue_growth_yoy',
    label: 'Revenue Growth (YoY)',
    category: 'Growth',
    unit: '%',
    thresholds: {
      elite: { min: 20 },
      strong: { min: 10, max: 20 },
      acceptable: { min: 5, max: 10 },
      weak: { min: 0, max: 5 },
      danger: { max: 0 }
    },
    higherIsBetter: true,
    description: 'Year-over-year revenue growth rate',
    peImportance: 'critical'
  },
  {
    metric: 'ebitda_growth_yoy',
    label: 'EBITDA Growth (YoY)',
    category: 'Growth',
    unit: '%',
    thresholds: {
      elite: { min: 25 },
      strong: { min: 15, max: 25 },
      acceptable: { min: 5, max: 15 },
      weak: { min: 0, max: 5 },
      danger: { max: 0 }
    },
    higherIsBetter: true,
    description: 'Must be ≥ revenue growth. Red flag if margin compression.',
    peImportance: 'critical'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // LEVERAGE & DEBT METRICS (Critical)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    metric: 'total_debt_ebitda',
    label: 'Total Debt / EBITDA',
    category: 'Leverage',
    unit: 'x',
    thresholds: {
      elite: { max: 2.5 },
      strong: { min: 2.5, max: 3.5 },
      acceptable: { min: 3.5, max: 4.5 },
      weak: { min: 4.5, max: 5.5 },
      danger: { min: 5.5 }
    },
    higherIsBetter: false,
    description: 'Standard PE entry is 3.0-4.5x. >5x is aggressive/stressed.',
    peImportance: 'critical'
  },
  {
    metric: 'net_debt_ebitda',
    label: 'Net Debt / EBITDA',
    category: 'Leverage',
    unit: 'x',
    thresholds: {
      elite: { max: 2.0 },
      strong: { min: 2.0, max: 3.0 },
      acceptable: { min: 3.0, max: 4.0 },
      weak: { min: 4.0, max: 5.0 },
      danger: { min: 5.0 }
    },
    higherIsBetter: false,
    description: 'More important than gross debt. Net of cash.',
    peImportance: 'critical'
  },
  {
    metric: 'interest_coverage',
    label: 'Interest Coverage (EBITDA / Interest)',
    category: 'Leverage',
    unit: 'x',
    thresholds: {
      elite: { min: 6.0 },
      strong: { min: 4.0, max: 6.0 },
      acceptable: { min: 2.5, max: 4.0 },
      weak: { min: 2.0, max: 2.5 },
      danger: { max: 2.0 }
    },
    higherIsBetter: true,
    description: '<2.0x is danger zone. 4.0x+ is comfortable.',
    peImportance: 'critical'
  },
  {
    metric: 'cash_interest_ebitda',
    label: 'Cash Interest / EBITDA',
    category: 'Leverage',
    unit: '%',
    thresholds: {
      elite: { max: 10 },
      strong: { min: 10, max: 15 },
      acceptable: { min: 15, max: 20 },
      weak: { min: 20, max: 25 },
      danger: { min: 25 }
    },
    higherIsBetter: false,
    description: 'PE prefers <15-20%',
    peImportance: 'high'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // RECURRING REVENUE & ARR (Huge multiple driver)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    metric: 'recurring_revenue_mix',
    label: 'Recurring Revenue Mix (ARR/Revenue)',
    category: 'Revenue Quality',
    unit: '%',
    thresholds: {
      elite: { min: 80 },
      strong: { min: 60, max: 80 },
      acceptable: { min: 40, max: 60 },
      weak: { min: 20, max: 40 },
      danger: { max: 20 }
    },
    higherIsBetter: true,
    description: '70-90% recurring = premium multiple',
    peImportance: 'critical'
  },
  {
    metric: 'arr_growth',
    label: 'ARR Growth',
    category: 'Revenue Quality',
    unit: '%',
    thresholds: {
      elite: { min: 30 },
      strong: { min: 15, max: 30 },
      acceptable: { min: 10, max: 15 },
      weak: { min: 0, max: 10 },
      danger: { max: 0 }
    },
    higherIsBetter: true,
    description: '30%+ is elite. <10% is meh.',
    peImportance: 'high'
  },
  {
    metric: 'nrr',
    label: 'Net Revenue Retention (NRR)',
    category: 'Revenue Quality',
    unit: '%',
    thresholds: {
      elite: { min: 130 },
      strong: { min: 110, max: 130 },
      acceptable: { min: 100, max: 110 },
      weak: { min: 90, max: 100 },
      danger: { max: 90 }
    },
    higherIsBetter: true,
    description: '<100% = churn problem. 130%+ = exceptional.',
    peImportance: 'critical'
  },
  {
    metric: 'gross_churn',
    label: 'Gross Churn (Annual)',
    category: 'Revenue Quality',
    unit: '%',
    thresholds: {
      elite: { max: 5 },
      strong: { min: 5, max: 7 },
      acceptable: { min: 7, max: 10 },
      weak: { min: 10, max: 15 },
      danger: { min: 15 }
    },
    higherIsBetter: false,
    description: '<5% excellent. >10% = value destruction.',
    peImportance: 'high'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // MARGIN STRUCTURE
  // ═══════════════════════════════════════════════════════════════════════════
  {
    metric: 'gross_margin',
    label: 'Gross Margin',
    category: 'Margins',
    unit: '%',
    thresholds: {
      elite: { min: 70 },
      strong: { min: 55, max: 70 },
      acceptable: { min: 40, max: 55 },
      weak: { min: 25, max: 40 },
      danger: { max: 25 }
    },
    higherIsBetter: true,
    description: '70%+ = premium (software, data). <40% = low multiple.',
    peImportance: 'high'
  },
  {
    metric: 'ebitda_margin',
    label: 'EBITDA Margin',
    category: 'Margins',
    unit: '%',
    thresholds: {
      elite: { min: 30 },
      strong: { min: 20, max: 30 },
      acceptable: { min: 15, max: 20 },
      weak: { min: 10, max: 15 },
      danger: { max: 10 }
    },
    higherIsBetter: true,
    description: '30%+ = best-in-class. <10% = turnaround.',
    peImportance: 'critical'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // CASH FLOW & CAPEX
  // ═══════════════════════════════════════════════════════════════════════════
  {
    metric: 'fcf_conversion',
    label: 'Free Cash Flow Conversion (FCF/EBITDA)',
    category: 'Cash Flow',
    unit: '%',
    thresholds: {
      elite: { min: 80 },
      strong: { min: 60, max: 80 },
      acceptable: { min: 50, max: 60 },
      weak: { min: 30, max: 50 },
      danger: { max: 30 }
    },
    higherIsBetter: true,
    description: '80%+ = elite. <50% = heavy reinvestment.',
    peImportance: 'critical'
  },
  {
    metric: 'capex_revenue',
    label: 'CapEx / Revenue',
    category: 'Cash Flow',
    unit: '%',
    thresholds: {
      elite: { max: 3 },
      strong: { min: 3, max: 5 },
      acceptable: { min: 5, max: 7 },
      weak: { min: 7, max: 10 },
      danger: { min: 10 }
    },
    higherIsBetter: false,
    description: '<3% = ideal. >7% = capital-intensive (hurts leverage).',
    peImportance: 'high'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // CUSTOMER CONCENTRATION (Major risk flag)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    metric: 'top_customer_concentration',
    label: 'Top Customer % of Revenue',
    category: 'Concentration',
    unit: '%',
    thresholds: {
      elite: { max: 10 },
      strong: { min: 10, max: 15 },
      acceptable: { min: 15, max: 20 },
      weak: { min: 20, max: 30 },
      danger: { min: 30 }
    },
    higherIsBetter: false,
    description: '>25% = risk haircut. <10% = excellent.',
    peImportance: 'high'
  },
  {
    metric: 'top_5_customer_concentration',
    label: 'Top 5 Customers % of Revenue',
    category: 'Concentration',
    unit: '%',
    thresholds: {
      elite: { max: 25 },
      strong: { min: 25, max: 35 },
      acceptable: { min: 35, max: 45 },
      weak: { min: 45, max: 55 },
      danger: { min: 55 }
    },
    higherIsBetter: false,
    description: 'Should be <40% combined.',
    peImportance: 'high'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // UNIT ECONOMICS (Especially SaaS/data)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    metric: 'ltv_cac',
    label: 'LTV / CAC',
    category: 'Unit Economics',
    unit: 'x',
    thresholds: {
      elite: { min: 5 },
      strong: { min: 4, max: 5 },
      acceptable: { min: 3, max: 4 },
      weak: { min: 2, max: 3 },
      danger: { max: 2 }
    },
    higherIsBetter: true,
    description: '5x+ = excellent. <3x = weak.',
    peImportance: 'high'
  },
  {
    metric: 'cac_payback_months',
    label: 'CAC Payback Period',
    category: 'Unit Economics',
    unit: 'months',
    thresholds: {
      elite: { max: 12 },
      strong: { min: 12, max: 18 },
      acceptable: { min: 18, max: 24 },
      weak: { min: 24, max: 36 },
      danger: { min: 36 }
    },
    higherIsBetter: false,
    description: '<12 months = elite. >24 months = unattractive.',
    peImportance: 'high'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // WORKING CAPITAL
  // ═══════════════════════════════════════════════════════════════════════════
  {
    metric: 'dso',
    label: 'Days Sales Outstanding (DSO)',
    category: 'Working Capital',
    unit: 'days',
    thresholds: {
      elite: { max: 30 },
      strong: { min: 30, max: 45 },
      acceptable: { min: 45, max: 60 },
      weak: { min: 60, max: 75 },
      danger: { min: 75 }
    },
    higherIsBetter: false,
    description: '<45 days = strong. >60 days = cash drag.',
    peImportance: 'medium'
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // VALUATION MULTIPLES
  // ═══════════════════════════════════════════════════════════════════════════
  {
    metric: 'ev_ebitda',
    label: 'EV / EBITDA Multiple',
    category: 'Valuation',
    unit: 'x',
    thresholds: {
      elite: { max: 8 },
      strong: { min: 8, max: 10 },
      acceptable: { min: 10, max: 12 },
      weak: { min: 12, max: 15 },
      danger: { min: 15 }
    },
    higherIsBetter: false,
    description: 'Entry multiple. Lower = better returns potential.',
    peImportance: 'critical'
  },
  {
    metric: 'ev_revenue',
    label: 'EV / Revenue Multiple',
    category: 'Valuation',
    unit: 'x',
    thresholds: {
      elite: { max: 2 },
      strong: { min: 2, max: 3 },
      acceptable: { min: 3, max: 5 },
      weak: { min: 5, max: 8 },
      danger: { min: 8 }
    },
    higherIsBetter: false,
    description: 'For high-growth/SaaS, higher multiples acceptable.',
    peImportance: 'high'
  }
];

/**
 * Get the rating for a metric value based on PE thresholds
 */
export function getMetricRating(metricType: string, value: number): MetricRating {
  const threshold = PE_METRIC_THRESHOLDS.find(t => t.metric === metricType);
  if (!threshold) return 'acceptable';

  const { thresholds, higherIsBetter } = threshold;

  // Check each rating level
  for (const rating of ['elite', 'strong', 'acceptable', 'weak', 'danger'] as MetricRating[]) {
    const range = thresholds[rating];
    if (!range) continue;

    const meetsMin = range.min === undefined || value >= range.min;
    const meetsMax = range.max === undefined || value <= range.max;

    if (meetsMin && meetsMax) {
      return rating;
    }
  }

  return 'acceptable';
}

/**
 * Get color for metric rating
 */
export function getRatingColor(rating: MetricRating): string {
  switch (rating) {
    case 'elite': return '#10B981'; // emerald-500
    case 'strong': return '#22C55E'; // green-500
    case 'acceptable': return '#F59E0B'; // amber-500
    case 'weak': return '#F97316'; // orange-500
    case 'danger': return '#EF4444'; // red-500
    default: return '#6B7280'; // gray-500
  }
}

/**
 * Get background color for metric rating (lighter version)
 */
export function getRatingBgColor(rating: MetricRating): string {
  switch (rating) {
    case 'elite': return '#D1FAE5'; // emerald-100
    case 'strong': return '#DCFCE7'; // green-100
    case 'acceptable': return '#FEF3C7'; // amber-100
    case 'weak': return '#FFEDD5'; // orange-100
    case 'danger': return '#FEE2E2'; // red-100
    default: return '#F3F4F6'; // gray-100
  }
}

/**
 * Calculate overall PE score based on extracted metrics
 */
export function calculatePEScore(metrics: Record<string, number>): {
  score: number;
  rating: MetricRating;
  breakdown: Array<{
    metric: string;
    label: string;
    value: number;
    rating: MetricRating;
    weight: number;
    contribution: number;
  }>;
} {
  const breakdown: Array<{
    metric: string;
    label: string;
    value: number;
    rating: MetricRating;
    weight: number;
    contribution: number;
  }> = [];

  let totalWeight = 0;
  let weightedScore = 0;

  // Weight by PE importance
  const importanceWeights: Record<string, number> = {
    critical: 3,
    high: 2,
    medium: 1,
    low: 0.5
  };

  // Score by rating
  const ratingScores: Record<MetricRating, number> = {
    elite: 100,
    strong: 80,
    acceptable: 60,
    weak: 40,
    danger: 20
  };

  for (const [metricType, value] of Object.entries(metrics)) {
    const threshold = PE_METRIC_THRESHOLDS.find(t => t.metric === metricType);
    if (!threshold) continue;

    const rating = getMetricRating(metricType, value);
    const weight = importanceWeights[threshold.peImportance] || 1;
    const score = ratingScores[rating];
    const contribution = score * weight;

    breakdown.push({
      metric: metricType,
      label: threshold.label,
      value,
      rating,
      weight,
      contribution
    });

    totalWeight += weight;
    weightedScore += contribution;
  }

  const finalScore = totalWeight > 0 ? Math.round(weightedScore / totalWeight) : 0;

  let overallRating: MetricRating;
  if (finalScore >= 85) overallRating = 'elite';
  else if (finalScore >= 70) overallRating = 'strong';
  else if (finalScore >= 55) overallRating = 'acceptable';
  else if (finalScore >= 40) overallRating = 'weak';
  else overallRating = 'danger';

  return {
    score: finalScore,
    rating: overallRating,
    breakdown: breakdown.sort((a, b) => b.weight - a.weight)
  };
}

/**
 * PE "Ideal Profile" check - returns which criteria are met
 */
export function checkIdealProfile(metrics: Record<string, number>): {
  met: string[];
  notMet: string[];
  score: number;
} {
  const idealCriteria = [
    { key: 'ebitda', label: '$5-20M EBITDA', check: (v: number) => v >= 5000000 && v <= 20000000 },
    { key: 'revenue_growth_yoy', label: '10-25% Revenue Growth', check: (v: number) => v >= 10 && v <= 25 },
    { key: 'ebitda_growth_yoy', label: '10-25% EBITDA Growth', check: (v: number) => v >= 10 && v <= 25 },
    { key: 'ebitda_margin', label: '20%+ EBITDA Margin', check: (v: number) => v >= 20 },
    { key: 'recurring_revenue_mix', label: '50-80% Recurring Revenue', check: (v: number) => v >= 50 && v <= 80 },
    { key: 'nrr', label: 'NRR >110%', check: (v: number) => v > 110 },
    { key: 'net_debt_ebitda', label: 'Net Debt <4.5x', check: (v: number) => v < 4.5 },
    { key: 'interest_coverage', label: 'Interest Coverage >4x', check: (v: number) => v > 4 },
    { key: 'fcf_conversion', label: 'FCF Conversion >70%', check: (v: number) => v > 70 }
  ];

  const met: string[] = [];
  const notMet: string[] = [];

  for (const criterion of idealCriteria) {
    const value = metrics[criterion.key];
    if (value !== undefined && criterion.check(value)) {
      met.push(criterion.label);
    } else {
      notMet.push(criterion.label);
    }
  }

  const score = Math.round((met.length / idealCriteria.length) * 100);

  return { met, notMet, score };
}

export default PE_METRIC_THRESHOLDS;
