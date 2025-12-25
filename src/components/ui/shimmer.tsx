import { cn } from "@/lib/utils";

interface ShimmerProps {
  className?: string;
  children?: React.ReactNode;
}

export function Shimmer({ className, children }: ShimmerProps) {
  return (
    <div className={cn("shimmer-alive rounded-2xl", className)}>
      {children}
    </div>
  );
}

export function ShimmerCard({ className }: { className?: string }) {
  return (
    <div className={cn(
      "glass-card-ive shimmer-alive p-6 rounded-3xl",
      className
    )}>
      <div className="space-y-4">
        <div className="h-4 w-24 bg-foreground/10 rounded-full" />
        <div className="h-10 w-32 bg-foreground/10 rounded-lg" />
        <div className="h-3 w-40 bg-foreground/10 rounded-full" />
      </div>
    </div>
  );
}

export function ShimmerText({ className, width = "w-24" }: { className?: string; width?: string }) {
  return (
    <div className={cn(
      "h-4 bg-foreground/10 rounded-full shimmer-alive",
      width,
      className
    )} />
  );
}
