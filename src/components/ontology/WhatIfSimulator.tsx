import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  FlaskConical, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  RotateCcw,
  Play,
  AlertTriangle,
  DollarSign,
  Percent,
  Users,
  ChevronDown,
  ChevronUp,
  Layers
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import type { 
  OntologyObjects, 
  DealObject, 
  WaterfallTierObject, 
  RecipientObject 
} from '@/lib/ontology/types';

interface WhatIfSimulatorProps {
  isOpen: boolean;
  onClose: () => void;
  objects: OntologyObjects;
  onHighlightImpacted?: (ids: string[]) => void;
}

interface TierModification {
  tierId: string;
  tierName: string;
  tierType: string;
  originalAmount: number;
  newAmount: number;
}

interface RecipientImpact {
  recipientId: string;
  name: string;
  originalAmount: number;
  newAmount: number;
  delta: number;
  percentChange: number;
}

const tierTypeColors: Record<string, string> = {
  debt: '#ef4444',
  preferred_equity: '#8b5cf6',
  common_equity: '#22c55e',
  other: '#64748b',
};

const formatCurrency = (amount: number): string => {
  if (Math.abs(amount) >= 1000000) {
    return `$${(amount / 1000000).toFixed(2)}M`;
  }
  if (Math.abs(amount) >= 1000) {
    return `$${(amount / 1000).toFixed(0)}K`;
  }
  return `$${amount.toLocaleString()}`;
};

