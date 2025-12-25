/**
 * AI Insight Generation Engine
 * 
 * Generates intelligent insights from portfolio data analysis.
 * Supports comparison, trend, benchmark, waterfall, and cohort analyses.
 * 
 * The engine uses statistical analysis and pattern recognition to:
 * 1. Identify outliers and anomalies
 * 2. Detect trends and inflection points
 * 3. Compare against benchmarks
 * 4. Generate natural language insights
 * 5. Prioritize findings by significance
 */

import { formatCurrency, formatPercent, formatGrowth, formatMultiple } from '@/styles/design-system';

// ============================================================================
// TYPES
// ============================================================================

export type AnalysisType = 'comparison' | 'trend' | 'benchmark' | 'waterfall' | 'cohort';
export type MetricType = 'revenue' | 'growth' | 'margin' | 'headcount' | 'arpu' | 'churn' | 'ltv' | 'cac';
export type InsightPriority = 'critical' | 'high' | 'medium' | 'low';
export type InsightCategory = 'performance' | 'risk' | 'opportunity' | 'anomaly' | 'trend';

export interface EntityData {
  id: string;
  name: string;
  type: 'company' | 'geography' | 'product' | 'segment';
  metrics: Record<MetricType, MetricValue>;
}

export interface MetricValue {
  current: number;
  previous?: number;
  change?: number;
  changePercent?: number;
  timeSeries?: TimeSeriesPoint[];
}

export interface TimeSeriesPoint {
  date: string;
  value: number;
}

export interface BenchmarkData {
  metric: MetricType;
  industry: number;
  topQuartile: number;
  median: number;
  bottomQuartile: number;
}

export interface Insight {
  id: string;
  category: InsightCategory;
  priority: InsightPriority;
  title: string;
  description: string;
  metric?: MetricType;
  entities?: string[];
  value?: number;
  comparison?: {
    type: 'vs_entity' | 'vs_benchmark' | 'vs_previous' | 'vs_target';
    baseline: number;
    delta: number;
    deltaPercent: number;
  };
  recommendation?: string;
  confidence: number; // 0-100
}

export interface AnalysisResult {
  type: AnalysisType;
  title: string;
  summary: string;
  insights: Insight[];
  metrics: AnalysisMetric[];
  chartData?: any;
  generatedAt: string;
}

export interface AnalysisMetric {
  entity: string;
  metric: MetricType;
  value: number;
  change?: number;
  format: 'currency' | 'percent' | 'growth' | 'multiple' | 'raw';
}

// ============================================================================
// STATISTICAL UTILITIES
// ============================================================================

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function standardDeviation(values: number[]): number {
  if (values.length === 0) return 0;
  const avg = mean(values);
  const squareDiffs = values.map(value => Math.pow(value - avg, 2));
  return Math.sqrt(mean(squareDiffs));
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

function zScore(value: number, values: number[]): number {
  const avg = mean(values);
  const std = standardDeviation(values);
  if (std === 0) return 0;
  return (value - avg) / std;
}

function linearRegression(points: TimeSeriesPoint[]): { slope: number; intercept: number; r2: number } {
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: 0, r2: 0 };
  
  const xValues = points.map((_, i) => i);
  const yValues = points.map(p => p.value);
  
  const xMean = mean(xValues);
  const yMean = mean(yValues);
  
  let numerator = 0;
  let denominator = 0;
  
  for (let i = 0; i < n; i++) {
    numerator += (xValues[i] - xMean) * (yValues[i] - yMean);
    denominator += Math.pow(xValues[i] - xMean, 2);
  }
  
  const slope = denominator !== 0 ? numerator / denominator : 0;
  const intercept = yMean - slope * xMean;
  
  // Calculate R²
  const yPredicted = xValues.map(x => slope * x + intercept);
  const ssRes = yValues.reduce((sum, y, i) => sum + Math.pow(y - yPredicted[i], 2), 0);
  const ssTot = yValues.reduce((sum, y) => sum + Math.pow(y - yMean, 2), 0);
  const r2 = ssTot !== 0 ? 1 - ssRes / ssTot : 0;
  
  return { slope, intercept, r2 };
}

