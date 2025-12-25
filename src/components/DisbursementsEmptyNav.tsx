import { Banknote } from "lucide-react";

export function DisbursementsEmptyNav() {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="rounded-full bg-sidebar-accent/50 p-4 mb-4">
        <Banknote className="h-8 w-8 text-sidebar-foreground/50" />
      </div>
      <h3 className="text-sm font-medium text-sidebar-foreground mb-1">
        Coming Soon
      </h3>
      <p className="text-xs text-sidebar-foreground/60 max-w-[180px]">
        General disbursement tools are on the way
      </p>
    </div>
  );
}
