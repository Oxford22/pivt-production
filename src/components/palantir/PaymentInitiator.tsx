/**
 * Payment Initiator Component
 * Creates payment orders via Modern Treasury integration
 */

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DollarSign,
  Send,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building,
  ArrowRight,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { modernTreasuryApi, type MTPaymentOrder } from "@/lib/integrations/modern-treasury";
import { toast } from "sonner";

// ============ Types ============

interface PaymentInitiatorProps {
  dealId: string;
  dealName: string;
  parties: {
    id: string;
    name: string;
    type: string;
    counterpartyId?: string;
  }[];
  paymentTriggers?: {
    id: string;
    type: string;
    amount: number;
    sourcePartyId: string;
    destinationPartyId: string;
    status: string;
  }[];
  onPaymentCreated?: (payment: MTPaymentOrder) => void;
}

type PaymentType = "closing" | "milestone" | "earnout" | "escrow_release" | "adjustment";

// ============ Payment Status Badge ============

function PaymentStatusBadge({ status }: { status: MTPaymentOrder["status"] }) {
  const config: Record<MTPaymentOrder["status"], { color: string; icon: React.ElementType }> = {
    pending: { color: "bg-yellow-500/10 text-yellow-500", icon: Clock },
    processing: { color: "bg-blue-500/10 text-blue-500", icon: RefreshCw },
    sent: { color: "bg-purple-500/10 text-purple-500", icon: Send },
    completed: { color: "bg-green-500/10 text-green-500", icon: CheckCircle2 },
    failed: { color: "bg-red-500/10 text-red-500", icon: XCircle },
    cancelled: { color: "bg-slate-500/10 text-slate-500", icon: XCircle },
  };

  const { color, icon: Icon } = config[status];

  return (
    <Badge variant="outline" className={`${color} border-current`}>
      <Icon className="h-3 w-3 mr-1" />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
}

// ============ Main Component ============

export function PaymentInitiator({
  dealId,
  dealName,
  parties,
  paymentTriggers = [],
  onPaymentCreated,
}: PaymentInitiatorProps) {
  const [amount, setAmount] = useState<string>("");
  const [currency, setCurrency] = useState<string>("USD");
  const [paymentType, setPaymentType] = useState<PaymentType>("closing");
  const [paymentMethod, setPaymentMethod] = useState<"wire" | "ach">("wire");
  const [sourcePartyId, setSourcePartyId] = useState<string>("");
  const [destinationPartyId, setDestinationPartyId] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [recentPayments, setRecentPayments] = useState<MTPaymentOrder[]>([]);

  const sourceParty = parties.find((p) => p.id === sourcePartyId);
  const destParty = parties.find((p) => p.id === destinationPartyId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || !sourcePartyId || !destinationPartyId) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!destParty?.counterpartyId) {
      toast.error("Destination party must have bank account linked");
      return;
    }

    setShowConfirmDialog(true);
  };

  const handleConfirmPayment = async () => {
    setIsSubmitting(true);
    try {
      const payment = await modernTreasuryApi.createPaymentOrder({
        amount: parseFloat(amount) * 100, // Convert to cents
        currency,
        counterpartyId: destParty!.counterpartyId!,
        dealId,
        paymentType,
        type: paymentMethod,
        description: description || `${paymentType} payment for ${dealName}`,
      });

      setRecentPayments((prev) => [payment, ...prev]);
      onPaymentCreated?.(payment);
      toast.success("Payment initiated successfully");

      // Reset form
      setAmount("");
      setDescription("");
      setShowConfirmDialog(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(value / 100);
  };

  return (
    <div className="grid grid-cols-2 gap-6">
      {/* Payment Form */}
      <Card className="bg-card/50 backdrop-blur border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Initiate Payment
          </CardTitle>
          <CardDescription>Create a new payment order for {dealName}</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Payment Type */}
            <div className="space-y-2">
              <Label>Payment Type</Label>
              <Select value={paymentType} onValueChange={(v) => setPaymentType(v as PaymentType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="closing">Closing Payment</SelectItem>
                  <SelectItem value="milestone">Milestone Payment</SelectItem>
                  <SelectItem value="earnout">Earnout Payment</SelectItem>
                  <SelectItem value="escrow_release">Escrow Release</SelectItem>
                  <SelectItem value="adjustment">Adjustment</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Amount and Currency */}
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-2">
                <Label>Amount</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-9"
                    step="0.01"
                    min="0"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="GBP">GBP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Source Party */}
            <div className="space-y-2">
              <Label>From (Source)</Label>
              <Select value={sourcePartyId} onValueChange={setSourcePartyId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select source party" />
                </SelectTrigger>
                <SelectContent>
                  {parties
                    .filter((p) => p.type === "buyer" || p.type === "escrow_agent")
                    .map((party) => (
                      <SelectItem key={party.id} value={party.id}>
                        <div className="flex items-center gap-2">
                          <Building className="h-4 w-4" />
                          {party.name}
                          <Badge variant="outline" className="ml-2 text-xs">
                            {party.type}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {/* Destination Party */}
            <div className="space-y-2">
              <Label>To (Destination)</Label>
              <Select value={destinationPartyId} onValueChange={setDestinationPartyId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select destination party" />
                </SelectTrigger>
                <SelectContent>
                  {parties
                    .filter((p) => p.type === "seller" || p.type === "advisor")
                    .map((party) => (
                      <SelectItem key={party.id} value={party.id}>
                        <div className="flex items-center gap-2">
                          <Building className="h-4 w-4" />
                          {party.name}
                          {!party.counterpartyId && (
                            <Badge variant="destructive" className="ml-2 text-xs">
                              No Bank
                            </Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {/* Payment Method */}
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as "wire" | "ach")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="wire">Wire Transfer</SelectItem>
                  <SelectItem value="ach">ACH Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label>Description (Optional)</Label>
              <Input
                placeholder="Payment description..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <Separator />

            <Button type="submit" className="w-full" disabled={!amount || !sourcePartyId || !destinationPartyId}>
              <Send className="h-4 w-4 mr-2" />
              Review Payment
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Recent Payments */}
      <Card className="bg-card/50 backdrop-blur border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            Recent Payments
          </CardTitle>
          <CardDescription>Payment orders for this deal</CardDescription>
        </CardHeader>

        <CardContent>
          {recentPayments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <DollarSign className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No payments initiated yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Amount</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentPayments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-mono">{formatCurrency(payment.amount)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{payment.metadata?.paymentType || payment.type}</Badge>
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={payment.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Payment</DialogTitle>
            <DialogDescription>Please review the payment details before proceeding.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="flex items-center justify-center gap-4">
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-1">From</p>
                <p className="font-medium">{sourceParty?.name}</p>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground" />
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-1">To</p>
                <p className="font-medium">{destParty?.name}</p>
              </div>
            </div>

            <div className="text-center py-4 bg-muted/50 rounded-lg">
              <p className="text-3xl font-bold">${parseFloat(amount || "0").toLocaleString()}</p>
              <p className="text-sm text-muted-foreground mt-1">{currency} via {paymentMethod.toUpperCase()}</p>
            </div>

            <div className="text-center">
              <Badge>{paymentType.replace("_", " ").toUpperCase()}</Badge>
            </div>

            {paymentMethod === "wire" && parseFloat(amount) > 100000 && (
              <div className="flex items-start gap-2 p-3 bg-yellow-500/10 rounded-lg text-yellow-600">
                <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                <p className="text-sm">
                  Large wire transfer. Additional verification may be required before processing.
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleConfirmPayment} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Confirm Payment
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