function detectInflectionPoints(points: TimeSeriesPoint[]): number[] {
  if (points.length < 3) return [];
  
  const inflections: number[] = [];
  
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1].value;
    const curr = points[i].value;
    const next = points[i + 1].value;
    
    const prevSlope = curr - prev;
    const nextSlope = next - curr;
    
    // Inflection if slope changes sign significantly
    if ((prevSlope > 0 && nextSlope < 0) || (prevSlope < 0 && nextSlope > 0)) {
      const magnitude = Math.abs(prevSlope - nextSlope) / Math.abs(curr);
      if (magnitude > 0.1) { // 10% threshold
        inflections.push(i);
      }
    }
  }
  
  return inflections;
}

function calculateCAGR(startValue: number, endValue: number, years: number): number {
  if (startValue <= 0 || years <= 0) return 0;
  return Math.pow(endValue / startValue, 1 / years) - 1;
}

// ============================================================================
// METRIC CONFIGURATION
// ============================================================================

const metricConfig: Record<MetricType, {
  name: string;
  format: 'currency' | 'percent' | 'growth' | 'multiple' | 'raw';
  higherIsBetter: boolean;
  benchmarkThresholds: { excellent: number; good: number; fair: number; poor: number };
}> = {
  revenue: {
    name: 'Revenue',
    format: 'currency',
    higherIsBetter: true,
    benchmarkThresholds: { excellent: 0.25, good: 0.15, fair: 0.08, poor: 0 },
  },
  growth: {
    name: 'Growth Rate',
    format: 'percent',
    higherIsBetter: true,
    benchmarkThresholds: { excellent: 0.30, good: 0.20, fair: 0.10, poor: 0 },
  },
  margin: {
    name: 'EBITDA Margin',
    format: 'percent',
    higherIsBetter: true,
    benchmarkThresholds: { excellent: 0.25, good: 0.18, fair: 0.12, poor: 0.05 },
  },
  headcount: {
    name: 'Headcount',
    format: 'raw',
    higherIsBetter: true,
    benchmarkThresholds: { excellent: 500, good: 200, fair: 50, poor: 10 },
  },
  arpu: {
    name: 'ARPU',
    format: 'currency',
    higherIsBetter: true,
    benchmarkThresholds: { excellent: 5000, good: 2000, fair: 500, poor: 100 },
  },
  churn: {
    name: 'Churn Rate',
    format: 'percent',
    higherIsBetter: false,
    benchmarkThresholds: { excellent: 0.02, good: 0.05, fair: 0.10, poor: 0.15 },
  },
  ltv: {
    name: 'LTV',
    format: 'currency',
    higherIsBetter: true,
    benchmarkThresholds: { excellent: 50000, good: 20000, fair: 5000, poor: 1000 },
  },
  cac: {
    name: 'CAC',
    format: 'currency',
    higherIsBetter: false,
    benchmarkThresholds: { excellent: 500, good: 1000, fair: 2000, poor: 5000 },
  },
};

// ============================================================================
// INSIGHT TEMPLATES
// ============================================================================

