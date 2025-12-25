import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PaymentResult } from '@/lib/disbursement';
import { PaymentProviderBadge } from './PaymentProviderBadge';
import { PaymentStatusIndicator } from './PaymentStatusIndicator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle2, 
  XCircle, 
  Clock,
  DollarSign,
  Users,
  Zap,
  TrendingUp,
  ArrowRight,
  Building,
  Globe,
  Banknote,
  Activity
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface LivePaymentTrackerProps {
  payments: PaymentResult[];
  isExecuting: boolean;
  currentRecipient: string | null;
  progress: number;
  totalAmount: number;
}

export function LivePaymentTracker({
  payments,
  isExecuting,
  currentRecipient,
  progress,
  totalAmount
}: LivePaymentTrackerProps) {
  const [animatedPayments, setAnimatedPayments] = useState<PaymentResult[]>([]);
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    setAnimatedPayments(payments);
  }, [payments]);

  // Elapsed time counter when executing
  useEffect(() => {
    if (!isExecuting) return;
    const interval = setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isExecuting]);

  const completedAmount = payments
    .filter(p => p.status !== 'failed')
    .reduce((sum, p) => sum + p.amount, 0);

  const successCount = payments.filter(p => p.status !== 'failed').length;
  const failedCount = payments.filter(p => p.status === 'failed').length;

  // Provider breakdown
  const providerBreakdown = useMemo(() => {
    const breakdown: Record<string, { count: number; amount: number; status: string }> = {};
    payments.forEach(p => {
      if (!breakdown[p.provider]) {
        breakdown[p.provider] = { count: 0, amount: 0, status: 'active' };
      }
      breakdown[p.provider].count++;
      breakdown[p.provider].amount += p.amount;
    });
    return breakdown;
  }, [payments]);

  // Rail breakdown
  const railBreakdown = useMemo(() => {
    const breakdown: Record<string, { count: number; amount: number }> = {};
    payments.forEach(p => {
      if (!breakdown[p.rail]) {
        breakdown[p.rail] = { count: 0, amount: 0 };
      }
      breakdown[p.rail].count++;
      breakdown[p.rail].amount += p.amount;
    });
    return breakdown;
  }, [payments]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getRailIcon = (rail: string) => {
    switch (rail) {
      case 'wire': return Building;
      case 'ach': return Banknote;
      case 'international': return Globe;
      case 'instant': return Zap;
      default: return DollarSign;
    }
  };

  return (
    <div className="space-y-4">
      {/* Mission Control Header */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border border-slate-700/50 p-6">
        {/* Animated background grid */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:20px_20px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,black_70%,transparent_100%)]" />
        
        <div className="relative">
          {/* Status bar */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${isExecuting ? 'bg-green-400 animate-pulse' : 'bg-green-400'}`} />
              <span className="text-sm font-mono text-slate-400 uppercase tracking-wider">
                {isExecuting ? 'DISBURSEMENT IN PROGRESS' : 'DISBURSEMENT COMPLETE'}
              </span>
            </div>
            <div className="flex items-center gap-4">
              {isExecuting && (
                <div className="flex items-center gap-2 text-slate-400">
                  <Activity className="h-4 w-4" />
                  <span className="font-mono text-sm">{formatTime(elapsedTime)}</span>
                </div>
              )}
              <Badge 
                variant="outline" 
                className={`font-mono ${isExecuting ? 'border-blue-500/50 text-blue-400' : 'border-green-500/50 text-green-400'}`}
              >
                {isExecuting ? 'LIVE' : 'DONE'}
              </Badge>
            </div>
          </div>

          {/* Main metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {/* Amount Disbursed */}
            <div className="space-y-1">
              <div className="text-xs font-mono text-slate-500 uppercase tracking-wider">Disbursed</div>
              <div className="text-3xl font-bold text-green-400 font-mono">
                {formatCurrency(completedAmount)}
              </div>
              <div className="text-xs text-slate-500">
                of {formatCurrency(totalAmount)}
              </div>
            </div>

            {/* Payments */}
            <div className="space-y-1">
              <div className="text-xs font-mono text-slate-500 uppercase tracking-wider">Payments</div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-white font-mono">{payments.length}</span>
                {isExecuting && (
                  <span className="text-sm text-slate-400">/ {Math.ceil(payments.length / (progress / 100) || payments.length)}</span>
                )}
              </div>
              <div className="text-xs text-slate-500">
                recipients
              </div>
            </div>

            {/* Success Rate */}
            <div className="space-y-1">
              <div className="text-xs font-mono text-slate-500 uppercase tracking-wider">Success</div>
              <div className="flex items-center gap-2">
                <span className="text-3xl font-bold text-green-400 font-mono">{successCount}</span>
                {failedCount > 0 && (
                  <span className="text-lg text-red-400 font-mono">/ {failedCount} failed</span>
                )}
              </div>
              <div className="text-xs text-slate-500">
                {payments.length > 0 ? `${Math.round((successCount / payments.length) * 100)}% success rate` : 'waiting...'}
              </div>
            </div>

            {/* Progress */}
            <div className="space-y-1">
              <div className="text-xs font-mono text-slate-500 uppercase tracking-wider">Progress</div>
              <div className="text-3xl font-bold text-blue-400 font-mono">{progress}%</div>
              {isExecuting && currentRecipient && (
                <div className="text-xs text-slate-500 truncate max-w-[150px]">
                  Processing: {currentRecipient}
                </div>
              )}
            </div>
          </div>

          {/* Progress bar */}
          {isExecuting && (
            <div className="mt-6">
              <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-blue-500 background-animate"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Provider & Rail Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* By Provider */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-mono text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Building className="h-4 w-4" />
              By Provider
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(providerBreakdown).map(([provider, data]) => (
              <div key={provider} className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0">
                <div className="flex items-center gap-2">
                  <PaymentProviderBadge provider={provider as any} />
                  <span className="text-xs text-slate-400">{data.count} payments</span>
                </div>
                <span className="font-mono text-sm text-green-400">{formatCurrency(data.amount)}</span>
              </div>
            ))}
            {Object.keys(providerBreakdown).length === 0 && (
              <div className="text-center py-4 text-slate-500 text-sm">No payments yet</div>
            )}
          </CardContent>
        </Card>

        {/* By Rail */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-mono text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              By Payment Rail
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(railBreakdown).map(([rail, data]) => {
              const RailIcon = getRailIcon(rail);
              return (
                <div key={rail} className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center">
                      <RailIcon className="h-4 w-4 text-slate-400" />
                    </div>
                    <div>
                      <div className="text-sm font-medium capitalize">{rail}</div>
                      <div className="text-xs text-slate-500">{data.count} payments</div>
                    </div>
                  </div>
                  <span className="font-mono text-sm text-green-400">{formatCurrency(data.amount)}</span>
                </div>
              );
            })}
            {Object.keys(railBreakdown).length === 0 && (
              <div className="text-center py-4 text-slate-500 text-sm">No payments yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Activity Feed */}
      <Card className="bg-slate-900/50 border-slate-800">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-mono text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Payment Activity
            {isExecuting && (
              <span className="ml-auto flex items-center gap-1 text-xs text-green-400">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                Live
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[350px] pr-4">
            <AnimatePresence mode="popLayout">
              {animatedPayments.map((payment, index) => (
                <motion.div
                  key={payment.id}
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ duration: 0.3, delay: index * 0.03 }}
                  className="group relative"
                >
                  {/* Timeline connector */}
                  {index < animatedPayments.length - 1 && (
                    <div className="absolute left-[19px] top-12 bottom-0 w-px bg-slate-800" />
                  )}
                  
                  <div className="flex gap-4 py-3">
                    {/* Status icon */}
                    <div className={`
                      relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0
                      transition-all duration-300
                      ${payment.status === 'failed' 
                        ? 'bg-red-500/20 text-red-400 ring-2 ring-red-500/30' 
                        : payment.status === 'completed' 
                          ? 'bg-green-500/20 text-green-400 ring-2 ring-green-500/30'
                          : 'bg-blue-500/20 text-blue-400 ring-2 ring-blue-500/30 animate-pulse'
                      }
                    `}>
                      {payment.status === 'failed' ? (
                        <XCircle className="h-5 w-5" />
                      ) : payment.status === 'completed' ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <TrendingUp className="h-5 w-5" />
                      )}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div>
                          <div className="font-semibold text-sm text-white">
                            {formatCurrency(payment.amount)}
                          </div>
                          <div className="text-xs text-slate-500 font-mono">
                            {payment.paymentId || 'Processing...'}
                          </div>
                        </div>
                        <PaymentStatusIndicator status={payment.status} size="sm" />
                      </div>
                      
                      <div className="flex items-center gap-2 mt-2">
                        <PaymentProviderBadge 
                          provider={payment.provider} 
                          rail={payment.rail}
                          showRail
                        />
                        {payment.estimatedArrival && payment.status !== 'failed' && (
                          <div className="flex items-center gap-1 text-xs text-slate-500">
                            <Clock className="h-3 w-3" />
                            {formatDistanceToNow(new Date(payment.estimatedArrival), { addSuffix: true })}
                          </div>
                        )}
                      </div>
                      
                      {payment.error && (
                        <div className="mt-2 text-xs text-red-400 bg-red-500/10 rounded px-2 py-1">
                          {payment.error}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            
            {payments.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <DollarSign className="h-12 w-12 mx-auto mb-3 opacity-20" />
                <p className="text-sm">No payments initiated yet</p>
                <p className="text-xs mt-1">Payments will appear here in real-time</p>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
