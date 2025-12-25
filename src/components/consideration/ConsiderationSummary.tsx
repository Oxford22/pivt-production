import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { DollarSign, FileText, Building2, TrendingUp, Lock } from 'lucide-react';
import type { DealConsiderationSummary } from '@/lib/palantir/consideration-types';

interface ConsiderationSummaryProps {
  summary: DealConsiderationSummary;
}

export function ConsiderationSummary({ summary }: ConsiderationSummaryProps) {
  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(val);

  const segments = [
    { label: 'Cash at Close', value: summary.cashAtClose, pct: summary.cashPercentage, color: 'bg-emerald-500', icon: DollarSign },
    { label: 'Seller Notes', value: summary.sellerNotesTotal, pct: summary.notesPercentage, color: 'bg-blue-500', icon: FileText },
    { label: 'Rollover Equity', value: summary.rolloverEquityTotal, pct: summary.equityPercentage, color: 'bg-purple-500', icon: Building2 },
    { label: 'Earnouts', value: summary.earnoutTotal, pct: summary.earnoutPercentage, color: 'bg-amber-500', icon: TrendingUp },
  ].filter(s => s.value > 0);

  return (
    <Card className="bg-card/50 backdrop-blur border-border/50">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" />
          Total Deal Consideration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="text-center">
          <p className="text-4xl font-bold">{formatCurrency(summary.totalConsideration)}</p>
        </div>

        {/* Stacked bar visualization */}
        <div className="h-4 rounded-full overflow-hidden flex">
          {segments.map((seg, i) => (
            <div
              key={i}
              className={`${seg.color} transition-all`}
              style={{ width: `${seg.pct}%` }}
              title={`${seg.label}: ${formatCurrency(seg.value)}`}
            />
          ))}
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 gap-4">
          {segments.map((seg, i) => {
            const Icon = seg.icon;
            return (
              <div key={i} className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${seg.color}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <Icon className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{seg.label}</span>
                  </div>
                  <p className="text-sm font-semibold">{formatCurrency(seg.value)}</p>
                  <p className="text-xs text-muted-foreground">{seg.pct.toFixed(1)}%</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Escrow breakdown */}
        {summary.escrowHoldback > 0 && (
          <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <div className="flex items-center gap-2 mb-2">
              <Lock className="h-4 w-4 text-amber-400" />
              <span className="text-sm font-medium text-amber-400">Escrow Holdback</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Held in Escrow</p>
                <p className="font-semibold">{formatCurrency(summary.escrowHoldback)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Net Cash to Seller</p>
                <p className="font-semibold text-emerald-400">{formatCurrency(summary.netCash)}</p>
              </div>
            </div>
          </div>
        )}

        {/* Upcoming payments */}
        {summary.upcomingPayments.length > 0 && (
          <div className="pt-4 border-t border-border/50">
            <p className="text-sm font-medium mb-3">Upcoming Payments</p>
            <div className="space-y-2">
              {summary.upcomingPayments.slice(0, 3).map(payment => (
                <div key={payment.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-muted-foreground">{payment.description}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatCurrency(payment.amount)}</p>
                    <p className="text-xs text-muted-foreground">{new Date(payment.scheduledDate).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