const insightTemplates = {
  // Comparison insights
  topPerformer: (entity: string, metric: string, value: string, delta: string) =>
    `${entity} leads in ${metric} at ${value}, outperforming the group average by ${delta}`,
  
  bottomPerformer: (entity: string, metric: string, value: string, delta: string) =>
    `${entity} trails in ${metric} at ${value}, ${delta} below the group average`,
  
  significantGap: (leader: string, laggard: string, metric: string, gap: string) =>
    `Significant ${metric} gap: ${leader} outperforms ${laggard} by ${gap}`,
  
  convergence: (entities: string[], metric: string) =>
    `${metric} is converging across ${entities.join(', ')}, suggesting market maturation`,
  
  divergence: (entities: string[], metric: string, spread: string) =>
    `${metric} divergence widening (${spread} spread), indicating differentiated strategies`,
  
  // Trend insights
  accelerating: (entity: string, metric: string, rate: string) =>
    `${entity}'s ${metric} growth is accelerating at ${rate} CAGR`,
  
  decelerating: (entity: string, metric: string, rate: string) =>
    `${entity}'s ${metric} growth is decelerating, down to ${rate} CAGR`,
  
  inflection: (entity: string, metric: string, direction: string, date: string) =>
    `${entity} hit an inflection point in ${metric} around ${date}, now trending ${direction}`,
  
  seasonality: (entity: string, metric: string, pattern: string) =>
    `${entity} shows ${pattern} seasonality in ${metric}`,
  
  volatility: (entity: string, metric: string, level: string) =>
    `${entity}'s ${metric} shows ${level} volatility, suggesting ${level === 'high' ? 'risk' : 'stability'}`,
  
  // Benchmark insights
  aboveBenchmark: (entity: string, metric: string, percentile: string) =>
    `${entity}'s ${metric} ranks in the ${percentile} percentile vs industry`,
  
  belowBenchmark: (entity: string, metric: string, gap: string) =>
    `${entity}'s ${metric} is ${gap} below industry median`,
  
  topQuartile: (entity: string, metrics: string[]) =>
    `${entity} achieves top-quartile performance in ${metrics.join(', ')}`,
  
  bottomQuartile: (entity: string, metrics: string[]) =>
    `${entity} falls to bottom quartile in ${metrics.join(', ')}, requiring attention`,
  
  // Waterfall insights
  primaryDriver: (driver: string, contribution: string, total: string) =>
    `${driver} is the primary driver, contributing ${contribution} (${total} of total change)`,
  
  offsettingFactors: (positive: string, negative: string) =>
    `${positive} gains were partially offset by ${negative} headwinds`,
  
  unexplainedVariance: (amount: string) =>
    `${amount} variance remains unexplained, suggesting data quality review`,
  
  // Cohort insights
  cohortImprovement: (metric: string, improvement: string) =>
    `Newer cohorts show ${improvement} improvement in ${metric}`,
  
  cohortDegradation: (metric: string, degradation: string) =>
    `${metric} degrading across cohorts by ${degradation}, signaling product-market fit concerns`,
  
  retentionCurve: (cohort: string, retention: string, period: string) =>
    `${cohort} cohort shows ${retention} retention at ${period}`,
};

// ============================================================================
// COMPARISON ANALYSIS
// ============================================================================

