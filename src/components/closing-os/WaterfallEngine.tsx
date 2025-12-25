import React, { useState } from 'react';
import { AlertTriangle, Download, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MockPayment } from '@/data/closingOSMockData';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

interface WaterfallEngineProps {
  payments: MockPayment[];
  totalConsideration: number;
  onRecalculate?: () => void;
  onExport?: (format: 'pdf' | 'xlsx') => void;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-US').format(num);
};

const statusConfig = {
  ready: { label: 'Ready', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  pending_docs: { label: 'Pending Docs', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  blocked: { label: 'Blocked', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
  complete: { label: 'Complete', color: 'bg-slate-500/20 text-slate-400 border-slate-500/30' },
};

export const WaterfallEngine: React.FC<WaterfallEngineProps> = ({
  payments,
  totalConsideration,
  onRecalculate,
  onExport,
}) => {
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'recipient' | 'amount' | 'status'>('amount');
  const [sortDesc, setSortDesc] = useState(true);

  const sortedPayments = [...payments].sort((a, b) => {
    let comparison = 0;
    switch (sortBy) {
      case 'recipient':
        comparison = a.recipient.localeCompare(b.recipient);
        break;
      case 'amount':
        comparison = a.netAmount - b.netAmount;
        break;
      case 'status':
        const statusOrder = { blocked: 0, pending_docs: 1, ready: 2, complete: 3 };
        comparison = statusOrder[a.status] - statusOrder[b.status];
        break;
    }
    return sortDesc ? -comparison : comparison;
  });

  const totals = payments.reduce(
    (acc, p) => ({
      gross: acc.gross + p.grossAmount,
      withholding: acc.withholding + p.withholding,
      net: acc.net + p.netAmount,
    }),
    { gross: 0, withholding: 0, net: 0 }
  );

  const discrepancyCount = payments.filter(p => p.blockers.length > 0).length;

  const handleSort = (column: 'recipient' | 'amount' | 'status') => {
    if (sortBy === column) {
      setSortDesc(!sortDesc);
    } else {
      setSortBy(column);
      setSortDesc(true);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-900/50 rounded-lg border border-slate-800">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-white">Waterfall Engine</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Total Consideration: <span className="text-white font-mono">{formatCurrency(totalConsideration)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {discrepancyCount > 0 && (
            <Badge variant="outline" className="bg-red-500/10 text-red-400 border-red-500/30 gap-1">
              <AlertTriangle className="h-3 w-3" />
              {discrepancyCount} discrepancies
            </Badge>
          )}
          <Button
            size="sm"
            variant="outline"
            className="h-8 border-slate-700 text-slate-400 hover:text-white"
            onClick={onRecalculate}
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Recalculate
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 border-slate-700 text-slate-400 hover:text-white"
            onClick={() => onExport?.('xlsx')}
          >
            <Download className="h-3 w-3 mr-1" />
            Export
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <Table>
          <TableHeader className="sticky top-0 bg-slate-900">
            <TableRow className="border-slate-800 hover:bg-transparent">
              <TableHead className="w-8" />
              <TableHead 
                className="text-slate-400 cursor-pointer hover:text-white"
                onClick={() => handleSort('recipient')}
              >
                Party
              </TableHead>
              <TableHead className="text-slate-400">Share Class</TableHead>
              <TableHead className="text-slate-400 text-right font-mono">Shares</TableHead>
              <TableHead className="text-slate-400">Pref</TableHead>
              <TableHead className="text-slate-400 text-right font-mono">Gross</TableHead>
              <TableHead className="text-slate-400 text-right font-mono">Withhold</TableHead>
              <TableHead 
                className="text-slate-400 text-right font-mono cursor-pointer hover:text-white"
                onClick={() => handleSort('amount')}
              >
                Net Amount
              </TableHead>
              <TableHead 
                className="text-slate-400 cursor-pointer hover:text-white"
                onClick={() => handleSort('status')}
              >
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedPayments.map((payment) => {
              const status = statusConfig[payment.status];
              const isExpanded = expandedRow === payment.id;
              const hasDiscrepancy = payment.blockers.length > 0;

              return (
                <React.Fragment key={payment.id}>
                  <TableRow
                    className={cn(
                      "border-slate-800 cursor-pointer transition-colors",
                      hasDiscrepancy && "bg-red-500/5",
                      isExpanded && "bg-slate-800/50"
                    )}
                    onClick={() => setExpandedRow(isExpanded ? null : payment.id)}
                  >
                    <TableCell className="w-8 py-2">
                      {payment.blockers.length > 0 ? (
                        isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-slate-500" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-slate-500" />
                        )
                      ) : null}
                    </TableCell>
                    <TableCell className="py-2">
                      <div className="flex items-center gap-2">
                        {hasDiscrepancy && (
                          <AlertTriangle className="h-3 w-3 text-red-400 flex-shrink-0" />
                        )}
                        <div>
                          <div className="text-sm text-white">{payment.recipient}</div>
                          <div className="text-xs text-slate-500">{payment.entity}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-2">
                      <span className="text-sm text-slate-300">{payment.shareClass}</span>
                    </TableCell>
                    <TableCell className="py-2 text-right">
                      <span className="font-mono text-sm text-slate-300">
                        {formatNumber(payment.shares)}
                      </span>
                    </TableCell>
                    <TableCell className="py-2">
                      <span className="text-sm text-slate-400">{payment.preference}</span>
                    </TableCell>
                    <TableCell className="py-2 text-right">
                      <span className="font-mono text-sm text-slate-300">
                        {formatCurrency(payment.grossAmount)}
                      </span>
                    </TableCell>
                    <TableCell className="py-2 text-right">
                      <span className="font-mono text-sm text-red-400">
                        ({formatCurrency(payment.withholding)})
                      </span>
                    </TableCell>
                    <TableCell className="py-2 text-right">
                      <span className="font-mono text-sm text-white font-medium">
                        {formatCurrency(payment.netAmount)}
                      </span>
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge
                        variant="outline"
                        className={cn("text-xs", status.color)}
                      >
                        {status.label}
                      </Badge>
                    </TableCell>
                  </TableRow>

                  {/* Expanded row with blocker details */}
                  {isExpanded && payment.blockers.length > 0 && (
                    <TableRow className="bg-slate-800/30 border-slate-800">
                      <TableCell colSpan={9} className="py-3">
                        <div className="pl-8 space-y-2">
                          <h4 className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                            Blockers
                          </h4>
                          {payment.blockers.map((blocker, idx) => (
                            <div
                              key={idx}
                              className={cn(
                                "flex items-center gap-2 p-2 rounded-lg border",
                                blocker.severity === 'critical'
                                  ? "bg-red-500/10 border-red-500/30"
                                  : "bg-amber-500/10 border-amber-500/30"
                              )}
                            >
                              <AlertTriangle className={cn(
                                "h-3 w-3",
                                blocker.severity === 'critical' ? "text-red-400" : "text-amber-400"
                              )} />
                              <span className="text-xs text-slate-300">{blocker.description}</span>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-[10px] ml-auto",
                                  blocker.severity === 'critical'
                                    ? "text-red-400 border-red-500/30"
                                    : "text-amber-400 border-amber-500/30"
                                )}
                              >
                                {blocker.type.toUpperCase()}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              );
            })}

            {/* Totals row */}
            <TableRow className="border-slate-800 bg-slate-800/50 font-medium">
              <TableCell />
              <TableCell className="text-white">Total ({payments.length} recipients)</TableCell>
              <TableCell />
              <TableCell />
              <TableCell />
              <TableCell className="text-right font-mono text-white">
                {formatCurrency(totals.gross)}
              </TableCell>
              <TableCell className="text-right font-mono text-red-400">
                ({formatCurrency(totals.withholding)})
              </TableCell>
              <TableCell className="text-right font-mono text-white">
                {formatCurrency(totals.net)}
              </TableCell>
              <TableCell />
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
