import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, Play, Pause, Trash2, Clock, CheckCircle2, XCircle } from "lucide-react";
import { Agent } from "@/hooks/useNewtonAgents";
import { cn } from "@/lib/utils";

interface AgentCardProps {
  agent: Agent;
  onToggleStatus: (agentId: string, currentStatus: string) => void;
  onDelete: (agentId: string) => void;
  onClick: (agent: Agent) => void;
}

export function AgentCard({ agent, onToggleStatus, onDelete, onClick }: AgentCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const getStatusColor = () => {
    switch (agent.status) {
      case "active":
        return "bg-newton-success shadow-[0_0_20px_rgba(16,185,129,0.3)]";
      case "paused":
        return "bg-muted";
      case "draft":
        return "bg-newton-accent/20";
      default:
        return "bg-muted";
    }
  };

  const getSuccessRate = () => {
    if (agent.run_count === 0) return 0;
    return Math.round((agent.success_count / agent.run_count) * 100);
  };

  const getTriggerLabel = () => {
    switch (agent.trigger_type) {
      case "scheduled":
        return "⏰ Scheduled";
      case "event":
        return "⚡ Event-based";
      case "manual":
        return "👆 Manual";
      case "conversation":
        return "💬 Conversation";
      default:
        return agent.trigger_type;
    }
  };

  return (
    <Card
      className={cn(
        "relative p-6 cursor-pointer transition-all duration-300 backdrop-blur-sm border-border/20",
        "hover:scale-105 hover:shadow-2xl hover:border-newton-primary/50",
        "bg-background/50"
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onClick(agent)}
    >
      {/* Breathing status indicator */}
      <div
        className={cn(
          "absolute top-3 right-3 w-3 h-3 rounded-full animate-breathing transition-all duration-300",
          getStatusColor()
        )}
      />

      {/* Agent Header */}
      <div className="space-y-2 mb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold truncate text-foreground">
              {agent.name}
            </h3>
            {agent.description && (
              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                {agent.description}
              </p>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "opacity-0 transition-opacity",
                  isHovered && "opacity-100"
                )}
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => {
                e.stopPropagation();
                onToggleStatus(agent.id, agent.status);
              }}>
                {agent.status === "active" ? (
                  <>
                    <Pause className="w-4 h-4 mr-2" />
                    Pause Agent
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Activate Agent
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(agent.id);
                }}
                className="text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Agent
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <Badge variant="outline" className="text-xs">
          {getTriggerLabel()}
        </Badge>
      </div>

      {/* Agent Stats */}
      <div className="space-y-3">
        {/* Activity Graph Mini */}
        <div className="flex items-center gap-1 h-8">
          {Array.from({ length: 12 }).map((_, i) => {
            const height = Math.random() * 100;
            return (
              <div
                key={i}
                className="flex-1 bg-newton-primary/20 rounded-sm transition-all duration-300 hover:bg-newton-primary/40"
                style={{ height: `${height}%` }}
              />
            );
          })}
        </div>

        {/* Stats Row */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>
                {agent.last_run_at
                  ? new Date(agent.last_run_at).toLocaleDateString()
                  : "Never run"}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-newton-success" />
              <span>{agent.run_count} runs</span>
            </div>
          </div>

          {agent.run_count > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-newton-success font-medium">
                {getSuccessRate()}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Status Badge */}
      <div className="absolute bottom-3 right-3">
        <Badge
          variant={agent.status === "active" ? "default" : "secondary"}
          className="text-xs"
        >
          {agent.status}
        </Badge>
      </div>
    </Card>
  );
}
