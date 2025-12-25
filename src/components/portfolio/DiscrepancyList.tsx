/**
 * DiscrepancyList Component
 * Displays discrepancies in priority order with actions
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  ChevronDown, 
  ChevronRight,
  Check,
  X,
  ExternalLink,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { DiscrepancyNode } from '@/lib/pivt-ontology/types';

// =============================================================================
// TYPES
// =============================================================================

export interface DiscrepancyListProps {
  discrepancies: DiscrepancyNode[];
  onResolve?: (id: string, resolution: string) => Promise<void>;
  onDismiss?: (id: string) => Promise<void>;
  onViewDocument?: (documentId: string) => void;
  className?: string;
  maxItems?: number;
  showFilters?: boolean;
}

type SeverityFilter = 'all' | 'critical' | 'high' | 'medium' | 'low';
type StatusFilter = 'all' | 'open' | 'resolved' | 'acknowledged';

// =============================================================================
// COMPONENT
// =============================================================================

export function DiscrepancyList({
  discrepancies,
  onResolve,
  onDismiss,
  onViewDocument,
  className,
  maxItems,
  showFilters = true,
}: DiscrepancyListProps) {
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('open');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedDiscrepancy, setSelectedDiscrepancy] = useState<DiscrepancyNode | null>(null);
  const [resolution, setResolution] = useState('');
  const [isResolving, setIsResolving] = useState(false);

  // Filter discrepancies
  const filteredDiscrepancies = useMemo(() => {
    let filtered = [...discrepancies];

    if (severityFilter !== 'all') {
      filtered = filtered.filter(d => d.properties?.severity === severityFilter);
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(d => d.properties?.status === statusFilter);
    }

    // Sort by severity (critical first)
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    filtered.sort((a, b) => {
      const aOrder = severityOrder[a.properties?.severity as keyof typeof severityOrder] ?? 4;
      const bOrder = severityOrder[b.properties?.severity as keyof typeof severityOrder] ?? 4;
      return aOrder - bOrder;
    });

    if (maxItems) {
      filtered = filtered.slice(0, maxItems);
    }

    return filtered;
  }, [discrepancies, severityFilter, statusFilter, maxItems]);

  // Group by severity
  const groupedDiscrepancies = useMemo(() => {
    const groups: Record<string, DiscrepancyNode[]> = {
      critical: [],
      high: [],
      medium: [],
      low: [],
    };

    filteredDiscrepancies.forEach(d => {
      const severity = (d.properties?.severity as string) || 'low';
      if (groups[severity]) {
        groups[severity].push(d);
      }
    });

    return groups;
  }, [filteredDiscrepancies]);

  const handleResolve = async () => {
    if (!selectedDiscrepancy || !onResolve) return;

    setIsResolving(true);
    try {
      await onResolve(selectedDiscrepancy.id, resolution);
      setResolveDialogOpen(false);
      setResolution('');
      setSelectedDiscrepancy(null);
    } catch (error) {
      console.error('Failed to resolve discrepancy:', error);
    } finally {
      setIsResolving(false);
    }
  };

  const openResolveDialog = (discrepancy: DiscrepancyNode) => {
    setSelectedDiscrepancy(discrepancy);
    setResolveDialogOpen(true);
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case 'high':
        return <AlertCircle className="h-5 w-5 text-orange-500" />;
      case 'medium':
        return <AlertCircle className="h-5 w-5 text-amber-500" />;
      default:
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'border-red-500 bg-red-50';
      case 'high':
        return 'border-orange-400 bg-orange-50';
      case 'medium':
        return 'border-amber-400 bg-amber-50';
      default:
        return 'border-blue-300 bg-blue-50';
    }
  };

  const formatValue = (value: unknown): string => {
    if (value === null || value === undefined) return 'N/A';
    if (typeof value === 'number') {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value);
    }
    return String(value);
  };

  const formatDelta = (source: unknown, target: unknown): string => {
    if (typeof source === 'number' && typeof target === 'number') {
      const delta = Math.abs(source - target);
      const percentage = ((delta / Math.max(source, target)) * 100).toFixed(1);
      return `Δ ${formatValue(delta)} (${percentage}%)`;
    }
    return '';
  };

  if (filteredDiscrepancies.length === 0) {
    return (
      <Card className={cn("border-2 border-emerald-500 bg-emerald-50", className)}>
        <CardContent className="p-6 text-center">
          <Check className="h-12 w-12 text-emerald-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-emerald-800">No Discrepancies</h3>
          <p className="text-sm text-emerald-600 mt-1">
            All data is consistent across documents
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Filters */}
      {showFilters && (
        <div className="flex items-center gap-4">
          <Select value={severityFilter} onValueChange={(v) => setSeverityFilter(v as SeverityFilter)}>
            <SelectTrigger className="w-[140px] border-2 border-black font-bold">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severity</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger className="w-[140px] border-2 border-black font-bold">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="acknowledged">Acknowledged</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex-1" />

          <Badge variant="outline" className="border-2 border-black font-bold">
            {filteredDiscrepancies.length} issue{filteredDiscrepancies.length !== 1 ? 's' : ''}
          </Badge>
        </div>
      )}

      {/* Discrepancy Groups */}
      {Object.entries(groupedDiscrepancies).map(([severity, items]) => {
        if (items.length === 0) return null;

        return (
          <div key={severity} className="space-y-2">
            {/* Group Header */}
            <div className="flex items-center gap-2">
              {getSeverityIcon(severity)}
              <span className="text-sm font-black uppercase tracking-wider text-gray-700">
                {severity} ({items.length})
              </span>
            </div>

            {/* Discrepancy Cards */}
            <div className="space-y-2">
              <AnimatePresence>
                {items.map((discrepancy) => {
                  const isExpanded = expandedId === discrepancy.id;
                  const props = discrepancy.properties || {};

                  return (
                    <motion.div
                      key={discrepancy.id}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <Card className={cn(
                        "border-2 transition-all",
                        getSeverityStyles(severity),
                        isExpanded && "ring-2 ring-black"
                      )}>
                        <CardContent className="p-4">
                          {/* Header Row */}
                          <div 
                            className="flex items-start justify-between cursor-pointer"
                            onClick={() => setExpandedId(isExpanded ? null : discrepancy.id)}
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-black">
                                  {props.discrepancyType?.toString().replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Data Mismatch'}
                                </h4>
                                {props.status === 'resolved' && (
                                  <Badge className="bg-emerald-500">Resolved</Badge>
                                )}
                              </div>
                              <p className="text-sm text-gray-700 mt-1">
                                {props.description || `${props.field} mismatch between documents`}
                              </p>
                            </div>
                            <Button variant="ghost" size="icon" className="flex-shrink-0">
                              {isExpanded ? (
                                <ChevronDown className="h-5 w-5" />
                              ) : (
                                <ChevronRight className="h-5 w-5" />
                              )}
                            </Button>
                          </div>

                          {/* Value Comparison */}
                          <div className="mt-3 flex items-center gap-4 text-sm">
                            <div className="flex-1 p-2 bg-white/50 rounded border border-gray-300">
                              <div className="text-xs text-gray-500 font-medium">Source</div>
                              <div className="font-bold text-black">{formatValue(props.sourceValue)}</div>
                            </div>
                            <ArrowRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                            <div className="flex-1 p-2 bg-white/50 rounded border border-gray-300">
                              <div className="text-xs text-gray-500 font-medium">Target</div>
                              <div className="font-bold text-black">{formatValue(props.targetValue)}</div>
                            </div>
                          </div>

                          {/* Delta */}
                          {typeof props.sourceValue === 'number' && typeof props.targetValue === 'number' && (
                            <div className="mt-2 text-sm font-bold text-gray-600">
                              {formatDelta(props.sourceValue, props.targetValue)}
                            </div>
                          )}

                          {/* Expanded Details */}
                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-4 pt-4 border-t border-gray-300 space-y-3">
                                  {/* Document References */}
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <div className="text-xs font-bold text-gray-500 uppercase">Source Document</div>
                                      <Button
                                        variant="link"
                                        className="p-0 h-auto font-medium text-black"
                                        onClick={() => onViewDocument?.(props.sourceDocumentId as string)}
                                      >
                                        <FileText className="h-4 w-4 mr-1" />
                                        {props.sourceDocumentId || 'View Document'}
                                        <ExternalLink className="h-3 w-3 ml-1" />
                                      </Button>
                                    </div>
                                    <div>
                                      <div className="text-xs font-bold text-gray-500 uppercase">Target Document</div>
                                      <Button
                                        variant="link"
                                        className="p-0 h-auto font-medium text-black"
                                        onClick={() => onViewDocument?.(props.targetDocumentId as string)}
                                      >
                                        <FileText className="h-4 w-4 mr-1" />
                                        {props.targetDocumentId || 'View Document'}
                                        <ExternalLink className="h-3 w-3 ml-1" />
                                      </Button>
                                    </div>
                                  </div>

                                  {/* Recommendation */}
                                  {props.recommendation && (
                                    <div>
                                      <div className="text-xs font-bold text-gray-500 uppercase">Recommendation</div>
                                      <p className="text-sm text-gray-700">{props.recommendation}</p>
                                    </div>
                                  )}

                                  {/* Actions */}
                                  {props.status !== 'resolved' && (
                                    <div className="flex items-center gap-2 pt-2">
                                      <Button
                                        size="sm"
                                        className="bg-black hover:bg-gray-800 font-bold"
                                        onClick={() => openResolveDialog(discrepancy)}
                                      >
                                        <Check className="h-4 w-4 mr-1" />
                                        Resolve
                                      </Button>
                                      {onDismiss && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="border-2 border-black font-bold"
                                          onClick={() => onDismiss(discrepancy.id)}
                                        >
                                          <X className="h-4 w-4 mr-1" />
                                          Dismiss
                                        </Button>
                                      )}
                                    </div>
                                  )}

                                  {/* Resolution Info */}
                                  {props.status === 'resolved' && (
                                    <div className="p-3 bg-emerald-100 rounded-lg">
                                      <div className="text-xs font-bold text-emerald-700 uppercase">Resolution</div>
                                      <p className="text-sm text-emerald-800">{props.resolution || 'Marked as resolved'}</p>
                                      {props.resolvedBy && (
                                        <p className="text-xs text-emerald-600 mt-1">
                                          Resolved by {props.resolvedBy} on {new Date(props.resolvedAt as string).toLocaleDateString()}
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        );
      })}

      {/* Resolve Dialog */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-black">Resolve Discrepancy</DialogTitle>
            <DialogDescription>
              Provide a resolution note for this discrepancy. This will be recorded in the audit trail.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {selectedDiscrepancy && (
              <div className="p-3 bg-gray-100 rounded-lg">
                <div className="text-sm font-bold text-black">
                  {selectedDiscrepancy.properties?.discrepancyType?.toString().replace(/_/g, ' ')}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  {selectedDiscrepancy.properties?.description}
                </div>
              </div>
            )}

            <Textarea
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              placeholder="Enter resolution notes..."
              className="min-h-[100px] border-2 border-black"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setResolveDialogOpen(false)}
              className="border-2 border-black font-bold"
            >
              Cancel
            </Button>
            <Button
              onClick={handleResolve}
              disabled={!resolution.trim() || isResolving}
              className="bg-black hover:bg-gray-800 font-bold"
            >
              {isResolving ? 'Resolving...' : 'Resolve'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DiscrepancyList;