function generateComparisonInsights(
  entities: EntityData[],
  metrics: MetricType[]
): Insight[] {
  const insights: Insight[] = [];
  
  for (const metric of metrics) {
    const config = metricConfig[metric];
    const values = entities.map(e => e.metrics[metric]?.current || 0);
    const avg = mean(values);
    const std = standardDeviation(values);
    
    // Find top and bottom performers
    const sorted = [...entities].sort((a, b) => {
      const aVal = a.metrics[metric]?.current || 0;
      const bVal = b.metrics[metric]?.current || 0;
      return config.higherIsBetter ? bVal - aVal : aVal - bVal;
    });
    
    const top = sorted[0];
    const bottom = sorted[sorted.length - 1];
    const topValue = top.metrics[metric]?.current || 0;
    const bottomValue = bottom.metrics[metric]?.current || 0;
    
    // Top performer insight
    if (topValue > avg * 1.2) {
      const delta = ((topValue - avg) / avg * 100).toFixed(0);
      insights.push({
        id: `comp-top-${metric}`,
        category: 'performance',
        priority: 'high',
        title: `${top.name} leads in ${config.name}`,
        description: insightTemplates.topPerformer(
          top.name,
          config.name,
          formatMetricValue(topValue, config.format),
          `${delta}%`
        ),
        metric,
        entities: [top.id],
        value: topValue,
        comparison: {
          type: 'vs_entity',
          baseline: avg,
          delta: topValue - avg,
          deltaPercent: (topValue - avg) / avg,
        },
        confidence: 90,
      });
    }
    
    // Bottom performer insight
    if (bottomValue < avg * 0.8) {
      const delta = ((avg - bottomValue) / avg * 100).toFixed(0);
      insights.push({
        id: `comp-bottom-${metric}`,
        category: 'risk',
        priority: 'high',
        title: `${bottom.name} trails in ${config.name}`,
        description: insightTemplates.bottomPerformer(
          bottom.name,
          config.name,
          formatMetricValue(bottomValue, config.format),
          `${delta}%`
        ),
        metric,
        entities: [bottom.id],
        value: bottomValue,
        comparison: {
          type: 'vs_entity',
          baseline: avg,
          delta: bottomValue - avg,
          deltaPercent: (bottomValue - avg) / avg,
        },
        recommendation: `Investigate ${bottom.name}'s ${config.name} performance and identify improvement opportunities`,
        confidence: 85,
      });
    }
    
    // Significant gap insight
    const gap = topValue - bottomValue;
    const gapPercent = bottomValue > 0 ? gap / bottomValue : 0;
    if (gapPercent > 0.5) { // 50% gap
      insights.push({
        id: `comp-gap-${metric}`,
        category: 'anomaly',
        priority: 'medium',
        title: `Large ${config.name} disparity`,
        description: insightTemplates.significantGap(
          top.name,
          bottom.name,
          config.name,
          formatMetricValue(gap, config.format)
        ),
        metric,
        entities: [top.id, bottom.id],
        confidence: 80,
      });
    }
    
    // Convergence/Divergence insight
    const coefficientOfVariation = std / avg;
    if (coefficientOfVariation < 0.15) {
      insights.push({
        id: `comp-converge-${metric}`,
        category: 'trend',
        priority: 'low',
        title: `${config.name} convergence`,
        description: insightTemplates.convergence(
          entities.map(e => e.name),
          config.name
        ),
        metric,
        confidence: 75,
      });
    } else if (coefficientOfVariation > 0.4) {
      insights.push({
        id: `comp-diverge-${metric}`,
        category: 'trend',
        priority: 'medium',
        title: `${config.name} divergence`,
        description: insightTemplates.divergence(
          entities.map(e => e.name),
          config.name,
          `${(coefficientOfVariation * 100).toFixed(0)}%`
        ),
        metric,
        confidence: 75,
      });
    }
    
    // Outlier detection using z-score
    for (const entity of entities) {
      const value = entity.metrics[metric]?.current || 0;
      const z = zScore(value, values);
      
      if (Math.abs(z) > 2) {
        insights.push({
          id: `comp-outlier-${metric}-${entity.id}`,
          category: 'anomaly',
          priority: z > 0 ? 'medium' : 'high',
          title: `${entity.name} is a ${config.name} outlier`,
          description: `${entity.name}'s ${config.name} is ${Math.abs(z).toFixed(1)} standard deviations ${z > 0 ? 'above' : 'below'} the mean`,
          metric,
          entities: [entity.id],
          value,
          confidence: 85,
        });
      }
    }
  }
  
  return insights;
}

// ============================================================================
// TREND ANALYSIS
// ============================================================================

