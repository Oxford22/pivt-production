import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, Users, ChevronRight, TrendingDown, Shield } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { 
  OntologyObjects, 
  DealObject, 
  WaterfallTierObject, 
  RecipientObject 
} from '@/lib/ontology/types';
import { cn } from '@/lib/utils';

interface MoneyFlowSankeyProps {
  objects: OntologyObjects;
  onSelectTier?: (tierId: string) => void;
  onSelectRecipient?: (recipientId: string) => void;
}

interface FlowNode {
  id: string;
  label: string;
  amount: number;
  color: string;
  type: 'source' | 'tier' | 'escrow' | 'recipient-group';
  recipientCount?: number;
  tierType?: string;
}

interface FlowLink {
  source: string;
  target: string;
  value: number;
  color: string;
}

const tierTypeColors: Record<string, string> = {
  debt: '#ef4444',
  preferred_equity: '#8b5cf6',
  common_equity: '#22c55e',
  other: '#64748b',
};

const formatCurrency = (amount: number): string => {
  if (amount >= 1000000000) {
    return `$${(amount / 1000000000).toFixed(1)}B`;
  }
  if (amount >= 1000000) {
    return `$${(amount / 1000000).toFixed(1)}M`;
  }
  if (amount >= 1000) {
    return `$${(amount / 1000).toFixed(0)}K`;
  }
  return `$${amount.toLocaleString()}`;
};

