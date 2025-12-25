import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  ChevronRight,
  Shield,
  Zap,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useComplianceIntelligence } from '@/hooks/useComplianceIntelligence';
import { RiskScoreGauge } from './RiskScoreGauge';
import { AnomalyAlertCard } from './AnomalyAlertCard';
import { cn } from '@/lib/utils';

interface AICompliancePanelProps {
  dealId: string;
  dealName?: string;
}

export function AICompliancePanel({ dealId, dealName }: AICompliancePanelProps) {
  const { runFullAnalysis, isLoading } = useComplianceIntelligence();
  const [analysis, setAnalysis] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('overview');

  const handleRunAnalysis = async () => {
    const result = await runFullAnalysis(dealId);
    if (result) {
      setAnalysis(result);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'immediate': return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'medium': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      default: return 'bg-muted text-muted-foreground border-muted';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-destructive';
      case 'high': return 'text-orange-500';
      case 'medium': return 'text-amber-500';
      default: return 'text-emerald-500';
    }
  };

  return (
    <Card className="bg-card/50 backdrop-blur border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 flex items-center justify-center">
              <Brain className="h-5 w-5 text-violet-500" />
            </div>
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                AI Compliance Intelligence
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  <Sparkles className="h-2.5 w-2.5 mr-1" />
                  Powered by AI
                </Badge>
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {dealName || 'Automated risk analysis and anomaly detection'}
              </p>
            </div>
          </div>
          <Button
            onClick={handleRunAnalysis}
            disabled={isLoading}
            size="sm"
            className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : analysis ? (
              <RefreshCw className="h-4 w-4 mr-2" />
            ) : (
              <Zap className="h-4 w-4 mr-2" />
            )}
            {analysis ? 'Re-analyze' : 'Run Analysis'}
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {!analysis && !isLoading && (
          <div className="text-center py-12">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 flex items-center justify-center mx-auto mb-4">
              <Brain className="h-8 w-8 text-violet-500" />
            </div>
            <h3 className="font-medium mb-2">AI-Powered Analysis</h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-4">
              Run comprehensive AI analysis to detect anomalies, assess risks, and get intelligent recommendations.
            </p>
            <Button onClick={handleRunAnalysis} disabled={isLoading}>
              <Sparkles className="h-4 w-4 mr-2" />
              Start Analysis
            </Button>
          </div>
        )}

        {isLoading && (
          <div className="text-center py-12">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 flex items-center justify-center mx-auto mb-4"
            >
              <Brain className="h-8 w-8 text-violet-500" />
            </motion.div>
            <h3 className="font-medium mb-2">Analyzing Deal...</h3>
            <p className="text-sm text-muted-foreground">
              AI is reviewing compliance data and detecting anomalies
            </p>
          </div>
        )}

        {analysis && !isLoading && (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-4 mb-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="anomalies">
                Anomalies
                {analysis.anomalies.length > 0 && (
                  <Badge variant="destructive" className="ml-1.5 h-5 px-1.5">
                    {analysis.anomalies.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="risks">Risk Factors</TabsTrigger>
              <TabsTrigger value="actions">Actions</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              {/* Risk Score */}
              <div className="flex items-center gap-6 p-4 rounded-xl bg-background/50 border border-border/50">
                <RiskScoreGauge score={analysis.overallRiskScore} size="lg" />
                <div className="flex-1">
                  <h4 className="font-medium mb-1">Overall Risk Assessment</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Based on analysis of {analysis.recipientAnalyses.length} recipients
                  </p>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-2xl font-bold text-destructive">{analysis.anomalies.filter((a: any) => a.severity === 'critical').length}</p>
                      <p className="text-xs text-muted-foreground">Critical Issues</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-amber-500">{analysis.anomalies.filter((a: any) => a.severity !== 'critical').length}</p>
                      <p className="text-xs text-muted-foreground">Warnings</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-emerald-500">
                        {analysis.recipientAnalyses.filter((r: any) => r.riskScore <= 25).length}
                      </p>
                      <p className="text-xs text-muted-foreground">Low Risk</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Insights */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-violet-500/5 to-indigo-500/5 border border-violet-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="h-4 w-4 text-violet-500" />
                  <span className="text-sm font-medium">AI Insights</span>
                </div>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {analysis.insights}
                </p>
              </div>
            </TabsContent>

            <TabsContent value="anomalies">
              <ScrollArea className="h-[400px]">
                {analysis.anomalies.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
                    <p className="font-medium">No Anomalies Detected</p>
                    <p className="text-sm text-muted-foreground">
                      AI analysis found no suspicious patterns
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {analysis.anomalies.map((anomaly: any, idx: number) => (
                      <AnomalyAlertCard key={idx} {...anomaly} index={idx} />
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="risks">
              <ScrollArea className="h-[400px]">
                <div className="space-y-3">
                  {analysis.recipientAnalyses.map((recipient: any, idx: number) => (
                    <motion.div
                      key={recipient.recipient_id || idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="p-3 rounded-lg bg-background/50 border border-border/50"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <RiskScoreGauge score={recipient.riskScore} size="sm" showLabel={false} />
                          <div>
                            <p className="font-medium">{recipient.recipient_name || 'Unknown'}</p>
                            <p className="text-xs text-muted-foreground">
                              {recipient.factors.length} risk factors identified
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                      
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {recipient.factors.slice(0, 3).map((factor: any, fidx: number) => (
                          <Badge
                            key={fidx}
                            variant="outline"
                            className={cn('text-xs', getSeverityColor(factor.severity))}
                          >
                            {factor.factor}
                          </Badge>
                        ))}
                        {recipient.factors.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{recipient.factors.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="actions">
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {analysis.recipientAnalyses
                    .flatMap((r: any) => r.recommendations.map((rec: any) => ({
                      ...rec,
                      recipient: r.recipient_name,
                    })))
                    .sort((a: any, b: any) => {
                      const order = { immediate: 0, high: 1, medium: 2, low: 3 };
                      return (order[a.priority as keyof typeof order] || 4) - (order[b.priority as keyof typeof order] || 4);
                    })
                    .slice(0, 15)
                    .map((rec: any, idx: number) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.03 }}
                        className="flex items-start gap-3 p-3 rounded-lg bg-background/50 border border-border/50"
                      >
                        <div className={cn(
                          'shrink-0 h-8 w-8 rounded-lg flex items-center justify-center',
                          rec.priority === 'immediate' || rec.priority === 'high'
                            ? 'bg-destructive/10'
                            : 'bg-amber-500/10'
                        )}>
                          {rec.automatable ? (
                            <Zap className={cn(
                              'h-4 w-4',
                              rec.priority === 'immediate' || rec.priority === 'high'
                                ? 'text-destructive'
                                : 'text-amber-500'
                            )} />
                          ) : (
                            <Shield className={cn(
                              'h-4 w-4',
                              rec.priority === 'immediate' || rec.priority === 'high'
                                ? 'text-destructive'
                                : 'text-amber-500'
                            )} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium">{rec.action}</span>
                            <Badge className={getPriorityColor(rec.priority)}>
                              {rec.priority}
                            </Badge>
                            {rec.automatable && (
                              <Badge variant="outline" className="text-[10px]">
                                Auto
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{rec.reason}</p>
                          {rec.recipient && (
                            <p className="text-xs text-muted-foreground mt-1">
                              For: {rec.recipient}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    ))}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
