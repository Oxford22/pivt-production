# PIVT PE Metrics Framework

## Overview

This document describes the PE-oriented metrics framework integrated into PIVT for evaluating deals based on Investment Committee (IC) memo standards used by private equity funds.

---

## PE Metric Categories

### 1. Growth Metrics (Critical - Top Driver After EBITDA)

| Metric | Elite | Strong | Acceptable | Weak | Danger |
|--------|-------|--------|------------|------|--------|
| **Revenue Growth (YoY)** | >20% | 10-20% | 5-10% | 0-5% | <0% |
| **EBITDA Growth (YoY)** | >25% | 15-25% | 5-15% | 0-5% | <0% |

**PE Rule**: Can EBITDA double in 3-5 years without heroic assumptions?

---

### 2. Leverage & Debt Metrics (Critical)

| Metric | Elite | Strong | Acceptable | Weak | Danger |
|--------|-------|--------|------------|------|--------|
| **Total Debt / EBITDA** | <2.5x | 2.5-3.5x | 3.5-4.5x | 4.5-5.5x | >5.5x |
| **Net Debt / EBITDA** | <2.0x | 2.0-3.0x | 3.0-4.0x | 4.0-5.0x | >5.0x |
| **Interest Coverage** | >6.0x | 4.0-6.0x | 2.5-4.0x | 2.0-2.5x | <2.0x |
| **Cash Interest / EBITDA** | <10% | 10-15% | 15-20% | 20-25% | >25% |

**Note**: Net Debt / EBITDA is more important than gross debt. Standard PE entry is 3.0-4.5x.

---

### 3. Revenue Quality Metrics (Huge Multiple Driver)

| Metric | Elite | Strong | Acceptable | Weak | Danger |
|--------|-------|--------|------------|------|--------|
| **Recurring Revenue Mix** | >80% | 60-80% | 40-60% | 20-40% | <20% |
| **ARR Growth** | >30% | 15-30% | 10-15% | 0-10% | <0% |
| **Net Revenue Retention (NRR)** | >130% | 110-130% | 100-110% | 90-100% | <90% |
| **Gross Churn (Annual)** | <5% | 5-7% | 7-10% | 10-15% | >15% |

**Note**: 70-90% recurring revenue = premium multiple. NRR <100% = churn problem.

---

### 4. Margin Structure

| Metric | Elite | Strong | Acceptable | Weak | Danger |
|--------|-------|--------|------------|------|--------|
| **Gross Margin** | >70% | 55-70% | 40-55% | 25-40% | <25% |
| **EBITDA Margin** | >30% | 20-30% | 15-20% | 10-15% | <10% |

**Note**: 70%+ gross margin = premium (software, data). <10% EBITDA margin = turnaround.

---

### 5. Cash Flow & CapEx

| Metric | Elite | Strong | Acceptable | Weak | Danger |
|--------|-------|--------|------------|------|--------|
| **FCF Conversion (FCF/EBITDA)** | >80% | 60-80% | 50-60% | 30-50% | <30% |
| **CapEx / Revenue** | <3% | 3-5% | 5-7% | 7-10% | >10% |

**Note**: >7% CapEx/Revenue = capital-intensive, hurts leverage capacity.

---

### 6. Customer Concentration (Major Risk Flag)

| Metric | Elite | Strong | Acceptable | Weak | Danger |
|--------|-------|--------|------------|------|--------|
| **Top Customer % of Revenue** | <10% | 10-15% | 15-20% | 20-30% | >30% |
| **Top 5 Customers %** | <25% | 25-35% | 35-45% | 45-55% | >55% |

**Note**: >25% single customer = risk haircut on valuation.

---

### 7. Unit Economics (SaaS/Data)

| Metric | Elite | Strong | Acceptable | Weak | Danger |
|--------|-------|--------|------------|------|--------|
| **LTV / CAC** | >5x | 4-5x | 3-4x | 2-3x | <2x |
| **CAC Payback Period** | <12 mo | 12-18 mo | 18-24 mo | 24-36 mo | >36 mo |

