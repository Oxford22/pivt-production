import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  FlaskConical, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  RotateCcw,
  Check,
  AlertTriangle,
  DollarSign,
  Percent,
  Users
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { DealLineageData, LineageNode } from './types';

export interface ScenarioModification {
  field: string;
  label: string;
  originalValue: number;
  newValue: number;
  type: 'currency' | 'percentage' | 'number';
}

export interface PaymentImpact {
  nodeId: string;
  label: string;
  recipientName?: string;
  originalAmount: number;
  newAmount: number;
  delta: number;
  percentChange: number;
}

interface WhatIfPanelProps {
  isOpen: boolean;
  onClose: () => void;
  dealData: DealLineageData;
  onApplyScenario: (modifications: ScenarioModification[]) => void;
  onPreviewScenario: (modifications: ScenarioModification[]) => void;
  onResetScenario: () => void;
}

export const WhatIfPanel = ({
  isOpen,
  onClose,
  dealData,
  onApplyScenario,
  onPreviewScenario,
  onResetScenario
}: WhatIfPanelProps) => {
  const [modifications, setModifications] = useState<ScenarioModification[]>([
    {
      field: 'purchasePrice',
      label: 'Purchase Price',
      originalValue: dealData.purchasePrice,
      newValue: dealData.purchasePrice,
      type: 'currency'
    },
    {
      field: 'escrowPercentage',
      label: 'Escrow Holdback',
      originalValue: dealData.escrowPercentage * 100,
      newValue: dealData.escrowPercentage * 100,
      type: 'percentage'
    }
  ]);

  const [isPreviewActive, setIsPreviewActive] = useState(false);

  // Calculate impacts based on modifications
  const impacts = useMemo((): PaymentImpact[] => {
    const results: PaymentImpact[] = [];
    const priceModification = modifications.find(m => m.field === 'purchasePrice');
    const escrowModification = modifications.find(m => m.field === 'escrowPercentage');
    
    if (!priceModification || !escrowModification) return results;

    const priceRatio = priceModification.newValue / priceModification.originalValue;
    const newEscrowPercent = escrowModification.newValue / 100;
    const originalEscrowPercent = escrowModification.originalValue / 100;

    // Find recipient nodes and calculate their new payments
    const recipientNodes = dealData.nodes.filter(n => n.data.type === 'recipient');
    
    recipientNodes.forEach(node => {
      const originalAmount = node.data.amount || 0;
      
      // Apply price change proportionally
      let newAmount = originalAmount * priceRatio;
      
      // Adjust for escrow change (escrow reduces available funds)
      const escrowDelta = newEscrowPercent - originalEscrowPercent;
      newAmount = newAmount * (1 - escrowDelta);
      
      const delta = newAmount - originalAmount;
      const percentChange = originalAmount > 0 ? (delta / originalAmount) * 100 : 0;

      if (Math.abs(delta) > 0.01) {
        results.push({
          nodeId: node.id,
          label: node.data.label,
          recipientName: node.data.recipientName,
          originalAmount,
          newAmount,
          delta,
          percentChange
        });
      }
    });

    // Sort by absolute delta (largest impact first)
    return results.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  }, [modifications, dealData]);

  // Summary stats
  const summaryStats = useMemo(() => {
    const totalOriginal = impacts.reduce((sum, i) => sum + i.originalAmount, 0);
    const totalNew = impacts.reduce((sum, i) => sum + i.newAmount, 0);
    const totalDelta = totalNew - totalOriginal;
    const gainers = impacts.filter(i => i.delta > 0).length;
    const losers = impacts.filter(i => i.delta < 0).length;
    
    return { totalOriginal, totalNew, totalDelta, gainers, losers, affected: impacts.length };
  }, [impacts]);

  const handleModificationChange = useCallback((field: string, newValue: number) => {
    setModifications(prev => prev.map(m => 
      m.field === field ? { ...m, newValue } : m
    ));
  }, []);

  const handlePreview = useCallback(() => {
    setIsPreviewActive(true);
    onPreviewScenario(modifications);
  }, [modifications, onPreviewScenario]);

  const handleReset = useCallback(() => {
    setModifications(prev => prev.map(m => ({ ...m, newValue: m.originalValue })));
    setIsPreviewActive(false);
    onResetScenario();
  }, [onResetScenario]);

  const handleApply = useCallback(() => {
    onApplyScenario(modifications);
    onClose();
  }, [modifications, onApplyScenario, onClose]);

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', { 
      style: 'currency', 
      currency: 'USD', 
      maximumFractionDigits: 0 
    }).format(num);
  };

  const hasChanges = modifications.some(m => m.newValue !== m.originalValue);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: -400, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -400, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="absolute top-0 left-0 w-[420px] h-full bg-card border-r border-border/50 shadow-xl z-50 flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-border/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                <FlaskConical className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">What-If Scenarios</h3>
                <p className="text-xs text-muted-foreground">Preview payment changes</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {isPreviewActive && (
            <Badge variant="outline" className="mt-3 bg-amber-500/10 text-amber-600 border-amber-500/30">
              <AlertTriangle className="h-3 w-3 mr-1" />
              Preview Mode Active
            </Badge>
          )}
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-6">
            {/* Modifications */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                Adjust Deal Parameters
              </h4>

              {modifications.map((mod) => (
                <div key={mod.field} className="space-y-3 p-4 bg-muted/30 rounded-xl">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">{mod.label}</Label>
                    {mod.newValue !== mod.originalValue && (
                      <Badge variant="secondary" className="text-xs">
                        {mod.type === 'percentage' 
                          ? `${(mod.newValue - mod.originalValue).toFixed(1)}pp`
                          : formatCurrency(mod.newValue - mod.originalValue)
                        }
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {mod.type === 'currency' ? (
                      <div className="relative flex-1">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="number"
                          value={mod.newValue}
                          onChange={(e) => handleModificationChange(mod.field, parseFloat(e.target.value) || 0)}
                          className="pl-9 font-mono"
                        />
                      </div>
                    ) : (
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <Slider
                            value={[mod.newValue]}
                            onValueChange={([v]) => handleModificationChange(mod.field, v)}
                            min={0}
                            max={mod.type === 'percentage' ? 50 : mod.originalValue * 2}
                            step={mod.type === 'percentage' ? 0.5 : 1000}
                            className="flex-1"
                          />
                          <span className="text-sm font-mono w-16 text-right">
                            {mod.newValue.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Original: {mod.type === 'currency' ? formatCurrency(mod.originalValue) : `${mod.originalValue.toFixed(1)}%`}</span>
                    {mod.newValue !== mod.originalValue && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleModificationChange(mod.field, mod.originalValue)}
                        className="h-6 text-xs"
                      >
                        Reset
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <Separator />

            {/* Impact Summary */}
            {hasChanges && (
              <>
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    Impact Summary
                  </h4>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 bg-muted/30 rounded-lg text-center">
                      <p className="text-2xl font-bold text-foreground">{summaryStats.affected}</p>
                      <p className="text-xs text-muted-foreground">Recipients</p>
                    </div>
                    <div className="p-3 bg-success/10 rounded-lg text-center">
                      <p className="text-2xl font-bold text-success">{summaryStats.gainers}</p>
                      <p className="text-xs text-muted-foreground">Gain</p>
                    </div>
                    <div className="p-3 bg-destructive/10 rounded-lg text-center">
                      <p className="text-2xl font-bold text-destructive">{summaryStats.losers}</p>
                      <p className="text-xs text-muted-foreground">Lose</p>
                    </div>
                  </div>

                  <div className={cn(
                    "p-4 rounded-xl",
                    summaryStats.totalDelta >= 0 ? "bg-success/10" : "bg-destructive/10"
                  )}>
                    <p className="text-sm text-muted-foreground mb-1">Net Change</p>
                    <p className={cn(
                      "text-2xl font-bold font-mono",
                      summaryStats.totalDelta >= 0 ? "text-success" : "text-destructive"
                    )}>
                      {summaryStats.totalDelta >= 0 ? '+' : ''}{formatCurrency(summaryStats.totalDelta)}
                    </p>
                  </div>
                </div>

                <Separator />

                {/* Individual Impacts */}
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-foreground">Payment Changes</h4>
                  
                  <div className="space-y-2">
                    {impacts.slice(0, 10).map((impact) => (
                      <div 
                        key={impact.nodeId} 
                        className="p-3 border border-border/50 rounded-lg flex items-center justify-between"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {impact.recipientName || impact.label}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="font-mono">{formatCurrency(impact.originalAmount)}</span>
                            <span>→</span>
                            <span className="font-mono">{formatCurrency(impact.newAmount)}</span>
                          </div>
                        </div>
                        <div className={cn(
                          "flex items-center gap-1 text-sm font-medium",
                          impact.delta > 0 ? "text-success" : impact.delta < 0 ? "text-destructive" : "text-muted-foreground"
                        )}>
                          {impact.delta > 0 ? (
                            <TrendingUp className="h-4 w-4" />
                          ) : impact.delta < 0 ? (
                            <TrendingDown className="h-4 w-4" />
                          ) : (
                            <Minus className="h-4 w-4" />
                          )}
                          <span className="font-mono">
                            {impact.percentChange > 0 ? '+' : ''}{impact.percentChange.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    ))}
                    
                    {impacts.length > 10 && (
                      <p className="text-xs text-muted-foreground text-center py-2">
                        + {impacts.length - 10} more recipients affected
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}

            {!hasChanges && (
              <div className="text-center py-8 text-muted-foreground">
                <FlaskConical className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Adjust parameters above to preview payment impacts</p>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Actions */}
        <div className="p-4 border-t border-border/50 space-y-3">
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={handlePreview}
              disabled={!hasChanges}
            >
              Preview on Graph
            </Button>
            <Button 
              variant="outline"
              onClick={handleReset}
              disabled={!hasChanges && !isPreviewActive}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
          <Button 
            className="w-full"
            onClick={handleApply}
            disabled={!hasChanges}
          >
            <Check className="h-4 w-4 mr-2" />
            Apply Changes
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            Changes will be saved to the deal
          </p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};