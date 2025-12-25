import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Users, Building2, User } from "lucide-react";
import { PartyFormDialog } from "./PartyFormDialog";
import { PartyDetailSheet } from "./PartyDetailSheet";

interface Party {
  id: string;
  name: string;
  party_type: string;
  entity_type: string;
  email: string | null;
  kyc_status: string;
  created_at: string;
}

interface DealPartiesTabProps {
  dealId: string;
}

const kycStatusColors: Record<string, string> = {
  not_started: "bg-muted text-muted-foreground",
  pending: "bg-warning/10 text-warning",
  verified: "bg-success/10 text-success",
  failed: "bg-destructive/10 text-destructive",
  expired: "bg-orange-500/10 text-orange-500",
};

export function DealPartiesTab({ dealId }: DealPartiesTabProps) {
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [bankStatusMap, setBankStatusMap] = useState<Record<string, boolean>>({});

  const fetchParties = async () => {
    try {
      const { data, error } = await supabase
        .from("parties")
        .select("id, name, role, entity_type, contact_email, kyc_status, created_at")
        .eq("deal_id", dealId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      
      // Map the database fields to our interface
      const mappedParties: Party[] = (data || []).map(p => ({
        id: p.id,
        name: p.name,
        party_type: p.role,
        entity_type: p.entity_type || "individual",
        email: p.contact_email,
        kyc_status: p.kyc_status || "not_started",
        created_at: p.created_at,
      }));
      
      setParties(mappedParties);

      // Fetch bank account status for each party
      if (data && data.length > 0) {
        const partyIds = data.map((p) => p.id);
        const { data: bankData } = await supabase
          .from("bank_accounts")
          .select("party_id, is_verified")
          .in("party_id", partyIds);

        const statusMap: Record<string, boolean> = {};
        bankData?.forEach((bank) => {
          if (bank.party_id) {
            statusMap[bank.party_id] = bank.is_verified || false;
          }
        });
        setBankStatusMap(statusMap);
      }
    } catch (error) {
      console.error("Error fetching parties:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchParties();
  }, [dealId]);

  const getBankStatus = (partyId: string) => {
    if (!(partyId in bankStatusMap)) return "not_added";
    return bankStatusMap[partyId] ? "verified" : "unverified";
  };

  const bankStatusColors: Record<string, string> = {
    not_added: "bg-muted text-muted-foreground",
    unverified: "bg-warning/10 text-warning",
    verified: "bg-success/10 text-success",
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-10 w-28" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Parties ({parties.length})</h3>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Party
        </Button>
      </div>

      {parties.length === 0 ? (
        <div className="text-center py-12 border rounded-lg bg-muted/20">
          <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No parties yet</h3>
          <p className="text-muted-foreground mb-4">Add buyers, sellers, and other parties to this deal</p>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add First Party
          </Button>
        </div>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>KYC Status</TableHead>
                <TableHead>Bank Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {parties.map((party) => (
                <TableRow
                  key={party.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setSelectedParty(party)}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {party.entity_type === "individual" ? (
                        <User className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                      )}
                      {party.name}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {party.party_type.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="capitalize">{party.entity_type}</TableCell>
                  <TableCell className="text-muted-foreground">{party.email || "-"}</TableCell>
                  <TableCell>
                    <Badge className={kycStatusColors[party.kyc_status] || "bg-muted"}>
                      {party.kyc_status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={bankStatusColors[getBankStatus(party.id)]}>
                      {getBankStatus(party.id).replace("_", " ")}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <PartyFormDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        dealId={dealId}
        onSuccess={fetchParties}
      />

      <PartyDetailSheet
        party={selectedParty}
        onClose={() => setSelectedParty(null)}
        onUpdate={fetchParties}
      />
    </div>
  );
}
