import { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, AlertTriangle, ArrowRight, DollarSign, Building2, Users, Briefcase, Shield, Loader2 } from 'lucide-react';
import { useModernTreasuryLedger, LedgerAccount } from '@/hooks/useModernTreasuryLedger';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SourcesUsesLedgerProps {
  dealId: string;
  dealName?: string;
  onBalanceChange?: (isBalanced: boolean, variance: number) => void;
}

const categoryIcons: Record<string, React.ReactNode> = {
  buyer_funds: <DollarSign className="w-4 h-4" />,
  debt: <Building2 className="w-4 h-4" />,
  expenses: <Briefcase className="w-4 h-4" />,
  debt_payoff: <Building2 className="w-4 h-4" />,
  escrow: <Shield className="w-4 h-4" />,
  seller_payout: <Users className="w-4 h-4" />,
};

const categoryColors: Record<string, string> = {
  buyer_funds: 'from-blue-500/20 to-blue-600/20 border-blue-500/30',
  debt: 'from-purple-500/20 to-purple-600/20 border-purple-500/30',
  expenses: 'from-amber-500/20 to-amber-600/20 border-amber-500/30',
  debt_payoff: 'from-red-500/20 to-red-600/20 border-red-500/30',
  escrow: 'from-emerald-500/20 to-emerald-600/20 border-emerald-500/30',
  seller_payout: 'from-cyan-500/20 to-cyan-600/20 border-cyan-500/30',
};

