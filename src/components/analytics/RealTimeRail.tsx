import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface RealTimeRailProps {
  payments: any[];
}

interface Event {
  id: string;
  type: 'settled' | 'retry' | 'exception';
  message: string;
  timestamp: Date;
  amount?: number;
  recipient?: string;
}

export function RealTimeRail({ payments }: RealTimeRailProps) {
  const [events, setEvents] = useState<Event[]>([]);
  const [paused, setPaused] = useState(false);
  const [anomaliesOnly, setAnomaliesOnly] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Generate initial events from payments
    const initialEvents: Event[] = payments.slice(0, 15).map((p, i) => ({
      id: `event-${i}`,
      type: p.status === 'settled' ? 'settled' : p.status === 'exception' ? 'exception' : 'retry',
      message: p.status === 'settled' 
        ? `Settled $${(p.amount / 1000000).toFixed(2)}M to ${p.recipient}`
        : p.status === 'exception'
        ? `Exception: ${['Name mismatch', 'IBAN invalid', 'Cutoff missed'][i % 3]} - ${p.recipient}`
        : `Retry #${p.attempts} - ${p.recipient}`,
      timestamp: new Date(p.created_at),
      amount: p.amount,
      recipient: p.recipient
    }));

    setEvents(initialEvents);

    // Simulate real-time events
    if (!paused) {
      const interval = setInterval(() => {
        const newEvent: Event = {
          id: `event-${Date.now()}`,
          type: Math.random() > 0.8 ? 'exception' : Math.random() > 0.3 ? 'settled' : 'retry',
          message: '',
          timestamp: new Date()
        };

        if (newEvent.type === 'settled') {
          const amount = Math.floor(Math.random() * 5000000) + 100000;
          newEvent.message = `Settled $${(amount / 1000000).toFixed(2)}M to Fund ${Math.floor(Math.random() * 100)}`;
          newEvent.amount = amount;
        } else if (newEvent.type === 'exception') {
          const exceptions = ['Beneficiary name mismatch', 'IBAN format invalid', 'Wire cutoff missed', 'Dual approval pending'];
          newEvent.message = `Exception: ${exceptions[Math.floor(Math.random() * exceptions.length)]}`;
        } else {
          newEvent.message = `Retry #${Math.floor(Math.random() * 3) + 1} - Auto-correction attempt`;
        }

        setEvents(prev => [newEvent, ...prev].slice(0, 50));
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [paused, payments]);

  // Auto-scroll to top when new events arrive
  useEffect(() => {
    if (!paused && scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [events, paused]);

  const displayedEvents = anomaliesOnly 
    ? events.filter(e => e.type === 'exception' || e.type === 'retry')
    : events;

  return (
    <Card className="border-border/40">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-foreground">Activity</h3>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch
                id="anomalies"
                checked={anomaliesOnly}
                onCheckedChange={setAnomaliesOnly}
              />
              <Label htmlFor="anomalies" className="text-xs text-muted-foreground cursor-pointer">
                Anomalies only
              </Label>
            </div>
            
            <button
              onClick={() => setPaused(!paused)}
              className={cn(
                "text-xs font-medium px-3 py-1 rounded border transition-all duration-150",
                paused
                  ? "border-border text-foreground hover:bg-muted"
                  : "border-success/30 text-success hover:bg-success/10"
              )}
            >
              {paused ? 'Paused' : 'Live'}
            </button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div
          ref={scrollRef}
          className="space-y-2 max-h-64 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {displayedEvents.map((event) => (
            <div
              key={event.id}
              className={cn(
                "flex items-start gap-3 p-3 rounded-lg border transition-all duration-150",
                "hover:bg-muted/50",
                event.type === 'settled' && "border-success/20 bg-success/5",
                event.type === 'exception' && "border-destructive/20 bg-destructive/5",
                event.type === 'retry' && "border-warning/20 bg-warning/5"
              )}
            >
              {event.type === 'settled' && (
                <CheckCircle2 className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
              )}
              {event.type === 'exception' && (
                <AlertCircle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
              )}
              {event.type === 'retry' && (
                <RefreshCw className="h-4 w-4 text-warning mt-0.5 flex-shrink-0" />
              )}
              
              <div className="flex-1 min-w-0">
                <p className="text-xs text-foreground">{event.message}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {format(event.timestamp, 'HH:mm:ss')}
                </p>
              </div>
            </div>
          ))}
          
          {displayedEvents.length === 0 && (
            <div className="text-center py-8 text-sm text-muted-foreground">
              No {anomaliesOnly ? 'anomalies' : 'events'} to display
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
