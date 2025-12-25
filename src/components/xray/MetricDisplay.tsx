/**
 * MetricDisplay Component
 * 
 * Consistent pattern for displaying metrics throughout the app.
 * Every metric follows the same visual pattern for instant recognition.
 * 
 * Patterns:
 * - Standard: Value + Label
 * - With trend: Value + Trend arrow + Label
 * - With comparison: Value + vs Previous + Label
 */

import React from 'react';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  formatCurrency, 
  formatPercent, 
  formatGrowth, 
  formatMultiple,
  formatCount,
  colors,
} from '@/styles/design-system';

// ============================================================================
// TYPES
// ============================================================================

export type MetricFormat = 'currency' | 'percent' | 'growth' | 'multiple' | 'count' | 'raw';

export interface MetricDisplayProps {
  value: number;
  label: string;
  format?: MetricFormat;
  currency?: string;
  trend?: number; // Positive = up, negative = down, 0 = neutral
  previousValue?: number;
  previousLabel?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'default' | 'card' | 'inline' | 'hero';
  showTrendIcon?: boolean;
  className?: string;
}

// ============================================================================
// FORMAT HELPERS
// ============================================================================

function formatValue(value: number, format: MetricFormat, currency = 'USD'): string {
  switch (format) {
    case 'currency':
      return formatCurrency(value, currency);
    case 'percent':
      return formatPercent(value);
    case 'growth':
      return formatGrowth(value);
    case 'multiple':
      return formatMultiple(value);
    case 'count':
      return formatCount(value);
    case 'raw':
    default:
      return value.toLocaleString();
  }
}

function getTrendColor(trend: number): string {
  if (trend > 0) return colors.status.positive;
  if (trend < 0) return colors.status.negative;
  return colors.text.tertiary;
}

// ============================================================================
// SIZE CONFIGURATIONS
// ============================================================================

const sizeConfig = {
  xs: {
    valueSize: '14px',
    labelSize: '10px',
    trendSize: '10px',
    iconSize: 10,
    gap: '2px',
  },
  sm: {
    valueSize: '16px',
    labelSize: '11px',
    trendSize: '11px',
    iconSize: 12,
    gap: '4px',
  },
  md: {
    valueSize: '24px',
    labelSize: '12px',
    trendSize: '12px',
    iconSize: 14,
    gap: '4px',
  },
  lg: {
    valueSize: '32px',
    labelSize: '13px',
    trendSize: '14px',
    iconSize: 16,
    gap: '6px',
  },
  xl: {
    valueSize: '48px',
    labelSize: '14px',
    trendSize: '16px',
    iconSize: 20,
    gap: '8px',
  },
};

// ============================================================================
// COMPONENT
// ============================================================================