function generateTrendInsights(
  entities: EntityData[],
  metrics: MetricType[]
): Insight[] {
  const insights: Insight[] = [];
  
  for (const entity of entities) {
    for (const metric of metrics) {
      const config = metricConfig[metric];
      const timeSeries = entity.metrics[metric]?.timeSeries;
      
      if (!timeSeries || timeSeries.length < 4) continue;
      
      // Linear regression for trend
      const regression = linearRegression(timeSeries);
      const trendDirection = regression.slope > 0 ? 'upward' : 'downward';
      const trendStrength = Math.abs(regression.slope) / mean(timeSeries.map(p => p.value));
      
      // Calculate CAGR
      const startValue = timeSeries[0].value;
      const endValue = timeSeries[timeSeries.length - 1].value;
      const years = timeSeries.length / 12; // Assuming monthly data
      const cagr = calculateCAGR(startValue, endValue, years);
      
      // Strong trend insight
      if (regression.r2 > 0.7 && trendStrength > 0.05) {
        const isPositive = (regression.slope > 0) === config.higherIsBetter;
        insights.push({
          id: `trend-${metric}-${entity.id}`,
          category: isPositive ? 'performance' : 'risk',
          priority: isPositive ? 'medium' : 'high',
          title: `${entity.name} ${config.name} trending ${trendDirection}`,
          description: isPositive
            ? insightTemplates.accelerating(entity.name, config.name, formatPercent(cagr))
            : insightTemplates.decelerating(entity.name, config.name, formatPercent(cagr)),
          metric,
          entities: [entity.id],
          confidence: Math.round(regression.r2 * 100),
        });
      }
      
      // Inflection points
      const inflections = detectInflectionPoints(timeSeries);
      if (inflections.length > 0) {
        const lastInflection = inflections[inflections.length - 1];
        const inflectionPoint = timeSeries[lastInflection];
        const afterInflection = timeSeries.slice(lastInflection);
        const newDirection = afterInflection[afterInflection.length - 1].value > inflectionPoint.value
          ? 'upward'
          : 'downward';
        
        insights.push({
          id: `trend-inflection-${metric}-${entity.id}`,
          category: 'trend',
          priority: 'high',
          title: `${entity.name} ${config.name} inflection detected`,
          description: insightTemplates.inflection(
            entity.name,
            config.name,
            newDirection,
            inflectionPoint.date
          ),
          metric,
          entities: [entity.id],
          confidence: 75,
        });
      }
      
      // Volatility analysis
      const values = timeSeries.map(p => p.value);
      const volatility = standardDeviation(values) / mean(values);
      
      if (volatility > 0.3) {
        insights.push({
          id: `trend-volatility-${metric}-${entity.id}`,
          category: 'risk',
          priority: 'medium',
          title: `High ${config.name} volatility for ${entity.name}`,
          description: insightTemplates.volatility(entity.name, config.name, 'high'),
          metric,
          entities: [entity.id],
          confidence: 80,
        });
      } else if (volatility < 0.1) {
        insights.push({
          id: `trend-stable-${metric}-${entity.id}`,
          category: 'performance',
          priority: 'low',
          title: `Stable ${config.name} for ${entity.name}`,
          description: insightTemplates.volatility(entity.name, config.name, 'low'),
          metric,
          entities: [entity.id],
          confidence: 80,
        });
      }
      
      // Quarter-over-quarter acceleration
      if (timeSeries.length >= 8) {
        const recentGrowth = (timeSeries[timeSeries.length - 1].value - timeSeries[timeSeries.length - 4].value) / timeSeries[timeSeries.length - 4].value;
        const priorGrowth = (timeSeries[timeSeries.length - 4].value - timeSeries[timeSeries.length - 8].value) / timeSeries[timeSeries.length - 8].value;
        
        const acceleration = recentGrowth - priorGrowth;
        if (Math.abs(acceleration) > 0.1) {
          insights.push({
            id: `trend-accel-${metric}-${entity.id}`,
            category: acceleration > 0 ? 'opportunity' : 'risk',
            priority: 'high',
            title: `${entity.name} ${config.name} ${acceleration > 0 ? 'accelerating' : 'decelerating'}`,
            description: `Quarter-over-quarter ${config.name} growth ${acceleration > 0 ? 'increased' : 'decreased'} by ${formatPercent(Math.abs(acceleration))}`,
            metric,
            entities: [entity.id],
            confidence: 85,
          });
        }
      }
    }
  }
  
  return insights;
}

// ============================================================================
// BENCHMARK ANALYSIS
// ============================================================================

