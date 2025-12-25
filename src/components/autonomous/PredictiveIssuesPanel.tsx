import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  Zap,
  Play,
  ChevronRight,
  Shield,
  Clock,
  DollarSign,
  Mail,
  Building
} from 'lucide-react';

interface Prediction {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  recipientId?: string;
  recipientName?: string;
  description: string;
  recommendation: string;
  autoAction?: string;
  metadata?: Record<string, unknown>;
}

interface PredictiveIssuesPanelProps {
  predictions: Prediction[];
  summary: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    blockers: number;
  } | null;
  isLoading: boolean;
  onRunAnalysis: () => void;
  onExecuteAction: (prediction: Prediction) => void;
}

const severityConfig = {
  critical: {
    icon: AlertTriangle,
    color: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-red-200',
    badge: 'bg-red-50 text-red-700 border-red-200'
  },
  high: {
    icon: AlertCircle,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    badge: 'bg-orange-50 text-orange-700 border-orange-200'
  },
  medium: {
    icon: Info,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    badge: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  low: {
    icon: CheckCircle2,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    badge: 'bg-blue-50 text-blue-700 border-blue-200'
  }
};

const typeIcons: Record<string, React.ElementType> = {
  HIGH_VALUE_PAYMENT: DollarSign,
  VERY_HIGH_VALUE_PAYMENT: DollarSign,
  EMAIL_DOMAIN_MISMATCH: Mail,
  INCOMPLETE_BANKING: Building,
  KYC_INCOMPLETE: Shield,
  SHARED_BANK_ACCOUNT: Building,
  TIMELINE_AT_RISK: Clock,
  CLOSING_IMMINENT: Clock,
  TOTAL_AMOUNT_MISMATCH: AlertTriangle
};

export function PredictiveIssuesPanel({
  predictions,
  summary,
  isLoading,
  onRunAnalysis,
  onExecuteAction
}: PredictiveIssuesPanelProps) {
  if (!summary && predictions.length === 0 && !isLoading) {
    return (
      <Card className="glass-card-ive border-dashed">
        <CardContent className="py-8 text-center">
          <Zap className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground mb-4">
            Run predictive analysis to detect potential issues before they become problems
          </p>
          <Button onClick={onRunAnalysis}>
            <Play className="h-4 w-4 mr-2" />
            Run Analysis
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card-ive">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-medium">
            <Zap className="h-4 w-4 text-primary" />
            Predictive Issue Detection
          </CardTitle>
          <Button size="sm" variant="outline" onClick={onRunAnalysis} disabled={isLoading}>
            {isLoading ? 'Analyzing...' : 'Refresh'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Summary Stats */}
        {summary && (
          <div className="flex gap-4 mb-4 pb-4 border-b border-border/40">
            {summary.critical > 0 && (
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="text-sm font-medium text-red-700">{summary.critical} Critical</span>
              </div>
            )}
            {summary.high > 0 && (
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-orange-500" />
                <span className="text-sm font-medium text-orange-700">{summary.high} High</span>
              </div>
            )}
            {summary.medium > 0 && (
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-sm font-medium text-amber-700">{summary.medium} Medium</span>
              </div>
            )}
            {summary.low > 0 && (
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                <span className="text-sm font-medium text-blue-700">{summary.low} Low</span>
              </div>
            )}
            {summary.total === 0 && (
              <div className="flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-sm font-medium">All Clear</span>
              </div>
            )}
          </div>
        )}

        {/* Prediction List */}
        <ScrollArea className="h-[350px] pr-2">
          <div className="space-y-2">
            {predictions.map((prediction, index) => {
              const config = severityConfig[prediction.severity];
              const Icon = config.icon;
              const TypeIcon = typeIcons[prediction.type] || Info;

              return (
                <motion.div
                  key={prediction.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`p-3 squircle border ${config.border} ${config.bg}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 ${config.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className={`${config.badge} text-xs`}>
                          {prediction.severity}
                        </Badge>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <TypeIcon className="h-3 w-3" />
                          {prediction.type.replace(/_/g, ' ')}
                        </div>
                      </div>
                      <p className="text-sm font-medium text-foreground mb-1">{prediction.description}</p>
                      {prediction.recipientName && (
                        <p className="text-xs text-muted-foreground mb-1">
                          Recipient: {prediction.recipientName}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">{prediction.recommendation}</p>
                    </div>
                    {prediction.autoAction && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="shrink-0"
                        onClick={() => onExecuteAction(prediction)}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
