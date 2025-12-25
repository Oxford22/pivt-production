import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { AlertTriangle, Shield, TrendingUp } from 'lucide-react';

interface BasketCapUtilizationProps {
  basketThreshold: number;
  basketUtilization: number;
  basketType: 'deductible' | 'tipping' | 'first_dollar';
  capAmount: number;
  capUtilization: number;
  totalClaims: number;
  totalApproved: number;
  totalPaid: number;
}

export function BasketCapUtilization({
  basketThreshold,
  basketUtilization,
  basketType,
  capAmount,
  capUtilization,
  totalClaims,
  totalApproved,
  totalPaid,
}: BasketCapUtilizationProps) {
  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(val);

  const getBasketTypeDescription = (type: string) => {
    switch (type) {
      case 'deductible': return 'Claims below threshold are not recoverable';
      case 'tipping': return 'Once threshold is met, all claims are recoverable from $0';
      case 'first_dollar': return 'All claims are recoverable from $0';
      default: return '';
    }
  };

  const basketColor = basketUtilization >= 100 ? 'bg-emerald-500' : 
                      basketUtilization >= 75 ? 'bg-amber-500' : 'bg-blue-500';
  
  const capColor = capUtilization >= 90 ? 'bg-red-500' : 
                   capUtilization >= 75 ? 'bg-amber-500' : 'bg-emerald-500';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Basket Card */}
      <Card className="bg-card/50 backdrop-blur border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Basket Threshold
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold">{formatCurrency(basketThreshold * (basketUtilization / 100))}</span>
            <span className="text-sm text-muted-foreground">of {formatCurrency(basketThreshold)}</span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Utilization</span>
              <span className={basketUtilization >= 100 ? 'text-emerald-400' : ''}>{basketUtilization.toFixed(1)}%</span>
            </div>
            <Progress value={Math.min(basketUtilization, 100)} className={`h-3 ${basketColor}`} />
          </div>

          <div className="p-3 rounded-lg bg-muted/30">
            <p className="text-xs font-medium capitalize mb-1">{basketType.replace('_', ' ')} Basket</p>
            <p className="text-xs text-muted-foreground">{getBasketTypeDescription(basketType)}</p>
          </div>

          {basketUtilization >= 100 && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <Shield className="h-4 w-4 text-emerald-400" />
              <span className="text-xs text-emerald-400">Basket threshold met - claims recoverable</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cap Card */}
      <Card className="bg-card/50 backdrop-blur border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            Indemnity Cap
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold">{formatCurrency(totalPaid)}</span>
            <span className="text-sm text-muted-foreground">of {formatCurrency(capAmount)}</span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Cap Usage</span>
              <span className={capUtilization >= 90 ? 'text-red-400' : ''}>{capUtilization.toFixed(1)}%</span>
            </div>
            <Progress value={Math.min(capUtilization, 100)} className={`h-3 ${capColor}`} />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded-lg bg-muted/30">
              <p className="text-lg font-semibold">{totalClaims}</p>
              <p className="text-xs text-muted-foreground">Total Claims</p>
            </div>
            <div className="p-2 rounded-lg bg-muted/30">
              <p className="text-lg font-semibold text-emerald-400">{totalApproved}</p>
              <p className="text-xs text-muted-foreground">Approved</p>
            </div>
            <div className="p-2 rounded-lg bg-muted/30">
              <p className="text-lg font-semibold text-purple-400">{formatCurrency(capAmount - totalPaid)}</p>
              <p className="text-xs text-muted-foreground">Remaining</p>
            </div>
          </div>

          {capUtilization >= 90 && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20">
              <AlertTriangle className="h-4 w-4 text-red-400" />
              <span className="text-xs text-red-400">Approaching indemnity cap limit</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
