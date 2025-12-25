import { motion } from 'framer-motion';
import { useCountUp } from '@/hooks/useCountUp';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  DollarSign, 
  Clock, 
  Zap,
  Shield,
  Users,
  TrendingUp,
  CheckCircle2,
  Globe
} from 'lucide-react';

interface GlobalMetric {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  icon: React.ElementType;
  color: string;
  subtext?: string;
  format?: 'currency' | 'number' | 'time' | 'percentage';
}

interface GlobalMetricsDashboardProps {
  totalCapitalProcessed?: number; // in millions
  dealsCompleted?: number;
  avgSettlementTime?: number; // in hours
  errorRate?: number; // percentage
  recipientsSatisfied?: number;
  countriesSupported?: number;
  timeSaved?: number; // in hours
  discrepanciesCaught?: number;
}

export function GlobalMetricsDashboard({
  totalCapitalProcessed = 2847,
  dealsCompleted = 1284,
  avgSettlementTime = 18,
  errorRate = 0.01,
  recipientsSatisfied = 45892,
  countriesSupported = 47,
  timeSaved = 12450,
  discrepanciesCaught = 3847
}: GlobalMetricsDashboardProps) {
  const metrics: GlobalMetric[] = [
    {
      label: 'Capital Processed',
      value: totalCapitalProcessed,
      prefix: '$',
      suffix: 'M',
      icon: DollarSign,
      color: 'text-green-400',
      subtext: 'Total value verified & disbursed',
      format: 'currency'
    },
    {
      label: 'Avg Settlement',
      value: avgSettlementTime,
      suffix: ' hours',
      icon: Clock,
      color: 'text-primary',
      subtext: 'vs 14 days industry average',
      format: 'time'
    },
    {
      label: 'Deals Completed',
      value: dealsCompleted,
      icon: CheckCircle2,
      color: 'text-blue-400',
      subtext: 'Zero errors, zero delays',
      format: 'number'
    },
    {
      label: 'Error Rate',
      value: errorRate,
      suffix: '%',
      icon: Shield,
      color: 'text-emerald-400',
      subtext: 'Industry-leading accuracy',
      format: 'percentage'
    }
  ];

  const secondaryMetrics = [
    {
      label: 'Recipients Paid',
      value: recipientsSatisfied,
      icon: Users,
      color: 'text-purple-400'
    },
    {
      label: 'Hours Saved',
      value: timeSaved,
      icon: Zap,
      color: 'text-yellow-400'
    },
    {
      label: 'Discrepancies Caught',
      value: discrepanciesCaught,
      icon: TrendingUp,
      color: 'text-orange-400'
    },
    {
      label: 'Countries',
      value: countriesSupported,
      icon: Globe,
      color: 'text-cyan-400'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Hero Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric, index) => (
          <MetricCard key={metric.label} metric={metric} index={index} />
        ))}
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-4 gap-3">
        {secondaryMetrics.map((metric, index) => (
          <SecondaryMetricCard key={metric.label} metric={metric} index={index} />
        ))}
      </div>

      {/* Live indicator */}
      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        <span>Metrics update in real-time</span>
      </div>
    </div>
  );
}

function MetricCard({ metric, index }: { metric: GlobalMetric; index: number }) {
  const Icon = metric.icon;
  const { value: displayValue } = useCountUp({ 
    end: metric.value, 
    duration: 2000,
    decimals: metric.format === 'percentage' ? 2 : 0
  });

  const formatValue = () => {
    if (metric.format === 'percentage') {
      return displayValue.toFixed(2);
    }
    if (metric.format === 'currency' && displayValue >= 1000) {
      return displayValue.toLocaleString();
    }
    return Math.round(displayValue).toLocaleString();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
    >
      <Card className="relative overflow-hidden border-border/50 bg-gradient-to-br from-slate-900 to-slate-800 hover:border-border transition-all">
        <CardContent className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className={`p-2 rounded-lg bg-background/30`}>
              <Icon className={`h-5 w-5 ${metric.color}`} />
            </div>
            <span className="text-sm text-muted-foreground">{metric.label}</span>
          </div>
          
          <div className="flex items-baseline gap-1">
            {metric.prefix && (
              <span className={`text-2xl font-bold ${metric.color}`}>{metric.prefix}</span>
            )}
            <span className={`text-4xl lg:text-5xl font-bold font-mono ${metric.color}`}>
              {formatValue()}
            </span>
            {metric.suffix && (
              <span className="text-xl text-muted-foreground">{metric.suffix}</span>
            )}
          </div>
          
          {metric.subtext && (
            <p className="text-xs text-muted-foreground mt-3">{metric.subtext}</p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function SecondaryMetricCard({ metric, index }: { metric: { label: string; value: number; icon: React.ElementType; color: string }; index: number }) {
  const Icon = metric.icon;
  const { value: displayValue } = useCountUp({ end: metric.value, duration: 2000 });

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.4 + index * 0.05 }}
    >
      <Card className="p-4 bg-muted/20 border-border/30">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`h-4 w-4 ${metric.color}`} />
          <span className="text-xs text-muted-foreground">{metric.label}</span>
        </div>
        <div className={`text-2xl font-bold font-mono ${metric.color}`}>
          {Math.round(displayValue).toLocaleString()}
        </div>
      </Card>
    </motion.div>
  );
}

// Compact version for embedding in other pages
export function CompactGlobalMetrics() {
  const stats = [
    { label: 'Capital Processed', value: '$2.8B', color: 'text-green-400' },
    { label: 'Avg Settlement', value: '18h', color: 'text-primary' },
    { label: 'Accuracy', value: '99.99%', color: 'text-emerald-400' },
    { label: 'Deals', value: '1,284', color: 'text-blue-400' }
  ];

  return (
    <div className="flex items-center justify-center gap-8 py-4 border-y border-border/30">
      {stats.map((stat, i) => (
        <motion.div 
          key={stat.label}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.1 }}
          className="text-center"
        >
          <div className={`text-2xl font-bold font-mono ${stat.color}`}>{stat.value}</div>
          <div className="text-xs text-muted-foreground">{stat.label}</div>
        </motion.div>
      ))}
    </div>
  );
}
