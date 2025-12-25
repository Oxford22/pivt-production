import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  Shield,
  UserCog,
  ExternalLink
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

// Mock data
const kpiData = {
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
  { bank: "JPMorgan", US: 2.1, UK: 1.8, DE: 3.2, FR: 2.5, SG: 1.5, CA: 1.9, AU: 2.3, JP: 1.7 },
  { bank: "Wells Fargo", US: 1.5, UK: 2.3, DE: 2.8, FR: 3.1, SG: 2.0, CA: 1.6, AU: 2.5, JP: 2.1 },
  { bank: "BofA", US: 3.4, UK: 2.9, DE: 1.9, FR: 2.2, SG: 2.8, CA: 3.1, AU: 2.7, JP: 2.4 },
  { bank: "HSBC", US: 2.6, UK: 1.2, DE: 2.4, FR: 1.8, SG: 1.1, CA: 2.2, AU: 1.5, JP: 1.3 },
  { bank: "Deutsche", US: 1.8, UK: 2.1, DE: 0.9, FR: 1.5, SG: 2.3, CA: 1.9, AU: 2.0, JP: 1.8 },
  { bank: "Citi", US: 2.3, UK: 1.9, DE: 2.6, FR: 2.0, SG: 1.4, CA: 2.1, AU: 1.8, JP: 1.6 },
  { bank: "Barclays", US: 2.0, UK: 1.5, DE: 2.2, FR: 1.9, SG: 1.8, CA: 2.4, AU: 2.1, JP: 1.9 },
  { bank: "BNP Paribas", US: 2.7, UK: 2.4, DE: 1.7, FR: 1.3, SG: 2.5, CA: 2.8, AU: 2.6, JP: 2.2 },
  { bank: "Standard Chartered", US: 2.2, UK: 1.7, DE: 2.9, FR: 2.3, SG: 1.2, CA: 2.0, AU: 1.6, JP: 1.4 },
  { bank: "Credit Suisse", US: 1.9, UK: 2.2, DE: 1.6, FR: 1.7, SG: 2.1, CA: 1.8, AU: 2.3, JP: 2.0 },
];

const ruleHitData = [
  { rule: "Name Mismatch", hits: 47, color: "#ef4444" },
  { rule: "Account Closed", hits: 32, color: "#f97316" },
  { rule: "Swift Rejected", hits: 28, color: "#eab308" },
  { rule: "Invalid IBAN", hits: 24, color: "#84cc16" },
  { rule: "Tax ID Invalid", hits: 19, color: "#22c55e" },
  { rule: "Bank Unreachable", hits: 15, color: "#06b6d4" },
  { rule: "Duplicate Entry", hits: 12, color: "#3b82f6" },
];

const fraudScatterData = Array.from({ length: 80 }, (_, i) => {
  const amount = Math.floor(Math.random() * 5000000) + 50000;
  const baseScore = Math.floor(Math.random() * 25);
  const status = baseScore > 15 ? "flagged" : (baseScore > 10 ? "review" : "clear");
  
  return {
    amount,
    fraudScore: baseScore,
    status
  };
});

const trendData = Array.from({ length: 30 }, (_, i) => {
  const day = new Date();
  day.setDate(day.getDate() - (29 - i));
  const dateStr = day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  
  return {
    day: dateStr,
    validationTime: 1.8 - (i * 0.02) + (Math.random() * 0.2 - 0.1),
    passRate: 91.2 + (i * 0.1) + (Math.random() * 1.5 - 0.75)
  };
});

const generateValidationErrors = () => {
  const rules = ["Name Mismatch", "Swift Rejected", "Account Closed", "Tax ID Invalid", 
    "IBAN Format Error", "Duplicate Entry", "Bank Unreachable", "Invalid Routing"];
  const actions = ["Contacted recipient", "Requested new details", "Awaiting clarification", 
    "Updated records", "Escalated to compliance", "Manual override applied"];
  const severities = ["low", "medium", "high"];
  
  return Array.from({ length: 40 }, (_, i) => {
    const hour = 14 - Math.floor(i / 5);
    const minute = 60 - ((i * 7) % 60);
    const autoResolved = i % 3 === 0;
    
    return {
      id: `PAY-${4400 + i}`,
      rule: rules[i % rules.length],
      autoResolved,
      humanAction: autoResolved ? "-" : actions[i % actions.length],
      timestamp: `Nov 14, ${hour}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`,
      severity: severities[i % severities.length],
      details: `${rules[i % rules.length]} detected - ${autoResolved ? 'auto-corrected by system' : 'manual intervention required'}`,
    };
  });
};