export function MetricDisplay({
  value,
  label,
  format = 'raw',
  currency = 'USD',
  trend,
  previousValue,
  previousLabel = 'vs prev',
  size = 'md',
  variant = 'default',
  showTrendIcon = true,
  className,
}: MetricDisplayProps) {
  const config = sizeConfig[size];
  const formattedValue = formatValue(value, format, currency);
  const trendColor = trend !== undefined ? getTrendColor(trend) : undefined;
  
  // Determine value color based on format and trend
  const valueColor = format === 'growth' 
    ? (value > 0 ? colors.status.positive : value < 0 ? colors.status.negative : colors.text.primary)
    : colors.text.primary;
  
  // ============================================================================
  // HERO VARIANT
  // ============================================================================
  if (variant === 'hero') {
    return (
      <div className={cn('text-center', className)}>
        <div 
          className="font-light tracking-tight"
          style={{ 
            fontSize: config.valueSize, 
            color: valueColor,
            fontFamily: 'Inter, system-ui, sans-serif',
          }}
        >
          {formattedValue}
        </div>
        <div 
          className="text-gray-500 mt-1"
          style={{ fontSize: config.labelSize }}
        >
          {label}
        </div>
        
        {/* Trend */}
        {trend !== undefined && (
          <div 
            className="flex items-center justify-center gap-1 mt-2"
            style={{ color: trendColor }}
          >
            {showTrendIcon && (
              trend > 0 ? <ArrowUp size={config.iconSize} /> :
              trend < 0 ? <ArrowDown size={config.iconSize} /> :
              <Minus size={config.iconSize} />
            )}
            <span 
              className="font-mono font-medium"
              style={{ fontSize: config.trendSize }}
            >
              {formatGrowth(trend)}
            </span>
          </div>
        )}
      </div>
    );
  }
  
  // ============================================================================
  // CARD VARIANT
  // ============================================================================
  if (variant === 'card') {
    return (
      <div 
        className={cn(
          'bg-white border border-gray-200 rounded-lg p-4',
          className
        )}
      >
        <div 
          className="text-gray-500 mb-1"
          style={{ fontSize: config.labelSize }}
        >
          {label}
        </div>
        <div className="flex items-baseline gap-2">
          <span 
            className="font-mono font-medium"
            style={{ fontSize: config.valueSize, color: valueColor }}
          >
            {formattedValue}
          </span>
          
          {/* Trend */}
          {trend !== undefined && (
            <span 
              className="flex items-center gap-0.5 font-mono"
              style={{ fontSize: config.trendSize, color: trendColor }}
            >
              {showTrendIcon && (
                trend > 0 ? <ArrowUp size={config.iconSize} /> :
                trend < 0 ? <ArrowDown size={config.iconSize} /> :
                <Minus size={config.iconSize} />
              )}
              {formatGrowth(trend)}
            </span>
          )}
        </div>
        
        {/* Previous value comparison */}
        {previousValue !== undefined && (
          <div 
            className="text-gray-400 mt-1"
            style={{ fontSize: config.labelSize }}
          >
            {previousLabel}: {formatValue(previousValue, format, currency)}
          </div>
        )}
      </div>
    );
  }
  
  // ============================================================================
  // INLINE VARIANT
  // ============================================================================
  if (variant === 'inline') {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <span 
          className="text-gray-500"
          style={{ fontSize: config.labelSize }}
        >
          {label}:
        </span>
        <span 
          className="font-mono font-medium"
          style={{ fontSize: config.valueSize, color: valueColor }}
        >
          {formattedValue}
        </span>
        
        {/* Trend */}
        {trend !== undefined && (
          <span 
            className="flex items-center gap-0.5 font-mono"
            style={{ fontSize: config.trendSize, color: trendColor }}
          >
            {showTrendIcon && (
              trend > 0 ? <ArrowUp size={config.iconSize} /> :
              trend < 0 ? <ArrowDown size={config.iconSize} /> :
              <Minus size={config.iconSize} />
            )}
            {formatGrowth(trend)}
          </span>
        )}
      </div>
    );
  }
  
  // ============================================================================
  // DEFAULT VARIANT
  // ============================================================================
  return (
    <div className={cn('', className)}>
      <div 
        className="font-mono font-medium"
        style={{ fontSize: config.valueSize, color: valueColor }}
      >
        {formattedValue}
        
        {/* Inline trend */}
        {trend !== undefined && (
          <span 
            className="ml-2 inline-flex items-center gap-0.5"
            style={{ fontSize: config.trendSize, color: trendColor }}
          >
            {showTrendIcon && (
              trend > 0 ? <ArrowUp size={config.iconSize} className="inline" /> :
              trend < 0 ? <ArrowDown size={config.iconSize} className="inline" /> :
              <Minus size={config.iconSize} className="inline" />
            )}
            {formatGrowth(trend)}
          </span>
        )}
      </div>
      <div 
        className="text-gray-400"
        style={{ fontSize: config.labelSize, marginTop: config.gap }}
      >
        {label}
      </div>
    </div>
  );
}

// ============================================================================
// METRIC ROW (Multiple metrics in a row)
// ============================================================================

interface MetricRowProps {
  metrics: MetricDisplayProps[];
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function MetricRow({ metrics, size = 'md', className }: MetricRowProps) {
  return (
    <div className={cn('flex items-start gap-8', className)}>
      {metrics.map((metric, index) => (
        <MetricDisplay key={index} {...metric} size={size} />
      ))}
    </div>
  );
}

// ============================================================================
// METRIC GRID (Grid of metric cards)
// ============================================================================

interface MetricGridProps {
  metrics: MetricDisplayProps[];
  columns?: 2 | 3 | 4;
  className?: string;
}

export function MetricGrid({ metrics, columns = 3, className }: MetricGridProps) {
  const gridCols = {
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
  };
  
  return (
    <div className={cn('grid gap-4', gridCols[columns], className)}>
      {metrics.map((metric, index) => (
        <MetricDisplay key={index} {...metric} variant="card" />
      ))}
    </div>
  );
}

// ============================================================================
// KPI STRIP (Horizontal strip of key metrics)
// ============================================================================

interface KPIStripProps {
  metrics: MetricDisplayProps[];
  className?: string;
}

export function KPIStrip({ metrics, className }: KPIStripProps) {
  return (
    <div 
      className={cn(
        'flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200',
        className
      )}
    >
      {metrics.map((metric, index) => (
        <React.Fragment key={index}>
          <MetricDisplay {...metric} size="lg" />
          {index < metrics.length - 1 && (
            <div className="h-12 w-px bg-gray-200" />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

export default MetricDisplay;
