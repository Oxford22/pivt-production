import { motion } from 'framer-motion';
import { CalendarClock, Users, ArrowRight } from 'lucide-react';
import { useOperationsMetrics } from '@/hooks/useOperationsMetrics';

export function DistributionsCard() {
  const { distributionData, isLoading } = useOperationsMetrics();

  const formatCurrency = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    return `$${value.toLocaleString()}`;
  };

  // Calculate days until next payout
  const daysUntil = Math.max(0, Math.ceil(
    (new Date(distributionData.nextPaymentDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  ));

  return (
    <div className="glass-card-ive p-6 min-h-[280px] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-[hsl(var(--safety-orange))]/10">
            <CalendarClock className="h-4 w-4 text-[hsl(var(--safety-orange))]" />
          </div>
          <span className="label-caps">Distributions</span>
        </div>
      </div>

      {/* Primary Metric - Countdown */}
      <div className="flex-1">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-baseline gap-2"
        >
          <span className="stat-massive text-foreground">{isLoading ? '—' : daysUntil}</span>
          <span className="text-lg text-muted-foreground">days</span>
        </motion.div>
        <p className="text-sm text-muted-foreground mt-1">Until Next LP Payout</p>
      </div>

      {/* Payout Details */}
      <div className="mt-6 p-4 rounded-xl bg-muted/50 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Amount</span>
          <span className="text-sm font-semibold">{formatCurrency(distributionData.nextPaymentAmount)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">LP Recipients</span>
          <div className="flex items-center gap-1">
            <Users className="h-3 w-3 text-muted-foreground" />
            <span className="text-sm font-medium">{distributionData.lpCount}</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Payment Date</span>
          <span className="text-sm font-medium">
            {new Date(distributionData.nextPaymentDate).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        </div>
      </div>

      {/* Action Link */}
      <motion.button
        whileHover={{ x: 4 }}
        className="mt-4 flex items-center gap-2 text-xs font-medium text-accent"
      >
        View Distribution Schedule
        <ArrowRight className="h-3 w-3" />
      </motion.button>
    </div>
  );
}
