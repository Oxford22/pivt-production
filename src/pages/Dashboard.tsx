import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  DollarSign, 
  AlertTriangle,
  Download,
  TrendingUp,
  LayoutGrid,
  List,
  Users,
  FileCheck,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Building2
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { cn } from "@/lib/utils";
import { useCountUp } from "@/hooks/useCountUp";
import { OntologyMapView } from "@/components/ontology/OntologyMapView";
import { getOntologyData } from "@/data/mockOntologyData";
import { useDeal } from "@/contexts/DealContext";
import { getDealStats, getDemoRecipientsByDealId } from "@/data/realMnADemoData";
import { useRecipientStats } from "@/hooks/useRecipients";

function AnimatedValue({ 
  end, 
  decimals = 0, 
  prefix = "", 
  suffix = "",
  duration = 1500
}: { 
  end: number; 
  decimals?: number; 
  prefix?: string; 
  suffix?: string;
  duration?: number;
}) {
  const { formattedValue } = useCountUp({ end, decimals, prefix, suffix, duration });
  return <span className="font-mono tabular-nums">{formattedValue}</span>;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
};

const COLORS = ['hsl(142 76% 36%)', 'hsl(217 91% 60%)', 'hsl(45 93% 47%)', 'hsl(0 84% 60%)'];

