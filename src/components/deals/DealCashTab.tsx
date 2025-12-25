import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Wallet,
  Building2,
  Users,
  AlertTriangle,
  CheckCircle2,
  Settings2,
  Filter,
  Download,
  RefreshCw,
  ChevronRight,
  ChevronDown,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  X,
  Sparkles,
  Calendar,
  PieChart,
  BarChart3,
  Layers,
  Target,
  Shield,
  Banknote,
  CreditCard,
  ArrowRightLeft,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
} from 'recharts';
import { cn } from '@/lib/utils';
import { useOntologyStore } from '@/lib/ontology/store';
import { useCashOntology } from '@/hooks/useOntologyTabs';

interface DealCashTabProps {
  dealId: string;
}

interface MetricConfig {
  id: string;
  label: string;
  visible: boolean;
  order: number;
  size: 'small' | 'medium' | 'large';
}

interface CashFlowItem {
  id: string;
  type: 'inflow' | 'outflow';
  category: string;
  description: string;
  amount: number;
  date: string;
  status: 'completed' | 'pending' | 'scheduled';
  party?: string;
  reference?: string;
}

const generateCashData = (dealId: string) => {
  const baseAmount = 450000000;
  
  return {
    summary: {
      totalConsideration: baseAmount,
      cashAtClose: baseAmount * 0.85,
      escrowHeld: baseAmount * 0.10,
      holdbackReserve: baseAmount * 0.05,
      disbursed: baseAmount * 0.72,
      pending: baseAmount * 0.13,
      available: baseAmount * 0.15,
    },
    sources: [
      { name: 'Buyer Cash', amount: baseAmount * 0.60, color: '#3B82F6' },
      { name: 'Debt Financing', amount: baseAmount * 0.30, color: '#10B981' },
      { name: 'Rollover Equity', amount: baseAmount * 0.08, color: '#8B5CF6' },
      { name: 'Seller Note', amount: baseAmount * 0.02, color: '#F59E0B' },
    ],
    uses: [
      { name: 'Shareholder Proceeds', amount: baseAmount * 0.65, color: '#3B82F6' },
      { name: 'Option Payouts', amount: baseAmount * 0.08, color: '#10B981' },
      { name: 'Transaction Expenses', amount: baseAmount * 0.04, color: '#EF4444' },
      { name: 'Escrow Deposit', amount: baseAmount * 0.10, color: '#F59E0B' },
      { name: 'Debt Payoff', amount: baseAmount * 0.08, color: '#6366F1' },
      { name: 'Holdback', amount: baseAmount * 0.05, color: '#EC4899' },
    ],
    timeline: [
      { date: 'Dec 15', inflow: 270, outflow: 0, balance: 270 },
      { date: 'Dec 16', inflow: 135, outflow: 45, balance: 360 },
      { date: 'Dec 17', inflow: 45, outflow: 180, balance: 225 },
      { date: 'Dec 18', inflow: 0, outflow: 90, balance: 135 },
      { date: 'Dec 19', inflow: 0, outflow: 67.5, balance: 67.5 },
      { date: 'Dec 20', inflow: 0, outflow: 22.5, balance: 45 },
    ],
    flows: [
      { id: '1', type: 'inflow', category: 'Buyer Funding', description: 'Initial wire from Apex Holdings', amount: 270000000, date: '2024-12-15', status: 'completed', party: 'Apex Holdings LLC', reference: 'WIRE-2024-001' },
      { id: '2', type: 'inflow', category: 'Debt Draw', description: 'Term loan funding from JPMorgan', amount: 135000000, date: '2024-12-16', status: 'completed', party: 'JPMorgan Chase', reference: 'LOAN-2024-001' },
      { id: '3', type: 'outflow', category: 'Shareholder', description: 'Pro-rata distribution to common shareholders', amount: 180000000, date: '2024-12-17', status: 'completed', party: 'Multiple Recipients', reference: 'DIST-2024-001' },
      { id: '4', type: 'outflow', category: 'Escrow', description: 'Escrow deposit to Computershare', amount: 45000000, date: '2024-12-16', status: 'completed', party: 'Computershare Trust', reference: 'ESC-2024-001' },
      { id: '5', type: 'outflow', category: 'Options', description: 'Option holder payouts', amount: 36000000, date: '2024-12-18', status: 'pending', party: 'Option Holders', reference: 'OPT-2024-001' },
      { id: '6', type: 'outflow', category: 'Expenses', description: 'Transaction advisory fees', amount: 18000000, date: '2024-12-18', status: 'pending', party: 'Goldman Sachs', reference: 'FEE-2024-001' },
      { id: '7', type: 'outflow', category: 'Debt Payoff', description: 'Existing credit facility payoff', amount: 36000000, date: '2024-12-19', status: 'scheduled', party: 'Bank of America', reference: 'PAY-2024-001' },
      { id: '8', type: 'inflow', category: 'Rollover', description: 'Management rollover contribution', amount: 36000000, date: '2024-12-17', status: 'completed', party: 'Management Team', reference: 'ROLL-2024-001' },
    ] as CashFlowItem[],
    metrics: {
      disbursementRate: 72,
      avgProcessingTime: 1.2,
      pendingApprovals: 3,
      blockedPayments: 1,
      completedWires: 47,
      scheduledWires: 12,
    },
  };
};

