// =====================================================
// PIVT: Financial Metrics Grid Component
// Displays extracted metrics in a grid with PE ratings,
// confidence scores, and source document information
// =====================================================

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Trophy,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  XCircle,
  MoreVertical,
  Check,
  Star,
  FileText,
  TrendingUp,
  TrendingDown,
  Minus,
  Eye,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Types
interface MetricData {
  id: string;
  metric_type: string;
  display_name: string;
  category: string;
  subcategory?: string | null;
  value: number;
  unit: string;
  format_pattern?: string | null;
  period_type: string;
  period_label?: string | null;
  is_projection: boolean;
  source_document_name?: string | null;
  source_document_type?: string | null;
  confidence_score: number;
  is_verified: boolean;
  is_canonical: boolean;
  pe_rating?: 'elite' | 'strong' | 'acceptable' | 'weak' | 'danger' | null;
  yoy_change?: number | null;
}

interface FinancialMetricsGridProps {
  metrics: MetricData[];
  onVerify?: (metricId: string) => void;
  onSetCanonical?: (metricId: string) => void;
  onDelete?: (metricId: string) => void;
  onViewDetails?: (metricId: string) => void;
  isLoading?: boolean;
  showActions?: boolean;
  groupByCategory?: boolean;
}

// PE Rating configuration
const PE_RATING_CONFIG = {
  elite: {
    label: 'Elite',
    icon: Trophy,
    color: 'text-amber-500',
    bgColor: 'bg-amber-50 dark:bg-amber-950',
    borderColor: 'border-amber-200 dark:border-amber-800',
  },
  strong: {
    label: 'Strong',
    icon: CheckCircle2,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-50 dark:bg-emerald-950',
    borderColor: 'border-emerald-200 dark:border-emerald-800',
  },
  acceptable: {
    label: 'Acceptable',
    icon: AlertTriangle,
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-50 dark:bg-yellow-950',
    borderColor: 'border-yellow-200 dark:border-yellow-800',
  },
  weak: {
    label: 'Weak',
    icon: AlertCircle,
    color: 'text-orange-500',
    bgColor: 'bg-orange-50 dark:bg-orange-950',
    borderColor: 'border-orange-200 dark:border-orange-800',
  },
  danger: {
    label: 'Danger',
    icon: XCircle,
    color: 'text-red-500',
    bgColor: 'bg-red-50 dark:bg-red-950',
    borderColor: 'border-red-200 dark:border-red-800',
  },
};

// Category configuration
const CATEGORY_CONFIG: Record<string, { label: string; icon: React.ReactNode }> = {
  growth: { label: 'Growth Metrics', icon: <TrendingUp className="h-4 w-4" /> },
  margins: { label: 'Margins', icon: <TrendingUp className="h-4 w-4" /> },
  leverage: { label: 'Leverage & Debt', icon: <AlertTriangle className="h-4 w-4" /> },
  revenue_quality: { label: 'Revenue Quality', icon: <Star className="h-4 w-4" /> },
  cash_flow: { label: 'Cash Flow', icon: <TrendingUp className="h-4 w-4" /> },
  valuation: { label: 'Valuation', icon: <Trophy className="h-4 w-4" /> },
  working_capital: { label: 'Working Capital', icon: <RefreshCw className="h-4 w-4" /> },
  unit_economics: { label: 'Unit Economics', icon: <TrendingUp className="h-4 w-4" /> },
  concentration: { label: 'Concentration Risk', icon: <AlertCircle className="h-4 w-4" /> },
};

