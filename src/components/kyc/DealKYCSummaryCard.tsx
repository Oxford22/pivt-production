import { Card } from "@/components/ui/card";
import { CheckCircle2, AlertTriangle, Clock } from "lucide-react";

interface DealKYCSummaryCardProps {
  dealName: string;
  totalConsideration: number;
  verifiedCount: number;
  totalCount: number;
  isCleared: boolean;
}

export function DealKYCSummaryCard({
  dealName,
  totalConsideration,
  verifiedCount,
  totalCount,
  isCleared,
}: DealKYCSummaryCardProps) {
  const formatCurrency = (amount: number) => {
    if (amount >= 1_000_000_000) {
      return `$${(amount / 1_000_000_000).toFixed(1)}B`;
    }
    if (amount >= 1_000_000) {
      return `$${(amount / 1_000_000).toFixed(1)}M`;
    }
    return `$${amount.toLocaleString()}`;
  };

  return (
    <Card className="p-6 bg-card border-border">
      <div className="flex items-center justify-between">
        <div className="grid grid-cols-3 gap-12">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Deal Name</p>
            <p className="text-lg font-semibold text-foreground">{dealName}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-1">Total Consideration</p>
            <p className="text-lg font-semibold text-foreground">
              {formatCurrency(totalConsideration)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-1">KYC Completion</p>
            <p className="text-lg font-semibold text-foreground">
              {verifiedCount}/{totalCount} Verified
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isCleared ? (
            <div className="flex items-center gap-2 text-emerald-500">
              <CheckCircle2 className="h-6 w-6" />
              <span className="font-medium">Ready</span>
            </div>
          ) : verifiedCount > totalCount / 2 ? (
            <div className="flex items-center gap-2 text-amber-500">
              <Clock className="h-6 w-6" />
              <span className="font-medium">In Progress</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-amber-500">
              <AlertTriangle className="h-6 w-6" />
              <span className="font-medium">Blocked</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}