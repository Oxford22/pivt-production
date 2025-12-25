import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Check, X, Download } from "lucide-react";

interface BulkActionsBarProps {
  selectedCount: number;
  onClearSelection: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onExport: () => void;
  approveLabel?: string;
  rejectLabel?: string;
}

export function BulkActionsBar({
  selectedCount,
  onClearSelection,
  onApprove,
  onReject,
  onExport,
  approveLabel = "Approve",
  rejectLabel = "Reject",
}: BulkActionsBarProps) {
  return (
    <Card className="border-border/40 bg-primary/5">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {selectedCount} selected
            </Badge>
            <Button
              size="sm"
              variant="outline"
              onClick={onClearSelection}
              className="h-8 text-xs"
            >
              Clear Selection
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={onExport}
              className="h-8 text-xs"
            >
              <Download className="w-3 h-3 mr-1" />
              Export Selected
            </Button>
            {onReject && (
              <Button
                size="sm"
                variant="outline"
                onClick={onReject}
                className="h-8 text-xs text-destructive hover:text-destructive"
              >
                <X className="w-3 h-3 mr-1" />
                {rejectLabel}
              </Button>
            )}
            {onApprove && (
              <Button
                size="sm"
                onClick={onApprove}
                className="h-8 text-xs"
              >
                <Check className="w-3 h-3 mr-1" />
                {approveLabel}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
