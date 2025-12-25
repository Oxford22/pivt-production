import { useMemo } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ExceptionFunnelProps {
  payments: any[];
}

export function ExceptionFunnel({ payments }: ExceptionFunnelProps) {
  const funnelData = useMemo(() => {
    const total = payments.length;
    const validation = payments.filter(p => p.last_event !== 'Validation').length;
    const released = payments.filter(p => ['Released', 'Bank ACK', 'Retry'].includes(p.last_event)).length;
    const bankAccepted = payments.filter(p => p.status === 'in_flight' || p.status === 'settled').length;
    const settled = payments.filter(p => p.status === 'settled').length;

    return [
      {
        stage: 'Validation',
        count: validation,
        percentage: 100,
        dropOff: ((total - validation) / total * 100).toFixed(1)
      },
      {
        stage: 'Released',
        count: released,
        percentage: (released / total * 100),
        dropOff: ((validation - released) / validation * 100).toFixed(1)
      },
      {
        stage: 'Bank Accepted',
        count: bankAccepted,
        percentage: (bankAccepted / total * 100),
        dropOff: ((released - bankAccepted) / released * 100).toFixed(1)
      },
      {
        stage: 'Settled',
        count: settled,
        percentage: (settled / total * 100),
        dropOff: ((bankAccepted - settled) / bankAccepted * 100).toFixed(1)
      }
    ];
  }, [payments]);

  return (
    <Card className="border-border/40 h-full">
      <CardHeader className="pb-3">
        <h3 className="text-sm font-medium text-foreground">Exceptions</h3>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {funnelData.map((stage, index) => (
          <div key={stage.stage} className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{stage.stage}</span>
              <span className="text-muted-foreground">{stage.count}</span>
            </div>
            
            <div className="relative">
              <div
                className={cn(
                  "h-10 rounded transition-all duration-150 cursor-pointer",
                  "hover:opacity-80 flex items-center justify-end px-3",
                  index === 0 && "bg-primary/20 border border-primary/30",
                  index === 1 && "bg-accent/20 border border-accent/30",
                  index === 2 && "bg-success/20 border border-success/30",
                  index === 3 && "bg-success/30 border border-success/40"
                )}
                style={{ width: `${stage.percentage}%` }}
              >
                <span className="text-xs font-medium text-foreground">
                  {stage.percentage.toFixed(0)}%
                </span>
              </div>
            </div>
            
            {parseFloat(stage.dropOff) > 0 && (
              <div className="text-xs text-destructive flex items-center gap-1">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-destructive"></span>
                <span>{stage.dropOff}% drop-off</span>
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