const defaultMetrics: MetricConfig[] = [
  { id: 'total', label: 'Total Consideration', visible: true, order: 0, size: 'large' },
  { id: 'disbursed', label: 'Disbursed', visible: true, order: 1, size: 'medium' },
  { id: 'pending', label: 'Pending', visible: true, order: 2, size: 'medium' },
  { id: 'escrow', label: 'Escrow Held', visible: true, order: 3, size: 'small' },
  { id: 'holdback', label: 'Holdback', visible: true, order: 4, size: 'small' },
  { id: 'available', label: 'Available', visible: true, order: 5, size: 'small' },
];

const formatCurrency = (value: number, compact = false) => {
  if (compact) {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export function DealCashTab({ dealId }: DealCashTabProps) {
  const [metrics, setMetrics] = useState<MetricConfig[]>(defaultMetrics);
  const [viewMode, setViewMode] = useState<'overview' | 'flows' | 'sources'>('overview');
  const [showSettings, setShowSettings] = useState(false);
  const [flowFilter, setFlowFilter] = useState<'all' | 'inflow' | 'outflow'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending' | 'scheduled'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['summary', 'timeline']));

  const { objects } = useOntologyStore();
  
  // Ontology data integration
  const {
    cashSummary: ontologyCash,
    paymentsByStatus,
    blockedPayments,
    totalBlockedAmount,
    blockedCount,
    allPayments,
  } = useCashOntology();
  
  // Use ontology data if available, otherwise fall back to generated data
  const data = useMemo(() => {
    const generated = generateCashData(dealId);
    
    // If we have ontology data, merge it with generated data
    if (ontologyCash.totalConsideration > 0) {
      return {
        ...generated,
        summary: {
          totalConsideration: ontologyCash.totalConsideration,
          cashAtClose: ontologyCash.totalConsideration * 0.85,
          escrowHeld: ontologyCash.escrowTotal,
          holdbackReserve: ontologyCash.holdbackTotal,
          disbursed: ontologyCash.disbursed,
          pending: ontologyCash.pending,
          available: ontologyCash.totalConsideration - ontologyCash.disbursed - ontologyCash.pending,
        },
        metrics: {
          ...generated.metrics,
          blockedPayments: blockedCount,
          disbursementRate: ontologyCash.totalConsideration > 0 
            ? Math.round((ontologyCash.disbursed / ontologyCash.totalConsideration) * 100)
            : 0,
        },
      };
    }
    
    return generated;
  }, [dealId, ontologyCash, blockedCount]);

  const visibleMetrics = useMemo(() => 
    metrics.filter(m => m.visible).sort((a, b) => a.order - b.order),
    [metrics]
  );

  const filteredFlows = useMemo(() => {
    return data.flows.filter(flow => {
      if (flowFilter !== 'all' && flow.type !== flowFilter) return false;
      if (statusFilter !== 'all' && flow.status !== statusFilter) return false;
      return true;
    });
  }, [data.flows, flowFilter, statusFilter]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  };

  const toggleMetric = (id: string) => {
    setMetrics(prev => prev.map(m => 
      m.id === id ? { ...m, visible: !m.visible } : m
    ));
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-emerald-500 bg-emerald-500/10';
      case 'pending': return 'text-amber-500 bg-amber-500/10';
      case 'scheduled': return 'text-blue-500 bg-blue-500/10';
      default: return 'text-muted-foreground bg-muted';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="h-4 w-4" />;
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'scheduled': return <Calendar className="h-4 w-4" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as typeof viewMode)}>
            <TabsList className="bg-muted/50">
              <TabsTrigger value="overview" className="gap-2">
                <PieChart className="h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="flows" className="gap-2">
                <ArrowRightLeft className="h-4 w-4" />
                Cash Flows
              </TabsTrigger>
              <TabsTrigger value="sources" className="gap-2">
                <Layers className="h-4 w-4" />
                Sources & Uses
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="flex items-center gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                >
                  <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Refresh data</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Flow Type</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={flowFilter === 'all'}
                onCheckedChange={() => setFlowFilter('all')}
              >
                All Flows
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={flowFilter === 'inflow'}
                onCheckedChange={() => setFlowFilter('inflow')}
              >
                Inflows Only
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={flowFilter === 'outflow'}
                onCheckedChange={() => setFlowFilter('outflow')}
              >
                Outflows Only
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Status</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={statusFilter === 'all'}
                onCheckedChange={() => setStatusFilter('all')}
              >
                All Status
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={statusFilter === 'completed'}
                onCheckedChange={() => setStatusFilter('completed')}
              >
                Completed
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={statusFilter === 'pending'}
                onCheckedChange={() => setStatusFilter('pending')}
              >
                Pending
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={statusFilter === 'scheduled'}
                onCheckedChange={() => setStatusFilter('scheduled')}
              >
                Scheduled
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Sheet open={showSettings} onOpenChange={setShowSettings}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm">
                <Settings2 className="h-4 w-4 mr-2" />
                Customize
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Customize Dashboard</SheetTitle>
                <SheetDescription>
                  Configure which metrics and sections to display
                </SheetDescription>
              </SheetHeader>
              <div className="mt-6 space-y-6">
                <div>
                  <h4 className="text-sm font-medium mb-3">Visible Metrics</h4>
                  <div className="space-y-3">
                    {metrics.map((metric) => (
                      <div key={metric.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                          <Label htmlFor={metric.id} className="cursor-pointer">
                            {metric.label}
                          </Label>
                        </div>
                        <Switch
                          id={metric.id}
                          checked={metric.visible}
                          onCheckedChange={() => toggleMetric(metric.id)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <Separator />
                <div>
                  <h4 className="text-sm font-medium mb-3">Display Options</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Show timeline chart</Label>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Compact numbers</Label>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Auto-refresh (30s)</Label>
                      <Switch />
                    </div>
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <AnimatePresence mode="wait">
        {viewMode === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Key Metrics Grid */}
            <div className="grid grid-cols-6 gap-4">
              {visibleMetrics.map((metric, index) => {
                const getValue = () => {
                  switch (metric.id) {
                    case 'total': return data.summary.totalConsideration;
                    case 'disbursed': return data.summary.disbursed;
                    case 'pending': return data.summary.pending;
                    case 'escrow': return data.summary.escrowHeld;
                    case 'holdback': return data.summary.holdbackReserve;
                    case 'available': return data.summary.available;
                    default: return 0;
                  }
                };
                const value = getValue();
                
                return (
                  <motion.div
                    key={metric.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    className={cn(
                      "col-span-1",
                      metric.size === 'large' && "col-span-2",
                      metric.size === 'medium' && "col-span-2"
                    )}
                  >
                    <Card className={cn(
                      "relative overflow-hidden transition-all hover:shadow-md",
                      metric.size === 'large' && "bg-gradient-to-br from-primary/5 to-primary/10"
                    )}>
                      <CardContent className={cn(
                        "p-4",
                        metric.size === 'large' && "p-6"
                      )}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            {metric.label}
                          </span>
                          {metric.id === 'disbursed' && (
                            <Badge variant="outline" className="text-emerald-500 border-emerald-500/30">
                              {data.metrics.disbursementRate}%
                            </Badge>
                          )}
                          {metric.id === 'pending' && data.metrics.pendingApprovals > 0 && (
                            <Badge variant="outline" className="text-amber-500 border-amber-500/30">
                              {data.metrics.pendingApprovals} pending
                            </Badge>
                          )}
                        </div>
                        <div className={cn(
                          "font-bold tracking-tight",
                          metric.size === 'large' ? "text-4xl" : metric.size === 'medium' ? "text-2xl" : "text-xl"
                        )}>
                          {formatCurrency(value, true)}
                        </div>
                        {metric.size === 'large' && (
                          <div className="mt-4">
                            <Progress 
                              value={data.metrics.disbursementRate} 
                              className="h-2"
                            />
                            <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                              <span>Disbursed: {formatCurrency(data.summary.disbursed, true)}</span>
                              <span>Remaining: {formatCurrency(data.summary.totalConsideration - data.summary.disbursed, true)}</span>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            {/* Timeline Chart */}
            <Card>
              <CardHeader 
                className="cursor-pointer"
                onClick={() => toggleSection('timeline')}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {expandedSections.has('timeline') ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                    <CardTitle className="text-base">Cash Flow Timeline</CardTitle>
                  </div>
                  <Badge variant="outline">Last 7 days</Badge>
                </div>
              </CardHeader>
              <AnimatePresence>
                {expandedSections.has('timeline') && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    <CardContent>
                      <div className="h-[280px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={data.timeline}>
                            <defs>
                              <linearGradient id="inflowGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                              </linearGradient>
                              <linearGradient id="outflowGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis 
                              dataKey="date" 
                              tick={{ fontSize: 12 }}
                              tickLine={false}
                              axisLine={false}
                            />
                            <YAxis 
                              tick={{ fontSize: 12 }}
                              tickLine={false}
                              axisLine={false}
                              tickFormatter={(v) => `$${v}M`}
                            />
                            <RechartsTooltip
                              content={({ active, payload, label }) => {
                                if (active && payload && payload.length) {
                                  return (
                                    <div className="bg-popover border rounded-lg shadow-lg p-3">
                                      <p className="font-medium mb-2">{label}</p>
                                      {payload.map((entry: any, index: number) => (
                                        <div key={index} className="flex items-center gap-2 text-sm">
                                          <div 
                                            className="w-3 h-3 rounded-full"
                                            style={{ backgroundColor: entry.color }}
                                          />
                                          <span className="text-muted-foreground">{entry.name}:</span>
                                          <span className="font-medium">${entry.value}M</span>
                                        </div>
                                      ))}
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="inflow"
                              name="Inflows"
                              stroke="#10B981"
                              fill="url(#inflowGradient)"
                              strokeWidth={2}
                            />
                            <Area
                              type="monotone"
                              dataKey="outflow"
                              name="Outflows"
                              stroke="#EF4444"
                              fill="url(#outflowGradient)"
                              strokeWidth={2}
                            />
                            <Line
                              type="monotone"
                              dataKey="balance"
                              name="Balance"
                              stroke="#3B82F6"
                              strokeWidth={2}
                              dot={false}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>

            {/* Quick Stats Row */}
            <div className="grid grid-cols-4 gap-4">
              <Card className="bg-emerald-500/5 border-emerald-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-500/10">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold">{data.metrics.completedWires}</div>
                      <div className="text-xs text-muted-foreground">Completed Wires</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-amber-500/5 border-amber-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-amber-500/10">
                      <Clock className="h-5 w-5 text-amber-500" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold">{data.metrics.pendingApprovals}</div>
                      <div className="text-xs text-muted-foreground">Pending Approvals</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-blue-500/5 border-blue-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-500/10">
                      <Calendar className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold">{data.metrics.scheduledWires}</div>
                      <div className="text-xs text-muted-foreground">Scheduled Wires</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-red-500/5 border-red-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-red-500/10">
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold">{data.metrics.blockedPayments}</div>
                      <div className="text-xs text-muted-foreground">Blocked Payments</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        )}

        {viewMode === 'flows' && (
          <motion.div
            key="flows"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Flow Summary Cards */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <Card className="bg-emerald-500/5 border-emerald-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                        Total Inflows
                      </div>
                      <div className="text-2xl font-bold text-emerald-600">
                        {formatCurrency(
                          data.flows.filter(f => f.type === 'inflow').reduce((sum, f) => sum + f.amount, 0),
                          true
                        )}
                      </div>
                    </div>
                    <ArrowDownRight className="h-8 w-8 text-emerald-500/30" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-red-500/5 border-red-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                        Total Outflows
                      </div>
                      <div className="text-2xl font-bold text-red-600">
                        {formatCurrency(
                          data.flows.filter(f => f.type === 'outflow').reduce((sum, f) => sum + f.amount, 0),
                          true
                        )}
                      </div>
                    </div>
                    <ArrowUpRight className="h-8 w-8 text-red-500/30" />
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-blue-500/5 border-blue-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                        Net Position
                      </div>
                      <div className="text-2xl font-bold text-blue-600">
                        {formatCurrency(
                          data.flows.filter(f => f.type === 'inflow').reduce((sum, f) => sum + f.amount, 0) -
                          data.flows.filter(f => f.type === 'outflow').reduce((sum, f) => sum + f.amount, 0),
                          true
                        )}
                      </div>
                    </div>
                    <Wallet className="h-8 w-8 text-blue-500/30" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Cash Flow List */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Transaction History</CardTitle>
                  <Badge variant="outline">{filteredFlows.length} transactions</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px] pr-4">
                  <div className="space-y-3">
                    {filteredFlows.map((flow, index) => (
                      <motion.div
                        key={flow.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                      >
                        <Dialog>
                          <DialogTrigger asChild>
                            <div 
                              className={cn(
                                "p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md",
                                flow.type === 'inflow' 
                                  ? "bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40"
                                  : "bg-red-500/5 border-red-500/20 hover:border-red-500/40"
                              )}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className={cn(
                                    "p-2 rounded-lg",
                                    flow.type === 'inflow' ? "bg-emerald-500/10" : "bg-red-500/10"
                                  )}>
                                    {flow.type === 'inflow' ? (
                                      <ArrowDownRight className="h-5 w-5 text-emerald-500" />
                                    ) : (
                                      <ArrowUpRight className="h-5 w-5 text-red-500" />
                                    )}
                                  </div>
                                  <div>
                                    <div className="font-medium">{flow.description}</div>
                                    <div className="text-sm text-muted-foreground flex items-center gap-2">
                                      <span>{flow.category}</span>
                                      <span>•</span>
                                      <span>{flow.party}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className={cn(
                                    "text-lg font-bold",
                                    flow.type === 'inflow' ? "text-emerald-600" : "text-red-600"
                                  )}>
                                    {flow.type === 'inflow' ? '+' : '-'}{formatCurrency(flow.amount, true)}
                                  </div>
                                  <div className="flex items-center gap-2 justify-end">
                                    <Badge className={cn("text-xs", getStatusColor(flow.status))}>
                                      {getStatusIcon(flow.status)}
                                      <span className="ml-1">{flow.status}</span>
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">{flow.date}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </DialogTrigger>
                          <DialogContent className="max-w-lg">
                            <DialogHeader>
                              <DialogTitle>Transaction Details</DialogTitle>
                              <DialogDescription>
                                Reference: {flow.reference}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 mt-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-muted-foreground">Type</Label>
                                  <div className="font-medium capitalize">{flow.type}</div>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Category</Label>
                                  <div className="font-medium">{flow.category}</div>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Amount</Label>
                                  <div className={cn(
                                    "font-bold text-lg",
                                    flow.type === 'inflow' ? "text-emerald-600" : "text-red-600"
                                  )}>
                                    {formatCurrency(flow.amount)}
                                  </div>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Status</Label>
                                  <Badge className={cn("mt-1", getStatusColor(flow.status))}>
                                    {flow.status}
                                  </Badge>
                                </div>
                                <div className="col-span-2">
                                  <Label className="text-muted-foreground">Counterparty</Label>
                                  <div className="font-medium">{flow.party}</div>
                                </div>
                                <div className="col-span-2">
                                  <Label className="text-muted-foreground">Description</Label>
                                  <div className="font-medium">{flow.description}</div>
                                </div>
                              </div>
                              <Separator />
                              <div className="flex gap-2">
                                <Button variant="outline" className="flex-1">
                                  <Download className="h-4 w-4 mr-2" />
                                  Download Receipt
                                </Button>
                                <Button className="flex-1">
                                  View in Ledger
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {viewMode === 'sources' && (
          <motion.div
            key="sources"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-2 gap-6"
          >
            {/* Sources */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ArrowDownRight className="h-5 w-5 text-emerald-500" />
                  Sources of Funds
                </CardTitle>
                <CardDescription>
                  Total: {formatCurrency(data.sources.reduce((sum, s) => sum + s.amount, 0))}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[250px] mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={data.sources}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="amount"
                        nameKey="name"
                      >
                        {data.sources.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        formatter={(value: number) => formatCurrency(value)}
                      />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3">
                  {data.sources.map((source, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: source.color }}
                        />
                        <span className="text-sm">{source.name}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{formatCurrency(source.amount, true)}</div>
                        <div className="text-xs text-muted-foreground">
                          {((source.amount / data.summary.totalConsideration) * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Uses */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ArrowUpRight className="h-5 w-5 text-red-500" />
                  Uses of Funds
                </CardTitle>
                <CardDescription>
                  Total: {formatCurrency(data.uses.reduce((sum, u) => sum + u.amount, 0))}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[250px] mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.uses} layout="vertical">
                      <XAxis type="number" tickFormatter={(v) => `$${(v / 1e6).toFixed(0)}M`} />
                      <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                      <RechartsTooltip
                        formatter={(value: number) => formatCurrency(value)}
                      />
                      <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                        {data.uses.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3">
                  {data.uses.map((use, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: use.color }}
                        />
                        <span className="text-sm">{use.name}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{formatCurrency(use.amount, true)}</div>
                        <div className="text-xs text-muted-foreground">
                          {((use.amount / data.summary.totalConsideration) * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
