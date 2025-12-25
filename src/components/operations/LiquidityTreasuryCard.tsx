import { motion } from 'framer-motion';
import { Wallet, TrendingUp } from 'lucide-react';
import { useOperationsMetrics } from '@/hooks/useOperationsMetrics';

export function LiquidityTreasuryCard() {
  const { fundData, isLoading } = useOperationsMetrics();

  const formatCurrency = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    return `$${value.toLocaleString()}`;
  };

  return (
    <div className="glass-card-ive p-6 min-h-[280px] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-accent/10">
            <Wallet className="h-4 w-4 text-accent" />
          </div>
          <span className="label-caps">Liquidity & Treasury</span>
        </div>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="px-2 py-1 rounded-full bg-success/10 text-success text-[10px] font-semibold"
        >
          LIVE
        </motion.div>
      </div>

      {/* Primary Metric */}
      <div className="flex-1">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="stat-massive text-foreground"
        >
          {isLoading ? '—' : formatCurrency(fundData.cashBalance)}
        </motion.p>
        <p className="text-sm text-muted-foreground mt-1">Total Cash Across Funds</p>
      </div>

      {/* Fund Breakdown */}
      <div className="mt-6 space-y-2">
        <p className="label-caps-sm mb-3">By Fund</p>
        {fundData.cashBreakdown.slice(0, 3).map((fund, i) => (
          <motion.div
            key={fund.fundName}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex items-center justify-between text-sm"
          >
            <span className="text-muted-foreground truncate max-w-[140px]">{fund.fundName}</span>
            <span className="font-medium tabular-nums">{formatCurrency(fund.balance)}</span>
          </motion.div>
        ))}
      </div>

      {/* Trend Indicator */}
      <div className="mt-4 pt-4 border-t border-border flex items-center gap-2">
        <TrendingUp className="h-3 w-3 text-success" />
        <span className="text-xs text-success font-medium">+12.4% vs last quarter</span>
      </div>
    </div>
  );
}
