import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Play, StopCircle, CheckCircle2, XCircle, Clock, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ExecutionStep {
  stepId: string;
  stepLabel: string;
  stepType: string;
  status: "running" | "success" | "failed";
  startedAt: string;
  completedAt?: string;
  executionTime?: number;
  result?: any;
  error?: string;
}

interface ExecutionPanelProps {
  agentId: string;
  agentName: string;
}

export function ExecutionPanel({ agentId, agentName }: ExecutionPanelProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [executionLog, setExecutionLog] = useState<ExecutionStep[]>([]);
  const [totalTime, setTotalTime] = useState<number | null>(null);
  const [testMode, setTestMode] = useState(true);

  const runAgent = async (test: boolean) => {
    setIsRunning(true);
    setExecutionLog([]);
    setTotalTime(null);
    setTestMode(test);

    try {
      const { data, error } = await supabase.functions.invoke("agent-executor", {
        body: { agentId, testMode: test },
      });

      if (error) throw error;

      setExecutionLog(data.executionLog || []);
      setTotalTime(data.executionTime);

      if (data.success) {
        toast.success(test ? "Test run completed successfully" : "Agent executed successfully");
      } else {
        toast.error("Agent execution failed");
      }
    } catch (error: any) {
      console.error("Execution error:", error);
      toast.error("Failed to execute agent: " + error.message);
    } finally {
      setIsRunning(false);
    }
  };

  const getStepIcon = (status: string) => {
    switch (status) {
      case "running":
        return <Zap className="w-4 h-4 text-newton-primary animate-pulse" />;
      case "success":
        return <CheckCircle2 className="w-4 h-4 text-newton-success" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return null;
    }
  };

  const getStepColor = (status: string) => {
    switch (status) {
      case "running":
        return "border-newton-primary/50 bg-newton-primary/10";
      case "success":
        return "border-newton-success/50 bg-newton-success/10";
      case "failed":
        return "border-destructive/50 bg-destructive/10";
      default:
        return "border-border";
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border/20 space-y-4">
        <div>
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Play className="w-4 h-4 text-newton-primary" />
            Test & Execute
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            Run your agent in test mode or execute it live
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            onClick={() => runAgent(true)}
            disabled={isRunning}
            variant="outline"
            className="flex-1 border-newton-primary/50 hover:bg-newton-primary/10"
          >
            <Play className="w-4 h-4 mr-2" />
            Test Run
          </Button>
          <Button
            onClick={() => runAgent(false)}
            disabled={isRunning}
            className="flex-1 bg-gradient-to-r from-newton-primary to-newton-accent"
          >
            <Zap className="w-4 h-4 mr-2" />
            Execute Live
          </Button>
        </div>

        {testMode && executionLog.length > 0 && (
          <div className="p-3 rounded-lg bg-newton-primary/10 border border-newton-primary/30">
            <p className="text-xs text-newton-primary font-medium flex items-center gap-2">
              <Zap className="w-3 h-3" />
              Test Mode - No actual changes will be made
            </p>
          </div>
        )}
      </div>

      <ScrollArea className="flex-1 p-4">
        {executionLog.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-3 max-w-sm">
              <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-newton-primary to-newton-accent flex items-center justify-center opacity-20">
                <Play className="w-8 h-8 text-white" />
              </div>
              <div>
                <h4 className="font-medium text-sm mb-1">Ready to Test</h4>
                <p className="text-xs text-muted-foreground">
                  Run your agent to see step-by-step execution
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {executionLog.map((step, index) => (
              <Card
                key={`${step.stepId}-${index}`}
                className={`p-3 transition-all ${getStepColor(step.status)}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    {getStepIcon(step.status)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs capitalize">
                        {step.stepType}
                      </Badge>
                      <span className="text-xs font-medium truncate">
                        {step.stepLabel}
                      </span>
                    </div>

                    {step.executionTime !== undefined && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                        <Clock className="w-3 h-3" />
                        {step.executionTime}ms
                      </div>
                    )}

                    {step.result && (
                      <div className="text-xs text-muted-foreground bg-background/50 rounded p-2 mb-1">
                        {JSON.stringify(step.result, null, 2)}
                      </div>
                    )}

                    {step.error && (
                      <div className="text-xs text-destructive bg-destructive/10 rounded p-2">
                        {step.error}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}

            {totalTime !== null && (
              <Card className="p-4 bg-gradient-to-br from-newton-primary/10 to-newton-accent/10 border-newton-primary/30">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total Execution Time</span>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-newton-primary" />
                    <span className="text-lg font-bold text-newton-primary">
                      {totalTime}ms
                    </span>
                  </div>
                </div>
              </Card>
            )}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