function generateBenchmarkInsights(
  entities: EntityData[],
  metrics: MetricType[],
  benchmarks: BenchmarkData[]
): Insight[] {
  const insights: Insight[] = [];
  
  for (const entity of entities) {
    const topQuartileMetrics: string[] = [];
    const bottomQuartileMetrics: string[] = [];
    
    for (const metric of metrics) {
      const config = metricConfig[metric];
      const value = entity.metrics[metric]?.current || 0;
      const benchmark = benchmarks.find(b => b.metric === metric);
      
      if (!benchmark) continue;
      
      // Determine percentile position
      let percentilePosition: string;
      let isTopQuartile = false;
      let isBottomQuartile = false;
      
      if (config.higherIsBetter) {
        if (value >= benchmark.topQuartile) {
          percentilePosition = 'top 25%';
          isTopQuartile = true;
        } else if (value >= benchmark.median) {
          percentilePosition = 'top 50%';
        } else if (value >= benchmark.bottomQuartile) {
          percentilePosition = 'bottom 50%';
        } else {
          percentilePosition = 'bottom 25%';
          isBottomQuartile = true;
        }
      } else {
        // Lower is better (e.g., churn, CAC)
        if (value <= benchmark.topQuartile) {
          percentilePosition = 'top 25%';
          isTopQuartile = true;
        } else if (value <= benchmark.median) {
          percentilePosition = 'top 50%';
        } else if (value <= benchmark.bottomQuartile) {
          percentilePosition = 'bottom 50%';
        } else {
          percentilePosition = 'bottom 25%';
          isBottomQuartile = true;
        }
      }
      
      if (isTopQuartile) {
        topQuartileMetrics.push(config.name);
      }
      if (isBottomQuartile) {
        bottomQuartileMetrics.push(config.name);
      }
      
      // Individual metric benchmark insight
      const gap = value - benchmark.median;
      const gapPercent = benchmark.median > 0 ? gap / benchmark.median : 0;
      
      if (Math.abs(gapPercent) > 0.2) {
        const isAbove = (gap > 0) === config.higherIsBetter;
        insights.push({
          id: `bench-${metric}-${entity.id}`,
          category: isAbove ? 'performance' : 'risk',
          priority: isAbove ? 'medium' : 'high',
          title: `${entity.name} ${config.name} ${isAbove ? 'above' : 'below'} benchmark`,
          description: isAbove
            ? insightTemplates.aboveBenchmark(entity.name, config.name, percentilePosition)
            : insightTemplates.belowBenchmark(entity.name, config.name, formatPercent(Math.abs(gapPercent))),
          metric,
          entities: [entity.id],
          value,
          comparison: {
            type: 'vs_benchmark',
            baseline: benchmark.median,
            delta: gap,
            deltaPercent: gapPercent,
          },
          recommendation: !isAbove
            ? `Focus on improving ${config.name} to reach at least industry median`
            : undefined,
          confidence: 90,
        });
      }
    }
    
    // Aggregate quartile insights
    if (topQuartileMetrics.length >= 2) {
      insights.push({
        id: `bench-topq-${entity.id}`,
        category: 'performance',
        priority: 'high',
        title: `${entity.name} achieves top-quartile in multiple metrics`,
        description: insightTemplates.topQuartile(entity.name, topQuartileMetrics),
        entities: [entity.id],
        confidence: 85,
      });
    }
    
    if (bottomQuartileMetrics.length >= 2) {
      insights.push({
        id: `bench-bottomq-${entity.id}`,
        category: 'risk',
        priority: 'critical',
        title: `${entity.name} underperforms in multiple metrics`,
        description: insightTemplates.bottomQuartile(entity.name, bottomQuartileMetrics),
        entities: [entity.id],
        recommendation: `Conduct deep-dive analysis on ${entity.name} to identify root causes`,
        confidence: 85,
      });
    }
  }
  
  return insights;
}

// ============================================================================
// WATERFALL ANALYSIS
// ============================================================================

interface WaterfallDriver {
  name: string;
  contribution: number;
  percentage: number;
}

