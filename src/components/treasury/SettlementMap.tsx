import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { LPAllocation } from '@/lib/palantir/treasury-types';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

interface SettlementMapProps {
  allocations: LPAllocation[];
}

export function SettlementMap({ allocations }: SettlementMapProps) {
  const fundedCount = useMemo(
    () => allocations.filter(lp => lp.fundingStatus === 'funded').length,
    [allocations]
  );

  const progressPct = allocations.length > 0 
    ? (fundedCount / allocations.length) * 100 
    : 0;

  return (
    <div className="space-y-4">
      {/* Progress Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="label-caps text-muted-foreground">Settlement Progress</p>
          <p className="text-2xl font-semibold">
            {fundedCount} / {allocations.length} <span className="text-base text-muted-foreground">LPs Funded</span>
          </p>
        </div>
        <div className="text-right">
          <p className="stat-massive text-3xl text-emerald-500">
            {progressPct.toFixed(0)}%
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-emerald-500 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>

      {/* Node Grid */}
      <div className="grid grid-cols-10 md:grid-cols-15 lg:grid-cols-20 gap-1.5 p-4 bg-muted/30 rounded-2xl">
        {allocations.map((lp, index) => (
          <SettlementNode
            key={lp.lpId}
            allocation={lp}
            index={index}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-muted animate-pulse" />
          <span className="text-muted-foreground">Pending</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500" />
          <span className="text-muted-foreground">Wire Initiated</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-emerald-500" />
          <span className="text-muted-foreground">Funded</span>
        </div>
      </div>
    </div>
  );
}

function SettlementNode({ allocation, index }: { allocation: LPAllocation; index: number }) {
  const statusConfig = {
    pending: {
      bg: 'bg-muted',
      animate: { opacity: [0.4, 0.7, 0.4] },
      transition: { duration: 2, repeat: Infinity, delay: index * 0.02 },
    },
    notified: {
      bg: 'bg-blue-400',
      animate: { scale: [1, 1.1, 1] },
      transition: { duration: 1, repeat: Infinity },
    },
    wire_initiated: {
      bg: 'bg-amber-500',
      animate: { scale: [1, 1.15, 1] },
      transition: { duration: 0.8, repeat: Infinity },
    },
    funded: {
      bg: 'bg-emerald-500',
      animate: {},
      transition: {},
    },
  };

  const config = statusConfig[allocation.fundingStatus];

  return (
    <motion.div
      className={cn(
        "relative w-3 h-3 md:w-4 md:h-4 rounded-sm cursor-pointer",
        config.bg
      )}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ 
        scale: 1, 
        opacity: 1,
        ...config.animate,
      }}
      transition={{
        scale: { delay: index * 0.005, duration: 0.2 },
        opacity: { delay: index * 0.005, duration: 0.2 },
        ...config.transition,
      }}
      whileHover={{ scale: 1.5, zIndex: 10 }}
      title={`${allocation.lpName}: $${(allocation.callAmount / 1000000).toFixed(2)}M`}
    >
      {allocation.fundingStatus === 'funded' && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <Check className="w-2 h-2 md:w-3 md:h-3 text-white" strokeWidth={3} />
        </motion.div>
      )}
    </motion.div>
  );
}
