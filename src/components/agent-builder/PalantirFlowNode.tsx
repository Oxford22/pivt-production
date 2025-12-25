import { 
  Brain, Shield, TrendingUp, FileText, Zap, FlaskConical,
  ShieldAlert, Radar, Network, AlertTriangle, UserCheck, Send,
  Clock, Eye, FileDiff, FileSearch, AlertCircle, Radio, Wand2,
  FileBarChart, Play, GitBranch, X, GripVertical, ChevronDown, Settings
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PalantirAction } from "@/data/palantirActions";

interface FlowNodeProps {
  node: FlowNodeData;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onConfigure: () => void;
  isFirst?: boolean;
  isLast?: boolean;
}

export interface FlowNodeData {
  id: string;
  type: 'trigger' | 'action' | 'condition' | 'palantir';
  label: string;
  icon: string;
  config: Record<string, any>;
  palantirAction?: PalantirAction;
}

const iconMap: Record<string, React.ElementType> = {
  Brain, Shield, TrendingUp, FileText, Zap, FlaskConical,
  ShieldAlert, Radar, Network, AlertTriangle, UserCheck, Send,
  Clock, Eye, FileDiff, FileSearch, AlertCircle, Radio, Wand2,
  FileBarChart, Play, GitBranch, MessageSquare: Zap
};

const nodeTypeStyles: Record<string, { bg: string; border: string; icon: string }> = {
  trigger: {
    bg: 'from-emerald-500/20 to-emerald-600/10',
    border: 'border-emerald-500/40',
    icon: 'text-emerald-400'
  },
  action: {
    bg: 'from-blue-500/20 to-blue-600/10',
    border: 'border-blue-500/40',
    icon: 'text-blue-400'
  },
  condition: {
    bg: 'from-amber-500/20 to-amber-600/10',
    border: 'border-amber-500/40',
    icon: 'text-amber-400'
  },
  palantir: {
    bg: 'from-violet-500/20 to-violet-600/10',
    border: 'border-violet-500/40',
    icon: 'text-violet-400'
  }
};

const palantirCategoryStyles: Record<string, { bg: string; border: string; icon: string }> = {
  intelligence: {
    bg: 'from-emerald-500/20 to-emerald-600/10',
    border: 'border-emerald-500/40',
    icon: 'text-emerald-400'
  },
  compliance: {
    bg: 'from-cyan-500/20 to-cyan-600/10',
    border: 'border-cyan-500/40',
    icon: 'text-cyan-400'
  },
  prediction: {
    bg: 'from-violet-500/20 to-violet-600/10',
    border: 'border-violet-500/40',
    icon: 'text-violet-400'
  },
  document: {
    bg: 'from-amber-500/20 to-amber-600/10',
    border: 'border-amber-500/40',
    icon: 'text-amber-400'
  },
  automation: {
    bg: 'from-rose-500/20 to-rose-600/10',
    border: 'border-rose-500/40',
    icon: 'text-rose-400'
  },
  simulation: {
    bg: 'from-blue-500/20 to-blue-600/10',
    border: 'border-blue-500/40',
    icon: 'text-blue-400'
  }
};

export function PalantirFlowNode({ 
  node, 
  index, 
  isSelected, 
  onSelect, 
  onRemove,
  onConfigure,
  isFirst,
  isLast 
}: FlowNodeProps) {
  const NodeIcon = iconMap[node.icon] || Zap;
  
  // Determine styling based on node type
  const isPalantir = node.type === 'palantir' && node.palantirAction;
  const styles = isPalantir && node.palantirAction
    ? palantirCategoryStyles[node.palantirAction.category] || nodeTypeStyles.palantir
    : nodeTypeStyles[node.type] || nodeTypeStyles.action;

  return (
    <div className="relative">
      {/* Connection line from previous node */}
      {!isFirst && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-0.5 h-4 bg-gradient-to-b from-slate-600 to-slate-700" />
      )}

      {/* Node card */}
      <div
        onClick={onSelect}
        className={cn(
          "relative group cursor-pointer transition-all duration-200",
          "rounded-xl border bg-gradient-to-br backdrop-blur-sm",
          styles.bg, styles.border,
          isSelected && "ring-2 ring-white/20 shadow-lg shadow-white/5",
          !isSelected && "hover:shadow-md hover:shadow-black/20"
        )}
      >
        {/* Drag handle */}
        <div className="absolute -left-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
          <GripVertical className="w-4 h-4 text-slate-500" />
        </div>

        {/* Main content */}
        <div className="p-4">
          <div className="flex items-start gap-3">
            {/* Step number + icon */}
            <div className="relative">
              <div className={cn(
                "w-10 h-10 rounded-xl bg-slate-800/80 border flex items-center justify-center",
                styles.border
              )}>
                <NodeIcon className={cn("w-5 h-5", styles.icon)} />
              </div>
              <div className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center">
                <span className="text-[10px] font-medium text-slate-400">{index + 1}</span>
              </div>
            </div>

            {/* Label + description */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-white text-sm truncate">{node.label}</p>
                {isPalantir && (
                  <Badge className="bg-violet-500/20 text-violet-400 border-violet-500/30 text-[10px]">
                    Palantir
                  </Badge>
                )}
              </div>
              {node.palantirAction && (
                <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                  {node.palantirAction.description}
                </p>
              )}
              {node.config?.description && !node.palantirAction && (
                <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                  {node.config.description}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className={cn(
              "flex items-center gap-1 transition-opacity",
              isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            )}>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-lg hover:bg-slate-700/50"
                onClick={(e) => { e.stopPropagation(); onConfigure(); }}
              >
                <Settings className="w-3.5 h-3.5 text-slate-400" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-lg hover:bg-red-500/20 hover:text-red-400"
                onClick={(e) => { e.stopPropagation(); onRemove(); }}
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Outputs preview for Palantir actions */}
          {isPalantir && node.palantirAction && isSelected && (
            <div className="mt-3 pt-3 border-t border-slate-700/50">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">Outputs</p>
              <div className="flex flex-wrap gap-1">
                {node.palantirAction.outputs.slice(0, 3).map((output) => (
                  <Badge 
                    key={output} 
                    variant="outline" 
                    className="text-[10px] border-slate-700 text-slate-400 font-mono"
                  >
                    {output}
                  </Badge>
                ))}
                {node.palantirAction.outputs.length > 3 && (
                  <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-500">
                    +{node.palantirAction.outputs.length - 3}
                  </Badge>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Connection line to next node */}
      {!isLast && (
        <div className="flex flex-col items-center mt-1">
          <div className="w-0.5 h-3 bg-gradient-to-b from-slate-700 to-slate-600" />
          <ChevronDown className="w-4 h-4 text-slate-600 -mt-1" />
        </div>
      )}
    </div>
  );
}
