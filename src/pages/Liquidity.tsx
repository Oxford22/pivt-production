import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Wallet,
  BarChart3,
  ShoppingCart,
  Calculator,
  ExternalLink,
  Shield,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { toast } from "sonner";
import { BentoCard, BentoStat, BentoGrid } from "@/components/ui/bento-card";
import { StatDisplay } from "@/components/ui/stat-display";
import { SlideToExecute } from "@/components/ui/slide-to-execute";
import { cn } from "@/lib/utils";
import { useDeal } from "@/contexts/DealContext";
import { getDemoRecipientsByDealId, getDealStats } from "@/data/realMnADemoData";

// Default KPI data
const defaultKpiData = {
  totalFloat: 28500000,
  earlyPayoutVolume: 4200000,
  interestEarned: 142500,
  advanceFees: 147000,
  avgDaysOutstanding: 5.8,
};

const floatTimelineData = [
  { date: "Oct 1", float: 35000000 },
  { date: "Oct 5", float: 33200000 },
  { date: "Oct 10", float: 32900000 },
  { date: "Oct 15", float: 33200000 },
  { date: "Oct 20", float: 33900000 },
  { date: "Oct 25", float: 32900000 },
  { date: "Oct 30", float: 33200000 },
  { date: "Nov 5", float: 32400000 },
  { date: "Nov 10", float: 31200000 },
  { date: "Nov 14", float: 28500000 },
];

const earlyPayoutUptakeData = [
  { deal: "Acme Corp", standard: 18.5, earlyPayout: 2.1 },
  { deal: "Tech Merger", standard: 8.2, earlyPayout: 1.8 },
  { deal: "Healthcare", standard: 12.0, earlyPayout: 0.3 },
  { deal: "Retail", standard: 5.5, earlyPayout: 0 },
  { deal: "Energy", standard: 15.2, earlyPayout: 2.5 },
  { deal: "Financial", standard: 9.8, earlyPayout: 1.2 },
];

const cashflowForecastData = [
  { date: "Nov 15", inflow: 2.4, outflow: 1.8 },
  { date: "Nov 18", inflow: 3.5, outflow: 2.8 },
  { date: "Nov 21", inflow: 0.9, outflow: 0.6 },
  { date: "Nov 24", inflow: 1.5, outflow: 2.4 },
  { date: "Nov 27", inflow: 3.8, outflow: 2.7 },
  { date: "Nov 30", inflow: 2.2, outflow: 1.6 },
  { date: "Dec 3", inflow: 5.0, outflow: 4.2 },
];

const secondaryMarketOffers = [
  { id: "1", seller: "Atlas Capital Fund", deal: "Acme Corp Acquisition", nominal: 2400000, price: 2352000, discount: 2.0, status: "open", daysToSettlement: 12 },
  { id: "2", seller: "John Smith", deal: "Tech Merger Q4", nominal: 125000, price: 122500, discount: 2.0, status: "pending", daysToSettlement: 8 },
  { id: "3", seller: "Oakridge Partners", deal: "Healthcare Consolidation", nominal: 850000, price: 833000, discount: 2.0, status: "completed", daysToSettlement: 0 },
  { id: "4", seller: "Morgan Equity", deal: "Energy Sector Deal", nominal: 3200000, price: 3136000, discount: 2.0, status: "open", daysToSettlement: 15 },
  { id: "5", seller: "Sarah Johnson", deal: "Financial Services", nominal: 580000, price: 568400, discount: 2.0, status: "pending", daysToSettlement: 6 },
  { id: "6", seller: "BlueSky Investments", deal: "Manufacturing Corp", nominal: 1750000, price: 1715000, discount: 2.0, status: "open", daysToSettlement: 18 },
];

