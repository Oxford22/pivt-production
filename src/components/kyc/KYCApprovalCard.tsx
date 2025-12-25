import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Shield, 
  FileText, 
  Building2,
  RefreshCw
} from "lucide-react";
import { format } from "date-fns";

interface KYCApprovalCardProps {
  type: "compliance" | "sanctions" | "tax" | "bank";
  title: string;
  status: "approved" | "pending" | "needs_review" | "failed";
  approvedBy?: string;
  timestamp?: string;
  lastRun?: string;
  details?: string;
  w9Count?: number;
  w8Count?: number;
}

const iconMap = {
  compliance: Shield,
  sanctions: AlertTriangle,
  tax: FileText,
  bank: Building2,
};

const statusConfig = {
  approved: {
    color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    icon: CheckCircle2,
    label: "Approved",
  },
  pending: {
    color: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    icon: Clock,
    label: "Pending",
  },
  needs_review: {
    color: "bg-orange-500/10 text-orange-500 border-orange-500/20",
    icon: AlertTriangle,
    label: "Needs Review",
  },
  failed: {
    color: "bg-destructive/10 text-destructive border-destructive/20",
    icon: AlertTriangle,
    label: "Failed",
  },
};

export function KYCApprovalCard({
  type,
  title,
  status,
  approvedBy,
  timestamp,
  lastRun,
  details,
  w9Count,
  w8Count,
}: KYCApprovalCardProps) {
  const Icon = iconMap[type];
  const StatusIcon = statusConfig[status].icon;

  return (
    <Card className="p-4 bg-card border-border hover:border-border/80 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-muted">
            <Icon className="h-4 w-4 text-muted-foreground" />
          </div>
          <span className="font-medium text-foreground text-sm">{title}</span>
        </div>
        <Badge variant="outline" className={statusConfig[status].color}>
          <StatusIcon className="h-3 w-3 mr-1" />
          {statusConfig[status].label}
        </Badge>
      </div>

      <div className="space-y-2 text-sm">
        {status === "approved" && approvedBy && (
          <p className="text-muted-foreground">
            Approved by <span className="text-foreground">{approvedBy}</span>
          </p>
        )}
        {timestamp && (
          <p className="text-muted-foreground text-xs">
            {format(new Date(timestamp), "MMM d, yyyy 'at' h:mm a")}
          </p>
        )}
        {details && <p className="text-muted-foreground">{details}</p>}
        {w9Count !== undefined && w8Count !== undefined && (
          <p className="text-muted-foreground">
            W-9: {w9Count} | W-8: {w8Count}
          </p>
        )}
        {lastRun && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-muted-foreground text-xs">
              Last run: {format(new Date(lastRun), "MMM d 'at' h:mm a")}
            </p>
            {type === "sanctions" && (
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
                <RefreshCw className="h-3 w-3" />
                Re-run
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}