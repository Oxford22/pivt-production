import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Eye, 
  Send, 
  Bell, 
  User, 
  Building2, 
  Shield, 
  Briefcase 
} from "lucide-react";
import { format } from "date-fns";

export type RecipientStatus = 
  | "not_started" 
  | "invited" 
  | "docs_received" 
  | "in_review" 
  | "verified" 
  | "failed";

export type RecipientRisk = "low" | "medium" | "high";

export type RecipientType = "individual" | "entity" | "trust" | "employee";

export interface KYCRecipient {
  id: string;
  name: string;
  type: RecipientType;
  payoutAmount: number;
  payoutPercent: number;
  status: RecipientStatus;
  risk: RecipientRisk;
  blockers: string[];
  lastUpdated: string;
}

interface RecipientKYCTableProps {
  recipients: KYCRecipient[];
  onSelectRecipient: (id: string) => void;
}

const statusConfig: Record<RecipientStatus, { label: string; color: string }> = {
  not_started: { label: "Not Started", color: "bg-muted text-muted-foreground" },
  invited: { label: "Invited", color: "bg-blue-500/10 text-blue-500" },
  docs_received: { label: "Docs Received", color: "bg-purple-500/10 text-purple-500" },
  in_review: { label: "In Review", color: "bg-amber-500/10 text-amber-500" },
  verified: { label: "Verified", color: "bg-emerald-500/10 text-emerald-500" },
  failed: { label: "Failed", color: "bg-destructive/10 text-destructive" },
};

const riskConfig: Record<RecipientRisk, { color: string }> = {
  low: { color: "bg-emerald-500" },
  medium: { color: "bg-amber-500" },
  high: { color: "bg-destructive" },
};

const typeIcons: Record<RecipientType, typeof User> = {
  individual: User,
  entity: Building2,
  trust: Shield,
  employee: Briefcase,
};

export function RecipientKYCTable({ recipients, onSelectRecipient }: RecipientKYCTableProps) {
  const formatCurrency = (amount: number) => {
    if (amount >= 1_000_000) {
      return `$${(amount / 1_000_000).toFixed(2)}M`;
    }
    return `$${amount.toLocaleString()}`;
  };

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="text-muted-foreground">Recipient</TableHead>
            <TableHead className="text-muted-foreground">Type</TableHead>
            <TableHead className="text-muted-foreground text-right">Payout</TableHead>
            <TableHead className="text-muted-foreground text-right">%</TableHead>
            <TableHead className="text-muted-foreground">Status</TableHead>
            <TableHead className="text-muted-foreground">Risk</TableHead>
            <TableHead className="text-muted-foreground">Blockers</TableHead>
            <TableHead className="text-muted-foreground">Updated</TableHead>
            <TableHead className="text-muted-foreground text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {recipients.map((recipient) => {
            const TypeIcon = typeIcons[recipient.type];
            return (
              <TableRow
                key={recipient.id}
                className="cursor-pointer hover:bg-muted/30"
                onClick={() => onSelectRecipient(recipient.id)}
              >
                <TableCell className="font-medium text-foreground">
                  {recipient.name}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <TypeIcon className="h-3.5 w-3.5" />
                    <span className="capitalize text-sm">{recipient.type}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono text-foreground">
                  {formatCurrency(recipient.payoutAmount)}
                </TableCell>
                <TableCell className="text-right font-mono text-muted-foreground">
                  {recipient.payoutPercent.toFixed(2)}%
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className={statusConfig[recipient.status].color}>
                    {statusConfig[recipient.status].label}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${riskConfig[recipient.risk].color}`} />
                    <span className="capitalize text-sm text-muted-foreground">
                      {recipient.risk}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1 max-w-[200px]">
                    {recipient.blockers.length === 0 ? (
                      <span className="text-muted-foreground text-sm">—</span>
                    ) : (
                      recipient.blockers.slice(0, 2).map((blocker) => (
                        <Badge
                          key={blocker}
                          variant="outline"
                          className="bg-destructive/10 text-destructive border-destructive/20 text-xs"
                        >
                          {blocker}
                        </Badge>
                      ))
                    )}
                    {recipient.blockers.length > 2 && (
                      <Badge variant="outline" className="text-xs">
                        +{recipient.blockers.length - 2}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {format(new Date(recipient.lastUpdated), "MMM d")}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Send className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Bell className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}