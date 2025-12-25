import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { usePalantirDeepIntegration } from '@/hooks/usePalantirDeepIntegration';
import { Bot, Play, CheckCircle2, Clock, AlertTriangle, Loader2 } from 'lucide-react';

interface AutonomousWorkflowPanelProps {
  dealId: string;
}

export function AutonomousWorkflowPanel({ dealId }: AutonomousWorkflowPanelProps) {
  const {
    isLoading,
    workflowRuns,
    availableWorkflows,
    getWorkflowStatus,
    runWorkflow,
    approveWorkflow
  } = usePalantirDeepIntegration(dealId);

  useEffect(() => {
    getWorkflowStatus();
  }, [getWorkflowStatus]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20"><CheckCircle2 className="h-3 w-3 mr-1" />Completed</Badge>;
      case 'running':
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20"><Loader2 className="h-3 w-3 mr-1 animate-spin" />Running</Badge>;
      case 'awaiting_approval':
        return <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20"><Clock className="h-3 w-3 mr-1" />Awaiting Approval</Badge>;
      case 'failed':
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20"><AlertTriangle className="h-3 w-3 mr-1" />Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Bot className="h-4 w-4 text-primary" />
          Autonomous Workflows
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Available Workflows */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium">Available Agents</p>
          <div className="grid gap-2">
            {availableWorkflows.map((workflow) => (
              <div
                key={workflow.id}
                className="flex items-center justify-between p-2 rounded-lg border border-border/50 bg-background/50"
              >
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{workflow.name}</span>
                  {workflow.requires_approval && (
                    <Badge variant="outline" className="text-xs">Requires Approval</Badge>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => runWorkflow(workflow.id)}
                  disabled={isLoading || workflow.can_trigger === false}
                >
                  <Play className="h-3 w-3 mr-1" />
                  Run
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Runs */}
        {workflowRuns.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground font-medium">Recent Runs</p>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {workflowRuns.slice(0, 5).map((run) => (
                <div
                  key={run.id}
                  className="p-2 rounded-lg border border-border/50 bg-background/50 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{run.workflow_type}</span>
                    {getStatusBadge(run.status)}
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Triggered: {run.trigger_type}</span>
                    <span>{new Date(run.created_at).toLocaleString()}</span>
                  </div>
                  {run.status === 'awaiting_approval' && (
                    <Button
                      size="sm"
                      className="w-full mt-2"
                      onClick={() => approveWorkflow(run.id)}
                      disabled={isLoading}
                    >
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Approve & Execute
                    </Button>
                  )}
                  {run.actions_taken && run.actions_taken.length > 0 && (
                    <div className="text-xs text-muted-foreground">
                      Actions: {run.actions_taken.map(a => a.action).join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {workflowRuns.length === 0 && availableWorkflows.length === 0 && (
          <div className="text-center py-4 text-sm text-muted-foreground">
            {isLoading ? 'Loading workflows...' : 'No workflows available'}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
