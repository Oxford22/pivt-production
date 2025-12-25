import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  DollarSign, 
  TrendingUp, 
  Clock, 
  AlertTriangle,
  Building2,
  FileText,
  Users,
  Download,
  BarChart3,
  PieChart as PieChartIcon,
  Send,
  Phone,
  ChevronRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

// Animation variants matching M&A dashboard
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 100, damping: 15 }
  }
};

// Animated value component
const AnimatedValue = ({ 
  end, 
  prefix = "", 
  suffix = "", 
  decimals = 0 
}: { 
  end: number; 
  prefix?: string; 
  suffix?: string; 
  decimals?: number;
}) => {
  const [value, setValue] = useState(0);
  
  useEffect(() => {
    const duration = 1000;
    const steps = 60;
    const increment = end / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= end) {
        setValue(end);
        clearInterval(timer);
      } else {
        setValue(current);
      }
    }, duration / steps);
    
    return () => clearInterval(timer);
  }, [end]);
  
  const formatted = decimals > 0 
    ? value.toFixed(decimals)
    : value >= 1000000 
      ? `${(value / 1000000).toFixed(1)}M`
      : value >= 1000 
        ? `${(value / 1000).toFixed(0)}K`
        : Math.round(value).toLocaleString();
  
  return <span>{prefix}{formatted}{suffix}</span>;
};

// Mock data
const MOCK_FUNDS = [
  { id: 'fund_001', name: 'Growth Equity Fund IV', vintage: 2022, total_commitment: 850000000, called_capital: 510000000, uncalled_capital: 340000000, distributed: 125000000, nav: 625000000, irr: 18.5, tvpi: 1.47, lp_count: 24, status: 'Active' },
  { id: 'fund_002', name: 'Buyout Fund VII', vintage: 2021, total_commitment: 1200000000, called_capital: 960000000, uncalled_capital: 240000000, distributed: 380000000, nav: 1100000000, irr: 22.3, tvpi: 1.54, lp_count: 32, status: 'Active' },
  { id: 'fund_003', name: 'Venture Fund III', vintage: 2023, total_commitment: 450000000, called_capital: 180000000, uncalled_capital: 270000000, distributed: 0, nav: 195000000, irr: 12.8, tvpi: 1.08, lp_count: 18, status: 'Deploying' },
];

const MOCK_CAPITAL_CALLS = [
  { id: 1, fund: 'Growth Equity Fund IV', amount: 42500000, due_date: '2025-01-15', status: 'Pending', funded_percent: 0.65 },
  { id: 2, fund: 'Buyout Fund VII', amount: 60000000, due_date: '2025-01-20', status: 'Sent', funded_percent: 0.82 },
  { id: 3, fund: 'Venture Fund III', amount: 22500000, due_date: '2025-01-25', status: 'Draft', funded_percent: 0 },
];

const callStatusData = [
  { name: "Funded", value: 45, color: "hsl(var(--chart-1))" },
  { name: "Pending", value: 30, color: "hsl(var(--chart-2))" },
  { name: "Overdue", value: 15, color: "hsl(var(--chart-3))" },
  { name: "Draft", value: 10, color: "hsl(var(--chart-4))" },
];

const monthlyFlowData = [
  { month: "Jan", inflows: 45, outflows: 32 },
  { month: "Feb", inflows: 52, outflows: 28 },
  { month: "Mar", inflows: 38, outflows: 41 },
  { month: "Apr", inflows: 65, outflows: 35 },
  { month: "May", inflows: 48, outflows: 29 },
  { month: "Jun", inflows: 55, outflows: 38 },
];

