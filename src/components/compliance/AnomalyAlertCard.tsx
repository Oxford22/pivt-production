import { motion } from 'framer-motion';
import { AlertTriangle, AlertCircle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface AnomalyAlertCardProps {
  type: string;
  description: string;
  severity: 'warning' | 'alert' | 'critical';
  affectedEntity: string;
  evidence: string[];
  index?: number;
}

export function AnomalyAlertCard({
  type,
  description,
  severity,
  affectedEntity,
  evidence,
  index = 0,
}: AnomalyAlertCardProps) {
  const [expanded, setExpanded] = useState(false);

  const severityConfig = {
    warning: {
      icon: AlertTriangle,
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/30',
      badgeClass: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    },
    alert: {
      icon: AlertCircle,
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/30',
      badgeClass: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
    },
    critical: {
      icon: XCircle,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      borderColor: 'border-destructive/30',
      badgeClass: 'bg-destructive/10 text-destructive border-destructive/20',
    },
  };

  const config = severityConfig[severity];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card className={cn('border', config.borderColor, config.bgColor)}>
        <CardContent className="p-4">
          <div
            className="flex items-start gap-3 cursor-pointer"
            onClick={() => setExpanded(!expanded)}
          >
            <div className={cn('p-2 rounded-lg', config.bgColor)}>
              <Icon className={cn('h-5 w-5', config.color)} />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-sm">{type}</span>
                <Badge className={config.badgeClass}>
                  {severity}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {description}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Affected: <span className="font-medium">{affectedEntity}</span>
              </p>
            </div>

            <button className="p-1 text-muted-foreground hover:text-foreground transition-colors">
              {expanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>

          {expanded && evidence.length > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-4 pt-4 border-t border-border/50"
            >
              <p className="text-xs font-medium text-muted-foreground mb-2">Evidence</p>
              <ul className="space-y-1">
                {evidence.map((item, idx) => (
                  <li key={idx} className="text-xs text-muted-foreground flex items-start gap-2">
                    <span className="w-1 h-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
