import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  DollarSign, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Download,
  Zap,
  Bell,
  ArrowLeft
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

// Mock recipient payment data
const mockRecipientData = {
  totalReceived: 2125000,
  inFlight: 450000,
  pendingVerification: 125000,
  avgSettlementTime: 3.2,
  deals: [
    {
      id: "1",
      name: "Acme Corp Acquisition",
      amount: 2400000,
      status: "processing",
      expectedDate: "Nov 20, 2025",
      progress: {
        kyc: { complete: true, label: "KYC Complete" },
        approved: { complete: true, label: "Approved" },
        processing: { complete: false, label: "Processing" },
        settled: { complete: false, label: "Settled" },
      },
      currentStep: "processing",
    },
    {
      id: "2",
      name: "Tech Merger Q4",
      amount: 125000,
      status: "pending",
      expectedDate: "Dec 15, 2025",
      progress: {
        kyc: { complete: true, label: "KYC Complete" },
        approved: { complete: false, label: "Awaiting Approval" },
        processing: { complete: false, label: "Processing" },
        settled: { complete: false, label: "Settled" },
      },
      currentStep: "approved",
    },
    {
      id: "3",
      name: "Healthcare Consolidation",
      amount: 1200000,
      status: "settled",
      expectedDate: "Nov 1, 2025",
      progress: {
        kyc: { complete: true, label: "KYC Complete" },
        approved: { complete: true, label: "Approved" },
        processing: { complete: true, label: "Processed" },
        settled: { complete: true, label: "Settled" },
      },
      currentStep: "settled",
      settledDate: "Nov 1, 2025",
    },
    {
      id: "4",
      name: "Retail Acquisition",
      amount: 450000,
      status: "in-flight",
      expectedDate: "Nov 18, 2025",
      progress: {
        kyc: { complete: true, label: "KYC Complete" },
        approved: { complete: true, label: "Approved" },
        processing: { complete: true, label: "Processing" },
        settled: { complete: false, label: "In Transit" },
      },
      currentStep: "settled",
    },
  ],
};

