/**
 * PortfolioHeader Component
 * Shows the main stats banner answering "What's the state of this deal?"
 */

import React from 'react';
import { AlertTriangle, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { OntologyStats, DiscrepancySummary } from '@/hooks/usePortfolioData';

// =============================================================================
// TYPES
// =============================================================================

export interface PortfolioHeaderProps {
  dealValue: number;
  currency?: string;
  completionPercentage: number;
  blockerCount: number;
  stats?: OntologyStats | null;
  discrepancySummary?: DiscrepancySummary;
  className?: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

export function PortfolioHeader({
  dealValue,
  currency = 'USD',
  completionPercentage,
  blockerCount,
  stats,
  discrepancySummary,
  className,
}: PortfolioHeaderProps) {
  const formatCurrency = (value: number): string => {
    if (value >= 1_000_000_000) {
      return `$${(value / 1_000_000_000).toFixed(1)}B`;
    }
    if (value >= 1_000_000) {
      return `$${(value / 1_000_000).toFixed(1)}M`;
    }
    if (value >= 1_000) {
      return `$${(value / 1_000).toFixed(0)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  const getCompletionColor = (percentage: number): string => {
    if (percentage >= 90) return 'text-emerald-600';
    if (percentage >= 70) return 'text-blue-600';
    if (percentage >= 50) return 'text-amber-600';
    return 'text-red-600';
  };

  const getBlockerColor = (count: number): string => {
    if (count === 0) return 'text-emerald-600';
    if (count <= 2) return 'text-amber-600';
    return 'text-red-600';
  };

  return (
    <div className={cn("bg-white border-b-2 border-black", className)}>
      <div className="px-6 py-6">
        {/* Main Stats Row */}
        <div className="flex items-center justify-between">
          {/* Deal Value */}
          <div className="flex items-center gap-8">
            <div>
              <div className="text-4xl font-black text-black tracking-tight">
                {formatCurrency(dealValue)}
              </div>
              <div className="text-sm font-bold text-gray-500 uppercase tracking-wider mt-1">
                Deal Value
              </div>
            </div>

            {/* Completion */}
            <div className="pl-8 border-l-2 border-gray-200">
              <div className={cn("text-4xl font-black tracking-tight", getCompletionColor(completionPercentage))}>
                {completionPercentage}%
              </div>
              <div className="text-sm font-bold text-gray-500 uppercase tracking-wider mt-1">
                Complete
              </div>
            </div>

            {/* Blockers */}
            <div className="pl-8 border-l-2 border-gray-200">
              <div className={cn("text-4xl font-black tracking-tight flex items-center gap-2", getBlockerColor(blockerCount))}>
                {blockerCount}
                {blockerCount > 0 && <AlertTriangle className="h-8 w-8" />}
                {blockerCount === 0 && <CheckCircle className="h-8 w-8" />}
              </div>
              <div className="text-sm font-bold text-gray-500 uppercase tracking-wider mt-1">
                {blockerCount === 1 ? 'Blocker' : 'Blockers'}
              </div>
            </div>
          </div>

          {/* Secondary Stats */}
          {stats && (
            <div className="flex items-center gap-6">
              <div className="text-center">
                <div className="text-2xl font-black text-black">{stats.totalNodes}</div>
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Objects</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-black text-black">{stats.totalEdges}</div>
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Links</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-black text-black">{Math.round(stats.quality)}%</div>
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Quality</div>
              </div>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mt-6">
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                completionPercentage >= 90 ? "bg-emerald-500" :
                completionPercentage >= 70 ? "bg-blue-500" :
                completionPercentage >= 50 ? "bg-amber-500" : "bg-red-500"
              )}
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>

        {/* Discrepancy Summary */}
        {discrepancySummary && discrepancySummary.total > 0 && (
          <div className="mt-4 flex items-center gap-4 text-sm">
            <span className="font-bold text-gray-600">Issues:</span>
            {discrepancySummary.critical > 0 && (
              <span className="flex items-center gap-1 text-red-600 font-bold">
                <span className="w-2 h-2 rounded-full bg-red-600" />
                {discrepancySummary.critical} Critical
              </span>
            )}
            {discrepancySummary.high > 0 && (
              <span className="flex items-center gap-1 text-orange-500 font-bold">
                <span className="w-2 h-2 rounded-full bg-orange-500" />
                {discrepancySummary.high} High
              </span>
            )}
            {discrepancySummary.medium > 0 && (
              <span className="flex items-center gap-1 text-amber-500 font-bold">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                {discrepancySummary.medium} Medium
              </span>
            )}
            {discrepancySummary.low > 0 && (
              <span className="flex items-center gap-1 text-blue-500 font-bold">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                {discrepancySummary.low} Low
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default PortfolioHeader;
