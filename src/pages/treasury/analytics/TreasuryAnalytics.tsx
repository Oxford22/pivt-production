// /src/pages/treasury/analytics/TreasuryAnalytics.tsx
// Comprehensive analytics dashboard for Treasury module

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Download, RefreshCw, TrendingUp, TrendingDown,
  Users, DollarSign, Wallet, Building2, Calendar, CheckCircle,
  Clock, AlertTriangle, PieChart as PieChartIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Area, AreaChart, ComposedChart
} from 'recharts';
import {
  getFundMetrics,
  getLPMetrics,
  getCashFlowMetrics,
  getFundPerformance,
  getLPSummary,
  getCashFlowForecast,
  getVintagePerformance,
  type FundMetrics,
  type LPMetrics,
  type CashFlowMetrics,
  type FundPerformance,
  type LPSummary,
  type CashFlowForecast,
  type VintagePerformance,
} from '@/lib/analytics/treasuryAnalytics';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

const formatCurrency = (value: number) => {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
};

const formatMultiple = (value: number) => `${value.toFixed(2)}x`;
const formatPercent = (value: number) => `${value.toFixed(1)}%`;

export default function TreasuryAnalytics() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [fundMetrics, setFundMetrics] = useState<FundMetrics | null>(null);
  const [lpMetrics, setLPMetrics] = useState<LPMetrics | null>(null);
  const [cashFlowMetrics, setCashFlowMetrics] = useState<CashFlowMetrics | null>(null);
  const [fundPerformance, setFundPerformance] = useState<FundPerformance[]>([]);
  const [lpSummary, setLPSummary] = useState<LPSummary[]>([]);
  const [cashForecast, setCashForecast] = useState<CashFlowForecast[]>([]);
  const [vintagePerf, setVintagePerf] = useState<VintagePerformance[]>([]);
  const [selectedFund, setSelectedFund] = useState<string>('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [funds, lps, cash, fundPerf, lpSum, forecast, vintage] = await Promise.all([
        getFundMetrics(),
        getLPMetrics(),
        getCashFlowMetrics(),
        getFundPerformance(),
        getLPSummary(),
        getCashFlowForecast(12),
        getVintagePerformance(),
      ]);
      setFundMetrics(funds);
      setLPMetrics(lps);
      setCashFlowMetrics(cash);
      setFundPerformance(fundPerf);
      setLPSummary(lpSum);
      setCashForecast(forecast);
      setVintagePerf(vintage);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Prepare chart data
  const lpTypeData = lpMetrics
    ? Object.entries(lpMetrics.lpsByType).map(([name, value]) => ({
        name: name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        value,
      }))
    : [];

  const vintageChartData = vintagePerf.map(v => ({
    vintage: v.vintage.toString(),
    tvpi: v.tvpi,
    dpi: v.dpi,
    called: v.calledPercent,
    commitments: v.totalCommitments,
  }));

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate('/treasury/lp-portal')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">Treasury Analytics</h1>
                <p className="text-sm text-muted-foreground">Fund performance, LP metrics, and cash management</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select value={selectedFund} onValueChange={setSelectedFund}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Funds" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Funds</SelectItem>
                  {fundPerformance.map(f => (
                    <SelectItem key={f.fundId} value={f.fundId}>{f.fundName}</SelectItem>
                  ))}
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
                  <p className="text-xs text-muted-foreground">Total AUM</p>
                  <p className="text-2xl font-bold">
                    {fundMetrics ? formatCurrency(fundMetrics.totalAUM) : '-'}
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
                  <p className="text-xs text-muted-foreground">Total Commitments</p>
                  <p className="text-2xl font-bold">
                    {fundMetrics ? formatCurrency(fundMetrics.totalCommitments) : '-'}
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
                  <p className="text-xs text-muted-foreground">TVPI</p>
                  <p className="text-2xl font-bold text-green-600">
                    {fundMetrics ? formatMultiple(fundMetrics.tvpi) : '-'}
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500/50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">DPI</p>
                  <p className="text-2xl font-bold">
                    {fundMetrics ? formatMultiple(fundMetrics.dpi) : '-'}
                  </p>
                </div>
                <Wallet className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Active Funds</p>
                  <p className="text-2xl font-bold">
                    {fundMetrics ? fundMetrics.activeFunds : '-'}
                  </p>
                </div>
                <PieChartIcon className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Total LPs</p>
                  <p className="text-2xl font-bold">
                    {lpMetrics ? lpMetrics.totalLPs : '-'}
                  </p>
                </div>
                <Users className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cash Position Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-green-500/50 bg-green-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <Wallet className="h-10 w-10 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{cashFlowMetrics ? formatCurrency(cashFlowMetrics.currentCash) : '-'}</p>
                  <p className="text-sm text-muted-foreground">Current Cash</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-500/50 bg-blue-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <TrendingUp className="h-10 w-10 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{cashFlowMetrics ? formatCurrency(cashFlowMetrics.pendingInflows) : '-'}</p>
                  <p className="text-sm text-muted-foreground">Pending Inflows</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-orange-500/50 bg-orange-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <TrendingDown className="h-10 w-10 text-orange-500" />
                <div>
                  <p className="text-2xl font-bold">{cashFlowMetrics ? formatCurrency(cashFlowMetrics.pendingOutflows) : '-'}</p>
                  <p className="text-sm text-muted-foreground">Pending Outflows</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-purple-500/50 bg-purple-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <DollarSign className="h-10 w-10 text-purple-500" />
                <div>
                  <p className="text-2xl font-bold">{cashFlowMetrics ? formatCurrency(cashFlowMetrics.netCashPosition) : '-'}</p>
                  <p className="text-sm text-muted-foreground">Net Position</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <Tabs defaultValue="funds" className="space-y-4">
          <TabsList>
            <TabsTrigger value="funds">Fund Performance</TabsTrigger>
            <TabsTrigger value="vintage">Vintage Analysis</TabsTrigger>
            <TabsTrigger value="cashflow">Cash Flow Forecast</TabsTrigger>
            <TabsTrigger value="lps">LP Analysis</TabsTrigger>
          </TabsList>

          <TabsContent value="funds" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Fund Performance Summary</CardTitle>
                <CardDescription>Key metrics for each fund in the portfolio</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3 font-medium">Fund</th>
                        <th className="text-center p-3 font-medium">Vintage</th>
                        <th className="text-right p-3 font-medium">Commitments</th>
                        <th className="text-right p-3 font-medium">Called</th>
                        <th className="text-right p-3 font-medium">Distributed</th>
                        <th className="text-right p-3 font-medium">NAV</th>
                        <th className="text-center p-3 font-medium">DPI</th>
                        <th className="text-center p-3 font-medium">TVPI</th>
                        <th className="text-center p-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fundPerformance.map((f) => (
                        <tr key={f.fundId} className="border-b hover:bg-muted/50">
                          <td className="p-3 font-medium">{f.fundName}</td>
                          <td className="p-3 text-center">{f.vintage}</td>
                          <td className="p-3 text-right">{formatCurrency(f.totalCommitments)}</td>
                          <td className="p-3 text-right">{formatCurrency(f.calledCapital)}</td>
                          <td className="p-3 text-right">{formatCurrency(f.distributions)}</td>
                          <td className="p-3 text-right">{formatCurrency(f.nav)}</td>
                          <td className="p-3 text-center font-medium">{formatMultiple(f.dpi)}</td>
                          <td className="p-3 text-center font-medium text-green-600">{formatMultiple(f.tvpi)}</td>
                          <td className="p-3 text-center">
                            <Badge variant={
                              f.status === 'active' || f.status === 'investing' ? 'default' :
                              f.status === 'harvesting' ? 'secondary' : 'outline'
                            }>
                              {f.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Fund Comparison Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Fund Comparison</CardTitle>
                <CardDescription>TVPI and DPI across funds</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={fundPerformance}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="fundName" angle={-45} textAnchor="end" height={80} />
                      <YAxis domain={[0, 'auto']} />
                      <Tooltip formatter={(value: number) => formatMultiple(value)} />
                      <Legend />
                      <Bar dataKey="dpi" fill="#3b82f6" name="DPI" />
                      <Bar dataKey="tvpi" fill="#10b981" name="TVPI" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="vintage" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Performance by Vintage</CardTitle>
                  <CardDescription>TVPI and DPI by vintage year</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={vintageChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="vintage" />
                        <YAxis yAxisId="left" domain={[0, 'auto']} />
                        <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                        <Tooltip />
                        <Legend />
                        <Bar yAxisId="left" dataKey="tvpi" fill="#10b981" name="TVPI" />
                        <Bar yAxisId="left" dataKey="dpi" fill="#3b82f6" name="DPI" />
                        <Line yAxisId="right" type="monotone" dataKey="called" stroke="#f59e0b" name="Called %" strokeWidth={2} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Commitments by Vintage</CardTitle>
                  <CardDescription>Total commitments by vintage year</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={vintageChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="vintage" />
                        <YAxis tickFormatter={formatCurrency} />
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                        <Bar dataKey="commitments" fill="#8b5cf6" name="Commitments" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="cashflow" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>12-Month Cash Flow Forecast</CardTitle>
                <CardDescription>Projected capital calls, distributions, and cash position</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={cashForecast}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis yAxisId="left" tickFormatter={formatCurrency} />
                      <YAxis yAxisId="right" orientation="right" tickFormatter={formatCurrency} />
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Legend />
                      <Bar yAxisId="left" dataKey="capitalCalls" fill="#10b981" name="Capital Calls (Inflow)" />
                      <Bar yAxisId="left" dataKey="distributions" fill="#ef4444" name="Distributions (Outflow)" />
                      <Line yAxisId="right" type="monotone" dataKey="cumulativeCash" stroke="#3b82f6" name="Cumulative Cash" strokeWidth={2} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="lps" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* LP Type Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>LP Distribution by Type</CardTitle>
                  <CardDescription>Number of LPs by investor type</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={lpTypeData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={2}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {lpTypeData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* LP Verification Status */}
              <Card>
                <CardHeader>
                  <CardTitle>LP Verification Status</CardTitle>
                  <CardDescription>KYC and bank verification progress</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Verified LPs</span>
                      <span className="font-medium">
                        {lpMetrics ? `${lpMetrics.verifiedLPs} / ${lpMetrics.totalLPs}` : '-'}
                      </span>
                    </div>
                    <Progress 
                      value={lpMetrics ? (lpMetrics.verifiedLPs / lpMetrics.totalLPs) * 100 : 0} 
                      className="h-3"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-green-500/10 rounded-lg">
                      <CheckCircle className="h-6 w-6 text-green-500 mb-2" />
                      <p className="text-2xl font-bold">{lpMetrics?.verifiedLPs || 0}</p>
                      <p className="text-sm text-muted-foreground">Verified</p>
                    </div>
                    <div className="p-4 bg-yellow-500/10 rounded-lg">
                      <Clock className="h-6 w-6 text-yellow-500 mb-2" />
                      <p className="text-2xl font-bold">{lpMetrics?.pendingVerification || 0}</p>
                      <p className="text-sm text-muted-foreground">Pending</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* LP Summary Table */}
            <Card>
              <CardHeader>
                <CardTitle>LP Summary</CardTitle>
                <CardDescription>Overview of all limited partners</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3 font-medium">LP Name</th>
                        <th className="text-center p-3 font-medium">Type</th>
                        <th className="text-right p-3 font-medium">Commitments</th>
                        <th className="text-right p-3 font-medium">Contributed</th>
                        <th className="text-right p-3 font-medium">Distributed</th>
                        <th className="text-center p-3 font-medium">Funds</th>
                        <th className="text-center p-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lpSummary.map((lp) => (
                        <tr key={lp.lpId} className="border-b hover:bg-muted/50">
                          <td className="p-3 font-medium">{lp.lpName}</td>
                          <td className="p-3 text-center">
                            <Badge variant="outline">{lp.lpType}</Badge>
                          </td>
                          <td className="p-3 text-right">{formatCurrency(lp.totalCommitments)}</td>
                          <td className="p-3 text-right">{formatCurrency(lp.totalContributed)}</td>
                          <td className="p-3 text-right">{formatCurrency(lp.totalDistributed)}</td>
                          <td className="p-3 text-center">{lp.fundsCount}</td>
                          <td className="p-3 text-center">
                            <Badge variant={lp.verificationStatus === 'verified' ? 'default' : 'secondary'}>
                              {lp.verificationStatus}
                            </Badge>
                          </td>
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
