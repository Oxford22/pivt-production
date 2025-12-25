// =====================================================
// PIVT: Discrepancy Resolution Panel
// Displays metric discrepancies with resolution options
// =====================================================

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertTriangle,
  AlertCircle,
  XCircle,
  CheckCircle2,
  FileText,
  ArrowRight,
  Calculator,
  Eye,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Types
interface Discrepancy {
  id: string;
  deal_id: string;
  metric_type: string;
  metric_display_name: string;
  primary_value: number;
  primary_source_name: string;
  primary_source_type: string;
  conflicting_value: number;
  conflicting_source_name: string;
  conflicting_source_type: string;
  variance_amount: number;
  variance_percent: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'resolved' | 'ignored' | 'in_review' | 'escalated';
  likely_explanation?: string | null;
  detected_at: string;
}

interface DiscrepancyResolutionPanelProps {
  discrepancies: Discrepancy[];
  onResolve: (
    discrepancyId: string,
    resolution: {
      resolution_type: 'use_primary' | 'use_conflicting' | 'use_average' | 'manual_override' | 'dismissed';
      resolved_value?: number;
      resolution_notes?: string;
    }
  ) => Promise<void>;
  isLoading?: boolean;
}

// Severity configuration
const SEVERITY_CONFIG = {
  critical: {
    label: 'Critical',
    icon: XCircle,
    color: 'text-red-500',
    bgColor: 'bg-red-50 dark:bg-red-950',
    borderColor: 'border-red-200 dark:border-red-800',
    description: 'Material variance requiring immediate attention',
  },
  high: {
    label: 'High',
    icon: AlertCircle,
    color: 'text-orange-500',
    bgColor: 'bg-orange-50 dark:bg-orange-950',
    borderColor: 'border-orange-200 dark:border-orange-800',
    description: 'Significant variance that should be reviewed',
  },
  medium: {
    label: 'Medium',
    icon: AlertTriangle,
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-50 dark:bg-yellow-950',
    borderColor: 'border-yellow-200 dark:border-yellow-800',
    description: 'Moderate variance to be aware of',
  },
  low: {
    label: 'Low',
    icon: AlertTriangle,
    color: 'text-blue-500',
    bgColor: 'bg-blue-50 dark:bg-blue-950',
    borderColor: 'border-blue-200 dark:border-blue-800',
    description: 'Minor variance, likely rounding difference',
  },
};

// Format currency
function formatCurrency(value: number): string {
  if (Math.abs(value) >= 1e9) {
    return `$${(value / 1e9).toFixed(2)}B`;
  } else if (Math.abs(value) >= 1e6) {
    return `$${(value / 1e6).toFixed(2)}M`;
  } else if (Math.abs(value) >= 1e3) {
    return `$${(value / 1e3).toFixed(0)}K`;
  }
  return `$${value.toLocaleString()}`;
}

