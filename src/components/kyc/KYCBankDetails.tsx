import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Plus,
  Building2,
  CreditCard,
  Globe
} from "lucide-react";

interface BankAccount {
  id: string;
  method: "ach" | "wire" | "international";
  bankName: string;
  country: string;
  currency: string;
  accountLast4: string;
  routingLast4: string;
  status: "missing" | "provided" | "pending" | "verified" | "failed";
}

const mockBankAccount: BankAccount = {
  id: "1",
  method: "ach",
  bankName: "Chase Bank",
  country: "US",
  currency: "USD",
  accountLast4: "4567",
  routingLast4: "9012",
  status: "verified",
};

interface KYCBankDetailsProps {
  recipientId: string;
}

const statusConfig = {
  missing: { color: "bg-muted text-muted-foreground", label: "Not Provided", icon: AlertTriangle },
  provided: { color: "bg-blue-500/10 text-blue-500", label: "Provided", icon: Clock },
  pending: { color: "bg-amber-500/10 text-amber-500", label: "Pending Verification", icon: Clock },
  verified: { color: "bg-emerald-500/10 text-emerald-500", label: "Verified", icon: CheckCircle2 },
  failed: { color: "bg-destructive/10 text-destructive", label: "Failed", icon: AlertTriangle },
};

const methodIcons = {
  ach: CreditCard,
  wire: Building2,
  international: Globe,
};

export function KYCBankDetails({ recipientId }: KYCBankDetailsProps) {
  const [bankAccount, setBankAccount] = useState<BankAccount | null>(mockBankAccount);
  const [isAdding, setIsAdding] = useState(false);
  const [newAccount, setNewAccount] = useState({
    method: "ach" as const,
    bankName: "",
    country: "US",
    currency: "USD",
  });

  const handleSave = () => {
    setBankAccount({
      id: Math.random().toString(36).substr(2, 9),
      ...newAccount,
      accountLast4: "****",
      routingLast4: "****",
      status: "pending",
    });
    setIsAdding(false);
  };

  if (!bankAccount && !isAdding) {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="font-semibold text-foreground">Bank Details</h3>
          <p className="text-sm text-muted-foreground">
            Add and verify payout bank account
          </p>
        </div>

        <Card className="p-8 bg-card border-border border-dashed">
          <div className="text-center">
            <Building2 className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
            <p className="text-foreground font-medium mb-1">No bank account added</p>
            <p className="text-sm text-muted-foreground mb-4">
              Add bank details to enable payout
            </p>
            <Button onClick={() => setIsAdding(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Add Bank Account
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (isAdding) {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="font-semibold text-foreground">Add Bank Account</h3>
          <p className="text-sm text-muted-foreground">
            Enter bank details for payout
          </p>
        </div>

        <Card className="p-4 bg-card border-border space-y-4">
          <div className="space-y-2">
            <Label>Payment Method</Label>
            <Select
              value={newAccount.method}
              onValueChange={(v) => setNewAccount({ ...newAccount, method: v as any })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ach">ACH (US)</SelectItem>
                <SelectItem value="wire">Wire Transfer</SelectItem>
                <SelectItem value="international">International</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Bank Name</Label>
            <Input
              value={newAccount.bankName}
              onChange={(e) => setNewAccount({ ...newAccount, bankName: e.target.value })}
              placeholder="e.g., Chase Bank"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Country</Label>
              <Select
                value={newAccount.country}
                onValueChange={(v) => setNewAccount({ ...newAccount, country: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="US">United States</SelectItem>
                  <SelectItem value="GB">United Kingdom</SelectItem>
                  <SelectItem value="CA">Canada</SelectItem>
                  <SelectItem value="DE">Germany</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Currency</Label>
              <Select
                value={newAccount.currency}
                onValueChange={(v) => setNewAccount({ ...newAccount, currency: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="GBP">GBP</SelectItem>
                  <SelectItem value="CAD">CAD</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Routing Number</Label>
            <Input placeholder="•••••••••" type="password" />
          </div>

          <div className="space-y-2">
            <Label>Account Number</Label>
            <Input placeholder="•••••••••" type="password" />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Button onClick={handleSave} disabled={!newAccount.bankName}>
              Save Bank Details
            </Button>
            <Button variant="outline" onClick={() => setIsAdding(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const MethodIcon = methodIcons[bankAccount!.method];
  const StatusIcon = statusConfig[bankAccount!.status].icon;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-foreground">Bank Details</h3>
          <p className="text-sm text-muted-foreground">
            Verified payout account
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setIsAdding(true)}>
          Change Account
        </Button>
      </div>

      <Card className="p-4 bg-card border-border">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-muted">
              <MethodIcon className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium text-foreground">{bankAccount!.bankName}</p>
              <p className="text-sm text-muted-foreground capitalize">
                {bankAccount!.method === "ach" ? "ACH" : bankAccount!.method} • {bankAccount!.currency}
              </p>
            </div>
          </div>
          <Badge variant="outline" className={statusConfig[bankAccount!.status].color}>
            <StatusIcon className="h-3 w-3 mr-1" />
            {statusConfig[bankAccount!.status].label}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Account Number</p>
            <p className="font-mono text-foreground">•••• {bankAccount!.accountLast4}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Routing Number</p>
            <p className="font-mono text-foreground">•••• {bankAccount!.routingLast4}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Country</p>
            <p className="text-foreground">{bankAccount!.country}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Currency</p>
            <p className="text-foreground">{bankAccount!.currency}</p>
          </div>
        </div>

        {bankAccount!.status === "pending" && (
          <div className="mt-4 pt-4 border-t border-border">
            <div className="flex items-center gap-2 text-amber-500 text-sm">
              <Clock className="h-4 w-4" />
              <span>Micro-deposit verification pending (1-2 business days)</span>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}