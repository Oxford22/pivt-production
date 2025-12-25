import React, { useState } from 'react';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Ban, 
  ChevronDown,
  Send,
  FileText,
  Download,
  MoreHorizontal
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { MockPayment } from '@/data/closingOSMockData';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface PaymentQueueProps {
  payments: MockPayment[];
  onReleaseReady?: () => void;
  onRequestDocs?: (paymentIds: string[]) => void;
  onExportWire?: () => void;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

const statusConfig = {
  ready: { 
    label: 'Ready', 
    icon: CheckCircle2,
    color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    iconColor: 'text-emerald-400'
  },
  pending_docs: { 
    label: 'Pending Docs', 
    icon: Clock,
    color: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    iconColor: 'text-amber-400'
  },
  blocked: { 
    label: 'Blocked', 
    icon: Ban,
    color: 'bg-red-500/20 text-red-400 border-red-500/30',
    iconColor: 'text-red-400'
  },
  complete: { 
    label: 'Complete', 
    icon: CheckCircle2,
    color: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
    iconColor: 'text-slate-400'
  },
};

export const PaymentQueue: React.FC<PaymentQueueProps> = ({
  payments,
  onReleaseReady,
  onRequestDocs,
  onExportWire,
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const readyPayments = payments.filter(p => p.status === 'ready');
  const pendingPayments = payments.filter(p => p.status === 'pending_docs');
  const blockedPayments = payments.filter(p => p.status === 'blocked');

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const selectAll = () => {
    if (selectedIds.size === payments.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(payments.map(p => p.id)));
    }
  };

  const readyTotal = readyPayments.reduce((sum, p) => sum + p.netAmount, 0);

  return (
    <div className="h-full flex flex-col bg-slate-900/50 rounded-lg border border-slate-800">
      {/* Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-medium text-white">Payment Queue</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {payments.length} recipients • {formatCurrency(readyTotal)} ready to release
            </p>
          </div>
        </div>

        {/* Status summary */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
            <span className="text-xs font-mono text-emerald-400">{readyPayments.length} Ready</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <Clock className="h-3 w-3 text-amber-400" />
            <span className="text-xs font-mono text-amber-400">{pendingPayments.length} Pending</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/20">
            <Ban className="h-3 w-3 text-red-400" />
            <span className="text-xs font-mono text-red-400">{blockedPayments.length} Blocked</span>
          </div>
        </div>
      </div>

      {/* Bulk actions toolbar */}
      <div className="px-4 py-2 border-b border-slate-800 flex items-center gap-2 bg-slate-900/50">
        <Button
          size="sm"
          className="h-7 bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
          onClick={onReleaseReady}
          disabled={readyPayments.length === 0}
        >
          <Send className="h-3 w-3 mr-1" />
          Release All Ready
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-7 border-slate-700 text-slate-400 hover:text-white text-xs"
          onClick={() => onRequestDocs?.(Array.from(selectedIds))}
          disabled={pendingPayments.length === 0}
        >
          <FileText className="h-3 w-3 mr-1" />
          Request Missing Docs
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-7 border-slate-700 text-slate-400 hover:text-white text-xs"
          onClick={onExportWire}
        >
          <Download className="h-3 w-3 mr-1" />
          Export for Wire
        </Button>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <Table>
          <TableHeader className="sticky top-0 bg-slate-900">
            <TableRow className="border-slate-800 hover:bg-transparent">
              <TableHead className="w-10">
                <Checkbox
                  checked={selectedIds.size === payments.length && payments.length > 0}
                  onCheckedChange={selectAll}
                  className="border-slate-600"
                />
              </TableHead>
              <TableHead className="text-slate-400">Recipient</TableHead>
              <TableHead className="text-slate-400">Entity</TableHead>
              <TableHead className="text-slate-400 text-right font-mono">Amount</TableHead>
              <TableHead className="text-slate-400">Status</TableHead>
              <TableHead className="text-slate-400">Blocker</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.map((payment) => {
              const status = statusConfig[payment.status];
              const StatusIcon = status.icon;
              const isExpanded = expandedId === payment.id;

              return (
                <Collapsible key={payment.id} open={isExpanded} onOpenChange={(open) => setExpandedId(open ? payment.id : null)}>
                  <TableRow className="border-slate-800 group">
                    <TableCell className="py-2">
                      <Checkbox
                        checked={selectedIds.has(payment.id)}
                        onCheckedChange={() => toggleSelect(payment.id)}
                        className="border-slate-600"
                      />
                    </TableCell>
                    <TableCell className="py-2">
                      <span className="text-sm text-white">{payment.recipient}</span>
                    </TableCell>
                    <TableCell className="py-2">
                      <span className="text-sm text-slate-400">{payment.entity}</span>
                    </TableCell>
                    <TableCell className="py-2 text-right">
                      <span className="font-mono text-sm text-white">
                        {formatCurrency(payment.netAmount)}
                      </span>
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge variant="outline" className={cn("text-xs gap-1", status.color)}>
                        <StatusIcon className="h-3 w-3" />
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-2">
                      {payment.blockers.length > 0 ? (
                        <CollapsibleTrigger asChild>
                          <button className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300">
                            <AlertTriangle className="h-3 w-3" />
                            {payment.blockers.length} blocker{payment.blockers.length > 1 ? 's' : ''}
                            <ChevronDown className={cn(
                              "h-3 w-3 transition-transform",
                              isExpanded && "rotate-180"
                            )} />
                          </button>
                        </CollapsibleTrigger>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </TableCell>
                    <TableCell className="py-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100"
                          >
                            <MoreHorizontal className="h-4 w-4 text-slate-400" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-slate-900 border-slate-700">
                          <DropdownMenuItem className="text-slate-300 hover:text-white">
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-slate-300 hover:text-white">
                            View Audit Trail
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-slate-300 hover:text-white">
                            Request Documents
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>

                  <CollapsibleContent asChild>
                    <TableRow className="bg-slate-800/30 border-slate-800">
                      <TableCell colSpan={7} className="py-3">
                        <div className="pl-10 space-y-2">
                          {payment.blockers.map((blocker, idx) => (
                            <div
                              key={idx}
                              className={cn(
                                "flex items-center justify-between p-2 rounded-lg border",
                                blocker.severity === 'critical'
                                  ? "bg-red-500/10 border-red-500/30"
                                  : "bg-amber-500/10 border-amber-500/30"
                              )}
                            >
                              <div className="flex items-center gap-2">
                                <AlertTriangle className={cn(
                                  "h-3 w-3",
                                  blocker.severity === 'critical' ? "text-red-400" : "text-amber-400"
                                )} />
                                <span className="text-xs text-slate-300">{blocker.description}</span>
                              </div>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-[10px]",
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
                  </CollapsibleContent>
                </Collapsible>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