// Single discrepancy card
function DiscrepancyCard({
  discrepancy,
  onResolve,
}: {
  discrepancy: Discrepancy;
  onResolve: DiscrepancyResolutionPanelProps['onResolve'];
}) {
  const [isResolving, setIsResolving] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [notes, setNotes] = useState('');
  const [selectedResolution, setSelectedResolution] = useState<
    'use_primary' | 'use_conflicting' | 'use_average' | 'dismissed' | null
  >(null);

  const severityConfig = SEVERITY_CONFIG[discrepancy.severity];
  const SeverityIcon = severityConfig.icon;
  const averageValue = (discrepancy.primary_value + discrepancy.conflicting_value) / 2;

  const handleResolve = async (
    resolutionType: 'use_primary' | 'use_conflicting' | 'use_average' | 'dismissed'
  ) => {
    setIsResolving(true);
    try {
      let resolvedValue: number | undefined;
      if (resolutionType === 'use_primary') {
        resolvedValue = discrepancy.primary_value;
      } else if (resolutionType === 'use_conflicting') {
        resolvedValue = discrepancy.conflicting_value;
      } else if (resolutionType === 'use_average') {
        resolvedValue = averageValue;
      }

      await onResolve(discrepancy.id, {
        resolution_type: resolutionType,
        resolved_value: resolvedValue,
        resolution_notes: notes || undefined,
      });
      setShowDialog(false);
    } finally {
      setIsResolving(false);
    }
  };

  return (
    <>
      <Card className={cn('border-l-4', severityConfig.borderColor)}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              {/* Header */}
              <div className="flex items-center gap-2 mb-2">
                <SeverityIcon className={cn('h-5 w-5', severityConfig.color)} />
                <span className="font-semibold">{discrepancy.metric_display_name}</span>
                <Badge 
                  variant="outline" 
                  className={cn(severityConfig.bgColor, severityConfig.borderColor)}
                >
                  {severityConfig.label}
                </Badge>
              </div>

              {/* Values comparison */}
              <div className="flex items-center gap-4 mt-3 p-3 bg-muted/50 rounded-lg">
                {/* Primary value */}
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                    <FileText className="h-3 w-3" />
                    {discrepancy.primary_source_name}
                  </div>
                  <div className="text-lg font-mono font-semibold">
                    {formatCurrency(discrepancy.primary_value)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {discrepancy.primary_source_type}
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex flex-col items-center">
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  <span className={cn(
                    'text-xs font-medium mt-1',
                    discrepancy.variance_percent > 0 ? 'text-red-500' : 'text-emerald-500'
                  )}>
                    {discrepancy.variance_percent > 0 ? '+' : ''}
                    {(discrepancy.variance_percent * 100).toFixed(1)}%
                  </span>
                </div>

                {/* Conflicting value */}
                <div className="flex-1 text-right">
                  <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1 justify-end">
                    <FileText className="h-3 w-3" />
                    {discrepancy.conflicting_source_name}
                  </div>
                  <div className="text-lg font-mono font-semibold">
                    {formatCurrency(discrepancy.conflicting_value)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {discrepancy.conflicting_source_type}
                  </div>
                </div>
              </div>

              {/* Variance info */}
              <div className="mt-2 text-sm text-muted-foreground">
                <span className="font-medium">Variance: </span>
                {formatCurrency(Math.abs(discrepancy.variance_amount))}
                {discrepancy.likely_explanation && (
                  <span className="ml-2">• {discrepancy.likely_explanation}</span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowDialog(true)}
              >
                <Eye className="h-4 w-4 mr-1" />
                Resolve
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Resolution Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Resolve Discrepancy</DialogTitle>
            <DialogDescription>
              Choose which value to use for {discrepancy.metric_display_name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Option: Use Primary */}
            <button
              onClick={() => setSelectedResolution('use_primary')}
              className={cn(
                'w-full p-4 rounded-lg border-2 text-left transition-colors',
                selectedResolution === 'use_primary'
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50'
              )}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Use Primary Source</div>
                  <div className="text-sm text-muted-foreground">
                    {discrepancy.primary_source_name} ({discrepancy.primary_source_type})
                  </div>
                </div>
                <div className="text-xl font-mono font-semibold">
                  {formatCurrency(discrepancy.primary_value)}
                </div>
              </div>
            </button>

            {/* Option: Use Conflicting */}
            <button
              onClick={() => setSelectedResolution('use_conflicting')}
              className={cn(
                'w-full p-4 rounded-lg border-2 text-left transition-colors',
                selectedResolution === 'use_conflicting'
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50'
              )}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Use Conflicting Source</div>
                  <div className="text-sm text-muted-foreground">
                    {discrepancy.conflicting_source_name} ({discrepancy.conflicting_source_type})
                  </div>
                </div>
                <div className="text-xl font-mono font-semibold">
                  {formatCurrency(discrepancy.conflicting_value)}
                </div>
              </div>
            </button>

            {/* Option: Use Average */}
            <button
              onClick={() => setSelectedResolution('use_average')}
              className={cn(
                'w-full p-4 rounded-lg border-2 text-left transition-colors',
                selectedResolution === 'use_average'
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50'
              )}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium flex items-center gap-2">
                    <Calculator className="h-4 w-4" />
                    Use Average
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Calculated midpoint between both values
                  </div>
                </div>
                <div className="text-xl font-mono font-semibold">
                  {formatCurrency(averageValue)}
                </div>
              </div>
            </button>

            {/* Option: Dismiss */}
            <button
              onClick={() => setSelectedResolution('dismissed')}
              className={cn(
                'w-full p-4 rounded-lg border-2 text-left transition-colors',
                selectedResolution === 'dismissed'
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50'
              )}
            >
              <div className="flex items-center gap-2">
                <X className="h-4 w-4" />
                <div>
                  <div className="font-medium">Dismiss</div>
                  <div className="text-sm text-muted-foreground">
                    Mark as not a real discrepancy
                  </div>
                </div>
              </div>
            </button>

            {/* Notes */}
            <div>
              <label className="text-sm font-medium">Resolution Notes (optional)</label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about this resolution..."
                className="mt-1"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => selectedResolution && handleResolve(selectedResolution)}
              disabled={!selectedResolution || isResolving}
            >
              {isResolving ? 'Resolving...' : 'Confirm Resolution'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Main component
export function DiscrepancyResolutionPanel({
  discrepancies,
  onResolve,
  isLoading = false,
}: DiscrepancyResolutionPanelProps) {
  const openDiscrepancies = discrepancies.filter(d => d.status === 'open');
  const criticalCount = openDiscrepancies.filter(d => d.severity === 'critical').length;
  const highCount = openDiscrepancies.filter(d => d.severity === 'high').length;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (openDiscrepancies.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
            <CheckCircle2 className="h-12 w-12 mb-2 text-emerald-500" />
            <p className="font-medium">No Open Discrepancies</p>
            <p className="text-sm">All metric values are consistent across documents</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              Metric Discrepancies
            </CardTitle>
            <CardDescription>
              {openDiscrepancies.length} discrepancies need resolution
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {criticalCount > 0 && (
              <Badge variant="destructive">{criticalCount} Critical</Badge>
            )}
            {highCount > 0 && (
              <Badge variant="outline" className="border-orange-500 text-orange-500">
                {highCount} High
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {openDiscrepancies
          .sort((a, b) => {
            const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
            return severityOrder[a.severity] - severityOrder[b.severity];
          })
          .map(discrepancy => (
            <DiscrepancyCard
              key={discrepancy.id}
              discrepancy={discrepancy}
              onResolve={onResolve}
            />
          ))}
      </CardContent>
    </Card>
  );
}

export default DiscrepancyResolutionPanel;
