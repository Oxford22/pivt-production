import { useState, useEffect } from "react";
import { 
  Filter, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Shield, 
  FileCheck, 
  AlertTriangle,
  MessageSquare,
  RotateCw,
  FileText,
  DollarSign,
  AlertCircle,
  Download,
  Zap,
  Bell
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

// Mock payment data with extended fields - Generate many more entries
const generateMockPayments = () => {
  const recipients = ["Atlas Capital Fund", "John Smith", "Vertex Investments LLC", "Morgan Equity Partners", 
    "Sarah Johnson", "BlueSky Investments", "David Chen", "Westbridge Capital", "Emily Rodriguez", 
    "Sterling Partners", "Michael Wong", "Redwood Advisors", "Jennifer Lee", "Cascade Fund", 
    "Robert Taylor", "Northstar Capital", "Amanda White", "Evergreen Holdings", "Thomas Brown", "Silverstone Partners"];
  const banks = ["JPMorgan Chase", "Wells Fargo", "Bank of America", "Citi", "HSBC", "Deutsche Bank", "BNP Paribas", "Barclays"];
  const deals = ["Acme Corp Acquisition", "Tech Merger Q4", "Healthcare Consolidation", "Energy Sector Deal", 
    "Financial Services Merger", "Manufacturing Corp", "Real Estate Portfolio", "Telecom Deal", 
    "Pharma Acquisition", "Consumer Goods", "Industrial Corp", "Software SaaS"];
  const statuses = ["completed", "pending", "failed", "in-progress"];
  
  return Array.from({ length: 50 }, (_, i) => ({
    id: String(i + 1),
    recipient: recipients[i % recipients.length],
    amount: Math.floor(Math.random() * 4000000) + 100000,
    currency: "USD",
    bank: banks[i % banks.length],
    status: statuses[i % statuses.length],
    attempts: Math.floor(Math.random() * 3) + 1,
    lastEvent: ["Wire confirmed", "Awaiting counsel approval", "Bank routing error", "KYC verification"][i % 4],
    lastEventTime: `${Math.floor(Math.random() * 60)} min ago`,
    fraud: { 
      score: parseFloat((Math.random() * 0.3).toFixed(2)), 
      status: ["clear", "review", "flagged"][Math.floor(Math.random() * 3)] 
    },
    approvedBy: i % 3 === 0 ? "-" : ["Sarah Chen", "Michael Ross", "David Kim"][i % 3],
    kycComplete: i % 4 !== 0,
    taxComplete: i % 5 !== 0,
    approvalComplete: i % 3 !== 0,
    deal: deals[i % deals.length],
    timeline: [
      { event: "Payment initiated", time: `Nov 14, ${10 + (i % 3)}:15 AM`, user: "System" },
      { event: "Bank routing validated", time: `Nov 14, ${10 + (i % 3)}:16 AM`, user: "System" },
      { event: "Fraud check passed", time: `Nov 14, ${10 + (i % 3)}:17 AM`, user: "Compliance" },
      { event: "Wire sent", time: `Nov 14, ${10 + (i % 3)}:20 AM`, user: "Finance Team" },
      { event: "Wire confirmed", time: `Nov 14, ${10 + (i % 3)}:35 AM`, user: banks[i % banks.length] },
    ],
    messages: [
      { from: "Sarah Chen", message: "Payment approved. Proceed with wire.", time: `Nov 14, ${10 + (i % 3)}:14 AM` },
      { from: "Finance Team", message: `Wire sent via ${banks[i % banks.length]}. Reference: WR-2024-${4420 + i}.`, time: `Nov 14, ${10 + (i % 3)}:20 AM` },
    ],
    details: {
      recipientEmail: `contact${i}@${recipients[i % recipients.length].toLowerCase().replace(/\s+/g, '')}.com`,
      iban: `US${89370400440532013000 + i}`,
      swiftBic: ["CHASUS33", "WFBIUS6S", "BOFAUS3N", "CITIUS33"][i % 4],
      reference: `WR-2024-${4420 + i}`,
    },
  }));
};

const mockPayments = generateMockPayments();

// Mock recipient payment data
const mockRecipientData = {
  totalReceived: 2125000,
  inFlight: 450000,
  pendingVerification: 125000,
  avgSettlementTime: 3.2,
  deals: [
    { id: "1", name: "Acme Corp Acquisition", amount: 2400000, status: "processing", expectedDate: "Nov 20, 2025", settledDate: null },
    { id: "2", name: "Tech Merger Q4", amount: 125000, status: "pending", expectedDate: "Dec 15, 2025", settledDate: null },
    { id: "3", name: "Healthcare Consolidation", amount: 1200000, status: "settled", expectedDate: "Nov 1, 2025", settledDate: "Nov 1, 2025" },
    { id: "4", name: "Retail Acquisition", amount: 450000, status: "in-flight", expectedDate: "Nov 18, 2025", settledDate: null },
  ],
};

export default function Payments() {
  const [activeTab, setActiveTab] = useState("all-payments");
  const [selectedPayment, setSelectedPayment] = useState<typeof mockPayments[0] | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [earlyPayoutAmount, setEarlyPayoutAmount] = useState([50]);
  const [earlyPayoutDialogOpen, setEarlyPayoutDialogOpen] = useState(false);
  
  // Filters
  const [dealFilter, setDealFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [bankFilter, setBankFilter] = useState("all");
  const [currencyFilter, setCurrencyFilter] = useState("all");
  const [riskFilter, setRiskFilter] = useState("all");

  // Live streaming updates simulation
  const [streamingUpdates, setStreamingUpdates] = useState<string[]>([]);
  
  useEffect(() => {
    const interval = setInterval(() => {
      const updates = [
        "Wire confirmed for Atlas Capital Fund",
        "KYC verification completed for John Smith",
        "Payment approved by Sarah Chen",
        "Fraud check passed for Vertex Investments",
      ];
      setStreamingUpdates([updates[Math.floor(Math.random() * updates.length)]]);
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  // Filtered payments
  const filteredPayments = mockPayments.filter((payment) => {
    const matchesSearch = 
      payment.recipient.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payment.details.reference.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDeal = dealFilter === "all" || payment.deal === dealFilter;
    const matchesStatus = statusFilter === "all" || payment.status === statusFilter;
    const matchesBank = bankFilter === "all" || payment.bank === bankFilter;
    const matchesCurrency = currencyFilter === "all" || payment.currency === currencyFilter;
    const matchesRisk = riskFilter === "all" || 
      (riskFilter === "high" && payment.fraud.score > 0.1) ||
      (riskFilter === "low" && payment.fraud.score <= 0.1);
    
    return matchesSearch && matchesDeal && matchesStatus && matchesBank && matchesCurrency && matchesRisk;
  });

  const handleRowClick = (payment: typeof mockPayments[0]) => {
    setSelectedPayment(payment);
    setDrawerOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "text-emerald-600";
      case "settled": return "text-emerald-600 bg-emerald-500/10 border-emerald-500/20";
      case "processing": return "text-blue-600 bg-blue-500/10 border-blue-500/20";
      case "in-flight": return "text-blue-600 bg-blue-500/10 border-blue-500/20";
      case "pending": return "text-amber-600 bg-amber-500/10 border-amber-500/20";
      case "failed": return "text-red-600";
      default: return "text-muted-foreground bg-muted border-border";
    }
  };

  const getFraudColor = (score: number) => {
    if (score > 0.1) return "text-red-600";
    if (score > 0.05) return "text-amber-600";
    return "text-emerald-600";
  };

  const calculateEarlyPayoutFee = (percentage: number) => {
    const baseAmount = mockRecipientData.inFlight;
    const requestedAmount = (baseAmount * percentage) / 100;
    const feePercent = 3.5;
    const fee = (requestedAmount * feePercent) / 100;
    return { requested: requestedAmount, fee, receive: requestedAmount - fee };
  };

  const earlyPayoutCalc = calculateEarlyPayoutFee(earlyPayoutAmount[0]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/40">
        <div className="max-w-[1600px] mx-auto px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-light tracking-tight text-foreground">
                Payments
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Wire transfer operations and tracking
              </p>
            </div>
            
            {/* Live updates ticker */}
            {streamingUpdates.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/5 border border-blue-500/20 rounded text-xs text-blue-600 animate-fade-in">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 pulse" />
                {streamingUpdates[0]}
              </div>
            )}
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
            <TabsList className="bg-muted/50">
              <TabsTrigger value="all-payments" className="text-xs">All Payments</TabsTrigger>
              <TabsTrigger value="my-payments" className="text-xs">My Payments</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {activeTab === "all-payments" && (
        <>
          {/* Filters */}
          <div className="border-b border-border/40">
            <div className="max-w-[1600px] mx-auto px-8 py-4">
              <div className="grid grid-cols-6 gap-3">
            <Select value={dealFilter} onValueChange={setDealFilter}>
              <SelectTrigger className="h-9 text-xs border-border/40">
                <SelectValue placeholder="Deal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Deals</SelectItem>
                <SelectItem value="Acme Corp Acquisition">Acme Corp</SelectItem>
                <SelectItem value="Tech Merger Q4">Tech Merger</SelectItem>
                <SelectItem value="Healthcare Consolidation">Healthcare</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 text-xs border-border/40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={bankFilter} onValueChange={setBankFilter}>
              <SelectTrigger className="h-9 text-xs border-border/40">
                <SelectValue placeholder="Bank" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Banks</SelectItem>
                <SelectItem value="JPMorgan Chase">JPMorgan</SelectItem>
                <SelectItem value="Wells Fargo">Wells Fargo</SelectItem>
                <SelectItem value="Bank of America">BofA</SelectItem>
                <SelectItem value="HSBC">HSBC</SelectItem>
                <SelectItem value="Deutsche Bank">Deutsche</SelectItem>
              </SelectContent>
            </Select>

            <Select value={currencyFilter} onValueChange={setCurrencyFilter}>
              <SelectTrigger className="h-9 text-xs border-border/40">
                <SelectValue placeholder="Currency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Currencies</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
                <SelectItem value="GBP">GBP</SelectItem>
              </SelectContent>
            </Select>

            <Select value={riskFilter} onValueChange={setRiskFilter}>
              <SelectTrigger className="h-9 text-xs border-border/40">
                <SelectValue placeholder="Risk" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Risk Levels</SelectItem>
                <SelectItem value="low">Low Risk</SelectItem>
                <SelectItem value="high">High Risk</SelectItem>
              </SelectContent>
            </Select>

            <Input
              placeholder="Search payments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 text-xs border-border/40"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="max-w-[1600px] mx-auto px-8 py-6">
        <div className="border border-border/40 rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border/40 bg-muted/30">
                <TableHead className="text-xs font-medium">Recipient</TableHead>
                <TableHead className="text-xs font-medium text-right">Amount</TableHead>
                <TableHead className="text-xs font-medium">Currency</TableHead>
                <TableHead className="text-xs font-medium">Bank</TableHead>
                <TableHead className="text-xs font-medium">Status</TableHead>
                <TableHead className="text-xs font-medium text-center">Attempts</TableHead>
                <TableHead className="text-xs font-medium">Last Event</TableHead>
                <TableHead className="text-xs font-medium text-center">Fraud</TableHead>
                <TableHead className="text-xs font-medium">Approved By</TableHead>
                <TableHead className="text-xs font-medium w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments.map((payment) => (
                <TableRow
                  key={payment.id}
                  onClick={() => handleRowClick(payment)}
                  className="cursor-pointer border-border/40 hover:bg-muted/30 group"
                >
                  <TableCell className="font-medium text-sm">
                    <div className="flex items-center gap-2">
                      {/* Compliance icons */}
                      <div className="flex gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                        {payment.kycComplete ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <XCircle className="w-3 h-3 text-muted-foreground" />
                        )}
                        {payment.taxComplete ? (
                          <FileCheck className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <XCircle className="w-3 h-3 text-muted-foreground" />
                        )}
                        {payment.approvalComplete ? (
                          <Shield className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Clock className="w-3 h-3 text-amber-600" />
                        )}
                      </div>
                      <span>{payment.recipient}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-mono text-right tabular-nums">
                    {payment.amount.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {payment.currency}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {payment.bank}
                  </TableCell>
                  <TableCell>
                    <span className={`text-xs font-medium ${getStatusColor(payment.status)}`}>
                      {payment.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant="outline"
                      className={`text-xs ${
                        payment.attempts > 1 
                          ? "bg-amber-500/10 text-amber-600 border-amber-500/20" 
                          : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {payment.attempts}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs">
                      <div className="text-foreground">{payment.lastEvent}</div>
                      <div className="text-muted-foreground text-[10px] mt-0.5">
                        {payment.lastEventTime}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className={`text-xs font-mono ${getFraudColor(payment.fraud.score)}`}>
                      {(payment.fraud.score * 100).toFixed(1)}%
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {payment.approvedBy}
                  </TableCell>
                  <TableCell>
                    {/* Hover quick actions */}
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          toast.info("Opening audit trail...");
                        }}
                      >
                        <FileText className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          toast.info("Opening message composer...");
                        }}
                      >
                        <MessageSquare className="h-3 w-3" />
                      </Button>
                      {payment.status === "failed" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            toast.success("Retrying wire transfer...");
                          }}
                        >
                          <RotateCw className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {filteredPayments.length === 0 && (
          <div className="text-center py-12 text-muted-foreground text-sm">
            No payments found
          </div>
        )}
      </div>
        </>
      )}

      {activeTab === "my-payments" && (
        <div className="max-w-6xl mx-auto px-8 py-6">
          {/* Notification Banner */}
          <div className="mb-6 p-4 rounded-lg border border-blue-500/20 bg-blue-500/5">
            <div className="flex items-start gap-3">
              <Bell className="w-4 h-4 text-blue-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-foreground">
                  Funds scheduled for release tomorrow, 09:00 ET
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  $2,400,000 from Acme Corp Acquisition will be wired to your account ending in 3421
                </p>
              </div>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-4 gap-4 mb-8">
            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-normal">Total Received</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-light tabular-nums">${(mockRecipientData.totalReceived / 1000000).toFixed(2)}M</div>
                <div className="flex items-center gap-1 mt-2">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span className="text-xs text-emerald-600">All settled payments</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-normal">In Transit</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-light tabular-nums">${(mockRecipientData.inFlight / 1000).toLocaleString()}K</div>
                <div className="flex items-center gap-1 mt-2">
                  <Clock className="w-3 h-3 text-blue-600" />
                  <span className="text-xs text-blue-600">Expected within 2 days</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-normal">Pending Verification</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-light tabular-nums">${(mockRecipientData.pendingVerification / 1000).toLocaleString()}K</div>
                <div className="flex items-center gap-1 mt-2">
                  <AlertCircle className="w-3 h-3 text-amber-600" />
                  <span className="text-xs text-amber-600">Awaiting approval</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-normal">Avg Settlement Time</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-light tabular-nums">{mockRecipientData.avgSettlementTime}</span>
                  <span className="text-sm text-muted-foreground">days</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <DollarSign className="w-3 h-3 text-emerald-600" />
                  <span className="text-xs text-emerald-600">Faster than average</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* My Deals Table */}
          <Card className="border-border/40">
            <CardHeader>
              <CardTitle className="text-sm font-medium">My Payment Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border border-border/40 rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent border-border/40 bg-muted/30">
                      <TableHead className="text-xs font-normal">Deal</TableHead>
                      <TableHead className="text-xs font-normal text-right">Amount</TableHead>
                      <TableHead className="text-xs font-normal">Status</TableHead>
                      <TableHead className="text-xs font-normal">Expected Date</TableHead>
                      <TableHead className="text-xs font-normal text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockRecipientData.deals.map((deal) => (
                      <TableRow key={deal.id} className="border-border/40">
                        <TableCell className="text-sm">{deal.name}</TableCell>
                        <TableCell className="text-sm font-mono text-right tabular-nums">${deal.amount.toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-xs ${getStatusColor(deal.status)}`}>
                            {deal.status === "in-flight" ? "In Transit" : deal.status.charAt(0).toUpperCase() + deal.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{deal.expectedDate}</TableCell>
                        <TableCell className="text-right">
                          {deal.status === "settled" && (
                            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toast.success(`Downloading receipt for ${deal.name}`)}>
                              <Download className="mr-1 h-3 w-3" />
                              Receipt
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Early Payout Card */}
          <Card className="border-border/40 mt-8">
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                Early Payout Available
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-4">
                Get up to ${mockRecipientData.inFlight.toLocaleString()} now instead of waiting for settlement. A small fee applies.
              </p>
              <Dialog open={earlyPayoutDialogOpen} onOpenChange={setEarlyPayoutDialogOpen}>
                <Button onClick={() => setEarlyPayoutDialogOpen(true)} className="bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                  <Zap className="mr-2 h-4 w-4" />
                  Request Early Payout
                </Button>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Request Early Payout</DialogTitle>
                    <DialogDescription>Choose how much of your in-transit funds you'd like to receive early.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span>Amount to receive early</span>
                        <span className="font-mono">{earlyPayoutAmount[0]}%</span>
                      </div>
                      <Slider value={earlyPayoutAmount} onValueChange={setEarlyPayoutAmount} max={100} step={5} />
                    </div>
                    <div className="space-y-2 p-4 bg-muted rounded-lg">
                      <div className="flex justify-between text-sm">
                        <span>Requested amount</span>
                        <span className="font-mono">${earlyPayoutCalc.requested.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Processing fee (3.5%)</span>
                        <span className="font-mono">-${earlyPayoutCalc.fee.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-sm font-medium pt-2 border-t">
                        <span>You'll receive</span>
                        <span className="font-mono text-emerald-600">${earlyPayoutCalc.receive.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setEarlyPayoutDialogOpen(false)}>Cancel</Button>
                    <Button onClick={() => { toast.success(`Early payout request submitted. You'll receive $${earlyPayoutCalc.receive.toLocaleString()} within 24 hours.`); setEarlyPayoutDialogOpen(false); }}>Confirm Request</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Payment Detail Panel */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-[600px] sm:w-[700px]">
          <SheetHeader>
            <SheetTitle className="text-xl font-light">
              {selectedPayment?.recipient}
            </SheetTitle>
            <SheetDescription className="text-xs">
              {selectedPayment?.details.reference} • {selectedPayment?.deal}
            </SheetDescription>
          </SheetHeader>

          {selectedPayment && (
            <div className="mt-6 space-y-6">
              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="border border-border/40 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground">Amount</div>
                  <div className="text-lg font-mono mt-1 tabular-nums">
                    {selectedPayment.amount.toLocaleString()} {selectedPayment.currency}
                  </div>
                </div>
                <div className="border border-border/40 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground">Status</div>
                  <div className={`text-sm font-medium mt-1 ${getStatusColor(selectedPayment.status)}`}>
                    {selectedPayment.status}
                  </div>
                </div>
                <div className="border border-border/40 rounded-lg p-3">
                  <div className="text-xs text-muted-foreground">Fraud Score</div>
                  <div className={`text-sm font-mono mt-1 ${getFraudColor(selectedPayment.fraud.score)}`}>
                    {(selectedPayment.fraud.score * 100).toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Banking Details */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium">Banking Details</h3>
                <div className="border border-border/40 rounded-lg p-4 space-y-3 bg-muted/20">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-muted-foreground">Bank</div>
                      <div className="font-medium mt-1">{selectedPayment.bank}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">SWIFT/BIC</div>
                      <div className="font-mono mt-1">{selectedPayment.details.swiftBic}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-muted-foreground">IBAN</div>
                      <div className="font-mono mt-1">{selectedPayment.details.iban}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Reference</div>
                      <div className="font-mono mt-1">{selectedPayment.details.reference}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Attempts</div>
                      <div className="font-medium mt-1">{selectedPayment.attempts}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Compliance Status */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium">Compliance Status</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs p-2 border border-border/40 rounded">
                    <div className="flex items-center gap-2">
                      {selectedPayment.kycComplete ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-muted-foreground" />
                      )}
                      <span>KYC Verification</span>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        selectedPayment.kycComplete
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          : "bg-muted text-muted-foreground"
                      }
                    >
                      {selectedPayment.kycComplete ? "Complete" : "Pending"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs p-2 border border-border/40 rounded">
                    <div className="flex items-center gap-2">
                      {selectedPayment.taxComplete ? (
                        <FileCheck className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-muted-foreground" />
                      )}
                      <span>Tax Documentation</span>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        selectedPayment.taxComplete
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          : "bg-muted text-muted-foreground"
                      }
                    >
                      {selectedPayment.taxComplete ? "Complete" : "Pending"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs p-2 border border-border/40 rounded">
                    <div className="flex items-center gap-2">
                      {selectedPayment.approvalComplete ? (
                        <Shield className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Clock className="w-4 h-4 text-amber-600" />
                      )}
                      <span>Counsel Approval</span>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        selectedPayment.approvalComplete
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          : "bg-amber-500/10 text-amber-600 border-amber-500/20"
                      }
                    >
                      {selectedPayment.approvalComplete ? "Approved" : "Pending"}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium">Event Timeline</h3>
                <div className="space-y-3">
                  {selectedPayment.timeline.map((item, i) => (
                    <div key={i} className="flex gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary mt-1.5" />
                      <div className="flex-1">
                        <div className="text-sm">{item.event}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {item.time} • {item.user}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Messages */}
              {selectedPayment.messages.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-medium">Messages</h3>
                  <div className="space-y-2">
                    {selectedPayment.messages.map((msg, i) => (
                      <div
                        key={i}
                        className="border border-border/40 rounded-lg p-3 bg-muted/20"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium">{msg.from}</span>
                          <span className="text-xs text-muted-foreground">{msg.time}</span>
                        </div>
                        <div className="text-sm">{msg.message}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-4 border-t border-border/40">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs"
                  onClick={() => toast.info("Opening audit trail...")}
                >
                  <FileText className="mr-2 h-3 w-3" />
                  View Audit Trail
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 text-xs"
                  onClick={() => toast.info("Opening message composer...")}
                >
                  <MessageSquare className="mr-2 h-3 w-3" />
                  Message Counsel
                </Button>
                {selectedPayment.status === "failed" && (
                  <Button
                    variant="default"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => toast.success("Retrying wire transfer...")}
                  >
                    <RotateCw className="mr-2 h-3 w-3" />
                    Retry Wire
                  </Button>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