export function MoneyFlowSankey({ 
  objects, 
  onSelectTier,
  onSelectRecipient,
}: MoneyFlowSankeyProps) {
  // Get deal data
  const deal = useMemo(() => {
    const deals = Object.values(objects.deals);
    return deals[0] as DealObject | undefined;
  }, [objects.deals]);

  // Get waterfall tiers sorted by tier number
  const tiers = useMemo(() => {
    return Object.values(objects.waterfall_tiers)
      .sort((a, b) => a.tierNumber - b.tierNumber) as WaterfallTierObject[];
  }, [objects.waterfall_tiers]);

  // Get recipients grouped by tier (approximation based on tier type matching)
  const recipientsByTier = useMemo(() => {
    const recipients = Object.values(objects.recipients) as RecipientObject[];
    const grouped: Record<string, RecipientObject[]> = {};
    
    // For now, distribute recipients across tiers based on tier count
    // In real implementation, would use waterfall_tier_id on recipient
    tiers.forEach(tier => {
      grouped[tier.id] = [];
    });
    
    // Simple distribution for demo
    recipients.forEach((recipient, idx) => {
      if (tiers.length > 0) {
        const tierIdx = idx % tiers.length;
        const tierId = tiers[tierIdx]?.id;
        if (tierId && grouped[tierId]) {
          grouped[tierId].push(recipient);
        }
      }
    });
    
    return grouped;
  }, [objects.recipients, tiers]);

  // Calculate escrow amount
  const escrowAmount = useMemo(() => {
    if (!deal) return 0;
    return deal.escrowPercentage 
      ? (deal.purchasePrice * deal.escrowPercentage) / 100 
      : 0;
  }, [deal]);

  // Calculate total tiers amount
  const totalTiersAmount = useMemo(() => {
    return tiers.reduce((sum, tier) => sum + tier.tierAmount, 0);
  }, [tiers]);

  // Build flow data
  const { nodes, links, maxAmount } = useMemo(() => {
    if (!deal) {
      return { nodes: [], links: [], maxAmount: 0 };
    }

    const flowNodes: FlowNode[] = [];
    const flowLinks: FlowLink[] = [];

    // Source node (Purchase Price)
    flowNodes.push({
      id: 'source',
      label: 'Purchase Price',
      amount: deal.purchasePrice,
      color: '#3b82f6',
      type: 'source',
    });

    // Escrow node (if exists)
    if (escrowAmount > 0) {
      flowNodes.push({
        id: 'escrow',
        label: 'Escrow Holdback',
        amount: escrowAmount,
        color: '#d97706',
        type: 'escrow',
      });
      flowLinks.push({
        source: 'source',
        target: 'escrow',
        value: escrowAmount,
        color: '#d97706',
      });
    }

    // Tier nodes
    tiers.forEach((tier) => {
      flowNodes.push({
        id: tier.id,
        label: tier.tierName,
        amount: tier.tierAmount,
        color: tierTypeColors[tier.tierType] || '#64748b',
        type: 'tier',
        tierType: tier.tierType,
        recipientCount: recipientsByTier[tier.id]?.length || 0,
      });
      
      flowLinks.push({
        source: 'source',
        target: tier.id,
        value: tier.tierAmount,
        color: tierTypeColors[tier.tierType] || '#64748b',
      });

      // Recipient group nodes
      const recipients = recipientsByTier[tier.id] || [];
      if (recipients.length > 0) {
        const recipientGroupId = `recipients_${tier.id}`;
        const recipientTotal = recipients.reduce((sum, r) => sum + (r.netProceeds || 0), 0);
        
        flowNodes.push({
          id: recipientGroupId,
          label: `${recipients.length} Recipients`,
          amount: recipientTotal || tier.tierAmount,
          color: tierTypeColors[tier.tierType] || '#64748b',
          type: 'recipient-group',
          recipientCount: recipients.length,
        });
        
        flowLinks.push({
          source: tier.id,
          target: recipientGroupId,
          value: recipientTotal || tier.tierAmount,
          color: tierTypeColors[tier.tierType] || '#64748b',
        });
      }
    });

    const max = Math.max(...flowNodes.map(n => n.amount), 1);
    return { nodes: flowNodes, links: flowLinks, maxAmount: max };
  }, [deal, tiers, escrowAmount, recipientsByTier]);

  if (!deal) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-400">
        <p>No deal data available</p>
      </div>
    );
  }

  const getWidthPercent = (amount: number) => {
    return Math.max(4, (amount / maxAmount) * 100);
  };

  return (
    <ScrollArea className="flex-1">
      <div className="p-8 min-w-[900px]">
        {/* Header */}
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Money Flow Visualization</h2>
          <p className="text-slate-500">
            Waterfall distribution for {deal.name}
          </p>
        </div>

        {/* Sankey Diagram */}
        <div className="relative">
          {/* Source - Purchase Price */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <div className="flex items-center gap-4">
              <div className="w-48 shrink-0">
                <Badge variant="outline" className="mb-2 bg-blue-50 text-blue-700 border-blue-200">
                  Source
                </Badge>
              </div>
              <div 
                className="h-20 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 flex items-center justify-between px-6 text-white shadow-lg shadow-blue-500/20 relative overflow-hidden"
                style={{ width: '100%' }}
              >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.1),transparent)]" />
                <div className="relative z-10">
                  <p className="text-sm opacity-80 font-medium">Total Consideration</p>
                  <p className="text-3xl font-bold">{formatCurrency(deal.purchasePrice)}</p>
                </div>
                <DollarSign className="h-10 w-10 opacity-30" />
              </div>
            </div>
          </motion.div>

          {/* Flow Lines Container */}
          <div className="relative pl-48 space-y-4">
            {/* Escrow Row */}
            {escrowAmount > 0 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="flex items-center gap-4"
              >
                <div 
                  className="h-14 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 flex items-center justify-between px-4 text-white shadow-md shadow-amber-500/20 cursor-pointer hover:shadow-lg transition-shadow"
                  style={{ width: `${getWidthPercent(escrowAmount)}%`, minWidth: 200 }}
                >
                  <div className="flex items-center gap-2">
                    <Shield className="h-5 w-5 opacity-70" />
                    <div>
                      <p className="text-xs opacity-80">Escrow Holdback</p>
                      <p className="text-lg font-bold">{formatCurrency(escrowAmount)}</p>
                    </div>
                  </div>
                  <Badge className="bg-white/20 text-white border-0">
                    {deal.escrowPercentage}%
                  </Badge>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-300 shrink-0" />
                <div className="text-sm text-slate-500">
                  Released after {deal.escrowPeriodMonths || 12} months
                </div>
              </motion.div>
            )}

            {/* Tier Rows */}
            {tiers.map((tier, idx) => {
              const recipients = recipientsByTier[tier.id] || [];
              const tierColor = tierTypeColors[tier.tierType] || '#64748b';
              const widthPercent = getWidthPercent(tier.tierAmount);
              
              return (
                <motion.div
                  key={tier.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 * (idx + 2) }}
                  className="flex items-center gap-4"
                >
                  {/* Tier Node */}
                  <div 
                    className="h-16 rounded-xl flex items-center justify-between px-4 text-white shadow-md cursor-pointer hover:shadow-lg transition-all hover:scale-[1.02]"
                    style={{ 
                      width: `${widthPercent}%`, 
                      minWidth: 180,
                      background: `linear-gradient(135deg, ${tierColor}, ${tierColor}dd)`,
                      boxShadow: `0 4px 12px ${tierColor}30`,
                    }}
                    onClick={() => onSelectTier?.(tier.id)}
                  >
                    <div>
                      <p className="text-xs opacity-80">Tier {tier.tierNumber}</p>
                      <p className="text-lg font-bold">{formatCurrency(tier.tierAmount)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{tier.tierName}</p>
                      <Badge className="bg-white/20 text-white border-0 text-[10px]">
                        {tier.tierType.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>

                  {/* Flow Arrow */}
                  <div className="flex items-center">
                    <div 
                      className="h-1 w-12 rounded-full"
                      style={{ backgroundColor: tierColor }}
                    />
                    <ChevronRight 
                      className="h-5 w-5 -ml-1"
                      style={{ color: tierColor }}
                    />
                  </div>

                  {/* Recipients Node */}
                  <div 
                    className={cn(
                      "h-14 rounded-xl flex items-center gap-3 px-4 border-2 bg-white cursor-pointer hover:shadow-md transition-all",
                      recipients.length > 0 ? "hover:scale-[1.02]" : "opacity-50"
                    )}
                    style={{ borderColor: tierColor, minWidth: 160 }}
                    onClick={() => recipients.length > 0 && onSelectRecipient?.(recipients[0].id)}
                  >
                    <div 
                      className="p-2 rounded-lg"
                      style={{ backgroundColor: `${tierColor}15` }}
                    >
                      <Users className="h-4 w-4" style={{ color: tierColor }} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700">
                        {recipients.length} Recipients
                      </p>
                      <p className="text-xs text-slate-500">
                        {tier.tierType.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Summary Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="mt-12 grid grid-cols-4 gap-4"
          >
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Total Distributed</p>
              <p className="text-xl font-bold text-slate-900">{formatCurrency(totalTiersAmount)}</p>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-100">
              <p className="text-xs text-amber-600 uppercase tracking-wide mb-1">Escrow Held</p>
              <p className="text-xl font-bold text-amber-700">{formatCurrency(escrowAmount)}</p>
            </div>
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
              <p className="text-xs text-blue-600 uppercase tracking-wide mb-1">Total Recipients</p>
              <p className="text-xl font-bold text-blue-700">
                {Object.values(objects.recipients).length}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
              <p className="text-xs text-emerald-600 uppercase tracking-wide mb-1">Waterfall Tiers</p>
              <p className="text-xl font-bold text-emerald-700">{tiers.length}</p>
            </div>
          </motion.div>

          {/* Legend */}
          <div className="mt-8 flex items-center justify-center gap-6">
            {Object.entries(tierTypeColors).map(([type, color]) => (
              <div key={type} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs text-slate-600 capitalize">
                  {type.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}
