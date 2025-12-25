/**
 * EntityBlock Component
 * 
 * Visual representation of a portfolio entity (fund, company, segment, etc.)
 * Follows the iPhone simplicity principle - tap to go deeper.
 * 
 * Visual Specs:
 * - Width: 280px (desktop), 100% (mobile)
 * - Height: Auto, min 120px
 * - Padding: 20px
 * - Border-radius: 12px
 */

import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  formatCurrency, 
  formatGrowth, 
  formatPercent,
  getHealthLevel,
  getHealthColor,
  colors,
} from '@/styles/design-system';
import { HealthIndicator } from './HealthIndicator';
import { MetricDisplay } from './MetricDisplay';

// ============================================================================
// TYPES
// ============================================================================

export interface EntityMetrics {
  revenue: number;
  revenueGrowthYoY: number;
  ebitda?: number;
  ebitdaMargin?: number;
  cashFlow?: number;
  headcount?: number;
}

export interface EntityBlockProps {
  id: string;
  name: string;
  entityType: 'fund' | 'company' | 'geography' | 'product' | 'business_unit' | 'customer_segment' | 'cost_center' | 'custom';
  level: number;
  metrics: EntityMetrics;
  healthScore: number;
  peScore?: number;
  currency?: string;
  reportingPeriod?: string;
  childCount?: number;
  isSelected?: boolean;
  isExpanded?: boolean;
  variant?: 'default' | 'compact' | 'expanded';
  onClick?: () => void;
  onExpand?: () => void;
  className?: string;
}

// ============================================================================
// ENTITY TYPE CONFIG
// ============================================================================

const entityTypeConfig: Record<string, { label: string; color: string }> = {
  fund: { label: 'FUND', color: colors.entity.fund },
  company: { label: 'COMPANY', color: colors.entity.company },
  geography: { label: 'REGION', color: colors.entity.segment },
  product: { label: 'PRODUCT', color: colors.entity.product },
  business_unit: { label: 'BUSINESS UNIT', color: colors.entity.segment },
  customer_segment: { label: 'SEGMENT', color: colors.entity.customer },
  cost_center: { label: 'COST CENTER', color: colors.entity.segment },
  custom: { label: 'ENTITY', color: colors.text.tertiary },
};

// ============================================================================
// COMPONENT
// ============================================================================

export function EntityBlock({
  id,
  name,
  entityType,
  level,
  metrics,
  healthScore,
  peScore,
  currency = 'USD',
  reportingPeriod,
  childCount = 0,
  isSelected = false,
  isExpanded = false,
  variant = 'default',
  onClick,
  onExpand,
  className,
}: EntityBlockProps) {
  const config = entityTypeConfig[entityType] || entityTypeConfig.custom;
  const healthColor = getHealthColor(healthScore);
  
  // Determine size based on level (higher level = larger)
  const sizeMultiplier = Math.max(1 - level * 0.1, 0.7);
  
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        // Base styles
        'relative bg-white border border-gray-200 rounded-xl cursor-pointer',
        'transition-all duration-200',
        // Shadow
        'shadow-sm hover:shadow',
        // Selection state
        isSelected && 'ring-2 ring-blue-500 border-blue-500',
        // Width based on variant
        variant === 'compact' ? 'w-[200px]' : variant === 'expanded' ? 'w-full' : 'w-[280px]',
        className
      )}
      style={{
        minHeight: variant === 'compact' ? '80px' : '120px',
        padding: variant === 'compact' ? '12px' : '20px',
      }}
    >
      {/* Entity Type Label */}
      <div className="flex items-center justify-between mb-3">
        <span
          className="font-semibold text-[11px] uppercase tracking-widest"
          style={{ color: config.color }}
        >
          {config.label}
        </span>
        
        {/* Health Score Dots (simplified) */}
        <HealthIndicator score={healthScore} variant="dots" size="sm" />
      </div>
      
      {/* Entity Name */}
      <h3 
        className="font-semibold text-gray-900 mb-3 line-clamp-2"
        style={{ fontSize: variant === 'compact' ? '14px' : '16px' }}
      >
        {name}
      </h3>
      
      {/* Primary Metric - Revenue */}
      <div className="mb-4">
        <div 
          className="font-mono font-medium text-gray-900"
          style={{ fontSize: variant === 'compact' ? '20px' : '28px' }}
        >
          {formatCurrency(metrics.revenue, currency)}
        </div>
        <div className="text-xs text-gray-400">Revenue</div>
      </div>
      
      {/* Secondary Metrics Row */}
      {variant !== 'compact' && (
        <div className="flex items-center justify-between">
          <MetricDisplay
            value={metrics.revenueGrowthYoY}
            label="Growth"
            format="growth"
            size="sm"
          />
          
          {metrics.ebitdaMargin !== undefined && (
            <MetricDisplay
              value={metrics.ebitdaMargin}
              label="Margin"
              format="percent"
              size="sm"
            />
          )}
        </div>
      )}
      
      {/* Expand indicator if has children */}
      {childCount > 0 && (
        <div 
          className="absolute bottom-3 right-3 flex items-center gap-1 text-xs text-gray-400"
          onClick={(e) => {
            e.stopPropagation();
            onExpand?.();
          }}
        >
          <span>{childCount}</span>
          <ChevronRight 
            className={cn(
              'w-4 h-4 transition-transform duration-200',
              isExpanded && 'rotate-90'
            )} 
          />
        </div>
      )}
      
      {/* Reporting Period */}
      {reportingPeriod && variant === 'expanded' && (
        <div className="absolute top-3 right-3 text-[10px] text-gray-400 uppercase tracking-wide">
          {reportingPeriod}
        </div>
      )}
      
      {/* Left border accent based on health */}
      <div 
        className="absolute left-0 top-3 bottom-3 w-1 rounded-full"
        style={{ backgroundColor: healthColor }}
      />
    </motion.div>
  );
}

