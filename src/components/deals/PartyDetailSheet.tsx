import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Edit, 
  CreditCard, 
  FileText, 
  Shield, 
  Plus,
  Building2,
  User,
  Mail,
  Phone,
  MapPin
} from "lucide-react";
import { BankAccountFormDialog } from "./BankAccountFormDialog";

interface Party {
  id: string;
  name: string;
  party_type: string;
  entity_type: string;
  email: string | null;
  phone?: string | null;
  address?: Record<string, string> | null;
  kyc_status: string;
  created_at: string;
}

interface BankAccount {
  id: string;
  account_name: string;
  bank_name: string;
  account_type: string;
  is_verified: boolean;
}

interface PartyDetailSheetProps {
  party: Party | null;
  onClose: () => void;
  onUpdate: () => void;
}

const kycStatusColors: Record<string, string> = {
  not_started: "bg-muted text-muted-foreground",
  pending: "bg-warning/10 text-warning",
  verified: "bg-success/10 text-success",
  failed: "bg-destructive/10 text-destructive",
  expired: "bg-orange-500/10 text-orange-500",
};

export function PartyDetailSheet({ party, onClose, onUpdate }: PartyDetailSheetProps) {
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [showBankDialog, setShowBankDialog] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (party) {
      fetchBankAccounts();
    }
  }, [party?.id]);

  const fetchBankAccounts = async () => {
    if (!party) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("bank_accounts")
        .select("*")
        .eq("party_id", party.id);

      if (error) throw error;
      setBankAccounts(data || []);
    } catch (error) {
      console.error("Error fetching bank accounts:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!party) return null;

  const formatAddress = (address: Record<string, string> | null) => {
    if (!address) return null;
    const parts = [
      address.street,
      address.city,
      address.state,
      address.zip,
      address.country,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : null;
  };

  return (
    <>
      <Sheet open={!!party} onOpenChange={(open) => !open && onClose()}>
        <SheetContent className="w-[500px] sm:max-w-lg">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              {party.entity_type === "individual" ? (
                <User className="h-5 w-5" />
              ) : (
                <Building2 className="h-5 w-5" />
              )}
              {party.name}
            </SheetTitle>
          </SheetHeader>

          <ScrollArea className="h-[calc(100vh-100px)] mt-4">
            <div className="space-y-6 pr-4">
              {/* Basic Info */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-muted-foreground">Details</h4>
                  <Button variant="ghost" size="sm">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {party.party_type.replace("_", " ")}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      {party.entity_type}
                    </Badge>
                  </div>

                  {party.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span>{party.email}</span>
                    </div>
                  )}

                  {party.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{party.phone}</span>
                    </div>
                  )}

                  {formatAddress(party.address || null) && (
                    <div className="flex items-start gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <span>{formatAddress(party.address || null)}</span>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* KYC Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    KYC Status
                  </h4>
                </div>
                
                <div className="flex items-center gap-3">
                  <Badge className={kycStatusColors[party.kyc_status] || "bg-muted"}>
                    {party.kyc_status.replace("_", " ")}
                  </Badge>
                  {party.kyc_status === "not_started" && (
                    <Button variant="outline" size="sm">
                      Initiate KYC
                    </Button>
                  )}
                </div>
              </div>

              <Separator />

              {/* Bank Accounts */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Bank Accounts
                  </h4>
                  <Button variant="outline" size="sm" onClick={() => setShowBankDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add
                  </Button>
                </div>

                {bankAccounts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No bank accounts added</p>
                ) : (
                  <div className="space-y-2">
                    {bankAccounts.map((account) => (
                      <div
                        key={account.id}
                        className="p-3 border rounded-lg bg-muted/30"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-sm">{account.account_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {account.bank_name} • {account.account_type}
                            </p>
                          </div>
                          <Badge
                            className={
                              account.is_verified
                                ? "bg-success/10 text-success"
                                : "bg-warning/10 text-warning"
                            }
                          >
                            {account.is_verified ? "Verified" : "Unverified"}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* Documents */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Documents
                  </h4>
                  <Button variant="outline" size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Upload
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">No documents uploaded</p>
              </div>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <BankAccountFormDialog
        open={showBankDialog}
        onOpenChange={setShowBankDialog}
        partyId={party.id}
        onSuccess={() => {
          fetchBankAccounts();
          onUpdate();
        }}
      />
    </>
  );
}