// Format value based on unit and pattern
function formatValue(value: number, unit: string, pattern?: string | null): string {
  if (pattern) {
    // Handle custom patterns
    if (pattern.includes('$')) {
      if (Math.abs(value) >= 1e9) {
        return `$${(value / 1e9).toFixed(1)}B`;
      } else if (Math.abs(value) >= 1e6) {
        return `$${(value / 1e6).toFixed(1)}M`;
      } else if (Math.abs(value) >= 1e3) {
        return `$${(value / 1e3).toFixed(0)}K`;
      }
      return `$${value.toLocaleString()}`;
    }
  }

  switch (unit) {
    case 'USD':
    case 'currency':
      if (Math.abs(value) >= 1e9) {
        return `$${(value / 1e9).toFixed(1)}B`;
      } else if (Math.abs(value) >= 1e6) {
        return `$${(value / 1e6).toFixed(1)}M`;
      } else if (Math.abs(value) >= 1e3) {
        return `$${(value / 1e3).toFixed(0)}K`;
      }
      return `$${value.toLocaleString()}`;
    case 'percent':
    case '%':
      return `${(value * 100).toFixed(1)}%`;
    case 'ratio':
    case 'x':
      return `${value.toFixed(2)}x`;
    case 'days':
      return `${value.toFixed(0)} days`;
    case 'months':
      return `${value.toFixed(1)} mo`;
    default:
      return value.toLocaleString();
  }
}