function LedgerCapsule({ 
  account, 
  type, 
  index, 
  total 
}: { 
  account: LedgerAccount; 
  type: 'source' | 'use'; 
  index: number;
  total: number;
}) {
  const percentage = total > 0 ? (account.amount / total) * 100 : 0;
  const colorClass = categoryColors[account.category] || 'from-gray-500/20 to-gray-600/20 border-gray-500/30';
  
  return (
    <motion.div
      initial={{ opacity: 0, x: type === 'source' ? -20 : 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      className={cn(
        "relative group",
        "backdrop-blur-xl bg-gradient-to-br border rounded-2xl",
        "p-4 cursor-pointer transition-all duration-300",
        "hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/5",
        colorClass
      )}
    >
      {/* Glow effect on hover */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-background/50 flex items-center justify-center">
            {categoryIcons[account.category] || <DollarSign className="w-4 h-4" />}
          </div>
          <div>
            <p className="font-medium text-sm">{account.name}</p>
            <p className="text-xs text-muted-foreground capitalize">{account.category.replace('_', ' ')}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-bold text-lg tabular-nums">
            ${account.amount.toLocaleString()}
          </p>
          <p className="text-xs text-muted-foreground">
            {percentage.toFixed(1)}%
          </p>
        </div>
      </div>
      
      {/* Progress bar */}
      <div className="mt-3 h-1 bg-background/30 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ delay: index * 0.1 + 0.3, duration: 0.6 }}
          className="h-full bg-gradient-to-r from-primary/60 to-primary rounded-full"
        />
      </div>
    </motion.div>
  );
}

function FlowLine({ isBalanced }: { isBalanced: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8">
      {/* Animated flow dots */}
      <div className="relative h-32 w-px">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-500/50 via-primary/50 to-cyan-500/50 rounded-full" />
        
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-primary"
            initial={{ top: '0%', opacity: 0 }}
            animate={{ 
              top: ['0%', '100%'],
              opacity: [0, 1, 1, 0],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: i * 0.6,
              ease: 'linear',
            }}
          />
        ))}
      </div>
      
      <div className={cn(
        "flex items-center justify-center w-10 h-10 rounded-full",
        "backdrop-blur-xl border transition-all duration-500",
        isBalanced 
          ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-500" 
          : "bg-amber-500/20 border-amber-500/50 text-amber-500"
      )}>
        {isBalanced ? <Check className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
      </div>
      
      <ArrowRight className="w-5 h-5 text-muted-foreground rotate-90" />
    </div>
  );
}

export function SourcesUsesLedger({ dealId, dealName, onBalanceChange }: SourcesUsesLedgerProps) {
  const { ledger, isLoading, fetchLedger, createLedger, verifyBalance } = useModernTreasuryLedger();

  useEffect(() => {
    if (dealId) {
      fetchLedger(dealId);
    }
  }, [dealId, fetchLedger]);

  useEffect(() => {
    if (ledger && onBalanceChange) {
      onBalanceChange(ledger.is_balanced, ledger.variance);
    }
  }, [ledger, onBalanceChange]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (isLoading && !ledger) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!ledger?.exists) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-16 gap-6"
      >
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
          <DollarSign className="w-10 h-10 text-primary" />
        </div>
        <div className="text-center">
          <h3 className="text-xl font-semibold mb-2">No Ledger Found</h3>
          <p className="text-muted-foreground max-w-sm">
            Create a Sources & Uses ledger to track fund flows and verify balance before execution.
          </p>
        </div>
        <Button 
          onClick={() => createLedger(dealId)}
          disabled={isLoading}
          className="rounded-xl"
        >
          {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
          Create Ledger
        </Button>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">{ledger.name || 'Deal Ledger'}</h3>
          <p className="text-sm text-muted-foreground">
            {ledger.currency} • Modern Treasury
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => verifyBalance(dealId)}
          disabled={isLoading}
          className="rounded-xl"
        >
          {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
          Verify Balance
        </Button>
      </div>

      {/* Main Visualization */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4 md:gap-8">
        {/* Sources Column */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            <h4 className="font-medium text-sm uppercase tracking-wide text-muted-foreground">Sources</h4>
          </div>
          
          <AnimatePresence>
            {ledger.sources.map((account, index) => (
              <LedgerCapsule 
                key={account.id} 
                account={account} 
                type="source" 
                index={index}
                total={ledger.total_sources}
              />
            ))}
          </AnimatePresence>
          
          {/* Sources Total */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="pt-4 border-t border-border/50"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Sources</span>
              <span className="text-2xl font-bold tabular-nums text-blue-500">
                {formatCurrency(ledger.total_sources)}
              </span>
            </div>
          </motion.div>
        </div>

        {/* Flow Indicator */}
        <div className="hidden md:flex">
          <FlowLine isBalanced={ledger.is_balanced} />
        </div>

        {/* Mobile Balance Indicator */}
        <div className="flex md:hidden items-center justify-center py-4">
          <div className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-full",
            ledger.is_balanced 
              ? "bg-emerald-500/20 text-emerald-500" 
              : "bg-amber-500/20 text-amber-500"
          )}>
            {ledger.is_balanced ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span className="text-sm font-medium">
              {ledger.is_balanced ? 'Balanced' : `Variance: ${formatCurrency(Math.abs(ledger.variance))}`}
            </span>
          </div>
        </div>

        {/* Uses Column */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-3 h-3 rounded-full bg-cyan-500" />
            <h4 className="font-medium text-sm uppercase tracking-wide text-muted-foreground">Uses</h4>
          </div>
          
          <AnimatePresence>
            {ledger.uses.map((account, index) => (
              <LedgerCapsule 
                key={account.id} 
                account={account} 
                type="use" 
                index={index}
                total={ledger.total_uses}
              />
            ))}
          </AnimatePresence>
          
          {/* Uses Total */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="pt-4 border-t border-border/50"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Uses</span>
              <span className="text-2xl font-bold tabular-nums text-cyan-500">
                {formatCurrency(ledger.total_uses)}
              </span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Balance Status Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className={cn(
          "p-6 rounded-2xl backdrop-blur-xl border",
          "bg-gradient-to-r",
          ledger.is_balanced 
            ? "from-emerald-500/10 to-emerald-600/10 border-emerald-500/30" 
            : "from-amber-500/10 to-amber-600/10 border-amber-500/30"
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center",
              ledger.is_balanced ? "bg-emerald-500/20" : "bg-amber-500/20"
            )}>
              {ledger.is_balanced 
                ? <Check className="w-6 h-6 text-emerald-500" /> 
                : <AlertTriangle className="w-6 h-6 text-amber-500" />
              }
            </div>
            <div>
              <p className={cn(
                "font-semibold text-lg",
                ledger.is_balanced ? "text-emerald-500" : "text-amber-500"
              )}>
                {ledger.is_balanced ? 'Balanced' : 'Unbalanced'}
              </p>
              <p className="text-sm text-muted-foreground">
                {ledger.is_balanced 
                  ? 'Sources equal Uses to the penny' 
                  : `Variance of ${formatCurrency(Math.abs(ledger.variance))}`
                }
              </p>
            </div>
          </div>
          
          <div className="text-right">
            <p className="text-sm text-muted-foreground mb-1">Net Position</p>
            <p className={cn(
              "text-3xl font-bold tabular-nums",
              ledger.variance === 0 ? "text-emerald-500" : ledger.variance > 0 ? "text-blue-500" : "text-amber-500"
            )}>
              {ledger.variance >= 0 ? '+' : ''}{formatCurrency(ledger.variance)}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}