export default function Liquidity() {
  const { selectedDeal } = useDeal();
  const [selectedOffer, setSelectedOffer] = useState<typeof secondaryMarketOffers[0] | null>(null);
  const [tradeDialogOpen, setTradeDialogOpen] = useState(false);
  const [yieldAmount, setYieldAmount] = useState("10000000");
  const [yieldDays, setYieldDays] = useState("7");

  // Deal-specific data
  const dealStats = selectedDeal ? getDealStats(selectedDeal.id) : null;
  const dealRecipients = selectedDeal ? getDemoRecipientsByDealId(selectedDeal.id) : [];

  // Compute deal-specific KPIs
  const dealKpis = useMemo(() => {
    if (!selectedDeal || !dealStats) return defaultKpiData;
    const escrowAmount = selectedDeal.consideration * (selectedDeal.escrowPercentage / 100);
    return {
      totalFloat: escrowAmount,
      earlyPayoutVolume: dealStats.totalNetAmount * 0.15,
      interestEarned: escrowAmount * 0.005,
      advanceFees: dealStats.totalRecipients * 500,
      avgDaysOutstanding: 5.8,
    };
  }, [selectedDeal, dealStats]);

  const calculateYield = () => {
    const amount = parseFloat(yieldAmount) || 0;
    const days = parseFloat(yieldDays) || 0;
    const annualRate = 0.031;
    const dailyRate = annualRate / 365;
    const interest = amount * dailyRate * days;
    return { amount, days, interest, annualizedRate: annualRate * 100 };
  };

  const yieldCalc = calculateYield();

  const handleViewTrade = (offer: typeof secondaryMarketOffers[0]) => {
    setSelectedOffer(offer);
    setTradeDialogOpen(true);
  };

  const handleConfirmTrade = async () => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    toast.success(`Trade executed for ${selectedOffer?.deal}`);
    setTradeDialogOpen(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open":
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase bg-accent/10 text-accent">Open</span>;
      case "pending":
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase bg-warning/10 text-warning">Pending</span>;
      case "completed":
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase bg-success/10 text-success">Completed</span>;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header - Massive thin typography */}
      <div className="max-w-[1600px] mx-auto px-8 pt-12 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        >
          <div className="flex items-center gap-3">
            <span className="label-caps text-muted-foreground">Treasury Operations</span>
            {selectedDeal && <Badge variant="outline" className="text-xs">{selectedDeal.name}</Badge>}
          </div>
          <h1 className="text-5xl font-extralight tracking-tight text-foreground mt-2">
            Liquidity
          </h1>
        </motion.div>
      </div>

      {/* Bento Grid KPIs */}
      <div className="max-w-[1600px] mx-auto px-8 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.4, 0, 0.2, 1] }}
        >
          <BentoGrid columns={3}>
            {/* Total Float - Primary metric */}
            <BentoCard size="large" className="row-span-2">
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between">
                  <span className="label-caps">Total Float</span>
                  <Wallet className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  <p className="stat-massive">${(dealKpis.totalFloat / 1000000).toFixed(1)}<span className="text-3xl font-light text-muted-foreground">M</span></p>
                  <p className="text-sm text-muted-foreground mt-2">Capital under management</p>
                </div>
                <div className="flex items-center gap-2 pt-4 border-t border-border/40">
                  <ArrowUpRight className="w-4 h-4 text-success" />
                  <span className="text-sm text-success font-medium">+2.4% from last week</span>
                </div>
              </div>
            </BentoCard>

            {/* Early Payout Volume */}
            <BentoCard>
              <BentoStat
                value={`$${(dealKpis.earlyPayoutVolume / 1000000).toFixed(1)}M`}
                label="Early Payouts"
                sublabel="This month"
                trend={{ value: "14.7% uptake", positive: true }}
              />
            </BentoCard>

            {/* Interest Earned */}
            <BentoCard>
              <BentoStat
                value={`$${(dealKpis.interestEarned / 1000).toFixed(0)}K`}
                label="Interest Earned"
                sublabel="MTD"
                trend={{ value: "3.1% APY", positive: true }}
              />
            </BentoCard>

            {/* Avg Days Outstanding */}
            <BentoCard>
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between">
                  <span className="label-caps">Avg Days Outstanding</span>
                  <Clock className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="flex-1 flex items-end">
                  <p className="stat-large">{dealKpis.avgDaysOutstanding}<span className="text-xl font-light text-muted-foreground ml-1">days</span></p>
                </div>
              </div>
            </BentoCard>

            {/* Advance Fees */}
            <BentoCard>
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between">
                  <span className="label-caps">Advance Fees</span>
                  <BarChart3 className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="flex-1 flex items-end">
                  <p className="stat-large">${(dealKpis.advanceFees / 1000).toFixed(0)}K</p>
                </div>
              </div>
            </BentoCard>
          </BentoGrid>
        </motion.div>
      </div>

      {/* Charts Section */}
      <div className="max-w-[1600px] mx-auto px-8 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className="grid grid-cols-2 gap-6"
        >
          {/* Float Timeline - Area Chart */}
          <div className="glass-card-ive p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="label-caps">Float Timeline</span>
                <p className="text-lg font-light mt-1">45-day trend</p>
              </div>
            </div>
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={floatTimelineData}>
                  <defs>
                    <linearGradient id="floatGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis 
                    hide 
                    domain={['dataMin - 2000000', 'dataMax + 2000000']}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '12px',
                      boxShadow: 'var(--shadow-lifted)',
                    }}
                    formatter={(value: number) => [`$${(value / 1000000).toFixed(1)}M`, 'Float']}
                  />
                  <Area
                    type="monotone"
                    dataKey="float"
                    stroke="hsl(var(--accent))"
                    strokeWidth={2}
                    fill="url(#floatGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Cashflow Forecast */}
          <div className="glass-card-ive p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="label-caps">Cashflow Forecast</span>
                <p className="text-lg font-light mt-1">Next 30 days</p>
              </div>
            </div>
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashflowForecastData} barGap={2}>
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '12px',
                      boxShadow: 'var(--shadow-lifted)',
                    }}
                    formatter={(value: number) => [`$${value.toFixed(1)}M`]}
                  />
                  <Bar 
                    dataKey="inflow" 
                    fill="hsl(var(--success))" 
                    radius={[6, 6, 0, 0]}
                    opacity={0.8}
                  />
                  <Bar 
                    dataKey="outflow" 
                    fill="hsl(var(--destructive))" 
                    radius={[6, 6, 0, 0]}
                    opacity={0.6}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-success" />
                <span className="text-xs text-muted-foreground">Inflow</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-destructive opacity-60" />
                <span className="text-xs text-muted-foreground">Outflow</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Yield Calculator */}
      <div className="max-w-[1600px] mx-auto px-8 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
        >
          <div className="glass-card-ive p-8">
            <div className="flex items-center gap-3 mb-6">
              <Calculator className="w-5 h-5 text-muted-foreground" />
              <span className="label-caps">Yield Calculator</span>
            </div>
            
            <div className="grid grid-cols-4 gap-8">
              <div className="space-y-3">
                <Label className="label-caps">Float Amount</Label>
                <Input
                  type="number"
                  value={yieldAmount}
                  onChange={(e) => setYieldAmount(e.target.value)}
                  className="squircle h-12 text-lg font-light"
                />
              </div>
              
              <div className="space-y-3">
                <Label className="label-caps">Days</Label>
                <Input
                  type="number"
                  value={yieldDays}
                  onChange={(e) => setYieldDays(e.target.value)}
                  className="squircle h-12 text-lg font-light"
                />
              </div>
              
              <div className="space-y-3">
                <Label className="label-caps">Interest Rate</Label>
                <div className="h-12 flex items-center">
                  <span className="stat-large">{yieldCalc.annualizedRate.toFixed(1)}%</span>
                  <span className="text-sm text-muted-foreground ml-2">APY</span>
                </div>
              </div>
              
              <div className="space-y-3">
                <Label className="label-caps">Projected Yield</Label>
                <div className="h-12 flex items-center">
                  <span className="stat-large text-success">${yieldCalc.interest.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Secondary Market Board */}
      <div className="max-w-[1600px] mx-auto px-8 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: [0.4, 0, 0.2, 1] }}
        >
          <div className="glass-card-ive overflow-hidden">
            <div className="p-6 border-b border-border/40">
              <div className="flex items-center justify-between">
                <div>
                  <span className="label-caps">Secondary Market</span>
                  <p className="text-lg font-light mt-1">Early settlement trades</p>
                </div>
                <Button variant="outline" className="squircle">
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  Post Offer
                </Button>
              </div>
            </div>
            
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-none">
                  <TableHead className="label-caps py-4">Seller</TableHead>
                  <TableHead className="label-caps py-4">Deal</TableHead>
                  <TableHead className="label-caps py-4 text-right">Nominal</TableHead>
                  <TableHead className="label-caps py-4 text-right">Price</TableHead>
                  <TableHead className="label-caps py-4 text-center">Discount</TableHead>
                  <TableHead className="label-caps py-4 text-center">Status</TableHead>
                  <TableHead className="label-caps py-4 text-right">Days</TableHead>
                  <TableHead className="label-caps py-4"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {secondaryMarketOffers.map((offer, i) => (
                  <motion.tr
                    key={offer.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.05 * i }}
                    className="group hover:bg-muted/30 transition-colors border-none cursor-pointer"
                    onClick={() => handleViewTrade(offer)}
                  >
                    <TableCell className="font-medium py-4">{offer.seller}</TableCell>
                    <TableCell className="text-muted-foreground py-4">{offer.deal}</TableCell>
                    <TableCell className="text-right tabular-nums py-4">${(offer.nominal / 1000000).toFixed(2)}M</TableCell>
                    <TableCell className="text-right tabular-nums py-4">${(offer.price / 1000000).toFixed(2)}M</TableCell>
                    <TableCell className="text-center py-4">
                      <span className="text-success font-medium">{offer.discount}%</span>
                    </TableCell>
                    <TableCell className="text-center py-4">{getStatusBadge(offer.status)}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground py-4">
                      {offer.daysToSettlement > 0 ? `${offer.daysToSettlement}d` : '—'}
                    </TableCell>
                    <TableCell className="py-4">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </motion.tr>
                ))}
              </TableBody>
            </Table>
          </div>
        </motion.div>
      </div>

      {/* Trade Dialog with SlideToExecute */}
      <Dialog open={tradeDialogOpen} onOpenChange={setTradeDialogOpen}>
        <DialogContent className="squircle-lg max-w-lg p-0 overflow-hidden">
          <div className="p-8">
            <DialogHeader className="text-left pb-6">
              <span className="label-caps text-muted-foreground">Trade Details</span>
              <DialogTitle className="text-2xl font-light mt-2">
                {selectedOffer?.deal}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Seller: {selectedOffer?.seller}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <span className="label-caps">Nominal Value</span>
                  <p className="stat-large mt-1">${((selectedOffer?.nominal || 0) / 1000000).toFixed(2)}M</p>
                </div>
                <div>
                  <span className="label-caps">Purchase Price</span>
                  <p className="stat-large mt-1 text-success">${((selectedOffer?.price || 0) / 1000000).toFixed(2)}M</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4 p-4 bg-success/5 rounded-squircle border border-success/20">
                <TrendingUp className="w-5 h-5 text-success" />
                <div>
                  <p className="font-medium">You save ${(((selectedOffer?.nominal || 0) - (selectedOffer?.price || 0)) / 1000).toFixed(0)}K</p>
                  <p className="text-sm text-muted-foreground">{selectedOffer?.discount}% discount • {selectedOffer?.daysToSettlement} days early</p>
                </div>
              </div>

              <div className="pt-4">
                <SlideToExecute
                  onExecute={handleConfirmTrade}
                  label="Slide to Purchase"
                  executedLabel="Trade Executed"
                  amount={`$${((selectedOffer?.price || 0) / 1000000).toFixed(2)}M`}
                  disabled={selectedOffer?.status === 'completed'}
                />
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
