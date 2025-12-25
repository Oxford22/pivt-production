import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { KPICard } from "@/components/analytics/KPICard";
import { MomentumPanel } from "@/components/analytics/MomentumPanel";
import { ExceptionFunnel } from "@/components/analytics/ExceptionFunnel";
import { RealTimeRail } from "@/components/analytics/RealTimeRail";
import { CohortTiles } from "@/components/analytics/CohortTiles";
import { DetailTable } from "@/components/analytics/DetailTable";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DollarSign, Clock, AlertTriangle, TrendingDown, Shield, Sparkles, CheckCircle2, UserCog } from "lucide-react";
import { useDeal } from "@/contexts/DealContext";
import { getDemoRecipientsByDealId, getDealStats } from "@/data/realMnADemoData";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Mock data generators for demo
const generateMockPayments = () => {
  const statuses = ['settled', 'in_flight', 'queued', 'exception'];
  const banks = ['JPMorgan', 'BofA', 'Wells Fargo', 'Citi', 'HSBC'];
  const deals = ['Acme Acquisition', 'TechCorp M&A', 'BioPharma Deal', 'Retail Rollup'];
  const countries = ['US', 'UK', 'DE', 'FR', 'SG'];
  
  return Array.from({ length: 247 }, (_, i) => {
    const daysAgo = Math.floor(Math.random() * 60);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    
    return {
      id: `pay-${i + 1}`,
      recipient: `Recipient ${i + 1}`,
      amount: Math.floor(Math.random() * 5000000) + 100000,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      bank: banks[Math.floor(Math.random() * banks.length)],
      deal: deals[Math.floor(Math.random() * deals.length)],
      country: countries[Math.floor(Math.random() * countries.length)],
      bank_ref: `REF${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      attempts: Math.floor(Math.random() * 3) + 1,
      created_at: date.toISOString(),
      settled_at: statuses.indexOf('settled') >= 0 ? date.toISOString() : null,
      risk: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
      kyc_status: ['complete', 'missing'][Math.floor(Math.random() * 2)],
      tier: Math.floor(Math.random() * 5) + 1,
      last_event: ['Released', 'Bank ACK', 'Validation', 'Retry'][Math.floor(Math.random() * 4)]
    };
  });
};

const calculateKPIs = (payments: any[]) => {
  const settled = payments.filter(p => p.status === 'settled');
  const inFlight = payments.filter(p => p.status === 'in_flight');
  const exceptions = payments.filter(p => p.status === 'exception');
  const fraudFlags = payments.filter(p => p.risk === 'high').length;
  
  const totalDisbursed = settled.reduce((sum, p) => sum + p.amount, 0);
  const inFlightCount = inFlight.length;
  const inFlightAmount = inFlight.reduce((sum, p) => sum + p.amount, 0);
  
  // Calculate settlement times
  const settledWithTimes = settled.filter(p => p.settled_at && p.created_at);
  const settlementTimes = settledWithTimes.map(p => {
    const created = new Date(p.created_at).getTime();
    const settled = new Date(p.settled_at).getTime();
    return (settled - created) / (1000 * 60 * 60); // hours
  });
  
  const medianTime = settlementTimes.length > 0 
    ? settlementTimes.sort((a, b) => a - b)[Math.floor(settlementTimes.length / 2)]
    : 0;
  
  const p95Time = settlementTimes.length > 0
    ? settlementTimes.sort((a, b) => a - b)[Math.floor(settlementTimes.length * 0.95)]
    : 0;
  
  const errorRate = (exceptions.length / payments.length) * 100;
  const costSaved = 147; // Mock: $147 saved per $1M
  
  return {
    totalDisbursed,
    inFlightCount,
    inFlightAmount,
    medianTime,
    p95Time,
    errorRate,
    fraudFlags,
    costSaved
  };
};

// Validation analytics data
const validationKpiData = {
  validationSuccess: 94.3,
  avgValidationTime: 1.2,
  topErrors: [
    { type: "Name Mismatch", count: 47 },
    { type: "Account Closed", count: 32 },
    { type: "Swift Rejected", count: 28 },
  ],
  fraudDetections: 12,
  manualOverrides: 8,
};

const heatmapData = [
  { bank: "JPMorgan", US: 2.1, UK: 1.8, DE: 3.2, FR: 2.5, SG: 1.5 },
  { bank: "Wells Fargo", US: 1.5, UK: 2.3, DE: 2.8, FR: 3.1, SG: 2.0 },
  { bank: "BofA", US: 3.4, UK: 2.9, DE: 1.9, FR: 2.2, SG: 2.8 },
  { bank: "HSBC", US: 2.6, UK: 1.2, DE: 2.4, FR: 1.8, SG: 1.1 },
  { bank: "Deutsche", US: 1.8, UK: 2.1, DE: 0.9, FR: 1.5, SG: 2.3 },
  { bank: "Citi", US: 2.3, UK: 1.9, DE: 2.6, FR: 2.0, SG: 1.4 },
];

const ruleHitData = [
  { rule: "Name Mismatch", hits: 47, color: "#ef4444" },
  { rule: "Account Closed", hits: 32, color: "#f97316" },
  { rule: "Swift Rejected", hits: 28, color: "#eab308" },
  { rule: "Invalid IBAN", hits: 24, color: "#84cc16" },
  { rule: "Tax ID Invalid", hits: 19, color: "#22c55e" },
];

const fraudScatterData = Array.from({ length: 50 }, () => ({
  amount: Math.floor(Math.random() * 5000000) + 50000,
  fraudScore: Math.floor(Math.random() * 25),
  status: ["clear", "review", "flagged"][Math.floor(Math.random() * 3)]
}));

const generateValidationErrors = () => {
  const rules = ["Name Mismatch", "Swift Rejected", "Account Closed", "Tax ID Invalid", "IBAN Format Error"];
  return Array.from({ length: 20 }, (_, i) => ({
    id: `PAY-${4400 + i}`,
    rule: rules[i % rules.length],
    autoResolved: i % 3 === 0,
    timestamp: `Nov 14, ${14 - Math.floor(i / 5)}:${String(60 - ((i * 7) % 60)).padStart(2, '0')} PM`,
    severity: ["low", "medium", "high"][i % 3],
  }));
};

const validationErrorsData = generateValidationErrors();

export default function PaymentAnalytics() {
  const { selectedDeal } = useDeal();
  const [payments, setPayments] = useState<any[]>([]);
  const [kpis, setKPIs] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("payments");
  const [selectedRule, setSelectedRule] = useState<string | null>(null);

  // Deal-specific data
  const dealStats = selectedDeal ? getDealStats(selectedDeal.id) : null;
  const dealRecipients = selectedDeal ? getDemoRecipientsByDealId(selectedDeal.id) : [];

  useEffect(() => {
    const mockPayments = generateMockPayments();
    // Filter/adjust payments for selected deal
    const dealPayments = selectedDeal 
      ? mockPayments.map(p => ({ ...p, deal: selectedDeal.name }))
      : mockPayments;
    setPayments(dealPayments);
    setKPIs(calculateKPIs(dealPayments));
    setLoading(false);

    const channel = supabase
      .channel("payment-analytics-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, () => {})
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [selectedDeal]);

  const handleKPIClick = (filterType: string) => setActiveFilter(filterType);
  const handleRuleClick = (rule: string) => setSelectedRule(selectedRule === rule ? null : rule);
  const getScatterColor = (status: string) => status === "flagged" ? "#ef4444" : status === "review" ? "#f59e0b" : "#10b981";
  const getSeverityColor = (severity: string) => severity === "high" ? "bg-red-500/10 text-red-600 border-red-500/20" : severity === "medium" ? "bg-amber-500/10 text-amber-600 border-amber-500/20" : "bg-blue-500/10 text-blue-600 border-blue-500/20";

  if (loading || !kpis) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
          <p className="text-muted-foreground">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Page Header */}
      <div className="border-b border-border/40">
        <div className="max-w-[1920px] mx-auto px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-light tracking-tight text-foreground">Analytics</h1>
                {selectedDeal && <Badge variant="outline" className="text-xs">{selectedDeal.name}</Badge>}
              </div>
              <p className="text-sm text-muted-foreground mt-1">Payment execution and validation insights</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="text-xs font-normal border-success/30 text-success">78% faster settlements</Badge>
              <Badge variant="outline" className="text-xs font-normal border-success/30 text-success">92% fewer errors</Badge>
            </div>
          </div>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
            <TabsList className="bg-muted/50">
              <TabsTrigger value="payments" className="text-xs">Payment Analytics</TabsTrigger>
              <TabsTrigger value="validation" className="text-xs">Validation</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1920px] mx-auto px-8 py-6 space-y-6">
        {activeTab === "payments" && (
          <>
            {/* Overview: KPI Cards */}
            <section>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                <KPICard title="Disbursed" value={`$${(kpis.totalDisbursed / 1000000).toFixed(1)}M`} subtitle="30 days" icon={DollarSign} trend="+12%" onClick={() => handleKPIClick('disbursed')} />
                <KPICard title="In-Flight" value={kpis.inFlightCount.toString()} subtitle={`$${(kpis.inFlightAmount / 1000000).toFixed(1)}M`} icon={TrendingDown} onClick={() => handleKPIClick('in-flight')} />
                <KPICard title="Settlement" value={`${kpis.medianTime.toFixed(1)}h`} subtitle={`p95: ${kpis.p95Time.toFixed(1)}h`} icon={Clock} trend="-23%" trendPositive={true} onClick={() => handleKPIClick('settlement')} />
                <KPICard title="Error Rate" value={`${kpis.errorRate.toFixed(1)}%`} subtitle="wire failures" icon={AlertTriangle} trend="-45%" trendPositive={true} variant={kpis.errorRate > 5 ? 'warning' : 'default'} onClick={() => handleKPIClick('errors')} />
                <KPICard title="Fraud Flags" value={kpis.fraudFlags.toString()} subtitle="open" icon={Shield} variant={kpis.fraudFlags > 0 ? 'destructive' : 'default'} onClick={() => handleKPIClick('fraud')} />
                <KPICard title="Cost Saved" value={`$${kpis.costSaved}`} subtitle="per $1M" icon={Sparkles} trend="+31%" onClick={() => handleKPIClick('savings')} />
              </div>
            </section>

            {/* Flow: Momentum + Exception panels */}
            <section>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8"><MomentumPanel payments={payments} activeFilter={activeFilter} /></div>
                <div className="lg:col-span-4"><ExceptionFunnel payments={payments} /></div>
              </div>
            </section>

            {/* Cohort Analysis */}
            <section><CohortTiles payments={payments} /></section>

            {/* Activity: Real-time rail */}
            <section><RealTimeRail payments={payments} /></section>

            {/* Detail: Payments table */}
            <section><DetailTable payments={payments} activeFilter={activeFilter} /></section>
          </>
        )}

        {activeTab === "validation" && (
          <>
            {/* Validation KPIs */}
            <section>
              <div className="grid grid-cols-5 gap-4">
                <Card className="border-border/40">
                  <CardHeader className="pb-3"><CardTitle className="text-xs text-muted-foreground font-medium">Validation Success</CardTitle></CardHeader>
                  <CardContent>
                    <div className="text-3xl font-light tabular-nums">{validationKpiData.validationSuccess}%</div>
                    <div className="flex items-center gap-1 mt-2"><CheckCircle2 className="w-3 h-3 text-emerald-600" /><span className="text-xs text-emerald-600">+2.1% vs last week</span></div>
                  </CardContent>
                </Card>
                <Card className="border-border/40">
                  <CardHeader className="pb-3"><CardTitle className="text-xs text-muted-foreground font-medium">Avg Validation Time</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex items-baseline gap-1"><span className="text-3xl font-light tabular-nums">{validationKpiData.avgValidationTime}</span><span className="text-xs text-muted-foreground">sec</span></div>
                    <div className="flex items-center gap-1 mt-2"><Clock className="w-3 h-3 text-blue-600" /><span className="text-xs text-blue-600">-0.3s improvement</span></div>
                  </CardContent>
                </Card>
                <Card className="border-border/40">
                  <CardHeader className="pb-3"><CardTitle className="text-xs text-muted-foreground font-medium">Top 3 Errors</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-1.5">
                      {validationKpiData.topErrors.map((error, i) => (
                        <div key={i} className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{error.type}</span><span className="font-mono">{error.count}</span></div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-border/40">
                  <CardHeader className="pb-3"><CardTitle className="text-xs text-muted-foreground font-medium">Fraud Detections</CardTitle></CardHeader>
                  <CardContent>
                    <div className="text-3xl font-light tabular-nums">{validationKpiData.fraudDetections}</div>
                    <div className="flex items-center gap-1 mt-2"><Shield className="w-3 h-3 text-red-600" /><span className="text-xs text-red-600">3 flagged today</span></div>
                  </CardContent>
                </Card>
                <Card className="border-border/40">
                  <CardHeader className="pb-3"><CardTitle className="text-xs text-muted-foreground font-medium">Manual Overrides</CardTitle></CardHeader>
                  <CardContent>
                    <div className="text-3xl font-light tabular-nums">{validationKpiData.manualOverrides}</div>
                    <div className="flex items-center gap-1 mt-2"><UserCog className="w-3 h-3 text-amber-600" /><span className="text-xs text-amber-600">Requires review</span></div>
                  </CardContent>
                </Card>
              </div>
            </section>

            {/* Charts */}
            <section>
              <div className="grid grid-cols-2 gap-6">
                {/* Error Rate Heatmap */}
                <Card className="border-border/40">
                  <CardHeader><CardTitle className="text-sm font-medium">Error Rate by Bank & Country</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="grid grid-cols-6 gap-2 text-xs text-muted-foreground pl-20">
                        {["US", "UK", "DE", "FR", "SG"].map(c => <div key={c} className="text-center">{c}</div>)}
                      </div>
                      {heatmapData.map((bank) => (
                        <div key={bank.bank} className="grid grid-cols-6 gap-2 items-center">
                          <div className="text-xs font-medium text-muted-foreground">{bank.bank}</div>
                          {[bank.US, bank.UK, bank.DE, bank.FR, bank.SG].map((rate, i) => (
                            <div key={i} className="h-10 rounded flex items-center justify-center text-xs font-mono" style={{
                              backgroundColor: rate > 2.5 ? "hsl(0 84.2% 60.2% / 0.15)" : rate > 1.5 ? "hsl(38 92% 50% / 0.15)" : "hsl(142.1 76.2% 36.3% / 0.15)",
                              color: rate > 2.5 ? "hsl(0 84.2% 60.2%)" : rate > 1.5 ? "hsl(38 92% 50%)" : "hsl(142.1 76.2% 36.3%)"
                            }}>{rate}%</div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Rule Hit Frequency */}
                <Card className="border-border/40">
                  <CardHeader><CardTitle className="text-sm font-medium">Validation Rule Hit Frequency</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={ruleHitData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                        <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={10} />
                        <YAxis type="category" dataKey="rule" stroke="hsl(var(--muted-foreground))" fontSize={10} width={90} />
                        <Tooltip contentStyle={{ backgroundColor: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: "6px", fontSize: "12px" }} />
                        <Bar dataKey="hits" radius={[0, 4, 4, 0]} cursor="pointer" onClick={(data) => handleRuleClick(data.rule)}>
                          {ruleHitData.map((entry, index) => <Cell key={index} fill={entry.color} opacity={selectedRule === entry.rule ? 1 : 0.7} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Fraud Scatter */}
                <Card className="border-border/40">
                  <CardHeader><CardTitle className="text-sm font-medium">Fraud Score vs Transaction Amount</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <ScatterChart>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                        <XAxis type="number" dataKey="amount" stroke="hsl(var(--muted-foreground))" fontSize={10} tickFormatter={(v) => `$${(v / 1000000).toFixed(1)}M`} />
                        <YAxis type="number" dataKey="fraudScore" stroke="hsl(var(--muted-foreground))" fontSize={10} tickFormatter={(v) => `${v}%`} />
                        <Tooltip contentStyle={{ backgroundColor: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: "6px", fontSize: "12px" }} />
                        <Scatter data={fraudScatterData}>
                          {fraudScatterData.map((entry, index) => <Cell key={index} fill={getScatterColor(entry.status)} />)}
                        </Scatter>
                      </ScatterChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Validation Errors Table */}
                <Card className="border-border/40">
                  <CardHeader><CardTitle className="text-sm font-medium">Recent Validation Errors</CardTitle></CardHeader>
                  <CardContent>
                    <div className="border border-border/40 rounded-lg overflow-hidden max-h-[240px] overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent border-border/40 bg-muted/30">
                            <TableHead className="text-xs">Payment</TableHead>
                            <TableHead className="text-xs">Rule</TableHead>
                            <TableHead className="text-xs">Severity</TableHead>
                            <TableHead className="text-xs">Time</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {validationErrorsData.slice(0, 8).map((error) => (
                            <TableRow key={error.id} className="border-border/40">
                              <TableCell className="text-xs font-mono">{error.id}</TableCell>
                              <TableCell className="text-xs">{error.rule}</TableCell>
                              <TableCell><Badge variant="outline" className={`text-xs ${getSeverityColor(error.severity)}`}>{error.severity}</Badge></TableCell>
                              <TableCell className="text-xs text-muted-foreground">{error.timestamp}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
