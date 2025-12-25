import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  trend?: string;
  trendPositive?: boolean;
  variant?: 'default' | 'warning' | 'destructive';
  onClick?: () => void;
}

export function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendPositive = true,
  variant = 'default',
  onClick
}: KPICardProps) {
  return (
    <Card
      className={cn(
        "border-border/40 transition-all duration-150 cursor-pointer",
        "hover:border-border hover:shadow-sm",
        variant === 'warning' && "border-warning/30 bg-warning/5",
        variant === 'destructive' && "border-destructive/30 bg-destructive/5"
      )}
      onClick={onClick}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-4">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {title}
          </span>
          <Icon className={cn(
            "h-4 w-4",
            variant === 'warning' && "text-warning",
            variant === 'destructive' && "text-destructive",
            variant === 'default' && "text-muted-foreground"
          )} />
        </div>
        
        <div className="space-y-1">
          <div className="text-3xl font-light tracking-tight text-foreground">
            {value}
          </div>
          
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{subtitle}</span>
            {trend && (
              <span className={cn(
                "font-medium",
                trendPositive ? "text-success" : "text-destructive"
              )}>
                {trend}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