function generateWaterfallInsights(
  entity: EntityData,
  metric: MetricType,
  drivers: WaterfallDriver[]
): Insight[] {
  const insights: Insight[] = [];
  const config = metricConfig[metric];
  
  // Sort drivers by absolute contribution
  const sortedDrivers = [...drivers].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  
  // Primary driver insight
  const primaryDriver = sortedDrivers[0];
  if (primaryDriver) {
    insights.push({
      id: `waterfall-primary-${metric}`,
      category: 'performance',
      priority: 'high',
      title: `${primaryDriver.name} is the primary ${config.name} driver`,
      description: insightTemplates.primaryDriver(
        primaryDriver.name,
        formatMetricValue(primaryDriver.contribution, config.format),
        formatPercent(primaryDriver.percentage)
      ),
      metric,
      entities: [entity.id],
      value: primaryDriver.contribution,
      confidence: 90,
    });
  }
  
  // Offsetting factors
  const positiveDrivers = drivers.filter(d => d.contribution > 0);
  const negativeDrivers = drivers.filter(d => d.contribution < 0);
  
  if (positiveDrivers.length > 0 && negativeDrivers.length > 0) {
    const topPositive = positiveDrivers.sort((a, b) => b.contribution - a.contribution)[0];
    const topNegative = negativeDrivers.sort((a, b) => a.contribution - b.contribution)[0];
    
    insights.push({
      id: `waterfall-offset-${metric}`,
      category: 'trend',
      priority: 'medium',
      title: 'Offsetting factors identified',
      description: insightTemplates.offsettingFactors(topPositive.name, topNegative.name),
      metric,
      entities: [entity.id],
      confidence: 85,
    });
  }
  
  // Unexplained variance
  const totalExplained = drivers.reduce((sum, d) => sum + d.contribution, 0);
  const totalChange = entity.metrics[metric]?.change || 0;
  const unexplained = totalChange - totalExplained;
  const unexplainedPercent = totalChange !== 0 ? Math.abs(unexplained / totalChange) : 0;
  
  if (unexplainedPercent > 0.1) {
    insights.push({
      id: `waterfall-unexplained-${metric}`,
      category: 'anomaly',
      priority: 'medium',
      title: 'Unexplained variance detected',
      description: insightTemplates.unexplainedVariance(formatMetricValue(unexplained, config.format)),
      metric,
      entities: [entity.id],
      recommendation: 'Review data sources and calculation methodology',
      confidence: 70,
    });
  }
  
  return insights;
}

// ============================================================================
// COHORT ANALYSIS
// ============================================================================

interface CohortData {
  name: string;
  startDate: string;
  metrics: Record<MetricType, number[]>; // Array of values over time periods
}

