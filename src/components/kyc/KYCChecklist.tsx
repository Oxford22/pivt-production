import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  CheckCircle2, 
  Circle, 
  AlertTriangle, 
  ExternalLink, 
  Send,
  FileText,
  User,
  MapPin,
  Building2,
  Users,
  CreditCard
} from "lucide-react";

interface ChecklistItem {
  id: string;
  label: string;
  description: string;
  status: "complete" | "pending" | "missing" | "failed";
  icon: typeof FileText;
  evidenceUrl?: string;
}

const individualChecklist: ChecklistItem[] = [
  {
    id: "id_doc",
    label: "Identity Document",
    description: "Passport or driver's license",
    status: "complete",
    icon: User,
    evidenceUrl: "#",
  },
  {
    id: "selfie",
    label: "Selfie/Liveness",
    description: "Photo verification",
    status: "pending",
    icon: User,
  },
  {
    id: "proof_address",
    label: "Proof of Address",
    description: "Utility bill or bank statement",
    status: "missing",
    icon: MapPin,
  },
  {
    id: "tax_form",
    label: "Tax Form",
    description: "W-9 or W-8BEN",
    status: "complete",
    icon: FileText,
    evidenceUrl: "#",
  },
  {
    id: "sanctions",
    label: "Sanctions/PEP Screening",
    description: "OFAC and PEP check",
    status: "complete",
    icon: AlertTriangle,
    evidenceUrl: "#",
  },
  {
    id: "bank",
    label: "Bank Details Verified",
    description: "Account ownership confirmed",
    status: "pending",
    icon: CreditCard,
  },
];

const entityChecklist: ChecklistItem[] = [
  {
    id: "formation",
    label: "Formation Documents",
    description: "Certificate of incorporation",
    status: "complete",
    icon: Building2,
    evidenceUrl: "#",
  },
  {
    id: "ein",
    label: "EIN / Tax ID",
    description: "Employer Identification Number",
    status: "complete",
    icon: FileText,
    evidenceUrl: "#",
  },
  {
    id: "ubo",
    label: "UBO List",
    description: "Beneficial ownership declaration",
    status: "pending",
    icon: Users,
  },
  {
    id: "auth_signer",
    label: "Authorized Signer",
    description: "Signer verification",
    status: "missing",
    icon: User,
  },
  {
    id: "tax_form",
    label: "Tax Form",
    description: "W-8BEN-E or W-9",
    status: "complete",
    icon: FileText,
    evidenceUrl: "#",
  },
  {
    id: "sanctions_entity",
    label: "Entity Sanctions Screening",
    description: "OFAC check on entity",
    status: "complete",
    icon: AlertTriangle,
    evidenceUrl: "#",
  },
  {
    id: "sanctions_ubo",
    label: "UBO Sanctions Screening",
    description: "OFAC check on beneficial owners",
    status: "pending",
    icon: AlertTriangle,
  },
  {
    id: "bank",
    label: "Bank Details Verified",
    description: "Account ownership confirmed",
    status: "complete",
    icon: CreditCard,
    evidenceUrl: "#",
  },
];

interface KYCChecklistProps {
  recipientType: "individual" | "entity" | "trust" | "employee";
  recipientId: string;
}

const statusConfig = {
  complete: {
    icon: CheckCircle2,
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
  },
  pending: {
    icon: Circle,
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
  },
  missing: {
    icon: Circle,
    color: "text-muted-foreground",
    bgColor: "bg-muted",
  },
  failed: {
    icon: AlertTriangle,
    color: "text-destructive",
    bgColor: "bg-destructive/10",
  },
};

export function KYCChecklist({ recipientType, recipientId }: KYCChecklistProps) {
  const checklist = recipientType === "entity" || recipientType === "trust" 
    ? entityChecklist 
    : individualChecklist;

  const completedCount = checklist.filter((item) => item.status === "complete").length;
  const totalCount = checklist.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-foreground">KYC Checklist</h3>
          <p className="text-sm text-muted-foreground">
            {completedCount}/{totalCount} items complete
          </p>
        </div>
        <div className="h-2 w-32 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{ width: `${(completedCount / totalCount) * 100}%` }}
          />
        </div>
      </div>

      <div className="space-y-2">
        {checklist.map((item) => {
          const StatusIcon = statusConfig[item.status].icon;
          const ItemIcon = item.icon;

          return (
            <Card key={item.id} className="p-4 bg-card border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${statusConfig[item.status].bgColor}`}>
                    <ItemIcon className={`h-4 w-4 ${statusConfig[item.status].color}`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusIcon className={`h-4 w-4 ${statusConfig[item.status].color}`} />
                      <span className="font-medium text-foreground">{item.label}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {item.evidenceUrl && (
                    <Button variant="ghost" size="sm" className="gap-1 text-xs">
                      <ExternalLink className="h-3 w-3" />
                      View
                    </Button>
                  )}
                  {(item.status === "missing" || item.status === "failed") && (
                    <Button variant="outline" size="sm" className="gap-1 text-xs">
                      <Send className="h-3 w-3" />
                      Request
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}