export function WhatIfSimulator({ 
  isOpen, 
  onClose, 
  objects,
  onHighlightImpacted,
}: WhatIfSimulatorProps) {
  // Get deal and tiers data
  const deal = useMemo(() => {
    const deals = Object.values(objects.deals);
    return deals[0] as DealObject | undefined;
  }, [objects.deals]);

  const tiers = useMemo(() => {
    return Object.values(objects.waterfall_tiers)
      .sort((a, b) => a.tierNumber - b.tierNumber) as WaterfallTierObject[];
  }, [objects.waterfall_tiers]);

  const recipients = useMemo(() => {
    return Object.values(objects.recipients) as RecipientObject[];
  }, [objects.recipients]);

  // Initialize tier modifications
  const [tierModifications, setTierModifications] = useState<TierModification[]>([]);
  const [escrowModification, setEscrowModification] = useState<{
    original: number;
    new: number;
  }>({ original: 0, new: 0 });
  const [isSimulating, setIsSimulating] = useState(false);
  const [expandedTiers, setExpandedTiers] = useState<Set<string>>(new Set());

  // Initialize modifications when tiers change
  useEffect(() => {
    setTierModifications(
      tiers.map(tier => ({
        tierId: tier.id,
        tierName: tier.tierName,
        tierType: tier.tierType,
        originalAmount: tier.tierAmount,
        newAmount: tier.tierAmount,
      }))
    );
    setEscrowModification({
      original: deal?.escrowPercentage || 0,
      new: deal?.escrowPercentage || 0,
    });
  }, [tiers, deal]);

  // Calculate recipient impacts based on modifications
  const recipientImpacts = useMemo((): RecipientImpact[] => {
    if (!deal) return [];

    const results: RecipientImpact[] = [];
    const totalOriginal = tiers.reduce((sum, t) => sum + t.tierAmount, 0);
    const totalNew = tierModifications.reduce((sum, m) => sum + m.newAmount, 0);
    
    // Simple pro-rata calculation for now
    // In a real system, this would follow the actual waterfall logic
    const scaleFactor = totalOriginal > 0 ? totalNew / totalOriginal : 1;
    
    // Additional escrow impact
    const escrowDelta = (escrowModification.new - escrowModification.original) / 100;
    const escrowFactor = 1 - escrowDelta;

    recipients.forEach(recipient => {
      const originalAmount = recipient.netProceeds || recipient.grossProceeds || 0;
      const newAmount = originalAmount * scaleFactor * escrowFactor;
      const delta = newAmount - originalAmount;
      const percentChange = originalAmount > 0 ? (delta / originalAmount) * 100 : 0;

      if (Math.abs(delta) > 0.01 || originalAmount > 0) {
        results.push({
          recipientId: recipient.id,
          name: recipient.legalName,
          originalAmount,
          newAmount,
          delta,
          percentChange,
        });
      }
    });

    // Sort by absolute impact
    return results.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  }, [deal, tiers, tierModifications, escrowModification, recipients]);

  // Summary statistics
  const summaryStats = useMemo(() => {
    const totalOriginal = recipientImpacts.reduce((sum, i) => sum + i.originalAmount, 0);
    const totalNew = recipientImpacts.reduce((sum, i) => sum + i.newAmount, 0);
    const totalDelta = totalNew - totalOriginal;
    const gainers = recipientImpacts.filter(i => i.delta > 0.01).length;
    const losers = recipientImpacts.filter(i => i.delta < -0.01).length;
    const unchanged = recipientImpacts.filter(i => Math.abs(i.delta) <= 0.01).length;

    return { totalOriginal, totalNew, totalDelta, gainers, losers, unchanged, affected: recipientImpacts.length };
  }, [recipientImpacts]);

  const handleTierAmountChange = useCallback((tierId: string, newAmount: number) => {
    setTierModifications(prev => 
      prev.map(m => m.tierId === tierId ? { ...m, newAmount: Math.max(0, newAmount) } : m)
    );
  }, []);

  const handleReset = useCallback(() => {
    setTierModifications(prev => 
      prev.map(m => ({ ...m, newAmount: m.originalAmount }))
    );
    setEscrowModification(prev => ({ ...prev, new: prev.original }));
    setIsSimulating(false);
    onHighlightImpacted?.([]);
  }, [onHighlightImpacted]);

  const handleSimulate = useCallback(() => {
    setIsSimulating(true);
    // Highlight impacted recipients
    const impactedIds = recipientImpacts
      .filter(i => Math.abs(i.delta) > 0.01)
      .map(i => i.recipientId);
    onHighlightImpacted?.(impactedIds);
  }, [recipientImpacts, onHighlightImpacted]);

  const toggleTierExpand = (tierId: string) => {
    setExpandedTiers(prev => {
      const next = new Set(prev);
      if (next.has(tierId)) {
        next.delete(tierId);
      } else {
        next.add(tierId);
      }
      return next;
    });
  };

  const hasChanges = tierModifications.some(m => m.newAmount !== m.originalAmount) ||
                     escrowModification.new !== escrowModification.original;

  const totalTierDelta = tierModifications.reduce((sum, m) => sum + (m.newAmount - m.originalAmount), 0);

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ x: -420, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: -420, opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="absolute top-0 left-0 w-[400px] h-full bg-white border-r border-slate-200 shadow-2xl z-50 flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-amber-50 to-orange-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/25">
              <FlaskConical className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">What-If Simulator</h3>
              <p className="text-xs text-slate-500">Preview payment impacts</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {isSimulating && hasChanges && (
          <Badge variant="outline" className="mt-3 bg-amber-100 text-amber-700 border-amber-300">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Simulation Active
          </Badge>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-5">
          {/* Escrow Adjustment */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-2">
              <Percent className="h-3.5 w-3.5" />
              Escrow Holdback
            </h4>
            
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm text-slate-700">Escrow Percentage</Label>
                {escrowModification.new !== escrowModification.original && (
                  <Badge variant="secondary" className="text-xs">
                    {escrowModification.new > escrowModification.original ? '+' : ''}
                    {(escrowModification.new - escrowModification.original).toFixed(1)}pp
                  </Badge>
                )}
              </div>
              
              <div className="flex items-center gap-3">
                <Slider
                  value={[escrowModification.new]}
                  onValueChange={([v]) => setEscrowModification(prev => ({ ...prev, new: v }))}
                  min={0}
                  max={30}
                  step={0.5}
                  className="flex-1"
                />
                <span className="text-sm font-mono font-medium w-14 text-right text-slate-700">
                  {escrowModification.new.toFixed(1)}%
                </span>
              </div>
              
              <p className="text-xs text-slate-400 mt-2">
                Original: {escrowModification.original.toFixed(1)}%
              </p>
            </div>
          </div>

          <Separator />

          {/* Tier Adjustments */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-2">
                <Layers className="h-3.5 w-3.5" />
                Waterfall Tiers
              </h4>
              {totalTierDelta !== 0 && (
                <Badge 
                  variant="outline" 
                  className={cn(
                    "text-xs",
                    totalTierDelta > 0 
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                      : "bg-red-50 text-red-700 border-red-200"
                  )}
                >
                  {totalTierDelta > 0 ? '+' : ''}{formatCurrency(totalTierDelta)}
                </Badge>
              )}
            </div>

            <div className="space-y-2">
              {tierModifications.map((mod) => {
                const isExpanded = expandedTiers.has(mod.tierId);
                const hasChange = mod.newAmount !== mod.originalAmount;
                const tierColor = tierTypeColors[mod.tierType] || '#64748b';
                const delta = mod.newAmount - mod.originalAmount;
                
                return (
                  <Collapsible 
                    key={mod.tierId} 
                    open={isExpanded}
                    onOpenChange={() => toggleTierExpand(mod.tierId)}
                  >
                    <div 
                      className={cn(
                        "rounded-xl border transition-all",
                        hasChange 
                          ? "border-amber-200 bg-amber-50/50" 
                          : "border-slate-100 bg-slate-50"
                      )}
                    >
                      <CollapsibleTrigger asChild>
                        <div className="flex items-center justify-between p-3 cursor-pointer hover:bg-slate-100/50 rounded-t-xl">
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: tierColor }}
                            />
                            <span className="text-sm font-medium text-slate-700">{mod.tierName}</span>
                            <Badge 
                              variant="outline" 
                              className="text-[10px]"
                              style={{ 
                                borderColor: tierColor,
                                color: tierColor,
                              }}
                            >
                              {mod.tierType.replace('_', ' ')}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-mono font-medium text-slate-900">
                              {formatCurrency(mod.newAmount)}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-400" />
                            )}
                          </div>
                        </div>
                      </CollapsibleTrigger>
                      
                      <CollapsibleContent>
                        <div className="px-3 pb-3 space-y-3 border-t border-slate-100 pt-3">
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-slate-400 shrink-0" />
                            <Input
                              type="number"
                              value={mod.newAmount}
                              onChange={(e) => handleTierAmountChange(mod.tierId, parseFloat(e.target.value) || 0)}
                              className="font-mono h-9"
                            />
                          </div>
                          
                          <Slider
                            value={[mod.newAmount]}
                            onValueChange={([v]) => handleTierAmountChange(mod.tierId, v)}
                            min={0}
                            max={mod.originalAmount * 2}
                            step={1000}
                          />
                          
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">
                              Original: {formatCurrency(mod.originalAmount)}
                            </span>
                            {hasChange && (
                              <span className={cn(
                                "font-medium",
                                delta > 0 ? "text-emerald-600" : "text-red-600"
                              )}>
                                {delta > 0 ? '+' : ''}{formatCurrency(delta)}
                              </span>
                            )}
                          </div>
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                );
              })}
            </div>
          </div>

          {hasChanges && (
            <>
              <Separator />

              {/* Impact Summary */}
              <div className="space-y-4">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-2">
                  <Users className="h-3.5 w-3.5" />
                  Impact Analysis
                </h4>

                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 bg-emerald-50 rounded-xl text-center border border-emerald-100">
                    <p className="text-xl font-bold text-emerald-700">{summaryStats.gainers}</p>
                    <p className="text-[10px] text-emerald-600 uppercase tracking-wide">Gain</p>
                  </div>
                  <div className="p-3 bg-red-50 rounded-xl text-center border border-red-100">
                    <p className="text-xl font-bold text-red-700">{summaryStats.losers}</p>
                    <p className="text-[10px] text-red-600 uppercase tracking-wide">Lose</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl text-center border border-slate-100">
                    <p className="text-xl font-bold text-slate-600">{summaryStats.unchanged}</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wide">Same</p>
                  </div>
                </div>

                <div className={cn(
                  "p-4 rounded-xl border",
                  summaryStats.totalDelta >= 0 
                    ? "bg-emerald-50 border-emerald-100" 
                    : "bg-red-50 border-red-100"
                )}>
                  <p className="text-xs text-slate-500 mb-1">Net Change to Recipients</p>
                  <p className={cn(
                    "text-2xl font-bold font-mono",
                    summaryStats.totalDelta >= 0 ? "text-emerald-700" : "text-red-700"
                  )}>
                    {summaryStats.totalDelta >= 0 ? '+' : ''}{formatCurrency(summaryStats.totalDelta)}
                  </p>
                </div>
              </div>

              <Separator />

              {/* Individual Recipient Impacts */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  Payment Changes ({recipientImpacts.filter(i => Math.abs(i.delta) > 0.01).length})
                </h4>
                
                <div className="space-y-2 max-h-[280px] overflow-y-auto">
                  {recipientImpacts
                    .filter(impact => Math.abs(impact.delta) > 0.01)
                    .slice(0, 15)
                    .map((impact) => (
                      <div 
                        key={impact.recipientId} 
                        className={cn(
                          "p-3 rounded-lg border flex items-center justify-between",
                          impact.delta > 0 
                            ? "border-emerald-100 bg-emerald-50/30" 
                            : "border-red-100 bg-red-50/30"
                        )}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-700 truncate">
                            {impact.name}
                          </p>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                            <span className="font-mono">{formatCurrency(impact.originalAmount)}</span>
                            <span>→</span>
                            <span className="font-mono">{formatCurrency(impact.newAmount)}</span>
                          </div>
                        </div>
                        <div className={cn(
                          "flex items-center gap-1 text-sm font-semibold shrink-0",
                          impact.delta > 0 ? "text-emerald-600" : "text-red-600"
                        )}>
                          {impact.delta > 0 ? (
                            <TrendingUp className="h-3.5 w-3.5" />
                          ) : (
                            <TrendingDown className="h-3.5 w-3.5" />
                          )}
                          <span className="font-mono text-xs">
                            {impact.percentChange > 0 ? '+' : ''}{impact.percentChange.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  
                  {recipientImpacts.filter(i => Math.abs(i.delta) > 0.01).length > 15 && (
                    <p className="text-xs text-slate-400 text-center py-2">
                      + {recipientImpacts.filter(i => Math.abs(i.delta) > 0.01).length - 15} more
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          {!hasChanges && (
            <div className="text-center py-10 text-slate-400">
              <FlaskConical className="h-12 w-12 mx-auto mb-4 opacity-20" />
              <p className="text-sm font-medium mb-1">No changes yet</p>
              <p className="text-xs">Adjust tier amounts or escrow to preview payment impacts</p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Actions */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50 space-y-2">
        <div className="flex gap-2">
          <Button 
            className="flex-1 gap-2 bg-amber-500 hover:bg-amber-600"
            onClick={handleSimulate}
            disabled={!hasChanges}
          >
            <Play className="h-4 w-4" />
            {isSimulating ? 'Update Simulation' : 'Run Simulation'}
          </Button>
          <Button 
            variant="outline"
            onClick={handleReset}
            disabled={!hasChanges && !isSimulating}
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-[10px] text-slate-400 text-center">
          Simulation only — changes are not saved
        </p>
      </div>
    </motion.div>
  );
}