const formatCurrency = (amount: number) => {
  if (amount >= 1e9) return `$${(amount / 1e9).toFixed(1)}B`;
  if (amount >= 1e6) return `$${(amount / 1e6).toFixed(0)}M`;
  if (amount >= 1e3) return `$${(amount / 1e3).toFixed(0)}K`;
  return `$${amount.toFixed(0)}`;
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { selectedDeal } = useDeal();
  const [viewMode, setViewMode] = useState<'list' | 'graph'>('list');

  const { nodes: maNodes, edges: maEdges } = getOntologyData('ma');

  // Fetch real recipients for non-demo deals
  const dbDealId = selectedDeal?.isDemo ? null : selectedDeal?.dbId;
  const { recipients: realRecipients, stats: realStats, isLoading: recipientsLoading } = useRecipientStats(dbDealId);

  // Compute metrics from selected deal (use real data for DB deals, demo data for demo deals)
  const dealMetrics = useMemo(() => {
    if (!selectedDeal) return null;
    
    // For demo deals, use the demo data functions
    if (selectedDeal.isDemo) {
      const stats = getDealStats(selectedDeal.id);
      
      return {
        consideration: selectedDeal.consideration,
        totalRecipients: stats.totalRecipients,
        readyToPay: stats.readyToPay,
        readyToPayPercent: stats.totalRecipients > 0 ? Math.round((stats.readyToPay / stats.totalRecipients) * 100) : 0,
        blockedRecipients: stats.blockedRecipients,
        criticalIssues: stats.criticalBlockers + stats.criticalConflicts,
        documentsUploaded: selectedDeal.documentsUploaded,
        discrepancies: selectedDeal.discrepanciesFound,
        kycVerified: stats.byKycStatus.verified,
        kycPending: stats.byKycStatus.pending,
        kycIncomplete: stats.byKycStatus.incomplete,
        kycBlocked: stats.byKycStatus.blocked,
        byRole: stats.byRole,
        totalNetAmount: stats.totalNetAmount,
        totalEscrow: stats.totalEscrow,
        totalTax: stats.totalTax,
      };
    }
    
    // For real DB deals, use the fetched recipients
    const recipients = realRecipients || [];
    const byKycStatus = {
      verified: recipients.filter(r => r.kyc_status === "approved").length,
      pending: recipients.filter(r => r.kyc_status === "pending" || r.kyc_status === "not_started").length,
      incomplete: recipients.filter(r => r.kyc_status === "incomplete").length,
      blocked: recipients.filter(r => r.kyc_status === "rejected").length,
    };
    
    const byRole = {
      founders: recipients.filter(r => r.shareholder_type === "founder").length,
      executives: recipients.filter(r => r.shareholder_type === "executive").length,
      employees: recipients.filter(r => r.shareholder_type === "employee").length,
      investors: recipients.filter(r => r.shareholder_type === "investor").length,
      entities: recipients.filter(r => r.shareholder_type === "entity").length,
      advisors: recipients.filter(r => r.shareholder_type === "advisor").length,
    };
    
    const totalGross = realStats.totalGrossAmount;
    const readyToPay = recipients.filter(r => r.kyc_status === "approved" && r.bank_validated).length;
    const blockedRecipients = byKycStatus.blocked;
    
    return {
      consideration: selectedDeal.consideration || totalGross,
      totalRecipients: recipients.length,
      readyToPay,
      readyToPayPercent: recipients.length > 0 ? Math.round((readyToPay / recipients.length) * 100) : 0,
      blockedRecipients,
      criticalIssues: selectedDeal.criticalBlockers || 0,
      documentsUploaded: selectedDeal.documentsUploaded,
      discrepancies: selectedDeal.discrepanciesFound,
      kycVerified: byKycStatus.verified,
      kycPending: byKycStatus.pending,
      kycIncomplete: byKycStatus.incomplete,
      kycBlocked: byKycStatus.blocked,
      byRole,
      totalNetAmount: realStats.totalNetAmount || totalGross * 0.85,
      totalEscrow: totalGross * (selectedDeal.escrowPercentage / 100) || 0,
      totalTax: totalGross * 0.05 || 0,
    };
  }, [selectedDeal, realRecipients, realStats]);

  const kycChartData = useMemo(() => {
    if (!dealMetrics) return [];
    return [
      { name: 'Verified', value: dealMetrics.kycVerified, color: COLORS[0] },
      { name: 'Pending', value: dealMetrics.kycPending, color: COLORS[1] },
      { name: 'Incomplete', value: dealMetrics.kycIncomplete, color: COLORS[2] },
      { name: 'Blocked', value: dealMetrics.kycBlocked, color: COLORS[3] },
    ].filter(d => d.value > 0);
  }, [dealMetrics]);

  const roleChartData = useMemo(() => {
    if (!dealMetrics) return [];
    return [
      { role: 'Founders', count: dealMetrics.byRole.founders },
      { role: 'Executives', count: dealMetrics.byRole.executives },
      { role: 'Employees', count: dealMetrics.byRole.employees },
      { role: 'Investors', count: dealMetrics.byRole.investors },
      { role: 'Entities', count: dealMetrics.byRole.entities },
      { role: 'Advisors', count: dealMetrics.byRole.advisors },
    ].filter(d => d.count > 0);
  }, [dealMetrics]);

  // Graph View Mode
  if (viewMode === 'graph') {
    return (
      <div className="h-[calc(100vh-120px)] flex flex-col bg-slate-950 -m-6 relative">
        <OntologyMapView
          initialNodes={maNodes}
          initialEdges={maEdges}
          mode="ma"
          currentView="graph"
          onViewChange={(view) => setViewMode(view)}
        />
      </div>
    );
  }

  if (!selectedDeal || !dealMetrics) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-lg font-medium text-foreground mb-2">No Deal Selected</h2>
          <p className="text-sm text-muted-foreground">Select a deal from the sidebar to view metrics</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-semibold text-foreground">{selectedDeal.name}</h1>
            <Badge variant="outline" className={cn(
              "text-xs",
              selectedDeal.status === 'completed' && "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
              selectedDeal.status === 'closing' && "bg-amber-500/10 text-amber-600 border-amber-500/30",
              selectedDeal.status === 'diligence' && "bg-blue-500/10 text-blue-600 border-blue-500/30",
            )}>
              {selectedDeal.status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {selectedDeal.buyerName} acquiring {selectedDeal.targetCompany} • {formatCurrency(selectedDeal.consideration)}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-muted rounded-lg p-0.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('list')}
              className={cn(
                "h-8 px-3 rounded-md",
                viewMode === 'list' ? "bg-background shadow-sm" : "hover:bg-background/50"
              )}
            >
              <List className="h-4 w-4 mr-1.5" />
              Dashboard
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('graph')}
              className="h-8 px-3 rounded-md hover:bg-background/50"
            >
              <LayoutGrid className="h-4 w-4 mr-1.5" />
              Graph
            </Button>
          </div>
          
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </motion.div>

      {/* Summary Metrics */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
      >
        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-emerald-500/10">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                </div>
                <Badge className="bg-emerald-500/10 text-emerald-600 border-0 text-xs">
                  {dealMetrics.readyToPayPercent}% ready
                </Badge>
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Total Consideration</p>
              <p className="text-3xl font-semibold text-foreground">
                {formatCurrency(dealMetrics.consideration)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Net: {formatCurrency(dealMetrics.totalNetAmount)}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Users className="w-4 h-4 text-blue-500" />
                </div>
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Recipients</p>
              <p className="text-3xl font-semibold text-foreground">
                <AnimatedValue end={dealMetrics.totalRecipients} />
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {dealMetrics.readyToPay} ready to pay • {dealMetrics.blockedRecipients} blocked
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-amber-500/10">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                </div>
                {dealMetrics.criticalIssues > 0 && (
                  <Badge variant="destructive" className="text-xs">Critical</Badge>
                )}
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Issues Found</p>
              <p className="text-3xl font-semibold text-foreground">
                <AnimatedValue end={dealMetrics.discrepancies + dealMetrics.criticalIssues} />
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {dealMetrics.criticalIssues} critical • {dealMetrics.discrepancies} discrepancies
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-purple-500/10">
                  <FileCheck className="w-4 h-4 text-purple-500" />
                </div>
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Documents</p>
              <p className="text-3xl font-semibold text-foreground">
                <AnimatedValue end={dealMetrics.documentsUploaded} />
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Uploaded & processed
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* KYC Status Chart */}
        <motion.div variants={itemVariants} initial="hidden" animate="visible">
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-muted">
                  <ShieldAlert className="w-4 h-4 text-muted-foreground" />
                </div>
                <CardTitle className="text-base font-medium">KYC Status</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <ResponsiveContainer width="50%" height={200}>
                  <PieChart>
                    <Pie
                      data={kycChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {kycChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-3">
                  {kycChartData.map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-sm text-muted-foreground">{item.name}</span>
                      </div>
                      <span className="font-mono text-sm font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Recipients by Role */}
        <motion.div variants={itemVariants} initial="hidden" animate="visible">
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-muted">
                  <Users className="w-4 h-4 text-muted-foreground" />
                </div>
                <CardTitle className="text-base font-medium">Recipients by Role</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={roleChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} horizontal={false} />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="role" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} width={80} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="hsl(217 91% 60%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Financial Breakdown */}
      <motion.div 
        variants={itemVariants} 
        initial="hidden" 
        animate="visible"
        className="mt-6"
      >
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-muted">
                <DollarSign className="w-4 h-4 text-muted-foreground" />
              </div>
              <CardTitle className="text-base font-medium">Financial Summary</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Gross Amount</p>
                <p className="text-xl font-semibold font-mono tabular-nums">{formatCurrency(dealMetrics.consideration)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Escrow Holdback</p>
                <p className="text-xl font-semibold font-mono tabular-nums text-amber-600">{formatCurrency(dealMetrics.totalEscrow)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Tax Withholding</p>
                <p className="text-xl font-semibold font-mono tabular-nums text-red-600">{formatCurrency(dealMetrics.totalTax)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Net to Recipients</p>
                <p className="text-xl font-semibold font-mono tabular-nums text-emerald-600">{formatCurrency(dealMetrics.totalNetAmount)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick Actions */}
      <motion.div 
        variants={itemVariants} 
        initial="hidden" 
        animate="visible"
        className="mt-6 flex gap-3"
      >
        <Button onClick={() => navigate(`/deal-intelligence/${selectedDeal.id}`)} className="gap-2">
          <TrendingUp className="w-4 h-4" />
          View Deal Graph
        </Button>
        <Button variant="outline" onClick={() => navigate('/kyc')} className="gap-2">
          <ShieldAlert className="w-4 h-4" />
          Review KYC ({dealMetrics.kycPending + dealMetrics.kycIncomplete} pending)
        </Button>
        <Button variant="outline" onClick={() => navigate('/payments')} className="gap-2">
          <CheckCircle2 className="w-4 h-4" />
          Execute Payments ({dealMetrics.readyToPay} ready)
        </Button>
      </motion.div>
    </div>
  );
}
