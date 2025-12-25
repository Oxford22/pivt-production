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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface PartyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dealId: string;
  onSuccess: () => void;
  editParty?: {
    id: string;
    name: string;
    party_type: string;
    entity_type: string;
    email: string | null;
  } | null;
}

const partyTypes = [
  { value: "buyer", label: "Buyer" },
  { value: "seller", label: "Seller" },
  { value: "target", label: "Target Company" },
  { value: "buyer_counsel", label: "Buyer Counsel" },
  { value: "seller_counsel", label: "Seller Counsel" },
  { value: "escrow_agent", label: "Escrow Agent" },
  { value: "advisor", label: "Advisor" },
];

const entityTypes = [
  { value: "individual", label: "Individual" },
  { value: "corporation", label: "Corporation" },
  { value: "llc", label: "LLC" },
  { value: "lp", label: "Limited Partnership" },
  { value: "trust", label: "Trust" },
  { value: "other", label: "Other" },
];

export function PartyFormDialog({
  open,
  onOpenChange,
  dealId,
  onSuccess,
  editParty,
}: PartyFormDialogProps) {
  const [loading, setLoading] = useState(false);
  const [isIndividual, setIsIndividual] = useState(!editParty || editParty.entity_type === "individual");
  
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    entityName: editParty?.name || "",
    partyType: editParty?.party_type || "seller",
    entityType: editParty?.entity_type || "individual",
    email: editParty?.email || "",
    phone: "",
    street: "",
    city: "",
    state: "",
    zip: "",
    country: "US",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const name = isIndividual 
        ? `${formData.firstName} ${formData.lastName}`.trim()
        : formData.entityName;

      if (!name) {
        toast.error("Name is required");
        setLoading(false);
        return;
      }

      const partyData = {
        deal_id: dealId,
        name,
        role: formData.partyType as "buyer" | "seller" | "target" | "buyer_counsel" | "seller_counsel" | "escrow_agent" | "advisor",
        entity_type: formData.entityType as "individual" | "corporation" | "llc" | "lp" | "trust" | "other",
        contact_email: formData.email || null,
        contact_phone: formData.phone || null,
        address: {
          street: formData.street,
          city: formData.city,
          state: formData.state,
          zip: formData.zip,
          country: formData.country,
        },
        kyc_status: "not_started",
      };

      if (editParty) {
        const { error } = await supabase
          .from("parties")
          .update(partyData)
          .eq("id", editParty.id);

        if (error) throw error;
        toast.success("Party updated successfully");
      } else {
        const { error } = await supabase
          .from("parties")
          .insert(partyData);

        if (error) throw error;
        toast.success("Party added successfully");
      }

      onSuccess();
      onOpenChange(false);
      
      // Reset form
      setFormData({
        firstName: "",
        lastName: "",
        entityName: "",
        partyType: "seller",
        entityType: "individual",
        email: "",
        phone: "",
        street: "",
        city: "",
        state: "",
        zip: "",
        country: "US",
      });
    } catch (error) {
      console.error("Error saving party:", error);
      toast.error("Failed to save party");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editParty ? "Edit Party" : "Add Party"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="partyType">Party Type</Label>
            <Select
              value={formData.partyType}
              onValueChange={(value) => setFormData({ ...formData, partyType: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {partyTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <Label>Individual vs Entity</Label>
            <div className="flex items-center gap-2">
              <span className={!isIndividual ? "text-muted-foreground" : ""}>Individual</span>
              <Switch
                checked={!isIndividual}
                onCheckedChange={(checked) => {
                  setIsIndividual(!checked);
                  setFormData({
                    ...formData,
                    entityType: checked ? "corporation" : "individual",
                  });
                }}
              />
              <span className={isIndividual ? "text-muted-foreground" : ""}>Entity</span>
            </div>
          </div>

          {isIndividual ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  required
                />
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="entityType">Entity Type</Label>
                <Select
                  value={formData.entityType}
                  onValueChange={(value) => setFormData({ ...formData, entityType: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {entityTypes.filter((t) => t.value !== "individual").map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="entityName">Entity Name</Label>
                <Input
                  id="entityName"
                  value={formData.entityName}
                  onChange={(e) => setFormData({ ...formData, entityName: e.target.value })}
                  required
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editParty ? "Save Changes" : "Add Party"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
