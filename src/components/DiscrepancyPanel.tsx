/**
 * DiscrepancyPanel Component
 * 
 * Displays detected discrepancies from document processing with severity indicators,
 * details, and recommendations for resolution.
 */

import React, { useState } from 'react';
import { 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  CheckCircle2, 
  ChevronDown, 
  ChevronRight,
  FileWarning,
  DollarSign,
  Calendar,
  User,
  Building2,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

export interface Discrepancy {
  id: string;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  field: string;
  description: string;
  sourceALabel: string;
  sourceAValue: string;
  sourceBLabel: string;
  sourceBValue: string;
  variance?: number;
  variancePercent?: number;
  varianceDescription?: string;
  recipientName?: string;
  recommendation?: string;
  autoResolvable?: boolean;
  status?: 'open' | 'pending' | 'resolved' | 'ignored' | 'acknowledged';
}

interface DiscrepancyPanelProps {
  discrepancies: Discrepancy[];
  onResolve?: (id: string) => void;
  onAcknowledge?: (id: string) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
  className?: string;
}

const severityConfig = {
  critical: {
    icon: AlertTriangle,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    badgeVariant: 'destructive' as const,
    label: 'Critical'
  },
  high: {
    icon: AlertCircle,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
    badgeVariant: 'default' as const,
    label: 'High'
  },
  medium: {
    icon: Info,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
    badgeVariant: 'secondary' as const,
    label: 'Medium'
  },
  low: {
    icon: Info,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    badgeVariant: 'outline' as const,
    label: 'Low'
  }
};

const typeIcons: Record<string, React.ElementType> = {
  amount_mismatch: DollarSign,
  payment_amount_mismatch: DollarSign,
  purchase_price_mismatch: DollarSign,
  valuation_variance: DollarSign,
  calculation_error: DollarSign,
  name_mismatch: User,
  missing_recipient: User,
  duplicate_recipient: User,
  date_mismatch: Calendar,
  rate_mismatch: DollarSign,
  invalid_bank_details: Building2,
  default: FileWarning
};

function getTypeIcon(type: string): React.ElementType {
  return typeIcons[type] || typeIcons.default;
}

function formatType(type: string): string {
  return type
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function DiscrepancyPanel({
  discrepancies,
  onResolve,
  onAcknowledge,
  onRefresh,
  isLoading = false,
  className
}: DiscrepancyPanelProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpanded = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Sort by severity
  const sortedDiscrepancies = [...discrepancies].sort((a, b) => {
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return severityOrder[a.severity] - severityOrder[b.severity];
  });

  // Calculate summary
  const summary = {
    total: discrepancies.length,
    critical: discrepancies.filter(d => d.severity === 'critical').length,
    high: discrepancies.filter(d => d.severity === 'high').length,
    medium: discrepancies.filter(d => d.severity === 'medium').length,
    low: discrepancies.filter(d => d.severity === 'low').length,
    resolved: discrepancies.filter(d => d.status === 'resolved').length,
  };

  if (discrepancies.length === 0) {
    return (
      <Card className={cn("border-green-200 bg-green-50", className)}>
        <CardContent className="flex items-center gap-3 py-6">
          <CheckCircle2 className="h-6 w-6 text-green-600" />
          <div>
            <p className="font-medium text-green-800">No Discrepancies Detected</p>
            <p className="text-sm text-green-600">All documents are consistent</p>
          </div>
          {onRefresh && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onRefresh}
              className="ml-auto"
              disabled={isLoading}
            >
              <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("border-amber-200", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            Discrepancies Detected
          </CardTitle>
          <div className="flex items-center gap-2">
            {summary.critical > 0 && (
              <Badge variant="destructive">{summary.critical} Critical</Badge>
            )}
            {summary.high > 0 && (
              <Badge className="bg-orange-500">{summary.high} High</Badge>
            )}
            {summary.medium + summary.low > 0 && (
              <Badge variant="secondary">{summary.medium + summary.low} Other</Badge>
            )}
            {onRefresh && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={onRefresh}
                disabled={isLoading}
              >
                <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {sortedDiscrepancies.map((discrepancy) => {
          const config = severityConfig[discrepancy.severity];
          const SeverityIcon = config.icon;
          const TypeIcon = getTypeIcon(discrepancy.type);
          const isExpanded = expandedIds.has(discrepancy.id);
          const isResolved = discrepancy.status === 'resolved';

          return (
            <Collapsible
              key={discrepancy.id}
              open={isExpanded}
              onOpenChange={() => toggleExpanded(discrepancy.id)}
            >
              <div 
                className={cn(
                  "rounded-lg border p-3 transition-colors",
                  config.bgColor,
                  config.borderColor,
                  isResolved && "opacity-60"
                )}
              >
                <CollapsibleTrigger className="w-full">
                  <div className="flex items-start gap-3">
                    <SeverityIcon className={cn("h-5 w-5 mt-0.5", config.color)} />
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">{discrepancy.field}</span>
                        <Badge variant={config.badgeVariant} className="text-xs">
                          {config.label}
                        </Badge>
                        {isResolved && (
                          <Badge variant="outline" className="text-xs text-green-600 border-green-300">
                            Resolved
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">{discrepancy.description}</p>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                </CollapsibleTrigger>

                <CollapsibleContent className="mt-3 pt-3 border-t border-gray-200">
                  {/* Source Comparison */}
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div className="bg-white rounded p-2 border">
                      <div className="flex items-center gap-1 text-xs text-gray-500 mb-1">
                        <TypeIcon className="h-3 w-3" />
                        {discrepancy.sourceALabel}
                      </div>
                      <div className="font-mono text-sm font-medium">
                        {discrepancy.sourceAValue}
                      </div>
                    </div>
                    <div className="bg-white rounded p-2 border">
                      <div className="flex items-center gap-1 text-xs text-gray-500 mb-1">
                        <TypeIcon className="h-3 w-3" />
                        {discrepancy.sourceBLabel}
                      </div>
                      <div className="font-mono text-sm font-medium">
                        {discrepancy.sourceBValue}
                      </div>
                    </div>
                  </div>

                  {/* Variance */}
                  {discrepancy.varianceDescription && (
                    <div className="flex items-center gap-2 text-sm mb-3">
                      <ArrowRight className="h-4 w-4 text-gray-400" />
                      <span className={cn("font-medium", config.color)}>
                        {discrepancy.varianceDescription}
                      </span>
                    </div>
                  )}

                  {/* Recommendation */}
                  {discrepancy.recommendation && (
                    <div className="bg-white rounded p-2 border mb-3">
                      <div className="text-xs text-gray-500 mb-1">Recommendation</div>
                      <div className="text-sm">{discrepancy.recommendation}</div>
                    </div>
                  )}

                  {/* Actions */}
                  {!isResolved && (onResolve || onAcknowledge) && (
                    <div className="flex gap-2">
                      {onResolve && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => onResolve(discrepancy.id)}
                        >
                          <CheckCircle2 className="h-4 w-4 mr-1" />
                          Mark Resolved
                        </Button>
                      )}
                      {onAcknowledge && (
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => onAcknowledge(discrepancy.id)}
                        >
                          Acknowledge
                        </Button>
                      )}
                    </div>
                  )}
                </CollapsibleContent>
              </div>
            </Collapsible>
          );
        })}
      </CardContent>
    </Card>
  );
}

export default DiscrepancyPanel;
