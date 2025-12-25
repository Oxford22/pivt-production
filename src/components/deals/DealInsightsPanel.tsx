import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Lightbulb,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDealInsights, DealInsight } from "@/hooks/useDealInsights";

interface DealInsightsPanelProps {
  dealId: string;
  onViewDiscrepancies?: () => void;
}

const InsightIcon = ({ type, category }: { type: string; category: string }) => {
  if (category === 'risk') {
    return <AlertTriangle className="h-5 w-5 text-destructive" />;
  }
  if (category === 'opportunity') {
    return <TrendingUp className="h-5 w-5 text-green-600" />;
  }
  if (type === 'missing_data') {
    return <Lightbulb className="h-5 w-5 text-amber-500" />;
  }
  return <Lightbulb className="h-5 w-5 text-blue-500" />;
};

const SeverityBadge = ({ severity }: { severity?: string }) => {
  if (!severity) return null;
  
  const variants: Record<string, string> = {
    critical: 'bg-red-100 text-red-800 border-red-200',
    high: 'bg-orange-100 text-orange-800 border-orange-200',
    medium: 'bg-amber-100 text-amber-800 border-amber-200',
    low: 'bg-blue-100 text-blue-800 border-blue-200',
  };

  return (
    <Badge variant="outline" className={cn("text-xs capitalize", variants[severity])}>
      {severity}
    </Badge>
  );
};

export function DealInsightsPanel({ dealId, onViewDiscrepancies }: DealInsightsPanelProps) {
  const { 
    activeInsights, 
    riskInsights, 
    isLoading, 
    regenerate, 
    isRegenerating,
    acknowledgeInsight 
  } = useDealInsights(dealId);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="flex gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  const otherInsights = activeInsights.filter(i => i.category !== 'risk');

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="flex items-center gap-2">
          <CardTitle className="text-lg font-semibold">Deal Insights</CardTitle>
          {riskInsights.length > 0 && (
            <Badge variant="destructive" className="text-xs">
              {riskInsights.length} risk{riskInsights.length !== 1 ? 's' : ''}
            </Badge>
          )}
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => regenerate()}
          disabled={isRegenerating}
        >
          <RefreshCw className={cn("h-4 w-4 mr-1", isRegenerating && "animate-spin")} />
          Refresh
        </Button>
      </CardHeader>

      <CardContent>
        {activeInsights.length === 0 ? (
          <div className="text-center py-8">
            <Sparkles className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
            <p className="text-muted-foreground">No active insights or risks detected</p>
            <Button 
              variant="outline" 
              size="sm" 
              className="mt-4"
              onClick={() => regenerate()}
              disabled={isRegenerating}
            >
              Generate Insights
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Risk insights first */}
            {riskInsights.map((insight) => (
              <div
                key={insight.id}
                className={cn(
                  "rounded-lg border p-4",
                  insight.severity === 'critical' ? "bg-red-50 border-red-200" :
                  insight.severity === 'high' ? "bg-orange-50 border-orange-200" :
                  "bg-amber-50 border-amber-200"
                )}
              >
                <div className="flex gap-3">
                  <InsightIcon type={insight.insight_type} category={insight.category} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-medium text-sm">{insight.title}</h4>
                      <SeverityBadge severity={insight.severity} />
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {insight.description}
                    </p>
                    {insight.recommended_action && (
                      <p className="text-sm mt-2 text-foreground/80">
                        💡 {insight.recommended_action}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => acknowledgeInsight(insight.id)}
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        Acknowledge
                      </Button>
                      {insight.related_discrepancy_ids && insight.related_discrepancy_ids.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={onViewDiscrepancies}
                        >
                          View Discrepancies
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Other insights */}
            {otherInsights.map((insight) => (
              <div
                key={insight.id}
                className={cn(
                  "rounded-lg border p-4",
                  insight.category === 'opportunity' ? "bg-green-50 border-green-200" :
                  "bg-muted/50"
                )}
              >
                <div className="flex gap-3">
                  <InsightIcon type={insight.insight_type} category={insight.category} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-medium text-sm">{insight.title}</h4>
                      <Badge variant="outline" className="text-xs capitalize">
                        {insight.category}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {insight.description}
                    </p>
                    {insight.recommended_action && (
                      <p className="text-sm mt-2 text-foreground/80">
                        💡 {insight.recommended_action}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
