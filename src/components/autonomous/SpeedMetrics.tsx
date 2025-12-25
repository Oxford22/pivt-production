import { motion } from 'framer-motion';
import { useCountUp } from '@/hooks/useCountUp';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  Clock, 
  Zap, 
  CheckCircle2, 
  TrendingUp, 
  Target,
  Rocket,
  Timer,
  ArrowDown
} from 'lucide-react';

interface SpeedMetric {
  label: string;
  description: string;
  value: number;
  unit: string;
  target: number;
  targetLabel: string;
  industryAvg?: number;
  industryLabel?: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  improvement?: string;
  isHero?: boolean;
}

interface SpeedMetricsProps {
  extractionTime?: number; // seconds
  verificationTime?: number; // hours
  disbursementTime?: number; // hours
  totalSettlementTime?: number; // hours
  compact?: boolean;
}

export function SpeedMetrics({
  extractionTime = 45,
  verificationTime = 2.5,
  disbursementTime = 1.5,
  totalSettlementTime = 18,
  compact = false
}: SpeedMetricsProps) {
  const metrics: SpeedMetric[] = [
    {
      label: 'Extraction',
      description: 'Document upload → full extraction',
      value: extractionTime,
      unit: 's',
      target: 60,
      targetLabel: '< 60s',
      icon: Zap,
      color: 'text-yellow-400',
      bgColor: 'from-yellow-500/20 to-yellow-600/5'
    },
    {
      label: 'Verification',
      description: 'Extraction → all verifications complete',
      value: verificationTime,
      unit: 'h',
      target: 4,
      targetLabel: '< 4h',
      industryAvg: 48,
      industryLabel: '48h avg',
      icon: CheckCircle2,
      color: 'text-green-400',
      bgColor: 'from-green-500/20 to-green-600/5'
    },
    {
      label: 'Disbursement',
      description: 'Approval → money delivered',
      value: disbursementTime,
      unit: 'h',
      target: 2,
      targetLabel: '< 2h',
      industryAvg: 24,
      industryLabel: '24h avg',
      icon: TrendingUp,
      color: 'text-blue-400',
      bgColor: 'from-blue-500/20 to-blue-600/5'
    },
    {
      label: 'Total Settlement',
      description: 'Deal start → money delivered',
      value: totalSettlementTime,
      unit: 'h',
      target: 24,
      targetLabel: '< 24h',
      industryAvg: 336, // 14 days in hours
      industryLabel: '14 days',
      icon: Rocket,
      color: 'text-primary',
      bgColor: 'from-primary/20 to-primary/5',
      improvement: '14x faster',
      isHero: true
    }
  ];

  const heroMetric = metrics.find(m => m.isHero);
  const standardMetrics = metrics.filter(m => !m.isHero);

  if (compact) {
    return (
      <div className="grid grid-cols-4 gap-3">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          const { value: displayValue } = useCountUp({ end: metric.value, duration: 1500 });
          const progressPercent = Math.min((metric.value / metric.target) * 100, 100);
          const isOnTarget = metric.value <= metric.target;

          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className={`p-4 bg-gradient-to-br ${metric.bgColor} border-border/50`}>
                <div className="flex items-center gap-2 mb-2">
                  <Icon className={`h-4 w-4 ${metric.color}`} />
                  <span className="text-xs text-muted-foreground">{metric.label}</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className={`text-2xl font-bold ${metric.color}`}>
                    {displayValue.toFixed(metric.unit === 's' ? 0 : 1)}
                  </span>
                  <span className="text-sm text-muted-foreground">{metric.unit}</span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted-foreground">Target: {metric.targetLabel}</span>
                  {metric.improvement && (
                    <span className="text-xs text-green-400 font-medium">{metric.improvement}</span>
                  )}
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Metric - Total Settlement Time */}
      {heroMetric && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="relative overflow-hidden border-primary/20 glass-card-ive">
            {/* Subtle background pattern */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.02)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,black_40%,transparent_100%)]" />
            
            <CardContent className="relative p-8">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 squircle bg-primary/10">
                      <Rocket className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-medium text-foreground">{heroMetric.label}</h3>
                      <p className="text-sm text-muted-foreground">{heroMetric.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-baseline gap-3 mt-6">
                    <HeroCounter value={heroMetric.value} />
                    <span className="text-2xl text-muted-foreground">{heroMetric.unit}</span>
                  </div>
                  
                  <div className="flex items-center gap-4 mt-4">
                    <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50">
                      <Target className="h-3 w-3 mr-1" />
                      Target: {heroMetric.targetLabel}
                    </Badge>
                    <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">
                      <Zap className="h-3 w-3 mr-1" />
                      {heroMetric.improvement}
                    </Badge>
                  </div>
                </div>
                
                {/* Industry comparison */}
                <div className="text-right">
                  <div className="label-caps text-muted-foreground mb-1">Industry Avg</div>
                  <div className="text-3xl font-light text-muted-foreground/50 line-through decoration-red-400/50">
                    {heroMetric.industryLabel}
                  </div>
                  <div className="flex items-center justify-end gap-1 mt-2 text-emerald-600">
                    <ArrowDown className="h-4 w-4" />
                    <span className="text-sm font-medium">
                      {Math.round(((heroMetric.industryAvg || 0) - heroMetric.value) / (heroMetric.industryAvg || 1) * 100)}% reduction
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Timeline visualization */}
              <div className="mt-8">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                  <span>Your time</span>
                  <span>Industry average</span>
                </div>
                <div className="relative h-4 bg-secondary squircle overflow-hidden">
                  <motion.div 
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary via-cyan-500 to-primary squircle"
                    initial={{ width: 0 }}
                    animate={{ width: `${(heroMetric.value / (heroMetric.industryAvg || 336)) * 100}%` }}
                    transition={{ duration: 1, delay: 0.3 }}
                  />
                  <div 
                    className="absolute inset-y-0 right-0 bg-muted/30 squircle"
                    style={{ width: `${100 - (heroMetric.value / (heroMetric.industryAvg || 336)) * 100}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Standard Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {standardMetrics.map((metric, index) => {
          const Icon = metric.icon;
          const { value: displayValue } = useCountUp({ end: metric.value, duration: 1500 });
          const progressPercent = (metric.value / metric.target) * 100;
          const isOnTarget = metric.value <= metric.target;
          const improvementPercent = metric.industryAvg 
            ? Math.round(((metric.industryAvg - metric.value) / metric.industryAvg) * 100)
            : null;

          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + index * 0.1 }}
            >
              <Card className="glass-card-ive hover:shadow-lifted transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="p-2 squircle bg-secondary">
                        <Icon className={`h-5 w-5 ${metric.color.replace('text-', 'text-').replace('-400', '-600')}`} />
                      </div>
                      <div>
                        <h4 className="font-medium text-sm text-foreground">{metric.label}</h4>
                        <p className="text-xs text-muted-foreground">{metric.description}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className={`text-4xl font-extralight font-mono text-foreground`}>
                      {displayValue.toFixed(metric.unit === 's' ? 0 : 1)}
                    </span>
                    <span className="text-lg text-muted-foreground">{metric.unit}</span>
                  </div>
                  
                  {/* Progress to target */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Target className="h-3 w-3" />
                        Target: {metric.targetLabel}
                      </span>
                      <span className={isOnTarget ? 'text-emerald-600' : 'text-amber-600'}>
                        {isOnTarget ? '✓ On target' : 'Above target'}
                      </span>
                    </div>
                    <Progress 
                      value={Math.min(progressPercent, 100)} 
                      className="h-1.5"
                    />
                  </div>
                  
                  {/* Industry comparison */}
                  {metric.industryAvg && (
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/30">
                      <span className="text-xs text-muted-foreground">
                        Industry: {metric.industryLabel}
                      </span>
                      <Badge variant="secondary" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
                        <ArrowDown className="h-3 w-3 mr-1" />
                        {improvementPercent}% faster
                      </Badge>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// Animated hero counter component
function HeroCounter({ value }: { value: number }) {
  const { value: displayValue } = useCountUp({ end: value, duration: 2000 });
  
  return (
    <span className="stat-massive bg-gradient-to-r from-primary via-cyan-600 to-primary bg-clip-text text-transparent">
      {displayValue.toFixed(1)}
    </span>
  );
}
