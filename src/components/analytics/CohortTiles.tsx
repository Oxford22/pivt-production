import { useMemo } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface CohortTilesProps {
  payments: any[];
}

export function CohortTiles({ payments }: CohortTilesProps) {
  const dealCohorts = useMemo(() => {
    const cohorts = new Map();
    
    payments.forEach(p => {
      if (!cohorts.has(p.deal)) {
        cohorts.set(p.deal, { 
          deal: p.deal, 
          payments: [], 
          exceptions: 0 
        });
      }
      const cohort = cohorts.get(p.deal);
      cohort.payments.push(p);
      if (p.status === 'exception') cohort.exceptions++;
    });
    
    return Array.from(cohorts.values()).map(c => {
      const settled = c.payments.filter((p: any) => p.status === 'settled' && p.settled_at);
      const avgTime = settled.length > 0
        ? settled.reduce((sum: number, p: any) => {
            const hours = (new Date(p.settled_at).getTime() - new Date(p.created_at).getTime()) / (1000 * 60 * 60);
            return sum + hours;
          }, 0) / settled.length
        : 0;
      
      return {
        name: c.deal.split(' ')[0],
        settlement: parseFloat(avgTime.toFixed(1)),
        failures: (c.exceptions / c.payments.length * 100).toFixed(1)
      };
    });
  }, [payments]);

  const counterpartyCohorts = useMemo(() => {
    const cohorts = new Map();
    
    payments.forEach(p => {
      if (!cohorts.has(p.bank)) {
        cohorts.set(p.bank, { 
          bank: p.bank, 
          exceptions: 0,
          total: 0
        });
      }
      const cohort = cohorts.get(p.bank);
      cohort.total++;
      if (p.status === 'exception') cohort.exceptions++;
    });
    
    return Array.from(cohorts.values()).map(c => ({
      name: c.bank.split(' ')[0],
      rate: ((c.exceptions / c.total) * 100).toFixed(1)
    }));
  }, [payments]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Deal Cohorts */}
      <Card className="border-border/40">
        <CardHeader className="pb-3">
          <h3 className="text-sm font-medium text-foreground">Deal Cohorts</h3>
          <p className="text-xs text-muted-foreground">Settlement time vs failure rate</p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dealCohorts} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
              <XAxis
                dataKey="name"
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
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
              />
              <Bar 
                dataKey="settlement" 
                fill="hsl(var(--primary))" 
                radius={[4, 4, 0, 0]}
                name="Avg Settlement (h)"
              />
              <Bar 
                dataKey="failures" 
                fill="hsl(var(--destructive))" 
                radius={[4, 4, 0, 0]}
                name="Failure Rate (%)"
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Counterparty Cohorts */}
      <Card className="border-border/40">
        <CardHeader className="pb-3">
          <h3 className="text-sm font-medium text-foreground">Counterparty Cohorts</h3>
          <p className="text-xs text-muted-foreground">Exception incidence by bank</p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={counterpartyCohorts} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
              <XAxis
                dataKey="name"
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
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
              />
              <Bar 
                dataKey="rate" 
                fill="hsl(var(--warning))" 
                radius={[4, 4, 0, 0]}
                name="Exception Rate (%)"
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
