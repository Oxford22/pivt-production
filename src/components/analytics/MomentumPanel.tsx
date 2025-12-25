import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import { format, subDays } from "date-fns";

type ChartMode = 'amount' | 'count' | 'failure';
type SegmentBy = 'deal' | 'bank' | 'country' | 'tier';

interface MomentumPanelProps {
  payments: any[];
  activeFilter: string | null;
}

export function MomentumPanel({ payments, activeFilter }: MomentumPanelProps) {
  const [mode, setMode] = useState<ChartMode>('amount');
  const [segmentBy, setSegmentBy] = useState<SegmentBy>('deal');

  const chartData = useMemo(() => {
    const days = 30;
    const data = [];
    
    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dateStr = format(date, 'MMM dd');
      
      const dayPayments = payments.filter(p => {
        const pDate = new Date(p.created_at);
        return format(pDate, 'MMM dd') === dateStr;
      });
      
      if (mode === 'amount') {
        data.push({
          date: dateStr,
          value: dayPayments.reduce((sum, p) => sum + p.amount, 0) / 1000000
        });
      } else if (mode === 'count') {
        data.push({
          date: dateStr,
          value: dayPayments.length
        });
      } else {
        const failed = dayPayments.filter(p => p.status === 'exception').length;
        data.push({
          date: dateStr,
          value: dayPayments.length > 0 ? (failed / dayPayments.length) * 100 : 0
        });
      }
    }
    
    return data;
  }, [payments, mode]);

  return (
    <Card className="border-border/40">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-foreground">Flow</h3>
          
          <div className="flex items-center gap-2">
            {/* Mode toggle */}
            <div className="flex gap-1 border border-border rounded-md p-1">
              {(['amount', 'count', 'failure'] as ChartMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={cn(
                    "px-3 py-1 text-xs font-medium rounded transition-all duration-150",
                    mode === m
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {m === 'amount' && 'Amount'}
                  {m === 'count' && 'Count'}
                  {m === 'failure' && 'Failure Rate'}
                </button>
              ))}
            </div>

            {/* Segment chips */}
            <div className="flex gap-1">
              {(['deal', 'bank', 'country', 'tier'] as SegmentBy[]).map((seg) => (
                <Badge
                  key={seg}
                  variant={segmentBy === seg ? "default" : "outline"}
                  className="cursor-pointer text-xs capitalize transition-all duration-150"
                  onClick={() => setSegmentBy(seg)}
                >
                  {seg}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pb-6">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
            <XAxis
              dataKey="date"
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => {
                if (mode === 'amount') return `$${value.toFixed(0)}M`;
                if (mode === 'failure') return `${value.toFixed(1)}%`;
                return value.toString();
              }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                fontSize: '12px'
              }}
              formatter={(value: number) => {
                if (mode === 'amount') return [`$${value.toFixed(2)}M`, 'Amount'];
                if (mode === 'failure') return [`${value.toFixed(2)}%`, 'Failure Rate'];
                return [value, 'Count'];
              }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
