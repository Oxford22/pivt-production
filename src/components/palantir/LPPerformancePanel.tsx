import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { usePalantirDeepIntegration } from '@/hooks/usePalantirDeepIntegration';
import { TrendingUp, RefreshCw, DollarSign, BarChart3, Award } from 'lucide-react';

export function LPPerformancePanel() {
  const {
    isLoading,
    portfolioPerformance,
    calculatePortfolioPerformance,
    getPerformanceByVintage
  } = usePalantirDeepIntegration();

  useEffect(() => {
    calculatePortfolioPerformance();
  }, [calculatePortfolioPerformance]);

  const formatCurrency = (value: number) => {
    if (value >= 1000000000) {
      return `$${(value / 1000000000).toFixed(1)}B`;
    }
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    return `$${(value / 1000).toFixed(0)}K`;
  };

  const getQuartileBadge = (quartile: number) => {
    switch (quartile) {
      case 1:
        return <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">Q1</Badge>;
      case 2:
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">Q2</Badge>;
      case 3:
        return <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">Q3</Badge>;
      case 4:
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20">Q4</Badge>;
      default:
        return null;
    }
  };

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            LP Performance
          </CardTitle>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => calculatePortfolioPerformance()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {portfolioPerformance ? (
          <>
            {/* Portfolio Summary */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                  <BarChart3 className="h-3 w-3" />
                  MOIC
                </div>
                <p className="text-xl font-semibold text-primary">
                  {portfolioPerformance.portfolio.moic.toFixed(2)}x
                </p>
              </div>
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                  <DollarSign className="h-3 w-3" />
                  DPI
                </div>
                <p className="text-xl font-semibold text-primary">
                  {portfolioPerformance.portfolio.dpi.toFixed(2)}x
                </p>
              </div>
            </div>

            {/* Capital Stats */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total Invested</span>
                <span className="font-medium">{formatCurrency(portfolioPerformance.portfolio.totalInvested)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Realized</span>
                <span className="font-medium text-emerald-600">{formatCurrency(portfolioPerformance.portfolio.totalRealized)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Unrealized</span>
                <span className="font-medium">{formatCurrency(portfolioPerformance.portfolio.totalUnrealized)}</span>
              </div>
              <div className="flex items-center justify-between text-sm pt-2 border-t border-border/50">
                <span className="text-muted-foreground">Total Value</span>
                <span className="font-semibold">
                  {formatCurrency(portfolioPerformance.portfolio.totalRealized + portfolioPerformance.portfolio.totalUnrealized)}
                </span>
              </div>
            </div>

            {/* Top Performers */}
            {portfolioPerformance.deals?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                  <Award className="h-3 w-3" />
                  Top Performing Deals
                </p>
                <div className="space-y-1">
                  {portfolioPerformance.deals.slice(0, 5).map((deal: any) => (
                    <div key={deal.dealId} className="flex items-center justify-between p-2 rounded-lg bg-background/50 border border-border/50 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="truncate max-w-[120px]">{deal.dealName}</span>
                        {deal.quartile && getQuartileBadge(deal.quartile)}
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-muted-foreground">{deal.moic?.toFixed(2)}x</span>
                        <span className={deal.irr >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                          {deal.irr?.toFixed(1)}% IRR
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-center text-xs text-muted-foreground">
              {portfolioPerformance.portfolio.totalDeals} deals analyzed
            </div>
          </>
        ) : (
          <div className="text-center py-8 text-sm text-muted-foreground">
            {isLoading ? 'Calculating portfolio performance...' : 'No performance data available'}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
