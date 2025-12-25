import { Agent } from "@/hooks/useNewtonAgents";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Play, 
  Pause, 
  Trash2, 
  MoreVertical,
  Zap,
  Clock,
  MessageSquare,
  TrendingUp,
  Activity,
  ChevronRight
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface AgentCardGlassProps {
  agent: Agent;
  onToggleStatus: () => void;
  onDelete: () => void;
  onClick: () => void;
}

export function AgentCardGlass({
  agent,
  onToggleStatus,
  onDelete,
  onClick,
}: AgentCardGlassProps) {
  const isActive = agent.status === "active";
  const successRate = agent.run_count > 0 
    ? Math.round((agent.success_count / agent.run_count) * 100) 
    : 0;

  const triggerIcons = {
    manual: Play,
    scheduled: Clock,
    event: Zap,
    conversation: MessageSquare,
  };

  const TriggerIcon = triggerIcons[agent.trigger_type as keyof typeof triggerIcons] || Zap;

  return (
    <div
      onClick={onClick}
      className={cn(
        "group relative rounded-2xl cursor-pointer transition-all duration-300",
        "bg-slate-900/80 backdrop-blur-sm border shadow-lg",
        "hover:shadow-xl hover:shadow-emerald-500/10 hover:scale-[1.01]",
        isActive 
          ? "border-emerald-500/40 shadow-emerald-500/10" 
          : "border-slate-700 hover:border-slate-600"
      )}
    >
      {/* Active glow effect */}
      {isActive && (
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-transparent to-transparent pointer-events-none" />
      )}

      <div className="relative p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className={cn(
              "p-2.5 rounded-xl transition-all",
              isActive 
                ? "bg-emerald-500/20 border border-emerald-500/40" 
                : "bg-slate-800 border border-slate-700"
            )}>
              <TriggerIcon className={cn(
                "w-4 h-4",
                isActive ? "text-emerald-400" : "text-slate-400"
              )} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-white truncate">{agent.name}</h3>
                {isActive && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50 animate-pulse" />
                )}
              </div>
              {agent.description && (
                <p className="text-sm text-slate-400 line-clamp-1 mt-0.5">
                  {agent.description}
                </p>
              )}
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-lg opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-xl bg-slate-900 border-slate-700">
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleStatus();
                }}
                className="rounded-lg text-slate-200 hover:bg-slate-800 focus:bg-slate-800"
              >
                {isActive ? (
                  <>
                    <Pause className="w-4 h-4 mr-2" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Activate
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                className="text-red-400 hover:text-red-300 rounded-lg hover:bg-red-500/10 focus:bg-red-500/10"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
            <div className="flex items-center gap-1.5 mb-1">
              <Activity className="w-3 h-3 text-cyan-400" />
              <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider font-mono">Runs</p>
            </div>
            <p className="text-xl font-semibold text-white">{agent.run_count}</p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
            <div className="flex items-center gap-1.5 mb-1">
              <TrendingUp className={cn("w-3 h-3", successRate >= 90 ? "text-emerald-400" : "text-slate-500")} />
              <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider font-mono">Success</p>
            </div>
            <p className={cn(
              "text-xl font-semibold",
              successRate >= 90 ? "text-emerald-400" : successRate >= 70 ? "text-amber-400" : "text-white"
            )}>
              {successRate}%
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
            <div className="flex items-center gap-1.5 mb-1">
              <Clock className="w-3 h-3 text-slate-500" />
              <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider font-mono">Last</p>
            </div>
            <p className="text-xs font-medium text-white truncate">
              {agent.last_run_at 
                ? new Date(agent.last_run_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                : "—"
              }
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-700/50">
          <div className="flex items-center gap-2">
            <Badge 
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider border font-mono",
                isActive 
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" 
                  : "bg-slate-800 text-slate-400 border-slate-700"
              )}
            >
              {agent.status}
            </Badge>
            <Badge 
              className="rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider bg-slate-800 text-slate-400 border-slate-700 font-mono"
            >
              {agent.trigger_type}
            </Badge>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
        </div>
      </div>
    </div>
  );
}
