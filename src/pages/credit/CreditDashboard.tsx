import { useState, useEffect, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { 
  DollarSign, 
  TrendingUp, 
  AlertTriangle, 
  Building2,
  FileText,
  Download,
  BarChart3,
  PieChart as PieChartIcon,
  Clock,
  Shield,
  ChevronRight,
  Activity,
  Percent,
  Plus,
  MoreHorizontal,
  Trash2,
  Archive
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  KKR_BORROWER, 
  KKR_COVENANTS,
  KKR_DISCREPANCIES,
  type CreditCovenant,
} from "@/lib/demo/sampleData/kkrCreditDeal";
import { useCreditFacilities, type CreditFacility } from "@/hooks/useCreditFacilities";
import { UnifiedNewDealDialog } from "@/components/deals/UnifiedNewDealDialog";

// Animation variants - memoized outside component
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 120, damping: 18 }
  }
};

// Optimized animated value component with RAF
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
    let startTime: number;
    let animationFrame: number;
    const duration = 800; // Faster animation
    
    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease out cubic for smoother animation
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setValue(end * easeOut);
      
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };
    
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [end]);
  
  const formatted = useMemo(() => {
    if (decimals > 0) return value.toFixed(decimals);
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
    return Math.round(value).toLocaleString();
  }, [value, decimals]);
  
  return <span>{prefix}{formatted}{suffix}</span>;
};

// Chart colors
const CHART_COLORS = {
  compliant: "hsl(142, 76%, 36%)",
  watch: "hsl(45, 93%, 47%)",
  nearBreach: "hsl(24, 95%, 53%)",
  breach: "hsl(0, 84%, 60%)",
  primary: "hsl(217, 91%, 60%)",
  secondary: "hsl(262, 83%, 58%)",
};

