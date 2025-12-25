// /src/pages/credit/analytics/CreditAnalytics.tsx
// Comprehensive analytics dashboard for Private Credit module

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Download, RefreshCw, TrendingUp, TrendingDown,
  AlertTriangle, CheckCircle, Clock, DollarSign, Percent,
  Building2, Calendar, FileText, Filter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Area, AreaChart, ComposedChart
} from 'recharts';
import {
  getPortfolioMetrics,
  getCovenantMetrics,
  getMaturitySchedule,
  getFacilityPerformance,
  getCovenantTrends,
  type PortfolioMetrics,
  type CovenantMetrics,
  type MaturitySchedule,
  type FacilityPerformance,
} from '@/lib/analytics/creditAnalytics';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const formatCurrency = (value: number) => {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
};

const formatPercent = (value: number) => `${value.toFixed(1)}%`;

export default function CreditAnalytics() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [portfolioMetrics, setPortfolioMetrics] = useState<PortfolioMetrics | null>(null);
  const [covenantMetrics, setCovenantMetrics] = useState<CovenantMetrics | null>(null);
  const [maturitySchedule, setMaturitySchedule] = useState<MaturitySchedule[]>([]);
  const [facilityPerformance, setFacilityPerformance] = useState<FacilityPerformance[]>([]);
  const [timeRange, setTimeRange] = useState('12m');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [portfolio, covenants, maturities, facilities] = await Promise.all([
        getPortfolioMetrics(),
        getCovenantMetrics(),
        getMaturitySchedule(),
        getFacilityPerformance(),
      ]);
      setPortfolioMetrics(portfolio);
      setCovenantMetrics(covenants);
      setMaturitySchedule(maturities);
      setFacilityPerformance(facilities);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Prepare chart data
  const concentrationData = portfolioMetrics
    ? Object.entries(portfolioMetrics.concentrationByType).map(([name, value]) => ({
        name: name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        value,
      }))
    : [];

  const industryData = portfolioMetrics
    ? Object.entries(portfolioMetrics.concentrationByIndustry)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([name, value]) => ({ name, value }))
    : [];

  const utilizationData = facilityPerformance.map(f => ({
    name: f.borrowerName.length > 15 ? f.borrowerName.substring(0, 15) + '...' : f.borrowerName,
    utilization: f.utilization,
    commitment: f.commitment,
    funded: f.funded,
  }));

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate('/credit/dashboard')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">Credit Analytics</h1>
                <p className="text-sm text-muted-foreground">Portfolio performance and covenant monitoring</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3m">Last 3 months</SelectItem>
                  <SelectItem value="6m">Last 6 months</SelectItem>
                  <SelectItem value="12m">Last 12 months</SelectItem>
                  <SelectItem value="ytd">Year to date</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={loadData}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button>
                <Download className="h-4 w-4 mr-2" />
                Export Report
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Total Commitments</p>
                  <p className="text-2xl font-bold">
                    {portfolioMetrics ? formatCurrency(portfolioMetrics.totalCommitments) : '-'}
                  </p>
                </div>
                <DollarSign className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Total Funded</p>
                  <p className="text-2xl font-bold">
                    {portfolioMetrics ? formatCurrency(portfolioMetrics.totalFunded) : '-'}
                  </p>
                </div>
                <Building2 className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Utilization</p>
                  <p className="text-2xl font-bold">
                    {portfolioMetrics ? formatPercent(portfolioMetrics.utilizationRate) : '-'}
                  </p>
                </div>
                <Percent className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Avg Spread</p>
                  <p className="text-2xl font-bold">
                    {portfolioMetrics ? `${portfolioMetrics.averageSpread.toFixed(0)} bps` : '-'}
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Covenant Pass Rate</p>
                  <p className="text-2xl font-bold text-green-600">
                    {covenantMetrics ? formatPercent(covenantMetrics.passRate) : '-'}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-500/50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">WAM (Years)</p>
                  <p className="text-2xl font-bold">
                    {portfolioMetrics ? portfolioMetrics.weightedAverageMaturity.toFixed(1) : '-'}
                  </p>
                </div>
                <Calendar className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Covenant Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-green-500/50 bg-green-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-10 w-10 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{covenantMetrics?.passRate.toFixed(0) || 0}%</p>
                  <p className="text-sm text-muted-foreground">Passing Covenants</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-yellow-500/50 bg-yellow-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-10 w-10 text-yellow-500" />
                <div>
                  <p className="text-2xl font-bold">{covenantMetrics?.watchlistCount || 0}</p>
                  <p className="text-sm text-muted-foreground">On Watchlist</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-red-500/50 bg-red-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <TrendingDown className="h-10 w-10 text-red-500" />
                <div>
                  <p className="text-2xl font-bold">{covenantMetrics?.failedCount || 0}</p>
                  <p className="text-sm text-muted-foreground">Breaches</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-500/50 bg-blue-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <Clock className="h-10 w-10 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{covenantMetrics?.upcomingTests || 0}</p>
                  <p className="text-sm text-muted-foreground">Tests Next 30 Days</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <Tabs defaultValue="portfolio" className="space-y-4">
          <TabsList>
            <TabsTrigger value="portfolio">Portfolio Analysis</TabsTrigger>
            <TabsTrigger value="covenants">Covenant Trends</TabsTrigger>
            <TabsTrigger value="maturities">Maturity Schedule</TabsTrigger>
            <TabsTrigger value="performance">Facility Performance</TabsTrigger>
          </TabsList>

          <TabsContent value="portfolio" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Concentration by Type */}
              <Card>
                <CardHeader>
                  <CardTitle>Concentration by Facility Type</CardTitle>
                  <CardDescription>Portfolio allocation across facility types</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={concentrationData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={2}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {concentrationData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Concentration by Industry */}
              <Card>
                <CardHeader>
                  <CardTitle>Concentration by Industry</CardTitle>
                  <CardDescription>Top industries by funded amount</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={industryData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tickFormatter={formatCurrency} />
                        <YAxis type="category" dataKey="name" width={100} />
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                        <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Utilization by Facility */}
            <Card>
              <CardHeader>
                <CardTitle>Utilization by Facility</CardTitle>
                <CardDescription>Current utilization rates across the portfolio</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={utilizationData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
                      <YAxis yAxisId="left" tickFormatter={formatCurrency} />
                      <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                      <Tooltip 
                        formatter={(value: number, name: string) => 
                          name === 'utilization' ? `${value.toFixed(1)}%` : formatCurrency(value)
                        } 
                      />
                      <Legend />
                      <Bar yAxisId="left" dataKey="commitment" fill="#e5e7eb" name="Commitment" />
                      <Bar yAxisId="left" dataKey="funded" fill="#3b82f6" name="Funded" />
                      <Line yAxisId="right" type="monotone" dataKey="utilization" stroke="#ef4444" name="Utilization %" strokeWidth={2} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="covenants" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Covenant Performance Over Time</CardTitle>
                <CardDescription>Historical covenant test results and trends</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Select a facility to view covenant trends</p>
                    <p className="text-sm">Use the facility performance table below</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="maturities" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Maturity Schedule</CardTitle>
                <CardDescription>Upcoming maturities by quarter</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={maturitySchedule}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="quarter" />
                      <YAxis tickFormatter={formatCurrency} />
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        labelFormatter={(label) => `${label}`}
                      />
                      <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                        {maturitySchedule.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.year <= new Date().getFullYear() ? '#ef4444' : '#3b82f6'} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Facility Performance Summary</CardTitle>
                <CardDescription>Key metrics for each facility in the portfolio</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3 font-medium">Borrower</th>
                        <th className="text-right p-3 font-medium">Commitment</th>
                        <th className="text-right p-3 font-medium">Funded</th>
                        <th className="text-right p-3 font-medium">Utilization</th>
                        <th className="text-right p-3 font-medium">Spread</th>
                        <th className="text-center p-3 font-medium">Covenant Status</th>
                        <th className="text-center p-3 font-medium">Last Test</th>
                      </tr>
                    </thead>
                    <tbody>
                      {facilityPerformance.map((f) => (
                        <tr key={f.facilityId} className="border-b hover:bg-muted/50">
                          <td className="p-3 font-medium">{f.borrowerName}</td>
                          <td className="p-3 text-right">{formatCurrency(f.commitment)}</td>
                          <td className="p-3 text-right">{formatCurrency(f.funded)}</td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Progress value={f.utilization} className="w-16 h-2" />
                              <span>{f.utilization.toFixed(0)}%</span>
                            </div>
                          </td>
                          <td className="p-3 text-right">{f.spread} bps</td>
                          <td className="p-3 text-center">
                            <Badge variant={
                              f.covenantStatus === 'compliant' ? 'default' :
                              f.covenantStatus === 'watch' ? 'secondary' : 'destructive'
                            }>
                              {f.covenantStatus}
                            </Badge>
                          </td>
                          <td className="p-3 text-center text-muted-foreground">{f.lastTestDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
