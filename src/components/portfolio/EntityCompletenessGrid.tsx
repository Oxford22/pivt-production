/**
 * EntityCompletenessGrid Component
 * Shows completeness of each entity type
 */

import React from 'react';
import { Check, AlertTriangle, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { EntityCompleteness } from '@/hooks/usePortfolioData';

// =============================================================================
// TYPES
// =============================================================================

export interface EntityCompletenessGridProps {
  data: EntityCompleteness[];
  onEntityClick?: (type: string) => void;
  className?: string;
  showCard?: boolean;
}

// =============================================================================
// CONSTANTS
// =============================================================================

const TYPE_LABELS: Record<string, string> = {
  recipient: 'Recipients',
  document: 'Documents',
  amount: 'Amounts',
  party: 'Parties',
  action: 'Actions',
  payment: 'Payments',
};

// =============================================================================
// COMPONENT
// =============================================================================

export function EntityCompletenessGrid({
  data,
  onEntityClick,
  className,
  showCard = true,
}: EntityCompletenessGridProps) {
  const getStatusIcon = (percentage: number) => {
    if (percentage >= 100) return <Check className="h-4 w-4 text-emerald-600" />;
    if (percentage >= 50) return <AlertTriangle className="h-4 w-4 text-amber-500" />;
    return <X className="h-4 w-4 text-red-500" />;
  };

  const getStatusColor = (percentage: number): string => {
    if (percentage >= 100) return 'bg-emerald-500';
    if (percentage >= 80) return 'bg-emerald-400';
    if (percentage >= 50) return 'bg-amber-400';
    return 'bg-red-400';
  };

  const content = (
    <div className="space-y-4">
      {data.map((entity) => {
        const label = TYPE_LABELS[entity.type] || entity.type;
        const showMiniCards = entity.total <= 12;

        return (
          <div key={entity.type} className="space-y-2">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black uppercase tracking-wider text-gray-700">
                  {label}
                </span>
                <Badge variant="outline" className="border-black font-bold text-xs">
                  {entity.total}
                </Badge>
              </div>
              <span className="text-sm font-bold text-gray-500">
                {entity.percentage}% complete
              </span>
            </div>

            {/* Mini Cards or Progress Bar */}
            {showMiniCards ? (
              <TooltipProvider>
                <div className="flex flex-wrap gap-1">
                  {Array.from({ length: entity.total }).map((_, i) => {
                    const isComplete = i < entity.complete;
                    const isPartial = !isComplete && i < entity.complete + entity.partial;
                    
                    let bgColor = 'bg-red-200';
                    let status = 'Missing required fields';
                    if (isComplete) {
                      bgColor = 'bg-emerald-500';
                      status = 'Complete';
                    } else if (isPartial) {
                      bgColor = 'bg-amber-400';
                      status = 'Partially complete';
                    }

                    return (
                      <Tooltip key={i}>
                        <TooltipTrigger asChild>
                          <div
                            className={cn(
                              "w-8 h-8 rounded flex items-center justify-center border-2 border-black/20",
                              bgColor,
                              onEntityClick && "cursor-pointer hover:ring-2 hover:ring-black"
                            )}
                            onClick={() => onEntityClick?.(entity.type)}
                          >
                            {isComplete ? (
                              <Check className="h-4 w-4 text-white" />
                            ) : isPartial ? (
                              <AlertTriangle className="h-3 w-3 text-white" />
                            ) : (
                              <X className="h-3 w-3 text-red-700" />
                            )}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="font-bold">{label} #{i + 1}</p>
                          <p className="text-xs">{status}</p>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              </TooltipProvider>
            ) : (
              <div 
                className={cn(
                  "space-y-1",
                  onEntityClick && "cursor-pointer"
                )}
                onClick={() => onEntityClick?.(entity.type)}
              >
                {/* Progress Bar */}
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden flex">
                  {entity.complete > 0 && (
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${(entity.complete / entity.total) * 100}%` }}
                    />
                  )}
                  {entity.partial > 0 && (
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${(entity.partial / entity.total) * 100}%` }}
                    />
                  )}
                  {entity.missing > 0 && (
                    <div
                      className="h-full bg-red-300"
                      style={{ width: `${(entity.missing / entity.total) * 100}%` }}
                    />
                  )}
                </div>

                {/* Stats */}
                <div className="flex items-center gap-4 text-xs text-gray-600">
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    {entity.complete} complete
                  </span>
                  {entity.partial > 0 && (
                    <span className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-amber-400" />
                      {entity.partial} partial
                    </span>
                  )}
                  {entity.missing > 0 && (
                    <span className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-red-300" />
                      {entity.missing} missing
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Overall Summary */}
      {data.length > 0 && (
        <div className="pt-3 border-t-2 border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">
              Overall Completeness
            </span>
            <span className="text-xl font-black text-black">
              {Math.round(
                data.reduce((sum, e) => sum + e.percentage, 0) / data.length
              )}%
            </span>
          </div>
        </div>
      )}
    </div>
  );

  if (!showCard) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Card className={cn("border-2 border-black", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-black">Entity Completeness</CardTitle>
      </CardHeader>
      <CardContent>
        {content}
      </CardContent>
    </Card>
  );
}

export default EntityCompletenessGrid;
