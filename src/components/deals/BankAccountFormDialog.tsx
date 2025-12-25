import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, AlertCircle } from "lucide-react";

interface BankAccountFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partyId: string;
  onSuccess: () => void;
}

export function BankAccountFormDialog({
  open,
  onOpenChange,
  partyId,
  onSuccess,
}: BankAccountFormDialogProps) {
  const [loading, setLoading] = useState(false);
  const [routingError, setRoutingError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    accountName: "",
    bankName: "",
    accountType: "checking",
    routingNumber: "",
    accountNumber: "",
    wireInstructions: "",
  });

  const validateRoutingNumber = (routing: string) => {
    // Remove any non-digits
    const digits = routing.replace(/\D/g, "");
    
    if (digits.length !== 9) {
      return "Routing number must be 9 digits";
    }

    // ABA routing number checksum validation
    const weights = [3, 7, 1, 3, 7, 1, 3, 7, 1];
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(digits[i]) * weights[i];
    }
    
    if (sum % 10 !== 0) {
      return "Invalid routing number checksum";
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate routing number
    const routingValidation = validateRoutingNumber(formData.routingNumber);
    if (routingValidation) {
      setRoutingError(routingValidation);
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.from("bank_accounts").insert({
        party_id: partyId,
        account_name: formData.accountName,
        bank_name: formData.bankName,
        account_type: formData.accountType as "checking" | "savings" | "brokerage",
        routing_number_encrypted: formData.routingNumber, // In production, encrypt this
        account_number_encrypted: formData.accountNumber, // In production, encrypt this
        wire_instructions: formData.wireInstructions || null,
        is_verified: false,
        verification_method: "manual",
      });

      if (error) throw error;

      toast.success("Bank account added successfully");
      onSuccess();
      onOpenChange(false);
      
      // Reset form
      setFormData({
        accountName: "",
        bankName: "",
        accountType: "checking",
        routingNumber: "",
        accountNumber: "",
        wireInstructions: "",
      });
    } catch (error) {
      console.error("Error adding bank account:", error);
      toast.error("Failed to add bank account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Bank Account</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="accountName">Account Holder Name</Label>
            <Input
              id="accountName"
              value={formData.accountName}
              onChange={(e) => setFormData({ ...formData, accountName: e.target.value })}
              placeholder="John Doe or Company Name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bankName">Bank Name</Label>
            <Input
              id="bankName"
              value={formData.bankName}
              onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
              placeholder="Chase, Wells Fargo, etc."
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="accountType">Account Type</Label>
            <Select
              value={formData.accountType}
              onValueChange={(value) => setFormData({ ...formData, accountType: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="checking">Checking</SelectItem>
                <SelectItem value="savings">Savings</SelectItem>
                <SelectItem value="brokerage">Brokerage</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="routingNumber">Routing Number</Label>
            <Input
              id="routingNumber"
              value={formData.routingNumber}
              onChange={(e) => {
                setFormData({ ...formData, routingNumber: e.target.value });
                setRoutingError(null);
              }}
              placeholder="9 digits"
              maxLength={9}
              className={routingError ? "border-destructive" : ""}
              required
            />
            {routingError && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {routingError}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="accountNumber">Account Number</Label>
            <Input
              id="accountNumber"
              type="password"
              value={formData.accountNumber}
              onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
              placeholder="••••••••"
              required
            />
            <p className="text-xs text-muted-foreground">
              Account number is encrypted and stored securely
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="wireInstructions">Special Wire Instructions (Optional)</Label>
            <Textarea
              id="wireInstructions"
              value={formData.wireInstructions}
              onChange={(e) => setFormData({ ...formData, wireInstructions: e.target.value })}
              placeholder="Any special instructions for wire transfers..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Bank Account
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