export default function TreasuryDashboard() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<"dashboard" | "graph">("dashboard");
  
  const totalAUM = MOCK_FUNDS.reduce((sum, f) => sum + f.nav, 0);
  const totalCommitments = MOCK_FUNDS.reduce((sum, f) => sum + f.total_commitment, 0);
  const totalUncalled = MOCK_FUNDS.reduce((sum, f) => sum + f.uncalled_capital, 0);
  const avgIRR = MOCK_FUNDS.reduce((sum, f) => sum + f.irr, 0) / MOCK_FUNDS.length;
  const totalLPs = MOCK_FUNDS.reduce((sum, f) => sum + f.lp_count, 0);
  const pendingCalls = MOCK_CAPITAL_CALLS.filter(c => c.status === 'Pending' || c.status === 'Sent').length;
  const totalCallAmount = MOCK_CAPITAL_CALLS.reduce((sum, c) => sum + c.amount, 0);

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      Active: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
      Deploying: "bg-blue-500/10 text-blue-600 border-blue-500/20",
      Harvesting: "bg-amber-500/10 text-amber-600 border-amber-500/20",
      Pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
      Sent: "bg-blue-500/10 text-blue-600 border-blue-500/20",
      Draft: "bg-muted text-muted-foreground border-border",
    };
    return styles[status] || styles.Draft;
  };

  return (
    <motion.div 
      className="min-h-screen bg-background p-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-semibold text-foreground">Treasury Operations</h1>
            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
              {MOCK_FUNDS.length} Active Funds
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Manage LP relationships, capital calls, and distributions
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-muted rounded-lg p-1">
            <Button
              variant={viewMode === "dashboard" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("dashboard")}
              className="gap-2"
            >
              <BarChart3 className="w-4 h-4" />
              Dashboard
            </Button>
            <Button
              variant={viewMode === "graph" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("graph")}
              className="gap-2"
            >
              <PieChartIcon className="w-4 h-4" />
              Analytics
            </Button>
          </div>
          <Button variant="outline" size="sm" className="gap-2">
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </motion.div>

      {/* Metric Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <DollarSign className="w-4 h-4 text-emerald-500" />
              </div>
              <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs">
                +12.5%
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Total AUM
            </p>
            <p className="text-3xl font-semibold text-foreground">
              <AnimatedValue end={totalAUM / 1000000000} prefix="$" suffix="B" decimals={2} />
            </p>
            <p className="text-xs text-muted-foreground mt-1">Across {MOCK_FUNDS.length} funds</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <TrendingUp className="w-4 h-4 text-blue-500" />
              </div>
              <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-xs">
                Top Quartile
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Average IRR
            </p>
            <p className="text-3xl font-semibold text-foreground">
              <AnimatedValue end={avgIRR} suffix="%" decimals={1} />
            </p>
            <p className="text-xs text-muted-foreground mt-1">Net to LPs</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-xs">
                {pendingCalls} Active
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Pending Calls
            </p>
            <p className="text-3xl font-semibold text-foreground">
              <AnimatedValue end={totalCallAmount / 1000000} prefix="$" suffix="M" decimals={0} />
            </p>
            <p className="text-xs text-muted-foreground mt-1">Due this quarter</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Users className="w-4 h-4 text-purple-500" />
              </div>
              <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-xs">
                98.5%
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              LP Response Rate
            </p>
            <p className="text-3xl font-semibold text-foreground">
              <AnimatedValue end={totalLPs} />
            </p>
            <p className="text-xs text-muted-foreground mt-1">Active LPs</p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Funds Table */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-medium flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-muted-foreground" />
                  Active Funds
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={() => navigate('/portfolio')}>
                  View All
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {MOCK_FUNDS.map((fund) => (
                  <div 
                    key={fund.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                    onClick={() => navigate('/portfolio')}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{fund.name}</p>
                        <p className="text-sm text-muted-foreground">Vintage {fund.vintage} • {fund.lp_count} LPs</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="font-medium text-foreground">
                          ${(fund.nav / 1000000).toFixed(0)}M
                        </p>
                        <p className="text-sm text-muted-foreground">NAV</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-emerald-600">{fund.irr}%</p>
                        <p className="text-sm text-muted-foreground">IRR</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-foreground">{fund.tvpi.toFixed(2)}x</p>
                        <p className="text-sm text-muted-foreground">TVPI</p>
                      </div>
                      <Badge className={getStatusBadge(fund.status)}>
                        {fund.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Call Status Chart */}
        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-medium flex items-center gap-2">
                <PieChartIcon className="w-5 h-5 text-muted-foreground" />
                Call Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={callStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {callStatusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-4">
                {callStatusData.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm text-muted-foreground">{item.name}</span>
                    <span className="text-sm font-medium text-foreground ml-auto">{item.value}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Capital Calls & Cash Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Capital Calls */}
        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-medium flex items-center gap-2">
                  <FileText className="w-5 h-5 text-muted-foreground" />
                  Active Capital Calls
                </CardTitle>
                <Button size="sm" className="gap-2" onClick={() => navigate('/operations/treasury/calls')}>
                  New Call
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {MOCK_CAPITAL_CALLS.map((call) => (
                  <div 
                    key={call.id}
                    className="p-4 rounded-lg border border-border bg-background"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium text-foreground">{call.fund}</span>
                      </div>
                      <Badge className={getStatusBadge(call.status)}>
                        {call.status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Due: {new Date(call.due_date).toLocaleDateString()}</p>
                      </div>
                      <p className="font-semibold text-foreground">
                        ${(call.amount / 1000000).toFixed(1)}M
                      </p>
                    </div>
                    {call.status === 'Pending' && (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-muted-foreground">Funded</span>
                          <span className="font-medium text-foreground">{(call.funded_percent * 100).toFixed(0)}%</span>
                        </div>
                        <Progress value={call.funded_percent * 100} className="h-2" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Cash Flow Chart */}
        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-medium flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-muted-foreground" />
                Cash Flow Trends
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyFlowData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="month" 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickFormatter={(v) => `$${v}M`}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                      formatter={(value: number) => [`$${value}M`, '']}
                    />
                    <Bar dataKey="inflows" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} name="Inflows" />
                    <Bar dataKey="outflows" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} name="Outflows" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div variants={itemVariants}>
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-medium">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" className="gap-2" onClick={() => navigate('/operations/treasury/calls')}>
                <Phone className="w-4 h-4" />
                New Capital Call
              </Button>
              <Button variant="outline" className="gap-2" onClick={() => navigate('/operations/treasury/distributions')}>
                <Send className="w-4 h-4" />
                Process Distribution
              </Button>
              <Button variant="outline" className="gap-2" onClick={() => navigate('/treasury/lp-portal')}>
                <Users className="w-4 h-4" />
                LP Portal
              </Button>
              <Button variant="outline" className="gap-2">
                <AlertTriangle className="w-4 h-4" />
                Review Alerts
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
