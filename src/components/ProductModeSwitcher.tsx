import { Briefcase, Banknote } from "lucide-react";
import { useProductMode, ProductMode } from "@/contexts/ProductModeContext";
import { cn } from "@/lib/utils";

export function ProductModeSwitcher() {
  const { mode, setMode } = useProductMode();

  const options: { value: ProductMode; label: string; icon: React.ElementType }[] = [
    { value: 'ma-payouts', label: 'M&A', icon: Briefcase },
    { value: 'general-disbursements', label: 'Disbursement', icon: Banknote },
  ];

  return (
    <div className="px-3 pb-4">
      <div className="flex rounded-lg bg-sidebar-accent/50 p-1">
        {options.map((option) => {
          const Icon = option.icon;
          const isActive = mode === option.value;
          
          return (
            <button
              key={option.value}
              onClick={() => setMode(option.value)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium transition-all duration-200",
                isActive
                  ? "bg-gradient-to-r from-newton-accent to-newton-primary text-white shadow-sm"
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
