import { CheckCircle2, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface KYCStatusBannerProps {
  isCleared: boolean;
  blockerCount: number;
  topBlockers: Array<{ name: string; count: number }>;
}

export function KYCStatusBanner({ isCleared, blockerCount, topBlockers }: KYCStatusBannerProps) {
  if (isCleared) {
    return (
      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          <div>
            <p className="font-semibold text-emerald-500">KYC Cleared</p>
            <p className="text-sm text-emerald-500/80">
              All recipients are verified. Finance may execute payouts.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
        <div className="flex-1">
          <p className="font-semibold text-amber-500">KYC Not Ready</p>
          <p className="text-sm text-amber-500/80 mb-2">
            {blockerCount} recipient{blockerCount !== 1 ? "s" : ""} require action before payouts can be executed.
          </p>
          {topBlockers.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-amber-500/70">Top blockers:</span>
              {topBlockers.map((blocker) => (
                <Badge
                  key={blocker.name}
                  variant="outline"
                  className="bg-amber-500/10 text-amber-500 border-amber-500/30 text-xs"
                >
                  {blocker.name} ({blocker.count})
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}