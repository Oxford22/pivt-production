import React from 'react';
import { 
  PE_METRIC_THRESHOLDS, 
  getMetricRating, 
  getRatingColor, 
  getRatingBgColor,
  calculatePEScore,
  checkIdealProfile,
  type MetricRating 
} from '@/lib/pe-metrics';
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Target, DollarSign, Percent, Activity } from 'lucide-react';

interface ExtractedMetric {
  metric_type: string;
  value: number;
  period_label?: string;
  confidence?: number;
}

interface PEMetricsAnalysisProps {
  metrics: ExtractedMetric[];
  ebitda?: number;
  revenue?: number;
  className?: string;
}

const categoryIcons: Record<string, React.ReactNode> = {
  'Growth': <TrendingUp className="h-4 w-4" />,
  'Leverage': <Activity className="h-4 w-4" />,
  'Revenue Quality': <DollarSign className="h-4 w-4" />,
  'Margins': <Percent className="h-4 w-4" />,
  'Cash Flow': <DollarSign className="h-4 w-4" />,
  'Concentration': <AlertTriangle className="h-4 w-4" />,
  'Unit Economics': <Target className="h-4 w-4" />,
  'Working Capital': <Activity className="h-4 w-4" />,
  'Valuation': <DollarSign className="h-4 w-4" />
};

const ratingLabels: Record<MetricRating, string> = {
  elite: 'Elite',
  strong: 'Strong',
  acceptable: 'Acceptable',
  weak: 'Weak',
  danger: 'Danger'
};

const ratingEmoji: Record<MetricRating, string> = {
  elite: '🏆',
  strong: '✅',
  acceptable: '⚠️',
  weak: '⚡',
  danger: '🚨'
};

export function PEMetricsAnalysis({ metrics, ebitda, revenue, className = '' }: PEMetricsAnalysisProps) {
  // Convert extracted metrics to a map for scoring
  const metricsMap: Record<string, number> = {};
  
  metrics.forEach(m => {
    metricsMap[m.metric_type] = m.value;
  });

  // Add EBITDA and revenue if provided
  if (ebitda) metricsMap['ebitda'] = ebitda;
  if (revenue) metricsMap['revenue'] = revenue;

  // Calculate derived metrics if we have the base values
  if (ebitda && revenue) {
    metricsMap['ebitda_margin'] = (ebitda / revenue) * 100;
  }

  // Calculate PE score
  const peScore = calculatePEScore(metricsMap);
  const idealProfile = checkIdealProfile(metricsMap);

  // Group metrics by category
  const metricsByCategory: Record<string, Array<{
    metric: string;
    label: string;
    value: number;
    rating: MetricRating;
    unit: string;
    description: string;
  }>> = {};

  PE_METRIC_THRESHOLDS.forEach(threshold => {
    const value = metricsMap[threshold.metric];
    if (value === undefined) return;

    const rating = getMetricRating(threshold.metric, value);
    
    if (!metricsByCategory[threshold.category]) {
      metricsByCategory[threshold.category] = [];
    }

    metricsByCategory[threshold.category].push({
      metric: threshold.metric,
      label: threshold.label,
      value,
      rating,
      unit: threshold.unit,
      description: threshold.description
    });
  });

  const formatValue = (value: number, unit: string): string => {
    if (unit === '%') return `${value.toFixed(1)}%`;
    if (unit === 'x') return `${value.toFixed(1)}x`;
    if (unit === '$') return `$${(value / 1000000).toFixed(1)}M`;
    if (unit === 'days') return `${Math.round(value)} days`;
    if (unit === 'months') return `${Math.round(value)} months`;
    return value.toFixed(1);
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Overall PE Score */}
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-400" />
            PE Investment Score
          </h3>
          <div 
            className="px-4 py-2 rounded-full text-lg font-bold"
            style={{ 
              backgroundColor: getRatingBgColor(peScore.rating),
              color: getRatingColor(peScore.rating)
            }}
          >
            {peScore.score}/100 {ratingEmoji[peScore.rating]}
          </div>
        </div>

        {/* Score breakdown bar */}
        <div className="h-3 bg-gray-800 rounded-full overflow-hidden mb-4">
          <div 
            className="h-full transition-all duration-500"
            style={{ 
              width: `${peScore.score}%`,
              backgroundColor: getRatingColor(peScore.rating)
            }}
          />
        </div>

        {/* Ideal Profile Check */}
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <h4 className="text-sm font-medium text-gray-400 mb-2">Criteria Met ({idealProfile.met.length}/9)</h4>
            <div className="space-y-1">
              {idealProfile.met.map((criterion, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-green-400">
                  <CheckCircle className="h-3 w-3" />
                  {criterion}
                </div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-sm font-medium text-gray-400 mb-2">Needs Improvement</h4>
            <div className="space-y-1">
              {idealProfile.notMet.slice(0, 5).map((criterion, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-gray-500">
                  <AlertTriangle className="h-3 w-3" />
                  {criterion}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Metrics by Category */}
      {Object.entries(metricsByCategory).map(([category, categoryMetrics]) => (
        <div key={category} className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <h4 className="text-md font-semibold text-white mb-3 flex items-center gap-2">
            {categoryIcons[category] || <Activity className="h-4 w-4" />}
            {category}
          </h4>
          
          <div className="space-y-3">
            {categoryMetrics.map((metric) => (
              <div key={metric.metric} className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="text-sm text-gray-300">{metric.label}</div>
                  <div className="text-xs text-gray-500">{metric.description}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-white font-mono text-sm">
                    {formatValue(metric.value, metric.unit)}
                  </span>
                  <span 
                    className="px-2 py-1 rounded text-xs font-medium"
                    style={{ 
                      backgroundColor: getRatingBgColor(metric.rating),
                      color: getRatingColor(metric.rating)
                    }}
                  >
                    {ratingLabels[metric.rating]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Key Metrics Summary Table */}
      {peScore.breakdown.length > 0 && (
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <h4 className="text-md font-semibold text-white mb-3">Score Breakdown</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-800">
                  <th className="text-left py-2">Metric</th>
                  <th className="text-right py-2">Value</th>
                  <th className="text-center py-2">Rating</th>
                  <th className="text-right py-2">Weight</th>
                </tr>
              </thead>
              <tbody>
                {peScore.breakdown.slice(0, 10).map((item) => (
                  <tr key={item.metric} className="border-b border-gray-800/50">
                    <td className="py-2 text-gray-300">{item.label}</td>
                    <td className="py-2 text-right text-white font-mono">{item.value.toFixed(1)}</td>
                    <td className="py-2 text-center">
                      <span 
                        className="px-2 py-0.5 rounded text-xs"
                        style={{ 
                          backgroundColor: getRatingBgColor(item.rating),
                          color: getRatingColor(item.rating)
                        }}
                      >
                        {ratingEmoji[item.rating]}
                      </span>
                    </td>
                    <td className="py-2 text-right text-gray-400">{item.weight}x</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default PEMetricsAnalysis;