// PE Rating Badge component
function PERatingBadge({ rating }: { rating: string | null | undefined }) {
  if (!rating || !PE_RATING_CONFIG[rating as keyof typeof PE_RATING_CONFIG]) {
    return <Badge variant="outline" className="text-muted-foreground">N/A</Badge>;
  }

  const config = PE_RATING_CONFIG[rating as keyof typeof PE_RATING_CONFIG];
  const Icon = config.icon;

  return (
    <Badge 
      variant="outline" 
      className={cn(
        'gap-1 font-medium',
        config.bgColor,
        config.borderColor,
        config.color
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
}

// Confidence indicator
function ConfidenceIndicator({ score }: { score: number }) {
  const percentage = Math.round(score * 100);
  let color = 'text-red-500';
  if (percentage >= 90) color = 'text-emerald-500';
  else if (percentage >= 75) color = 'text-yellow-500';
  else if (percentage >= 50) color = 'text-orange-500';

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <span className={cn('text-sm font-medium', color)}>
            {percentage}%
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p>Extraction confidence: {percentage}%</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// YoY Change indicator
function YoYChangeIndicator({ change }: { change: number | null | undefined }) {
  if (change === null || change === undefined) return null;

  const isPositive = change > 0;
  const isNegative = change < 0;

  return (
    <span className={cn(
      'flex items-center gap-0.5 text-xs font-medium',
      isPositive && 'text-emerald-500',
      isNegative && 'text-red-500',
      !isPositive && !isNegative && 'text-muted-foreground'
    )}>
      {isPositive && <TrendingUp className="h-3 w-3" />}
      {isNegative && <TrendingDown className="h-3 w-3" />}
      {!isPositive && !isNegative && <Minus className="h-3 w-3" />}
      {change > 0 ? '+' : ''}{(change * 100).toFixed(1)}%
    </span>
  );
}

// Single metric row
function MetricRow({
  metric,
  onVerify,
  onSetCanonical,
  onDelete,
  onViewDetails,
  showActions,
}: {
  metric: MetricData;
  onVerify?: (id: string) => void;
  onSetCanonical?: (id: string) => void;
  onDelete?: (id: string) => void;
  onViewDetails?: (id: string) => void;
  showActions?: boolean;
}) {
  return (
    <TableRow className={cn(
      metric.is_canonical && 'bg-primary/5'
    )}>
      <TableCell>
        <div className="flex items-center gap-2">
          <span className="font-medium">{metric.display_name}</span>
          {metric.is_canonical && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>Canonical (golden) value</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {metric.is_verified && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Check className="h-3 w-3 text-emerald-500" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>Manually verified</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        {metric.period_label && (
          <span className="text-xs text-muted-foreground">
            {metric.period_label}
            {metric.is_projection && ' (Projected)'}
          </span>
        )}
      </TableCell>
      <TableCell className="text-right font-mono">
        <div className="flex flex-col items-end">
          <span className="font-semibold">
            {formatValue(metric.value, metric.unit, metric.format_pattern)}
          </span>
          <YoYChangeIndicator change={metric.yoy_change} />
        </div>
      </TableCell>
      <TableCell>
        <PERatingBadge rating={metric.pe_rating} />
      </TableCell>
      <TableCell>
        <ConfidenceIndicator score={metric.confidence_score} />
      </TableCell>
      <TableCell>
        {metric.source_document_name ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <FileText className="h-3 w-3" />
                  <span className="truncate max-w-[120px]">
                    {metric.source_document_name}
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>{metric.source_document_name}</p>
                <p className="text-xs text-muted-foreground">
                  Type: {metric.source_document_type}
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <span className="text-sm text-muted-foreground">Manual</span>
        )}
      </TableCell>
      {showActions && (
        <TableCell>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onViewDetails && (
                <DropdownMenuItem onClick={() => onViewDetails(metric.id)}>
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </DropdownMenuItem>
              )}
              {onVerify && !metric.is_verified && (
                <DropdownMenuItem onClick={() => onVerify(metric.id)}>
                  <Check className="h-4 w-4 mr-2" />
                  Verify
                </DropdownMenuItem>
              )}
              {onSetCanonical && !metric.is_canonical && (
                <DropdownMenuItem onClick={() => onSetCanonical(metric.id)}>
                  <Star className="h-4 w-4 mr-2" />
                  Set as Canonical
                </DropdownMenuItem>
              )}
              {onDelete && (
                <DropdownMenuItem 
                  onClick={() => onDelete(metric.id)}
                  className="text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      )}
    </TableRow>
  );
}

// Main component
export function FinancialMetricsGrid({
  metrics,
  onVerify,
  onSetCanonical,
  onDelete,
  onViewDetails,
  isLoading = false,
  showActions = true,
  groupByCategory = true,
}: FinancialMetricsGridProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');

  // Group metrics by category
  const groupedMetrics = useMemo(() => {
    const groups: Record<string, MetricData[]> = {};
    
    for (const metric of metrics) {
      const category = metric.category || 'other';
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(metric);
    }

    // Sort each group by subcategory and then by display name
    for (const category of Object.keys(groups)) {
      groups[category].sort((a, b) => {
        if (a.subcategory !== b.subcategory) {
          return (a.subcategory || '').localeCompare(b.subcategory || '');
        }
        return a.display_name.localeCompare(b.display_name);
      });
    }

    return groups;
  }, [metrics]);

  const categories = useMemo(() => {
    return Object.keys(groupedMetrics).sort((a, b) => {
      const orderA = CATEGORY_CONFIG[a] ? Object.keys(CATEGORY_CONFIG).indexOf(a) : 999;
      const orderB = CATEGORY_CONFIG[b] ? Object.keys(CATEGORY_CONFIG).indexOf(b) : 999;
      return orderA - orderB;
    });
  }, [groupedMetrics]);

  const filteredMetrics = useMemo(() => {
    if (activeCategory === 'all') return metrics;
    return groupedMetrics[activeCategory] || [];
  }, [activeCategory, metrics, groupedMetrics]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-48">
            <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (metrics.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
            <FileText className="h-12 w-12 mb-4 opacity-50" />
            <p className="text-lg font-medium">No metrics extracted yet</p>
            <p className="text-sm">Upload documents to extract financial metrics</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Financial Metrics</CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{metrics.length} metrics</span>
            <span>•</span>
            <span>{metrics.filter(m => m.is_verified).length} verified</span>
            <span>•</span>
            <span>{metrics.filter(m => m.is_canonical).length} canonical</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {groupByCategory && categories.length > 1 && (
          <Tabs value={activeCategory} onValueChange={setActiveCategory} className="mb-4">
            <TabsList className="flex-wrap h-auto gap-1">
              <TabsTrigger value="all" className="text-xs">
                All ({metrics.length})
              </TabsTrigger>
              {categories.map(category => (
                <TabsTrigger key={category} value={category} className="text-xs gap-1">
                  {CATEGORY_CONFIG[category]?.icon}
                  {CATEGORY_CONFIG[category]?.label || category}
                  ({groupedMetrics[category].length})
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Metric</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead>PE Rating</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Source</TableHead>
                {showActions && <TableHead className="w-[50px]"></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMetrics.map(metric => (
                <MetricRow
                  key={metric.id}
                  metric={metric}
                  onVerify={onVerify}
                  onSetCanonical={onSetCanonical}
                  onDelete={onDelete}
                  onViewDetails={onViewDetails}
                  showActions={showActions}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

export default FinancialMetricsGrid;
