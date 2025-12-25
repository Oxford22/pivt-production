/**
 * PEMetricsTable Component
 * Displays extracted financial metrics with PE investment ratings
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronDown,
  ChevronUp,
  Info,
  FileText,
  Filter,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  MetricNode,
  PERating,
} from '@/lib/pivt-ontology/deal-ontology-store';
import { formatMetricValue, PE_THRESHOLDS, getThresholdDescription } from '@/lib/pivt-ontology/deal-ontology-builder';

// ============================================================================
// CONSTANTS
// ============================================================================

const PE_RATING_COLORS: Record<PERating, { bg: string; text: string; border: string }> = {
  elite: { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-300' },
  strong: { bg: 'bg-lime-100', text: 'text-lime-800', border: 'border-lime-300' },
  acceptable: { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-300' },
  weak: { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-300' },
  danger: { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-300' },
};

const CATEGORY_LABELS: Record<string, string> = {
  growth: 'Growth',
  profitability: 'Profitability',
  leverage: 'Leverage',
  liquidity: 'Liquidity',
  efficiency: 'Efficiency',
  risk: 'Risk',
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  growth: <TrendingUp className="w-4 h-4" />,
  profitability: <TrendingUp className="w-4 h-4" />,
  leverage: <TrendingDown className="w-4 h-4" />,
  liquidity: <Minus className="w-4 h-4" />,
  efficiency: <TrendingUp className="w-4 h-4" />,
  risk: <TrendingDown className="w-4 h-4" />,
};

// ============================================================================
// TYPES
// ============================================================================

interface PEMetricsTableProps {
  metrics: MetricNode[];
  className?: string;
  showFilters?: boolean;
  showSourceDoc?: boolean;
  onMetricClick?: (metric: MetricNode) => void;
}

type SortField = 'name' | 'value' | 'rating' | 'category' | 'confidence';
type SortDirection = 'asc' | 'desc';

// ============================================================================
// COMPONENT
// ============================================================================

export const PEMetricsTable: React.FC<PEMetricsTableProps> = ({
  metrics,
  className,
  showFilters = true,
  showSourceDoc = true,
  onMetricClick,
}) => {
  const [sortField, setSortField] = useState<SortField>('category');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [ratingFilter, setRatingFilter] = useState<string>('all');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['all']));
  
  // Filter and sort metrics
  const filteredMetrics = useMemo(() => {
    let result = [...metrics];
    
    // Apply category filter
    if (categoryFilter !== 'all') {
      result = result.filter(m => m.category === categoryFilter);
    }
    
    // Apply rating filter
    if (ratingFilter !== 'all') {
      result = result.filter(m => m.peRating === ratingFilter);
    }
    
    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      
      switch (sortField) {
        case 'name':
          comparison = a.displayName.localeCompare(b.displayName);
          break;
        case 'value':
          comparison = a.value - b.value;
          break;
        case 'rating':
          const ratingOrder: PERating[] = ['elite', 'strong', 'acceptable', 'weak', 'danger'];
          comparison = ratingOrder.indexOf(a.peRating) - ratingOrder.indexOf(b.peRating);
          break;
        case 'category':
          comparison = a.category.localeCompare(b.category);
          break;
        case 'confidence':
          comparison = a.confidence - b.confidence;
          break;
      }
      
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    
    return result;
  }, [metrics, categoryFilter, ratingFilter, sortField, sortDirection]);
  
  // Group by category
  const metricsByCategory = useMemo(() => {
    const grouped: Record<string, MetricNode[]> = {};
    
    filteredMetrics.forEach(metric => {
      const category = metric.category || 'other';
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(metric);
    });
    
    return grouped;
  }, [filteredMetrics]);
  
  // Calculate summary stats
  const summaryStats = useMemo(() => {
    const ratingCounts: Record<PERating, number> = {
      elite: 0,
      strong: 0,
      acceptable: 0,
      weak: 0,
      danger: 0,
    };
    
    metrics.forEach(m => {
      ratingCounts[m.peRating]++;
    });
    
    const avgConfidence = metrics.length > 0
      ? metrics.reduce((sum, m) => sum + m.confidence, 0) / metrics.length
      : 0;
    
    return { ratingCounts, avgConfidence };
  }, [metrics]);
  
  // Toggle sort
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };
  
  // Toggle category expansion
  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };
  
  if (metrics.length === 0) {
    return (
      <div className={cn('bg-white rounded-lg shadow p-6 text-center text-gray-500', className)}>
        <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-50" />
        <p>No metrics extracted yet</p>
      </div>
    );
  }
  
  return (
    <div className={cn('bg-white rounded-lg shadow', className)}>
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">PE Investment Analysis</h3>
          <div className="text-sm text-gray-500">
            {metrics.length} metrics · {summaryStats.avgConfidence.toFixed(0)}% avg confidence
          </div>
        </div>
        
        {/* Rating Summary */}
        <div className="flex gap-2 mb-4">
          {Object.entries(summaryStats.ratingCounts).map(([rating, count]) => (
            count > 0 && (
              <Badge
                key={rating}
                variant="outline"
                className={cn(
                  'cursor-pointer',
                  PE_RATING_COLORS[rating as PERating].bg,
                  PE_RATING_COLORS[rating as PERating].text,
                  PE_RATING_COLORS[rating as PERating].border
                )}
                onClick={() => setRatingFilter(ratingFilter === rating ? 'all' : rating)}
              >
                {count} {rating}
              </Badge>
            )
          ))}
        </div>
        
        {/* Filters */}
        {showFilters && (
          <div className="flex gap-4">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={ratingFilter} onValueChange={setRatingFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Rating" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Ratings</SelectItem>
                <SelectItem value="elite">Elite</SelectItem>
                <SelectItem value="strong">Strong</SelectItem>
                <SelectItem value="acceptable">Acceptable</SelectItem>
                <SelectItem value="weak">Weak</SelectItem>
                <SelectItem value="danger">Danger</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th 
                className="px-4 py-3 text-left text-sm font-medium text-gray-500 cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center gap-1">
                  Metric
                  {sortField === 'name' && (
                    sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                  )}
                </div>
              </th>
              <th 
                className="px-4 py-3 text-right text-sm font-medium text-gray-500 cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('value')}
              >
                <div className="flex items-center justify-end gap-1">
                  Value
                  {sortField === 'value' && (
                    sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                  )}
                </div>
              </th>
              <th 
                className="px-4 py-3 text-center text-sm font-medium text-gray-500 cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('rating')}
              >
                <div className="flex items-center justify-center gap-1">
                  Rating
                  {sortField === 'rating' && (
                    sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                  )}
                </div>
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">
                PE Threshold
              </th>
              {showSourceDoc && (
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">
                  Source
                </th>
              )}
              <th 
                className="px-4 py-3 text-right text-sm font-medium text-gray-500 cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('confidence')}
              >
                <div className="flex items-center justify-end gap-1">
                  Confidence
                  {sortField === 'confidence' && (
                    sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                  )}
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(metricsByCategory).map(([category, categoryMetrics]) => (
              <React.Fragment key={category}>
                {/* Category Header */}
                <tr 
                  className="bg-gray-50 cursor-pointer hover:bg-gray-100"
                  onClick={() => toggleCategory(category)}
                >
                  <td colSpan={showSourceDoc ? 6 : 5} className="px-4 py-2">
                    <div className="flex items-center gap-2 font-medium">
                      {expandedCategories.has(category) || expandedCategories.has('all') ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronUp className="w-4 h-4" />
                      )}
                      {CATEGORY_ICONS[category]}
                      <span>{CATEGORY_LABELS[category] || category}</span>
                      <span className="text-gray-400 font-normal">({categoryMetrics.length})</span>
                    </div>
                  </td>
                </tr>
                
                {/* Metrics */}
                <AnimatePresence>
                  {(expandedCategories.has(category) || expandedCategories.has('all')) && (
                    categoryMetrics.map((metric, index) => (
                      <motion.tr
                        key={metric.id}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className={cn(
                          'border-b hover:bg-gray-50 cursor-pointer',
                          onMetricClick && 'hover:bg-blue-50'
                        )}
                        onClick={() => onMetricClick?.(metric)}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{metric.displayName}</span>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger>
                                  <Info className="w-4 h-4 text-gray-400" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">
                                    {getMetricDescription(metric.name)}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold">
                          {formatMetricValue(metric)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Badge
                            className={cn(
                              PE_RATING_COLORS[metric.peRating].bg,
                              PE_RATING_COLORS[metric.peRating].text,
                              'border',
                              PE_RATING_COLORS[metric.peRating].border
                            )}
                          >
                            {metric.peRating}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {metric.peThreshold}
                        </td>
                        {showSourceDoc && (
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1 text-sm text-gray-500">
                              <FileText className="w-4 h-4" />
                              <span className="truncate max-w-[120px]">{metric.sourceDocName}</span>
                            </div>
                          </td>
                        )}
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className={cn(
                                  'h-full rounded-full',
                                  metric.confidence >= 90 && 'bg-green-500',
                                  metric.confidence >= 70 && metric.confidence < 90 && 'bg-yellow-500',
                                  metric.confidence < 70 && 'bg-red-500'
                                )}
                                style={{ width: `${metric.confidence}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium w-10 text-right">
                              {metric.confidence}%
                            </span>
                          </div>
                        </td>
                      </motion.tr>
                    ))
                  )}
                </AnimatePresence>
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* PE Rating Legend */}
      <div className="p-4 border-t bg-gray-50">
        <div className="text-sm font-medium text-gray-500 mb-2">PE Rating Scale</div>
        <div className="flex flex-wrap gap-4">
          {(['elite', 'strong', 'acceptable', 'weak', 'danger'] as PERating[]).map(rating => (
            <div key={rating} className="flex items-center gap-2">
              <Badge
                className={cn(
                  PE_RATING_COLORS[rating].bg,
                  PE_RATING_COLORS[rating].text,
                  'border',
                  PE_RATING_COLORS[rating].border
                )}
              >
                {rating}
              </Badge>
              <span className="text-xs text-gray-500">
                {getRatingDescription(rating)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// HELPERS
// ============================================================================

function getMetricDescription(metricName: string): string {
  const descriptions: Record<string, string> = {
    revenue_growth: 'Year-over-year revenue growth rate',
    ebitda_growth: 'Year-over-year EBITDA growth rate',
    ebitda_margin: 'EBITDA as a percentage of revenue',
    gross_margin: 'Gross profit as a percentage of revenue',
    net_margin: 'Net income as a percentage of revenue',
    debt_to_ebitda: 'Total debt divided by EBITDA (leverage ratio)',
    debt_to_equity: 'Total debt divided by shareholder equity',
    interest_coverage: 'EBITDA divided by interest expense',
    current_ratio: 'Current assets divided by current liabilities',
    fcf_conversion: 'Free cash flow as a percentage of EBITDA',
    revenue_per_employee: 'Annual revenue divided by employee count',
    customer_concentration: 'Revenue from top customer as percentage of total',
    revenue_concentration: 'Revenue from top 10 customers as percentage of total',
    ev_to_ebitda: 'Enterprise value divided by EBITDA (valuation multiple)',
    ev_to_revenue: 'Enterprise value divided by revenue (valuation multiple)',
  };
  
  const normalizedName = metricName.toLowerCase().replace(/\s+/g, '_');
  return descriptions[normalizedName] || 'Financial metric extracted from documents';
}

function getRatingDescription(rating: PERating): string {
  const descriptions: Record<PERating, string> = {
    elite: 'Top-tier, institutional quality',
    strong: 'Above average, attractive',
    acceptable: 'Meets minimum standards',
    weak: 'Below average, needs improvement',
    danger: 'Significant concern, red flag',
  };
  return descriptions[rating];
}

export default PEMetricsTable;
