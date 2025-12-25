import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { CapitalCall, LPAllocation } from '@/lib/palantir/treasury-types';
import { cn } from '@/lib/utils';

interface WaterfallFlowProps {
  capitalCall: CapitalCall | null;
  isSimulating?: boolean;
}

export function WaterfallFlow({ capitalCall, isSimulating }: WaterfallFlowProps) {
  const [visibleLPs, setVisibleLPs] = useState(0);

  // Top 10 LPs for visualization (rest are aggregated)
  const displayLPs = useMemo(() => {
    if (!capitalCall) return [];
    const sorted = [...capitalCall.lpAllocations].sort((a, b) => b.callAmount - a.callAmount);
    return sorted.slice(0, 10);
  }, [capitalCall]);

  const remainingLPs = useMemo(() => {
    if (!capitalCall) return { count: 0, amount: 0 };
    const sorted = [...capitalCall.lpAllocations].sort((a, b) => b.callAmount - a.callAmount);
    const remaining = sorted.slice(10);
    return {
      count: remaining.length,
      amount: remaining.reduce((sum, lp) => sum + lp.callAmount, 0),
    };
  }, [capitalCall]);

  useEffect(() => {
    if (!capitalCall || isSimulating) {
      setVisibleLPs(0);
      return;
    }

    // Stagger LP appearance
    let index = 0;
    const interval = setInterval(() => {
      if (index <= displayLPs.length) {
        setVisibleLPs(index);
        index++;
      } else {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [capitalCall, isSimulating, displayLPs.length]);

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(1)}M`;
    }
    return `$${(amount / 1000).toFixed(0)}K`;
  };

  return (
    <div className="relative w-full py-8">
      {/* Source Node - Total Call Amount */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: capitalCall ? 1 : 0.3, y: 0 }}
        className="flex justify-center mb-8"
      >
        <div className={cn(
          "glass-card-ive px-8 py-6 rounded-3xl text-center",
          capitalCall && "ring-2 ring-primary/50"
        )}>
          <p className="label-caps text-muted-foreground mb-1">Total Call Amount</p>
          <p className="stat-massive text-3xl">
            {capitalCall ? formatCurrency(capitalCall.totalAmount) : '$--'}
          </p>
          {capitalCall && (
            <p className="text-sm text-muted-foreground mt-1">
              {capitalCall.lpAllocations.length} LPs • {capitalCall.purpose}
            </p>
          )}
        </div>
      </motion.div>

      {/* Flow Lines Container */}
      {capitalCall && (
        <div className="relative">
          {/* Central Flow Line */}
          <div className="absolute left-1/2 top-0 w-0.5 h-8 bg-gradient-to-b from-primary to-primary/20 -translate-x-1/2" />
          
          {/* Splitter Node */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2 }}
            className="flex justify-center mb-4"
          >
            <div className="w-12 h-12 rounded-full bg-primary/10 border-2 border-primary/30 flex items-center justify-center">
              <motion.div
                className="w-4 h-4 rounded-full bg-primary"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </div>
          </motion.div>
          <p className="text-center text-xs text-muted-foreground mb-6">Pro-Rata Split</p>

          {/* LP Allocation Grid */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 px-4">
            {displayLPs.map((lp, index) => (
              <motion.div
                key={lp.lpId}
                initial={{ opacity: 0, scale: 0.8, y: 20 }}
                animate={{ 
                  opacity: index < visibleLPs ? 1 : 0,
                  scale: index < visibleLPs ? 1 : 0.8,
                  y: index < visibleLPs ? 0 : 20,
                }}
                transition={{ duration: 0.3 }}
              >
                <LPNode allocation={lp} />
              </motion.div>
            ))}
            
            {/* Remaining LPs aggregate */}
            {remainingLPs.count > 0 && visibleLPs > displayLPs.length - 1 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
                className="glass-card-ive p-3 rounded-xl text-center col-span-2 md:col-span-5"
              >
                <p className="text-sm text-muted-foreground">
                  +{remainingLPs.count} more LPs
                </p>
                <p className="font-semibold">
                  {formatCurrency(remainingLPs.amount)}
                </p>
              </motion.div>
            )}
          </div>

          {/* Destination */}
          <div className="mt-8 pt-6 border-t border-dashed border-border/50">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="flex justify-center"
            >
              <div className="glass-card-ive px-6 py-4 rounded-2xl text-center">
                <p className="label-caps text-muted-foreground">Destination</p>
                <p className="font-semibold">LP Bank Accounts</p>
              </div>
            </motion.div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!capitalCall && !isSimulating && (
        <div className="text-center py-12 text-muted-foreground">
          <p>Configure a capital call and click "Simulate" to see the flow</p>
        </div>
      )}

      {/* Simulating State */}
      {isSimulating && (
        <div className="text-center py-12">
          <motion.div
            className="inline-block"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            <p className="text-muted-foreground">Calculating pro-rata allocations...</p>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function LPNode({ allocation }: { allocation: LPAllocation }) {
  const statusColors = {
    pending: 'bg-muted',
    notified: 'bg-blue-500',
    wire_initiated: 'bg-amber-500',
    funded: 'bg-emerald-500',
  };

  return (
    <div className={cn(
      "glass-card-ive p-3 rounded-xl text-center relative overflow-hidden",
      allocation.fundingStatus === 'funded' && "ring-1 ring-emerald-500/50"
    )}>
      {/* Status indicator */}
      <motion.div
        className={cn(
          "absolute top-2 right-2 w-2 h-2 rounded-full",
          statusColors[allocation.fundingStatus]
        )}
        animate={allocation.fundingStatus === 'funded' ? { scale: [1, 1.3, 1] } : {}}
        transition={{ duration: 0.5 }}
      />
      
      <p className="text-xs text-muted-foreground truncate mb-1" title={allocation.lpName}>
        {allocation.lpName}
      </p>
      <p className="font-semibold text-sm">
        ${(allocation.callAmount / 1000000).toFixed(2)}M
      </p>
      <p className="text-xs text-muted-foreground">
        {allocation.proRataPercentage.toFixed(2)}%
      </p>
    </div>
  );
}
