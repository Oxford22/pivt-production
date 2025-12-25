import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  Bot,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Loader2,
  Play,
  Sparkles
} from 'lucide-react';

interface ResolutionResult {
  discrepancyId: string;
  resolved: boolean;
  method: string;
  reason?: string;
  correctValue?: string;
  confidence?: number;
  sourcesUsed?: string[];
}

interface AutoResolvePanelProps {
  results: ResolutionResult[];
  isResolving: boolean;
  onRunResolve: () => void;
  pendingCount?: number;
}

const methodLabels: Record<string, { label: string; color: string }> = {
  CONSENSUS: { label: 'Consensus', color: 'text-emerald-600' },
  RECALCULATION: { label: 'Recalculated', color: 'text-blue-600' },
  NAME_VARIATION: { label: 'Name Match', color: 'text-cyan-600' },
  AUTO_OUTREACH_SCHEDULED: { label: 'Outreach Sent', color: 'text-amber-600' },
  ESCALATE: { label: 'Needs Review', color: 'text-orange-600' }
};

export function AutoResolvePanel({
  results,
  isResolving,
  onRunResolve,
  pendingCount = 0
}: AutoResolvePanelProps) {
  const resolved = results.filter(r => r.resolved).length;
  const escalated = results.filter(r => r.method === 'ESCALATE').length;

  return (
    <Card className="glass-card-ive">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-medium">
            <Bot className="h-4 w-4 text-primary" />
            Autonomous Resolution
          </CardTitle>
          <Button
            size="sm"
            onClick={onRunResolve}
            disabled={isResolving || pendingCount === 0}
            className="gap-2"
          >
            {isResolving ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                Resolving...
              </>
            ) : (
              <>
                <Play className="h-3 w-3" />
                Auto-Resolve {pendingCount > 0 && `(${pendingCount})`}
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {results.length === 0 && !isResolving ? (
          <div className="text-center py-8">
            <Sparkles className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">
              {pendingCount > 0 
                ? `${pendingCount} discrepanc${pendingCount === 1 ? 'y' : 'ies'} can be auto-resolved`
                : 'No pending discrepancies to resolve'}
            </p>
          </div>
        ) : (
          <>
            {/* Summary */}
            {results.length > 0 && (
              <div className="flex gap-4 mb-4 pb-4 border-b border-border/40">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm font-medium text-foreground">{resolved} Resolved</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <XCircle className="h-4 w-4 text-orange-600" />
                  <span className="text-sm font-medium text-foreground">{escalated} Escalated</span>
                </div>
              </div>
            )}

            {/* Results */}
            <ScrollArea className="h-[280px] pr-2">
              <div className="space-y-2">
                {results.map((result, index) => {
                  const methodConfig = methodLabels[result.method] || { 
                    label: result.method, 
                    color: 'text-muted-foreground' 
                  };

                  return (
                    <motion.div
                      key={result.discrepancyId}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`p-3 squircle border ${
                        result.resolved 
                          ? 'border-emerald-200 bg-emerald-50' 
                          : 'border-orange-200 bg-orange-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {result.resolved ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <ArrowRight className="h-4 w-4 text-orange-600" />
                        )}
                        <span className={`text-sm font-medium ${methodConfig.color}`}>
                          {methodConfig.label}
                        </span>
                        {result.confidence && (
                          <Badge variant="outline" className="text-xs ml-auto">
                            {result.confidence}% confidence
                          </Badge>
                        )}
                      </div>

                      {result.correctValue && (
                        <p className="text-xs text-muted-foreground ml-6">
                          Correct value: <span className="text-foreground">{result.correctValue}</span>
                        </p>
                      )}

                      {result.sourcesUsed && result.sourcesUsed.length > 0 && (
                        <p className="text-xs text-muted-foreground ml-6">
                          Sources: {result.sourcesUsed.join(', ')}
                        </p>
                      )}

                      {result.reason && !result.resolved && (
                        <p className="text-xs text-orange-600/80 ml-6">{result.reason}</p>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </ScrollArea>
          </>
        )}
      </CardContent>
    </Card>
  );
}
