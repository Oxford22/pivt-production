import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Download, TrendingUp, Calendar, DollarSign, AlertTriangle, RefreshCw } from 'lucide-react';
import { usePalantirIntelligence } from '@/hooks/usePalantirIntelligence';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface LPReportGeneratorProps {
  dealId: string;
}

export function LPReportGenerator({ dealId }: LPReportGeneratorProps) {
  const { lpReport, cashFlowForecast, isLoading, generateLPReport, generateCashFlowForecast } = usePalantirIntelligence(dealId);
  const [activeTab, setActiveTab] = useState('report');

  const formatCurrency = (value: number) => {
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleDownloadReport = () => {
    if (!lpReport) return;
    
    const content = `
LP QUARTERLY REPORT
Generated: ${lpReport.reportDate}

DEAL: ${lpReport.deal.name}
Target: ${lpReport.deal.target}
Buyer: ${lpReport.deal.buyer}
Closing Date: ${lpReport.deal.closingDate}

EXECUTIVE SUMMARY
${lpReport.executiveSummary}

FINANCIALS
Total Consideration: $${lpReport.financials.totalConsideration.toLocaleString()}
Escrow Held: $${lpReport.financials.escrowHeld.toLocaleString()}
Disbursed: $${lpReport.financials.disbursed.toLocaleString()}
Remaining: $${lpReport.financials.remaining.toLocaleString()}
Outstanding Seller Notes: $${lpReport.financials.sellerNotes.toLocaleString()}
Pending Earnouts: ${lpReport.financials.earnoutsPending}

RECIPIENTS
Total: ${lpReport.recipients.total}
Paid: ${lpReport.recipients.paid}
Pending: ${lpReport.recipients.pending}

RISK FACTORS
Open Discrepancies: ${lpReport.risks.openDiscrepancies}
Active Claims: ${lpReport.risks.activeClaims}
    `;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LP_Report_${lpReport.deal.name.replace(/\s+/g, '_')}_${lpReport.reportDate}.txt`;
    a.click();
  };

  return (
    <Card className="border-border/40">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            LP Reporting & Cash Flow
          </CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => generateCashFlowForecast()} disabled={isLoading}>
              <TrendingUp className="h-4 w-4 mr-2" />
              Forecast
            </Button>
            <Button size="sm" onClick={() => generateLPReport()} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Generate Report
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="report">LP Report</TabsTrigger>
            <TabsTrigger value="cashflow">Cash Flow Forecast</TabsTrigger>
          </TabsList>

          <TabsContent value="report">
            {lpReport ? (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold">{lpReport.deal.name}</h3>
                    <p className="text-sm text-muted-foreground">Report Date: {lpReport.reportDate}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleDownloadReport}>
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>

                {/* Executive Summary */}
                <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                  <h4 className="font-medium mb-2">Executive Summary</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{lpReport.executiveSummary}</p>
                </div>

                {/* Financials Grid */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <DollarSign className="h-4 w-4 text-primary" />
                      <span className="text-sm text-muted-foreground">Total Consideration</span>
                    </div>
                    <p className="text-xl font-bold">{formatCurrency(lpReport.financials.totalConsideration)}</p>
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="h-4 w-4 text-green-500" />
                      <span className="text-sm text-muted-foreground">Disbursed</span>
                    </div>
                    <p className="text-xl font-bold text-green-500">{formatCurrency(lpReport.financials.disbursed)}</p>
                    <p className="text-xs text-muted-foreground">
                      {((lpReport.financials.disbursed / lpReport.financials.totalConsideration) * 100).toFixed(1)}% complete
                    </p>
                  </div>
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm text-muted-foreground">Remaining</span>
                    </div>
                    <p className="text-xl font-bold text-yellow-500">{formatCurrency(lpReport.financials.remaining)}</p>
                  </div>
                </div>

                {/* Recipients & Risks */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-3">Recipients</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Total</span>
                        <span className="font-medium">{lpReport.recipients.total}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Paid</span>
                        <Badge variant="outline" className="bg-green-500/10 text-green-500">{lpReport.recipients.paid}</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Pending</span>
                        <Badge variant="outline">{lpReport.recipients.pending}</Badge>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                      Risk Factors
                    </h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Open Discrepancies</span>
                        <Badge variant={lpReport.risks.openDiscrepancies > 0 ? 'destructive' : 'outline'}>
                          {lpReport.risks.openDiscrepancies}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Active Claims</span>
                        <Badge variant={lpReport.risks.activeClaims > 0 ? 'destructive' : 'outline'}>
                          {lpReport.risks.activeClaims}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Click "Generate Report" to create an LP quarterly report</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="cashflow">
            {cashFlowForecast ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold">12-Month Cash Flow Projection</h3>
                    <p className="text-sm text-muted-foreground">
                      Total Projected Outflow: {formatCurrency(cashFlowForecast.totalProjected)}
                    </p>
                  </div>
                </div>

                {/* Cash Flow Chart */}
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cashFlowForecast.forecast}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 10 }} />
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        labelFormatter={(label) => `Month: ${label}`}
                      />
                      <Bar dataKey="outflow" fill="hsl(var(--primary))" name="Monthly Outflow" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Cumulative Line */}
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={cashFlowForecast.forecast}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Line type="monotone" dataKey="cumulative" stroke="hsl(var(--primary))" name="Cumulative" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Monthly Breakdown Table */}
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-background">
                      <tr className="border-b">
                        <th className="text-left py-2">Month</th>
                        <th className="text-right py-2">Outflow</th>
                        <th className="text-right py-2">Cumulative</th>
                        <th className="text-left py-2 pl-4">Items</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cashFlowForecast.forecast.map((f, idx) => (
                        <tr key={idx} className="border-b border-border/50">
                          <td className="py-2 font-medium">{f.month}</td>
                          <td className="text-right">{formatCurrency(f.outflow)}</td>
                          <td className="text-right text-muted-foreground">{formatCurrency(f.cumulative)}</td>
                          <td className="pl-4 text-muted-foreground">
                            {f.items.map(i => i.description).join(', ') || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Click "Forecast" to generate 12-month cash flow projections</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
