import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Clock, CheckCircle2, XCircle, Activity } from "lucide-react";
import { AgentRun } from "@/hooks/useNewtonAgents";
import { formatDistanceToNow } from "date-fns";

interface RunHistoryPanelProps {
  runs: AgentRun[];
  loading: boolean;
}

export function RunHistoryPanel({ runs, loading }: RunHistoryPanelProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "running":
        return <Activity className="w-4 h-4 text-newton-primary animate-pulse" />;
      case "success":
        return <CheckCircle2 className="w-4 h-4 text-newton-success" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "running":
        return "border-newton-primary text-newton-primary bg-newton-primary/20";
      case "success":
        return "border-newton-success text-newton-success bg-newton-success/20";
      case "failed":
        return "border-destructive text-destructive bg-destructive/20";
      default:
        return "";
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border/20">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Clock className="w-4 h-4 text-newton-primary" />
          Run History
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          Past executions and their results
        </p>
      </div>

      <ScrollArea className="flex-1 p-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-4">
                <div className="h-16 bg-muted/20 animate-pulse rounded" />
              </Card>
            ))}
          </div>
        ) : runs.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-3 max-w-sm">
              <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-newton-primary to-newton-accent flex items-center justify-center opacity-20">
                <Clock className="w-8 h-8 text-white" />
              </div>
              <div>
                <h4 className="font-medium text-sm mb-1">No Run History</h4>
                <p className="text-xs text-muted-foreground">
                  Execute your agent to see run history here
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {runs.map((run) => (
              <Card key={run.id} className="p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(run.status)}
                    <Badge variant="outline" className={getStatusColor(run.status)}>
                      {run.status}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(run.started_at), { addSuffix: true })}
                  </span>
                </div>

                <div className="space-y-2">
                  {run.execution_time_ms && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Execution Time</span>
                      <span className="font-medium">{run.execution_time_ms}ms</span>
                    </div>
                  )}

                  {run.error_message && (
                    <div className="p-2 bg-destructive/10 border border-destructive/20 rounded text-xs text-destructive">
                      {run.error_message}
                    </div>
                  )}

                  {run.result_data?.testMode && (
                    <div className="p-2 bg-newton-primary/10 border border-newton-primary/20 rounded text-xs text-newton-primary font-medium">
                      Test Mode Run
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