function generateCohortInsights(
  cohorts: CohortData[],
  metric: MetricType
): Insight[] {
  const insights: Insight[] = [];
  const config = metricConfig[metric];
  
  if (cohorts.length < 2) return insights;
  
  // Compare cohort performance at same maturity
  const maturityPeriod = 3; // Compare at 3rd period
  const cohortValues = cohorts
    .filter(c => c.metrics[metric]?.length >= maturityPeriod)
    .map(c => ({
      name: c.name,
      value: c.metrics[metric][maturityPeriod - 1],
    }));
  
  if (cohortValues.length >= 2) {
    const oldestCohort = cohortValues[0];
    const newestCohort = cohortValues[cohortValues.length - 1];
    const improvement = (newestCohort.value - oldestCohort.value) / oldestCohort.value;
    
    if (Math.abs(improvement) > 0.1) {
      const isImproving = (improvement > 0) === config.higherIsBetter;
      insights.push({
        id: `cohort-trend-${metric}`,
        category: isImproving ? 'opportunity' : 'risk',
        priority: 'high',
        title: `Cohort ${config.name} ${isImproving ? 'improving' : 'degrading'}`,
        description: isImproving
          ? insightTemplates.cohortImprovement(config.name, formatPercent(improvement))
          : insightTemplates.cohortDegradation(config.name, formatPercent(Math.abs(improvement))),
        metric,
        confidence: 80,
      });
    }
  }
  
  // Retention curve analysis (for churn metric)
  if (metric === 'churn') {
    for (const cohort of cohorts) {
      const retentionCurve = cohort.metrics[metric];
      if (retentionCurve && retentionCurve.length >= 6) {
        const month6Retention = 1 - retentionCurve.slice(0, 6).reduce((a, b) => a + b, 0);
        
        insights.push({
          id: `cohort-retention-${cohort.name}`,
          category: month6Retention > 0.7 ? 'performance' : 'risk',
          priority: month6Retention > 0.7 ? 'medium' : 'high',
          title: `${cohort.name} cohort retention`,
          description: insightTemplates.retentionCurve(
            cohort.name,
            formatPercent(month6Retention),
            '6 months'
          ),
          metric,
          confidence: 85,
        });
      }
    }
  }
  
  return insights;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function formatMetricValue(value: number, format: string): string {
  switch (format) {
    case 'currency':
      return formatCurrency(value);
    case 'percent':
      return formatPercent(value);
    case 'growth':
      return formatGrowth(value);
    case 'multiple':
      return formatMultiple(value);
    default:
      return value.toLocaleString();
  }
}

function prioritizeInsights(insights: Insight[]): Insight[] {
  const priorityOrder: Record<InsightPriority, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  
  return [...insights].sort((a, b) => {
    // First by priority
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (priorityDiff !== 0) return priorityDiff;
    
    // Then by confidence
    return b.confidence - a.confidence;
  });
}

function generateSummary(insights: Insight[], analysisType: AnalysisType): string {
  const critical = insights.filter(i => i.priority === 'critical').length;
  const high = insights.filter(i => i.priority === 'high').length;
  const opportunities = insights.filter(i => i.category === 'opportunity').length;
  const risks = insights.filter(i => i.category === 'risk').length;
  
  const parts: string[] = [];
  
  if (critical > 0) {
    parts.push(`${critical} critical finding${critical > 1 ? 's' : ''}`);
  }
  if (high > 0) {
    parts.push(`${high} high-priority insight${high > 1 ? 's' : ''}`);
  }
  if (opportunities > 0) {
    parts.push(`${opportunities} opportunit${opportunities > 1 ? 'ies' : 'y'}`);
  }
  if (risks > 0) {
    parts.push(`${risks} risk${risks > 1 ? 's' : ''} identified`);
  }
  
  if (parts.length === 0) {
    return `${analysisType.charAt(0).toUpperCase() + analysisType.slice(1)} analysis complete with ${insights.length} insights generated.`;
  }
  
  return `Analysis identified ${parts.join(', ')}.`;
}

// ============================================================================
// MAIN ANALYSIS FUNCTION
// ============================================================================

export async function generateAnalysis(
  analysisType: AnalysisType,
  entities: EntityData[],
  metrics: MetricType[],
  options?: {
    benchmarks?: BenchmarkData[];
    cohorts?: CohortData[];
    waterfallDrivers?: WaterfallDriver[];
    timePeriod?: string;
  }
): Promise<AnalysisResult> {
  let insights: Insight[] = [];
  
  switch (analysisType) {
    case 'comparison':
      insights = generateComparisonInsights(entities, metrics);
      break;
      
    case 'trend':
      insights = generateTrendInsights(entities, metrics);
      break;
      
    case 'benchmark':
      if (options?.benchmarks) {
        insights = generateBenchmarkInsights(entities, metrics, options.benchmarks);
      }
      break;
      
    case 'waterfall':
      if (options?.waterfallDrivers && entities.length > 0) {
        insights = generateWaterfallInsights(entities[0], metrics[0], options.waterfallDrivers);
      }
      break;
      
    case 'cohort':
      if (options?.cohorts) {
        insights = generateCohortInsights(options.cohorts, metrics[0]);
      }
      break;
  }
  
  // Prioritize and limit insights
  const prioritizedInsights = prioritizeInsights(insights).slice(0, 10);
  
  // Generate analysis metrics
  const analysisMetrics: AnalysisMetric[] = entities.flatMap(entity =>
    metrics.map(metric => ({
      entity: entity.name,
      metric,
      value: entity.metrics[metric]?.current || 0,
      change: entity.metrics[metric]?.changePercent,
      format: metricConfig[metric].format,
    }))
  );
  
  return {
    type: analysisType,
    title: `${analysisType.charAt(0).toUpperCase() + analysisType.slice(1)} Analysis`,
    summary: generateSummary(prioritizedInsights, analysisType),
    insights: prioritizedInsights,
    metrics: analysisMetrics,
    generatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

export {
  generateComparisonInsights,
  generateTrendInsights,
  generateBenchmarkInsights,
  generateWaterfallInsights,
  generateCohortInsights,
  prioritizeInsights,
  metricConfig,
};