---

### 8. Working Capital

| Metric | Elite | Strong | Acceptable | Weak | Danger |
|--------|-------|--------|------------|------|--------|
| **DSO (Days Sales Outstanding)** | <30 days | 30-45 days | 45-60 days | 60-75 days | >75 days |

**Note**: Negative working capital = very attractive.

---

### 9. Valuation Multiples

| Metric | Elite | Strong | Acceptable | Weak | Danger |
|--------|-------|--------|------------|------|--------|
| **EV / EBITDA** | <8x | 8-10x | 10-12x | 12-15x | >15x |
| **EV / Revenue** | <2x | 2-3x | 3-5x | 5-8x | >8x |

**Note**: Lower entry multiple = better returns potential.

---

## PE "Ideal Profile" Summary

For maximum demand and top quartile multiples, a deal should have:

| Criterion | Target |
|-----------|--------|
| EBITDA | $5-20M |
| Revenue & EBITDA Growth | 10-25% |
| EBITDA Margin | 20%+ |
| Recurring Revenue | 50-80% |
| NRR | >110% |
| Net Debt | <4.5x EBITDA |
| Interest Coverage | >4x |
| FCF Conversion | >70% |

---

## PE Score Calculation

The PIVT system calculates a PE Investment Score (0-100) based on:

1. **Metric Ratings**: Each extracted metric is rated (Elite/Strong/Acceptable/Weak/Danger)
2. **Importance Weighting**: Critical metrics weighted 3x, High 2x, Medium 1x
3. **Score Aggregation**: Weighted average of all rated metrics

### Rating Scores
- Elite: 100 points
- Strong: 80 points
- Acceptable: 60 points
- Weak: 40 points
- Danger: 20 points

### Overall Rating
- 85-100: Elite
- 70-84: Strong
- 55-69: Acceptable
- 40-54: Weak
- <40: Danger

---

## Implementation Files

| File | Purpose |
|------|---------|
| `src/lib/pe-metrics/pe-thresholds.ts` | PE metric definitions and threshold values |
| `src/lib/pe-metrics/index.ts` | Module exports |
| `src/components/deals/PEMetricsAnalysis.tsx` | UI component for PE analysis display |
| `src/components/deals/ExtractionResultsPanel.tsx` | Integration with extraction results |

---

## Color Coding

| Rating | Color | Hex |
|--------|-------|-----|
| Elite | Emerald | #10B981 |
| Strong | Green | #22C55E |
| Acceptable | Amber | #F59E0B |
| Weak | Orange | #F97316 |
| Danger | Red | #EF4444 |

---

## API Functions

```typescript
// Get rating for a metric value
getMetricRating(metricType: string, value: number): MetricRating

// Get color for rating
getRatingColor(rating: MetricRating): string

// Calculate overall PE score
calculatePEScore(metrics: Record<string, number>): {
  score: number;
  rating: MetricRating;
  breakdown: Array<{metric, label, value, rating, weight, contribution}>;
}

// Check ideal profile criteria
checkIdealProfile(metrics: Record<string, number>): {
  met: string[];
  notMet: string[];
  score: number;
}
```

---

## Test Results

| Document | Type | Confidence | Fields | Revenue | EBITDA |
|----------|------|------------|--------|---------|--------|
| GE Mining Deal Memo | CIM | 90% | 15 | $120.3M | $9.6M |
| KKR Private Credit IC Memo | data_room_other | 80% | 20 | $675.0M | $180.0M |
| KKR Indicative Term Sheet | LOI | 90% | 3 | - | - |

---

## Future Enhancements

1. **Derived Metrics**: Auto-calculate ratios from extracted base metrics
2. **Trend Analysis**: Compare metrics across multiple periods
3. **Peer Comparison**: Benchmark against industry averages
4. **Risk Scoring**: Aggregate risk factors into overall risk rating
5. **Deal Scoring**: Combine PE score with risk score for overall deal rating
