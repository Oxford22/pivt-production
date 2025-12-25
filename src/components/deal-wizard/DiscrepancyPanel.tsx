import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, AlertTriangle, Info, X, Check, ChevronDown, ChevronUp, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Discrepancy } from "./types";

interface DiscrepancyPanelProps {
  discrepancies: Discrepancy[];
  onResolve: (id: string, resolution: string, resolvedValue: string) => void;
  onIgnore: (id: string) => void;
}

export const DiscrepancyPanel = ({ discrepancies, onResolve, onIgnore }: DiscrepancyPanelProps) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const criticalDiscrepancies = discrepancies.filter(d => d.severity === 'critical');
  const warningDiscrepancies = discrepancies.filter(d => d.severity === 'warning');
  const infoDiscrepancies = discrepancies.filter(d => d.severity === 'info');

  const totalExposure = discrepancies
    .filter(d => d.variance)
    .reduce((sum, d) => sum + (d.variance || 0), 0);

  const SeverityIcon = ({ severity }: { severity: string }) => {
    switch (severity) {
      case 'critical':
        return <AlertCircle className="h-4 w-4 text-destructive" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-warning" />;
      default:
        return <Info className="h-4 w-4 text-info" />;
    }
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(num);
  };

  const getDiscrepancyTitle = (type: string) => {
    const titles: Record<string, string> = {
      payment_amount_mismatch: 'Payment Amount Mismatch',
      name_mismatch: 'Name Mismatch',
      missing_recipient: 'Missing Wire Instructions',
      share_count_mismatch: 'Share Count Mismatch',
      purchase_price_mismatch: 'Purchase Price Mismatch',
      per_share_price_error: 'Per-Share Price Error',
      escrow_amount_mismatch: 'Escrow Amount Mismatch',
      duplicate_recipient: 'Possible Duplicate',
      invalid_bank_details: 'Invalid Bank Details'
    };
    return titles[type] || type;
  };

  const renderDiscrepancyCard = (discrepancy: Discrepancy) => {
    const isExpanded = expandedId === discrepancy.id;

    return (
      <motion.div
        key={discrepancy.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, x: 20 }}
        className={cn(
          "border rounded-xl overflow-hidden transition-colors",
          discrepancy.severity === 'critical' && "bg-destructive/5 border-destructive/30",
          discrepancy.severity === 'warning' && "bg-warning/5 border-warning/30",
          discrepancy.severity === 'info' && "bg-info/5 border-info/30"
        )}
      >
        {/* Header */}
        <button
          onClick={() => setExpandedId(isExpanded ? null : discrepancy.id)}
          className="w-full px-4 py-3 flex items-start gap-3 text-left"
        >
          <SeverityIcon severity={discrepancy.severity} />
          <div className="flex-1 min-w-0">
            <p className="font-medium text-foreground text-sm">
              {getDiscrepancyTitle(discrepancy.type)}
            </p>
            {discrepancy.recipientName && (
              <p className="text-xs text-muted-foreground truncate">
                {discrepancy.recipientName}
              </p>
            )}
          </div>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          )}
        </button>

        {/* Expanded Content */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-t border-border/50"
            >
              <div className="px-4 py-3 space-y-3">
                {/* Source Comparison */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{discrepancy.sourceALabel}:</span>
                    <span className="font-mono font-medium text-foreground">{discrepancy.sourceAValue}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{discrepancy.sourceBLabel}:</span>
                    <span className="font-mono font-medium text-foreground">{discrepancy.sourceBValue}</span>
                  </div>
                </div>

                {/* Variance */}
                {discrepancy.variance && (
                  <div className="flex items-center gap-2 p-2 bg-destructive/10 rounded-lg">
                    <DollarSign className="h-4 w-4 text-destructive" />
                    <span className="text-sm text-destructive font-medium">
                      {formatCurrency(discrepancy.variance)} at risk
                    </span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-2">
                  {discrepancy.type === 'name_mismatch' ? (
                    <>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 text-xs"
                        onClick={() => onResolve(discrepancy.id, 'source_a', discrepancy.sourceAValue)}
                      >
                        Use {discrepancy.sourceALabel.split(' ')[0]}
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 text-xs"
                        onClick={() => onResolve(discrepancy.id, 'source_b', discrepancy.sourceBValue)}
                      >
                        Use {discrepancy.sourceBLabel.split(' ')[0]}
                      </Button>
                    </>
                  ) : discrepancy.type === 'missing_recipient' ? (
                    <>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 text-xs"
                        onClick={() => onResolve(discrepancy.id, 'request', '')}
                      >
                        Request from Recipient
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 text-xs"
                        onClick={() => onResolve(discrepancy.id, 'manual', '')}
                      >
                        Add Manually
                      </Button>
                    </>
                  ) : (
                    <Button 
                      size="sm" 
                      className="flex-1 text-xs"
                      onClick={() => onResolve(discrepancy.id, 'acknowledged', '')}
                    >
                      <Check className="h-3 w-3 mr-1" />
                      Mark Resolved
                    </Button>
                  )}
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="text-xs text-muted-foreground"
                    onClick={() => onIgnore(discrepancy.id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };

  return (
    <div className="w-[360px] flex-shrink-0 space-y-4">
      {/* Header */}
      <div className="bg-card border border-border/50 rounded-xl p-4">
        <h3 className="font-medium text-foreground mb-3">Verification Status</h3>
        
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 bg-destructive/10 rounded-lg">
            <p className="text-lg font-semibold text-destructive">{criticalDiscrepancies.length}</p>
            <p className="text-xs text-muted-foreground">Critical</p>
          </div>
          <div className="p-2 bg-warning/10 rounded-lg">
            <p className="text-lg font-semibold text-warning">{warningDiscrepancies.length}</p>
            <p className="text-xs text-muted-foreground">Warning</p>
          </div>
          <div className="p-2 bg-info/10 rounded-lg">
            <p className="text-lg font-semibold text-info">{infoDiscrepancies.length}</p>
            <p className="text-xs text-muted-foreground">Info</p>
          </div>
        </div>

        {totalExposure > 0 && (
          <div className="mt-3 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-xs text-muted-foreground">Total Exposure</p>
            <p className="text-lg font-semibold text-destructive">{formatCurrency(totalExposure)}</p>
          </div>
        )}
      </div>

      {/* Discrepancy Lists */}
      <div className="space-y-4 max-h-[calc(100vh-400px)] overflow-y-auto pr-1">
        {criticalDiscrepancies.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-destructive uppercase tracking-wider mb-2 flex items-center gap-2">
              <AlertCircle className="h-3 w-3" />
              Critical ({criticalDiscrepancies.length})
            </h4>
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {criticalDiscrepancies.map(renderDiscrepancyCard)}
              </AnimatePresence>
            </div>
          </div>
        )}

        {warningDiscrepancies.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-warning uppercase tracking-wider mb-2 flex items-center gap-2">
              <AlertTriangle className="h-3 w-3" />
              Warnings ({warningDiscrepancies.length})
            </h4>
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {warningDiscrepancies.map(renderDiscrepancyCard)}
              </AnimatePresence>
            </div>
          </div>
        )}

        {infoDiscrepancies.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-info uppercase tracking-wider mb-2 flex items-center gap-2">
              <Info className="h-3 w-3" />
              Info ({infoDiscrepancies.length})
            </h4>
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {infoDiscrepancies.map(renderDiscrepancyCard)}
              </AnimatePresence>
            </div>
          </div>
        )}

        {discrepancies.length === 0 && (
          <div className="text-center py-8">
            <div className="h-12 w-12 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-3">
              <Check className="h-6 w-6 text-success" />
            </div>
            <p className="text-sm font-medium text-foreground">All Clear</p>
            <p className="text-xs text-muted-foreground">No discrepancies detected</p>
          </div>
        )}
      </div>
    </div>
  );
};