const validationErrorsData = generateValidationErrors();

export default function ValidationAnalytics() {
  const navigate = useNavigate();
  const [selectedRule, setSelectedRule] = useState<string | null>(null);

  const handleRuleClick = (rule: string) => {
    setSelectedRule(selectedRule === rule ? null : rule);
  };

  const handleDrillToPayments = (rule?: string) => {
    navigate("/payments", { state: { filterByRule: rule } });
  };

  const getErrorColor = (rate: number) => {
    if (rate > 2.5) return "bg-red-500";
    if (rate > 1.5) return "bg-amber-500";
    return "bg-emerald-500";
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high": return "bg-red-500/10 text-red-600 border-red-500/20";
      case "medium": return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "low": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default: return "bg-muted text-muted-foreground border-border";
    }
  };

  const getScatterColor = (status: string) => {
    switch (status) {
      case "flagged": return "#ef4444";
      case "review": return "#f59e0b";
      case "clear": return "#10b981";
      default: return "#6b7280";
    }
  };

  const filteredErrors = selectedRule
    ? validationErrorsData.filter((error) => error.rule === selectedRule)
    : validationErrorsData;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/40">
        <div className="max-w-[1600px] mx-auto px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-light tracking-tight text-foreground">
                Validation Analytics
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Payment validation performance and error analysis
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDrillToPayments()}
              className="text-xs"
            >
              <ExternalLink className="mr-2 h-3 w-3" />
              View All Payments
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="border-b border-border/40 bg-muted/20">
        <div className="max-w-[1600px] mx-auto px-8 py-6">
          <div className="grid grid-cols-5 gap-4">
            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Validation Success
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-light tabular-nums">
                    {kpiData.validationSuccess}
                  </span>
                  <span className="text-xs text-muted-foreground">%</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span className="text-xs text-emerald-600">+2.1% vs last week</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Avg Validation Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-light tabular-nums">
                    {kpiData.avgValidationTime}
                  </span>
                  <span className="text-xs text-muted-foreground">sec</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <Clock className="w-3 h-3 text-blue-600" />
                  <span className="text-xs text-blue-600">-0.3s improvement</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Top 3 Errors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-1.5">
                  {kpiData.topErrors.map((error, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{error.type}</span>
                      <span className="font-mono tabular-nums">{error.count}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Fraud Detections
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-light tabular-nums">
                    {kpiData.fraudDetections}
                  </span>
                  <span className="text-xs text-muted-foreground">cases</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <Shield className="w-3 h-3 text-red-600" />
                  <span className="text-xs text-red-600">3 flagged today</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Manual Overrides
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-light tabular-nums">
                    {kpiData.manualOverrides}
                  </span>
                  <span className="text-xs text-muted-foreground">today</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <UserCog className="w-3 h-3 text-amber-600" />
                  <span className="text-xs text-amber-600">Requires review</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="max-w-[1600px] mx-auto px-8 py-6">
        <div className="grid grid-cols-2 gap-6 mb-6">
          {/* Heatmap */}
          <Card className="border-border/40">
            <CardHeader>
              <CardTitle className="text-sm font-medium">
                Error Rate by Bank & Country
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Percentage of failed validations
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {/* Country headers */}
                <div className="grid grid-cols-6 gap-2 text-xs text-muted-foreground pl-24">
                  <div className="text-center">US</div>
                  <div className="text-center">UK</div>
                  <div className="text-center">DE</div>
                  <div className="text-center">FR</div>
                  <div className="text-center">SG</div>
                </div>
                
                {/* Heatmap rows */}
                {heatmapData.map((bank) => (
                  <div key={bank.bank} className="grid grid-cols-6 gap-2 items-center">
                    <div className="text-xs font-medium text-muted-foreground">
                      {bank.bank}
                    </div>
                    {[bank.US, bank.UK, bank.DE, bank.FR, bank.SG].map((rate, i) => (
                      <div
                        key={i}
                        className="h-12 rounded flex items-center justify-center text-xs font-mono tabular-nums relative group"
                        style={{
                          backgroundColor: 
                            rate > 2.5 ? "hsl(0 84.2% 60.2% / 0.15)" :
                            rate > 1.5 ? "hsl(38 92% 50% / 0.15)" :
                            "hsl(142.1 76.2% 36.3% / 0.15)",
                          color:
                            rate > 2.5 ? "hsl(0 84.2% 60.2%)" :
                            rate > 1.5 ? "hsl(38 92% 50%)" :
                            "hsl(142.1 76.2% 36.3%)",
                        }}
                      >
                        {rate}%
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Rule Hit Frequency */}
          <Card className="border-border/40">
            <CardHeader>
              <CardTitle className="text-sm font-medium">
                Validation Rule Hit Frequency
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Most common validation failures
              </p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={ruleHitData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={10} />
                  <YAxis 
                    type="category" 
                    dataKey="rule" 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={10}
                    width={100}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar 
                    dataKey="hits" 
                    radius={[0, 4, 4, 0]}
                    cursor="pointer"
                    onClick={(data) => handleRuleClick(data.rule)}
                  >
                    {ruleHitData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.color}
                        opacity={selectedRule === entry.rule ? 1 : 0.7}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Fraud Scatter */}
          <Card className="border-border/40">
            <CardHeader>
              <CardTitle className="text-sm font-medium">
                Fraud Score vs Transaction Amount
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                High-value anomaly detection
              </p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                  <XAxis 
                    type="number" 
                    dataKey="amount" 
                    name="Amount"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={10}
                    tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`}
                  />
                  <YAxis 
                    type="number" 
                    dataKey="fraudScore" 
                    name="Fraud Score"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={10}
                    tickFormatter={(value) => `${value}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                    formatter={(value: any, name: string) => {
                      if (name === "Amount") return `$${value.toLocaleString()}`;
                      if (name === "Fraud Score") return `${value}%`;
                      return value;
                    }}
                  />
                  <Scatter name="Payments" data={fraudScatterData}>
                    {fraudScatterData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={getScatterColor(entry.status)} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center gap-4 mt-4 text-xs">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-muted-foreground">Clear</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-muted-foreground">Review</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-muted-foreground">Flagged</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Trend Line */}
          <Card className="border-border/40">
            <CardHeader>
              <CardTitle className="text-sm font-medium">
                Validation Performance Trend
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Daily validation time and pass rate
              </p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                  <XAxis 
                    dataKey="day" 
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={10}
                  />
                  <YAxis 
                    yAxisId="left"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={10}
                    tickFormatter={(value) => `${value}s`}
                  />
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={10}
                    tickFormatter={(value) => `${value}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="validationTime"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ fill: "#3b82f6", r: 3 }}
                    name="Validation Time (s)"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="passRate"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ fill: "#10b981", r: 3 }}
                    name="Pass Rate (%)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Validation Errors Table */}
        <Card className="border-border/40">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-medium">
                  Validation Errors
                  {selectedRule && (
                    <Badge variant="outline" className="ml-2 text-xs">
                      Filtered: {selectedRule}
                    </Badge>
                  )}
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Recent validation failures and resolutions
                </p>
              </div>
              {selectedRule && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDrillToPayments(selectedRule)}
                    className="text-xs"
                  >
                    <ExternalLink className="mr-2 h-3 w-3" />
                    View in Payments
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedRule(null)}
                    className="text-xs"
                  >
                    Clear Filter
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="border border-border/40 rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border/40 bg-muted/30">
                    <TableHead className="text-xs font-medium">Payment ID</TableHead>
                    <TableHead className="text-xs font-medium">Rule Triggered</TableHead>
                    <TableHead className="text-xs font-medium text-center">Auto-Resolved</TableHead>
                    <TableHead className="text-xs font-medium">Human Action</TableHead>
                    <TableHead className="text-xs font-medium">Timestamp</TableHead>
                    <TableHead className="text-xs font-medium">Severity</TableHead>
                    <TableHead className="text-xs font-medium">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredErrors.map((error) => (
                    <TableRow
                      key={error.id}
                      className="border-border/40 hover:bg-muted/30 cursor-pointer"
                      onClick={() => handleDrillToPayments(error.rule)}
                    >
                      <TableCell className="font-mono text-xs">{error.id}</TableCell>
                      <TableCell className="text-sm">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRuleClick(error.rule);
                          }}
                          className="hover:underline text-left"
                        >
                          {error.rule}
                        </button>
                      </TableCell>
                      <TableCell className="text-center">
                        {error.autoResolved ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600 mx-auto" />
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {error.humanAction}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {error.timestamp}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-xs ${getSeverityColor(error.severity)}`}
                        >
                          {error.severity}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {error.details}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {filteredErrors.length === 0 && (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No validation errors found
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