export default function RecipientDashboard() {
  const navigate = useNavigate();
  const [earlyPayoutAmount, setEarlyPayoutAmount] = useState([50]);
  const [earlyPayoutDialogOpen, setEarlyPayoutDialogOpen] = useState(false);

  const calculateEarlyPayoutFee = (percentage: number) => {
    const baseAmount = mockRecipientData.inFlight;
    const requestedAmount = (baseAmount * percentage) / 100;
    const feePercent = 3.5;
    const fee = (requestedAmount * feePercent) / 100;
    return {
      requested: requestedAmount,
      fee,
      receive: requestedAmount - fee,
    };
  };

  const earlyPayoutCalc = calculateEarlyPayoutFee(earlyPayoutAmount[0]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "settled": return "text-emerald-600 bg-emerald-500/10 border-emerald-500/20";
      case "processing": return "text-blue-600 bg-blue-500/10 border-blue-500/20";
      case "in-flight": return "text-blue-600 bg-blue-500/10 border-blue-500/20";
      case "pending": return "text-amber-600 bg-amber-500/10 border-amber-500/20";
      default: return "text-muted-foreground bg-muted border-border";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "settled": return "Settled";
      case "processing": return "Processing";
      case "in-flight": return "In Transit";
      case "pending": return "Pending Approval";
      default: return status;
    }
  };

  const handleDownloadReceipt = (dealName: string) => {
    toast.success(`Downloading receipt for ${dealName}`);
  };

  const handleRequestEarlyPayout = () => {
    toast.success(
      `Early payout request submitted. You'll receive $${earlyPayoutCalc.receive.toLocaleString()} within 24 hours.`
    );
    setEarlyPayoutDialogOpen(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/40">
        <div className="max-w-6xl mx-auto px-8 py-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-2xl font-light tracking-tight text-foreground">
            My Payments
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track your payments and manage distributions
          </p>
        </div>
      </div>

      {/* Notification Banner */}
      <div className="border-b border-blue-500/20 bg-blue-500/5">
        <div className="max-w-6xl mx-auto px-8 py-3">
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
      </div>

      {/* KPI Cards */}
      <div className="max-w-6xl mx-auto px-8 py-6">
        <div className="grid grid-cols-4 gap-4 mb-8">
          <Card className="border-border/40">
            <CardHeader className="pb-3">
              <CardTitle className="text-xs text-muted-foreground font-normal">
                Total Received
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-light tabular-nums">
                  ${(mockRecipientData.totalReceived / 1000000).toFixed(2)}M
                </span>
              </div>
              <div className="flex items-center gap-1 mt-2">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span className="text-xs text-emerald-600">All settled payments</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/40">
            <CardHeader className="pb-3">
              <CardTitle className="text-xs text-muted-foreground font-normal">
                In Transit
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-light tabular-nums">
                  ${(mockRecipientData.inFlight / 1000).toLocaleString()}K
                </span>
              </div>
              <div className="flex items-center gap-1 mt-2">
                <Clock className="w-3 h-3 text-blue-600" />
                <span className="text-xs text-blue-600">Expected within 2 days</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/40">
            <CardHeader className="pb-3">
              <CardTitle className="text-xs text-muted-foreground font-normal">
                Pending Verification
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-light tabular-nums">
                  ${(mockRecipientData.pendingVerification / 1000).toLocaleString()}K
                </span>
              </div>
              <div className="flex items-center gap-1 mt-2">
                <AlertCircle className="w-3 h-3 text-amber-600" />
                <span className="text-xs text-amber-600">Awaiting approval</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/40">
            <CardHeader className="pb-3">
              <CardTitle className="text-xs text-muted-foreground font-normal">
                Avg Settlement Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-light tabular-nums">
                  {mockRecipientData.avgSettlementTime}
                </span>
                <span className="text-sm text-muted-foreground">days</span>
              </div>
              <div className="flex items-center gap-1 mt-2">
                <DollarSign className="w-3 h-3 text-emerald-600" />
                <span className="text-xs text-emerald-600">Faster than average</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Deal Progress Timelines */}
        <div className="space-y-4 mb-8">
          <h2 className="text-sm font-medium text-foreground">Payment Progress</h2>
          
          {mockRecipientData.deals.map((deal) => (
            <Card key={deal.id} className="border-border/40">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-medium">{deal.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      ${deal.amount.toLocaleString()}
                    </p>
                  </div>
                  <Badge variant="outline" className={`text-xs ${getStatusColor(deal.status)}`}>
                    {getStatusLabel(deal.status)}
                  </Badge>
                </div>

                {/* Progress Timeline */}
                <div className="relative">
                  <div className="flex items-center justify-between">
                    {/* KYC */}
                    <div className="flex flex-col items-center flex-1">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          deal.progress.kyc.complete
                            ? "bg-emerald-500 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <span className="text-xs text-muted-foreground mt-2">
                        {deal.progress.kyc.label}
                      </span>
                    </div>

                    {/* Connector line */}
                    <div className="flex-1 h-0.5 bg-border mx-2">
                      <div
                        className={`h-full ${
                          deal.progress.approved.complete ? "bg-emerald-500" : "bg-border"
                        }`}
                      />
                    </div>

                    {/* Approved */}
                    <div className="flex flex-col items-center flex-1">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          deal.progress.approved.complete
                            ? "bg-emerald-500 text-white"
                            : deal.currentStep === "approved"
                            ? "bg-amber-500 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {deal.progress.approved.complete ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Clock className="w-4 h-4" />
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground mt-2">
                        {deal.progress.approved.label}
                      </span>
                    </div>

                    {/* Connector line */}
                    <div className="flex-1 h-0.5 bg-border mx-2">
                      <div
                        className={`h-full ${
                          deal.progress.processing.complete ? "bg-emerald-500" : "bg-border"
                        }`}
                      />
                    </div>

                    {/* Processing */}
                    <div className="flex flex-col items-center flex-1">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          deal.progress.processing.complete
                            ? "bg-emerald-500 text-white"
                            : deal.currentStep === "processing"
                            ? "bg-blue-500 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {deal.progress.processing.complete ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Clock className="w-4 h-4" />
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground mt-2">
                        {deal.progress.processing.label}
                      </span>
                    </div>

                    {/* Connector line */}
                    <div className="flex-1 h-0.5 bg-border mx-2">
                      <div
                        className={`h-full ${
                          deal.progress.settled.complete ? "bg-emerald-500" : "bg-border"
                        }`}
                      />
                    </div>

                    {/* Settled */}
                    <div className="flex flex-col items-center flex-1">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          deal.progress.settled.complete
                            ? "bg-emerald-500 text-white"
                            : deal.currentStep === "settled" && !deal.progress.settled.complete
                            ? "bg-blue-500 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {deal.progress.settled.complete ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Clock className="w-4 h-4" />
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground mt-2">
                        {deal.progress.settled.label}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status message */}
                <div className="mt-4 pt-4 border-t border-border/40">
                  <p className="text-xs text-muted-foreground">
                    {deal.status === "settled" 
                      ? `Funds settled on ${deal.settledDate}` 
                      : `Expected release date: ${deal.expectedDate}`}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Payment Details Table */}
        <Card className="border-border/40 mb-8">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Payment Details</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              All your transaction records
            </p>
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
                    <TableHead className="text-xs font-normal text-right">Receipt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockRecipientData.deals.map((deal) => (
                    <TableRow key={deal.id} className="border-border/40">
                      <TableCell className="text-sm">{deal.name}</TableCell>
                      <TableCell className="text-sm font-mono text-right tabular-nums">
                        ${deal.amount.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-xs ${getStatusColor(deal.status)}`}>
                          {getStatusLabel(deal.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {deal.status === "settled" ? deal.settledDate : deal.expectedDate}
                      </TableCell>
                      <TableCell className="text-right">
                        {deal.status === "settled" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownloadReceipt(deal.name)}
                            className="h-8 text-xs"
                          >
                            <Download className="mr-2 h-3 w-3" />
                            Download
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

        {/* Early Payout CTA */}
        <Card className="border-border/40 bg-gradient-to-br from-primary/5 to-primary/10">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Zap className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-medium mb-1">Need funds faster?</h3>
                <p className="text-xs text-muted-foreground mb-4">
                  Get instant access to your in-transit payments. Choose how much you need and receive it within 24 hours.
                </p>
                <Dialog open={earlyPayoutDialogOpen} onOpenChange={setEarlyPayoutDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="text-xs">
                      Request Early Payout
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className="text-xl font-light">Request Early Payout</DialogTitle>
                      <DialogDescription className="text-xs">
                        Select how much you'd like to receive immediately
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6 py-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Available for early payout</span>
                          <span className="font-medium">
                            ${mockRecipientData.inFlight.toLocaleString()}
                          </span>
                        </div>
                        
                        <Slider
                          value={earlyPayoutAmount}
                          onValueChange={setEarlyPayoutAmount}
                          min={10}
                          max={100}
                          step={5}
                          className="py-4"
                        />

                        <div className="text-center">
                          <div className="text-2xl font-light tabular-nums">
                            {earlyPayoutAmount[0]}%
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            of available amount
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-border/40 pt-4 space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Amount requested</span>
                          <span className="font-mono tabular-nums">
                            ${earlyPayoutCalc.requested.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Processing fee (3.5%)</span>
                          <span className="font-mono tabular-nums text-muted-foreground">
                            -${earlyPayoutCalc.fee.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-base font-medium pt-2 border-t border-border/40">
                          <span>You'll receive</span>
                          <span className="font-mono tabular-nums text-emerald-600">
                            ${earlyPayoutCalc.receive.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                        <p className="text-xs text-muted-foreground">
                          Funds will be wired to your account within 24 hours. The remaining balance will be paid on the original schedule.
                        </p>
                      </div>
                    </div>

                    <DialogFooter>
                      <Button variant="outline" onClick={() => setEarlyPayoutDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleRequestEarlyPayout}>
                        Confirm Request
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