export default function CreditDashboard() {
  const [viewMode, setViewMode] = useState<"dashboard" | "analytics">("dashboard");
  const [newDealDialogOpen, setNewDealDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [facilityToDelete, setFacilityToDelete] = useState<CreditFacility | null>(null);
  
  const { facilities, loading, refetch, archiveFacility, deleteFacility } = useCreditFacilities();

  const confirmDelete = (facility: CreditFacility) => {
    setFacilityToDelete(facility);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (facilityToDelete) {
      await deleteFacility(facilityToDelete.id);
      setDeleteDialogOpen(false);
      setFacilityToDelete(null);
    }
  };

  // Memoized calculations - use real data from database when available, fallback to demo
  const metrics = useMemo(() => {
    const totalCommitment = facilities.length > 0 
      ? facilities.reduce((sum, f) => sum + (f.commitment || 0), 0)
      : 0;
    const totalDrawn = facilities.length > 0
      ? facilities.reduce((sum, f) => sum + (f.drawn || 0), 0)
      : 0;
    const totalAvailable = totalCommitment - totalDrawn;
    const utilizationRate = totalCommitment > 0 ? (totalDrawn / totalCommitment) * 100 : 0;
    
    const compliantCount = KKR_COVENANTS.filter(c => c.status === 'compliant').length;
    const watchCount = KKR_COVENANTS.filter(c => c.status === 'watch').length;
    const nearBreachCount = KKR_COVENANTS.filter(c => c.status === 'near_breach').length;
    const breachCount = KKR_COVENANTS.filter(c => c.status === 'breach').length;
    
    const unresolvedDiscrepancies = KKR_DISCREPANCIES.filter(d => !d.isResolved).length;
    const criticalDiscrepancies = KKR_DISCREPANCIES.filter(d => d.severity === 'critical' && !d.isResolved).length;
    
    return {
      totalCommitment,
      totalDrawn,
      totalAvailable,
      utilizationRate,
      compliantCount,
      watchCount,
      nearBreachCount,
      breachCount,
      totalCovenants: KKR_COVENANTS.length,
      unresolvedDiscrepancies,
      criticalDiscrepancies,
      facilityCount: facilities.length,
    };
  }, [facilities]);

  // Memoized chart data
  const covenantStatusData = useMemo(() => [
    { name: "Compliant", value: metrics.compliantCount, color: CHART_COLORS.compliant },
    { name: "Watch", value: metrics.watchCount, color: CHART_COLORS.watch },
    { name: "Near Breach", value: metrics.nearBreachCount, color: CHART_COLORS.nearBreach },
    { name: "Breach", value: metrics.breachCount, color: CHART_COLORS.breach },
  ].filter(d => d.value > 0), [metrics]);

  const facilityData = useMemo(() => 
    facilities.map(f => ({
      name: f.name.replace(' Term Loan', ' TL').replace(' Credit Facility', '').replace('Delayed Draw ', 'DD'),
      commitment: (f.commitment || 0) / 1000000,
      drawn: (f.drawn || 0) / 1000000,
      available: (f.available || 0) / 1000000,
    })), [facilities]);

  const financialData = useMemo(() => [
    { year: '2024A', revenue: 410, ebitda: 92 },
    { year: 'LTM', revenue: 468, ebitda: 107 },
    { year: '2026E', revenue: 550, ebitda: 140 },
    { year: '2027E', revenue: 610, ebitda: 160 },
    { year: '2028E', revenue: 675, ebitda: 180 },
  ], []);

  const getStatusBadge = useCallback((status: string) => {
    const styles: Record<string, string> = {
      compliant: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
      watch: "bg-amber-500/10 text-amber-600 border-amber-500/20",
      near_breach: "bg-orange-500/10 text-orange-600 border-orange-500/20",
      breach: "bg-red-500/10 text-red-600 border-red-500/20",
      pending: "bg-blue-500/10 text-blue-600 border-blue-500/20",
      active: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    };
    return styles[status] || styles.watch;
  }, []);

  const formatCurrency = useCallback((value: number) => {
    if (value >= 1000000000) return `$${(value / 1000000000).toFixed(1)}B`;
    if (value >= 1000000) return `$${(value / 1000000).toFixed(0)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toLocaleString()}`;
  }, []);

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
            <h1 className="text-2xl font-semibold text-foreground">Private Credit Portfolio</h1>
            <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20">
              Project LANTERN
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {KKR_BORROWER.legalName} • {KKR_BORROWER.sponsor}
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
              variant={viewMode === "analytics" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("analytics")}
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

      {/* Alert Banner for Discrepancies */}
      {metrics.unresolvedDiscrepancies > 0 && (
        <motion.div variants={itemVariants} className="mb-6">
          <div className="bg-gradient-to-r from-red-500/10 via-orange-500/10 to-yellow-500/10 border border-red-500/30 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <div>
                  <p className="font-medium text-foreground">
                    {metrics.unresolvedDiscrepancies} Unresolved Discrepancies
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {metrics.criticalDiscrepancies} critical issues require immediate attention
                  </p>
                </div>
              </div>
              <Button size="sm" className="bg-red-500 hover:bg-red-600">
                Review Issues
              </Button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Metric Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <DollarSign className="w-4 h-4 text-blue-500" />
              </div>
              <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-xs">
                Total
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Facility Size
            </p>
            <p className="text-3xl font-semibold text-foreground">
              <AnimatedValue end={metrics.totalCommitment / 1000000} prefix="$" suffix="M" decimals={0} />
            </p>
            <p className="text-xs text-muted-foreground mt-1">{metrics.facilityCount} facilities</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              </div>
              <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs">
                {metrics.utilizationRate.toFixed(0)}%
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Drawn
            </p>
            <p className="text-3xl font-semibold text-foreground">
              <AnimatedValue end={metrics.totalDrawn / 1000000} prefix="$" suffix="M" decimals={0} />
            </p>
            <p className="text-xs text-muted-foreground mt-1">Current utilization</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Clock className="w-4 h-4 text-purple-500" />
              </div>
              <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-xs">
                Available
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Undrawn
            </p>
            <p className="text-3xl font-semibold text-foreground">
              <AnimatedValue end={metrics.totalAvailable / 1000000} prefix="$" suffix="M" decimals={0} />
            </p>
            <p className="text-xs text-muted-foreground mt-1">RCF + DDTL capacity</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Shield className="w-4 h-4 text-amber-500" />
              </div>
              <Badge className={metrics.compliantCount === metrics.totalCovenants 
                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs"
                : "bg-amber-500/10 text-amber-600 border-amber-500/20 text-xs"
              }>
                {metrics.compliantCount}/{metrics.totalCovenants}
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Covenant Health
            </p>
            <p className="text-3xl font-semibold text-foreground">
              {((metrics.compliantCount / metrics.totalCovenants) * 100).toFixed(0)}%
            </p>
            <p className="text-xs text-muted-foreground mt-1">All covenants compliant</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border hover:shadow-lg transition-all duration-300">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-indigo-500/10">
                <Activity className="w-4 h-4 text-indigo-500" />
              </div>
              <Badge className="bg-indigo-500/10 text-indigo-600 border-indigo-500/20 text-xs">
                {KKR_BORROWER.metrics.leverage}x
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Net Leverage
            </p>
            <p className="text-3xl font-semibold text-foreground">
              <AnimatedValue end={KKR_BORROWER.metrics.leverage} suffix="x" decimals={1} />
            </p>
            <p className="text-xs text-muted-foreground mt-1">Closing leverage</p>
          </CardContent>
        </Card>
      </motion.div>

      {viewMode === "dashboard" ? (
        <>
          {/* Facilities Table */}
          <motion.div variants={itemVariants} className="mb-6">
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold">Credit Facilities</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">
                      {facilities.length} Active
                    </Badge>
                    <Button size="sm" className="gap-2" onClick={() => setNewDealDialogOpen(true)}>
                      <Plus className="w-4 h-4" />
                      New Facility
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {facilities.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Building2 className="w-10 h-10 mx-auto mb-3 opacity-50" />
                    <p>No credit facilities yet</p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => setNewDealDialogOpen(true)}>
                      Add First Facility
                    </Button>
                  </div>
                ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Facility</th>
                        <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Commitment</th>
                        <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Drawn</th>
                        <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Available</th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Rate</th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Maturity</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {facilities.map((facility) => (
                        <tr key={facility.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors group">
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-blue-500/10">
                                <Building2 className="w-4 h-4 text-blue-500" />
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{facility.name}</p>
                                <p className="text-xs text-muted-foreground capitalize">{facility.type?.replace('_', ' ') || 'Term Loan'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-right font-medium text-foreground">
                            {formatCurrency(facility.commitment)}
                          </td>
                          <td className="py-4 px-4 text-right font-medium text-foreground">
                            {formatCurrency(facility.drawn)}
                          </td>
                          <td className="py-4 px-4 text-right">
                            <span className={facility.available > 0 ? "text-emerald-600 font-medium" : "text-muted-foreground"}>
                              {formatCurrency(facility.available)}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-foreground">{facility.rate}</td>
                          <td className="py-4 px-4 text-foreground">{facility.maturity}</td>
                          <td className="py-4 px-4 text-center">
                            <Badge className={getStatusBadge(facility.status)}>
                              {facility.status.charAt(0).toUpperCase() + facility.status.slice(1)}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Covenants & Borrower Metrics */}
          <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Covenants */}
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold">Covenant Compliance</CardTitle>
                  <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                    All Compliant
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {KKR_COVENANTS.map((covenant) => (
                    <div key={covenant.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${
                          covenant.status === 'compliant' ? 'bg-emerald-500/10' :
                          covenant.status === 'watch' ? 'bg-amber-500/10' :
                          covenant.status === 'near_breach' ? 'bg-orange-500/10' :
                          'bg-red-500/10'
                        }`}>
                          <Shield className={`w-4 h-4 ${
                            covenant.status === 'compliant' ? 'text-emerald-500' :
                            covenant.status === 'watch' ? 'text-amber-500' :
                            covenant.status === 'near_breach' ? 'text-orange-500' :
                            'text-red-500'
                          }`} />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{covenant.name}</p>
                          <p className="text-xs text-muted-foreground">{covenant.threshold}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-foreground">{covenant.currentValue}</p>
                        <Badge className={getStatusBadge(covenant.status)} variant="outline">
                          {covenant.status.replace('_', ' ').charAt(0).toUpperCase() + covenant.status.replace('_', ' ').slice(1)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Borrower Metrics */}
            <Card className="bg-card border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold">Borrower Metrics</CardTitle>
                  <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20">
                    Q3 2025
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase mb-1">ARR</p>
                    <p className="text-2xl font-semibold text-foreground">${(KKR_BORROWER.metrics.arr / 1000000).toFixed(0)}M</p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase mb-1">NRR</p>
                    <p className="text-2xl font-semibold text-foreground">{KKR_BORROWER.metrics.nrr}%</p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase mb-1">Gross Margin</p>
                    <p className="text-2xl font-semibold text-foreground">{KKR_BORROWER.metrics.grossMargin}%</p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase mb-1">EBITDA Margin</p>
                    <p className="text-2xl font-semibold text-foreground">{KKR_BORROWER.metrics.ebitdaMargin}%</p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase mb-1">LTM Revenue</p>
                    <p className="text-2xl font-semibold text-foreground">${(KKR_BORROWER.metrics.revenue / 1000000).toFixed(0)}M</p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase mb-1">LTM FCF</p>
                    <p className="text-2xl font-semibold text-foreground">${(KKR_BORROWER.metrics.fcf / 1000000).toFixed(0)}M</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </>
      ) : (
        /* Analytics View */
        <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Facility Utilization Chart */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Facility Utilization</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={facilityData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" tickFormatter={(v) => `$${v}M`} />
                    <YAxis type="category" dataKey="name" width={80} />
                    <Tooltip 
                      formatter={(value: number) => [`$${value}M`, '']}
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="drawn" name="Drawn" fill={CHART_COLORS.primary} stackId="a" />
                    <Bar dataKey="available" name="Available" fill={CHART_COLORS.compliant} stackId="a" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Financial Projections */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Financial Projections</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={financialData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="year" />
                    <YAxis tickFormatter={(v) => `$${v}M`} />
                    <Tooltip 
                      formatter={(value: number) => [`$${value}M`, '']}
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="revenue" name="Revenue" fill={CHART_COLORS.primary} />
                    <Bar dataKey="ebitda" name="EBITDA" fill={CHART_COLORS.secondary} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Covenant Status Pie */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Covenant Status Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={covenantStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {covenantStatusData.map((entry, index) => (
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
            </CardContent>
          </Card>

          {/* Key Deal Terms */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Key Deal Terms</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
                  <span className="text-muted-foreground">Pricing (Unitranche)</span>
                  <span className="font-medium">SOFR + 6.00% (0.50% floor)</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
                  <span className="text-muted-foreground">OID</span>
                  <span className="font-medium">2.00%</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
                  <span className="text-muted-foreground">Upfront Fee</span>
                  <span className="font-medium">1.00%</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
                  <span className="text-muted-foreground">Call Protection</span>
                  <span className="font-medium">102/101/100</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
                  <span className="text-muted-foreground">Amortization</span>
                  <span className="font-medium">1.0% p.a. (from 2027)</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
                  <span className="text-muted-foreground">Target Close</span>
                  <span className="font-medium">February 13, 2026</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* New Deal Dialog */}
      <UnifiedNewDealDialog 
        open={newDealDialogOpen} 
        onOpenChange={setNewDealDialogOpen}
        defaultModule="credit"
        onDealCreated={refetch}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Facility</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{facilityToDelete?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
