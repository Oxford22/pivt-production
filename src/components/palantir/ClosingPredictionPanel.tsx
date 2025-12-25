import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { usePalantirDeepIntegration } from '@/hooks/usePalantirDeepIntegration';
import { Calendar, AlertTriangle, TrendingUp, RefreshCw, Target } from 'lucide-react';

interface ClosingPredictionPanelProps {
  dealId: string;
}

export function ClosingPredictionPanel({ dealId }: ClosingPredictionPanelProps) {
  const {
    isLoading,
    closingPrediction,
    predictClosing
  } = usePalantirDeepIntegration(dealId);

  useEffect(() => {
    predictClosing();
  }, [predictClosing]);

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'low':
        return <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">Low Risk</Badge>;
      case 'medium':
        return <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">Medium Risk</Badge>;
      case 'high':
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20">High Risk</Badge>;
      default:
        return null;
    }
  };

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            Closing Prediction
          </CardTitle>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => predictClosing()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {closingPrediction ? (
          <>
            {/* Predicted Date */}
            <div className="text-center p-4 rounded-lg bg-primary/5 border border-primary/10">
              <p className="text-xs text-muted-foreground mb-1">Predicted Close Date</p>
              <p className="text-2xl font-semibold text-primary">
                {new Date(closingPrediction.predictedCloseDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                ± {closingPrediction.confidenceIntervalDays} days
              </p>
              <div className="mt-2">
                {getRiskBadge(closingPrediction.overallRisk)}
              </div>
            </div>

            {/* Critical Path */}
            {closingPrediction.criticalPath.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                  <Target className="h-3 w-3" />
                  Critical Path ({closingPrediction.criticalPath.length} conditions)
                </p>
                <div className="space-y-1">
                  {closingPrediction.criticalPath.slice(0, 4).map((node: any, index: number) => (
                    <div key={node.id} className="flex items-center gap-2 text-xs">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-medium ${
                        node.status === 'satisfied' 
                          ? 'bg-emerald-500/20 text-emerald-600' 
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        {index + 1}
                      </div>
                      <span className={node.status === 'satisfied' ? 'line-through text-muted-foreground' : ''}>
                        {node.name}
                      </span>
                      {node.status !== 'satisfied' && (
                        <span className="text-muted-foreground ml-auto">~{node.estimatedDays}d</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bottlenecks */}
            {closingPrediction.bottlenecks.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Bottlenecks
                </p>
                <div className="space-y-2">
                  {closingPrediction.bottlenecks.map((bottleneck: any, index: number) => (
                    <div key={index} className="p-2 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs">
                      <p className="font-medium">{bottleneck.condition}</p>
                      <p className="text-muted-foreground">{bottleneck.reason}</p>
                      <p className="text-amber-600 mt-1">+{bottleneck.delayDays} day delay risk</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Risk Factors */}
            {closingPrediction.riskFactors.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  Risk Factors
                </p>
                <div className="space-y-2">
                  {closingPrediction.riskFactors.map((risk: any, index: number) => (
                    <div key={index} className="flex items-center justify-between text-xs">
                      <span>{risk.factor}</span>
                      <div className="flex items-center gap-2">
                        <Progress value={risk.probability * 100} className="w-16 h-1.5" />
                        <span className="text-muted-foreground w-8">{Math.round(risk.probability * 100)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8 text-sm text-muted-foreground">
            {isLoading ? 'Analyzing closing timeline...' : 'No prediction available'}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
