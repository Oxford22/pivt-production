import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart3, TrendingUp, Users, DollarSign, RefreshCw, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { usePalantirIntelligence } from '@/hooks/usePalantirIntelligence';

export function PortfolioIntelligence() {
  const { 
    portfolioAnalytics, 
    crossDealAnalysis, 
    isLoading, 
    fetchPortfolioAnalytics, 
    runCrossDealAnalysis 
  } = usePalantirIntelligence();

  useEffect(() => {
    fetchPortfolioAnalytics();
  }, [fetchPortfolioAnalytics]);

  const formatCurrency = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Portfolio Intelligence</h2>
          <p className="text-muted-foreground">Cross-deal analytics powered by Palantir AIP</p>
        </div>
        <Button onClick={() => fetchPortfolioAnalytics()} disabled={isLoading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {portfolioAnalytics && (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total AUM</p>
                    <p className="text-2xl font-bold">{formatCurrency(portfolioAnalytics.totalAUM)}</p>
                  </div>
                  <DollarSign className="h-8 w-8 text-primary opacity-50" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Active Deals</p>
                    <p className="text-2xl font-bold">{portfolioAnalytics.activeDeals}</p>
                    <p className="text-xs text-muted-foreground">of {portfolioAnalytics.totalDeals} total</p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-primary opacity-50" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Disbursed</p>
                    <p className="text-2xl font-bold">{formatCurrency(portfolioAnalytics.totalDisbursed)}</p>
                    <p className="text-xs text-green-500">{portfolioAnalytics.disbursementRate}% rate</p>
                  </div>
                  <ArrowUpRight className="h-8 w-8 text-green-500 opacity-50" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Pending</p>
                    <p className="text-2xl font-bold">{formatCurrency(portfolioAnalytics.pendingDisbursements)}</p>
                  </div>
                  <ArrowDownRight className="h-8 w-8 text-yellow-500 opacity-50" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Last 30 Days Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Last 30 Days
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-6">
                <div className="text-center">
                  <p className="text-3xl font-bold">{portfolioAnalytics.last30Days.newDeals}</p>
                  <p className="text-sm text-muted-foreground">New Deals</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold">{portfolioAnalytics.last30Days.payments}</p>
                  <p className="text-sm text-muted-foreground">Payments Made</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold">{formatCurrency(portfolioAnalytics.last30Days.volume)}</p>
                  <p className="text-sm text-muted-foreground">Volume</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Deal Status Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Deals by Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <Badge variant="outline" className="px-4 py-2">
                  Setup: {portfolioAnalytics.dealsByStatus.setup}
                </Badge>
                <Badge variant="outline" className="px-4 py-2 bg-blue-500/10 text-blue-500 border-blue-500/20">
                  Active: {portfolioAnalytics.dealsByStatus.active}
                </Badge>
                <Badge variant="outline" className="px-4 py-2 bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
                  Closing: {portfolioAnalytics.dealsByStatus.closing}
                </Badge>
                <Badge variant="outline" className="px-4 py-2 bg-green-500/10 text-green-500 border-green-500/20">
                  Closed: {portfolioAnalytics.dealsByStatus.closed}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Cross-Deal Analysis */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Cross-Deal Recipient Analysis
          </CardTitle>
          <Button variant="outline" size="sm" onClick={() => runCrossDealAnalysis()} disabled={isLoading}>
            Run Analysis
          </Button>
        </CardHeader>
        <CardContent>
          {crossDealAnalysis ? (
            <div className="space-y-4">
              <div className="flex gap-4 text-sm">
                <Badge variant="secondary">
                  {crossDealAnalysis.totalCrossDeal} recipients across multiple deals
                </Badge>
                <Badge variant="secondary">
                  {formatCurrency(crossDealAnalysis.aggregateValue)} aggregate value
                </Badge>
              </div>
              
              {crossDealAnalysis.crossDealRecipients.length > 0 && (
                <div className="space-y-2">
                  {crossDealAnalysis.crossDealRecipients.slice(0, 5).map((r, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <p className="font-medium">{r.identifier}</p>
                        <p className="text-sm text-muted-foreground">{r.dealCount} deals</p>
                      </div>
                      <p className="font-bold">{formatCurrency(r.totalValue)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-4">
              Click "Run Analysis" to identify recipients appearing across multiple deals
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