// ============================================================================
// ENTITY BLOCK GRID
// ============================================================================

interface EntityBlockGridProps {
  entities: EntityBlockProps[];
  onEntityClick?: (id: string) => void;
  onEntityExpand?: (id: string) => void;
  selectedId?: string;
  expandedIds?: string[];
  className?: string;
}

export function EntityBlockGrid({
  entities,
  onEntityClick,
  onEntityExpand,
  selectedId,
  expandedIds = [],
  className,
}: EntityBlockGridProps) {
  return (
    <div 
      className={cn(
        'flex flex-wrap gap-4',
        className
      )}
    >
      {entities.map((entity) => (
        <EntityBlock
          key={entity.id}
          {...entity}
          isSelected={entity.id === selectedId}
          isExpanded={expandedIds.includes(entity.id)}
          onClick={() => onEntityClick?.(entity.id)}
          onExpand={() => onEntityExpand?.(entity.id)}
        />
      ))}
    </div>
  );
}

// ============================================================================
// ENTITY BLOCK TREE (Nested visualization)
// ============================================================================

interface EntityTreeNode extends EntityBlockProps {
  children?: EntityTreeNode[];
}

interface EntityBlockTreeProps {
  root: EntityTreeNode;
  onEntityClick?: (id: string) => void;
  selectedId?: string;
  expandedIds?: string[];
  onToggleExpand?: (id: string) => void;
  className?: string;
}

export function EntityBlockTree({
  root,
  onEntityClick,
  selectedId,
  expandedIds = [],
  onToggleExpand,
  className,
}: EntityBlockTreeProps) {
  const isExpanded = expandedIds.includes(root.id);
  
  return (
    <div className={cn('flex flex-col', className)}>
      <EntityBlock
        {...root}
        isSelected={root.id === selectedId}
        isExpanded={isExpanded}
        childCount={root.children?.length || 0}
        onClick={() => onEntityClick?.(root.id)}
        onExpand={() => onToggleExpand?.(root.id)}
      />
      
      {/* Children */}
      {isExpanded && root.children && root.children.length > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="ml-8 mt-4 pl-4 border-l-2 border-gray-200"
        >
          <div className="flex flex-wrap gap-4">
            {root.children.map((child) => (
              <EntityBlockTree
                key={child.id}
                root={child}
                onEntityClick={onEntityClick}
                selectedId={selectedId}
                expandedIds={expandedIds}
                onToggleExpand={onToggleExpand}
              />
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default EntityBlock;
