import { useState } from "react";
import { Plus, Play, Clock, Zap, MessageSquare, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { PalantirFlowNode, FlowNodeData } from "./PalantirFlowNode";
import { PalantirAction } from "@/data/palantirActions";
import { cn } from "@/lib/utils";

interface VisualFlowBuilderProps {
  triggerType: string;
  triggerConfig: Record<string, any>;
  flowNodes: FlowNodeData[];
  onNodesChange: (nodes: FlowNodeData[]) => void;
  onSelectNode: (node: FlowNodeData | null) => void;
  selectedNodeId: string | null;
  onAddPalantirAction: () => void;
}

const triggerIcons: Record<string, React.ElementType> = {
  manual: Play,
  scheduled: Clock,
  event: Zap,
  conversation: MessageSquare
};

const triggerLabels: Record<string, string> = {
  manual: 'Manual Trigger',
  scheduled: 'Scheduled',
  event: 'Event Trigger',
  conversation: 'Chat Command'
};

export function VisualFlowBuilder({
  triggerType,
  triggerConfig,
  flowNodes,
  onNodesChange,
  onSelectNode,
  selectedNodeId,
  onAddPalantirAction
}: VisualFlowBuilderProps) {
  const TriggerIcon = triggerIcons[triggerType] || Play;
  const triggerLabel = triggerConfig.description || triggerConfig.event || triggerLabels[triggerType];

  const handleRemoveNode = (nodeId: string) => {
    onNodesChange(flowNodes.filter(n => n.id !== nodeId));
    if (selectedNodeId === nodeId) {
      onSelectNode(null);
    }
  };

  const handleConfigureNode = (node: FlowNodeData) => {
    onSelectNode(node);
  };

  return (
    <div className="h-full flex flex-col bg-slate-950">
      {/* Canvas header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-violet-400" />
          <span className="text-sm font-medium text-white">Agent Flow</span>
          <Badge variant="outline" className="text-xs border-slate-700 text-slate-400">
            {flowNodes.length} step{flowNodes.length !== 1 ? 's' : ''}
          </Badge>
        </div>
      </div>

      {/* Flow canvas */}
      <ScrollArea className="flex-1">
        <div className="p-8 min-h-full">
          <div className="max-w-md mx-auto space-y-2">
            {/* Trigger node (always present) */}
            <div className="relative">
              <div className={cn(
                "p-4 rounded-xl border bg-gradient-to-br backdrop-blur-sm",
                "from-emerald-500/20 to-emerald-600/10 border-emerald-500/40"
              )}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-emerald-500/40 flex items-center justify-center">
                    <TriggerIcon className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-white text-sm">Trigger</p>
                      <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                        Start
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{triggerLabel}</p>
                  </div>
                </div>
              </div>
              
              {/* Connector to next node */}
              <div className="flex flex-col items-center mt-1">
                <div className="w-0.5 h-3 bg-gradient-to-b from-slate-700 to-slate-600" />
                <div className="w-4 h-4 rounded-full border-2 border-slate-600 bg-slate-900 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                </div>
              </div>
            </div>

            {/* Flow nodes */}
            {flowNodes.map((node, index) => (
              <PalantirFlowNode
                key={node.id}
                node={node}
                index={index}
                isSelected={selectedNodeId === node.id}
                onSelect={() => onSelectNode(node)}
                onRemove={() => handleRemoveNode(node.id)}
                onConfigure={() => handleConfigureNode(node)}
                isFirst={false}
                isLast={index === flowNodes.length - 1}
              />
            ))}

            {/* Add action button */}
            <div className="pt-2">
              <Button
                variant="outline"
                onClick={onAddPalantirAction}
                className={cn(
                  "w-full h-14 rounded-xl border-2 border-dashed transition-all",
                  "border-slate-700 hover:border-violet-500/50 hover:bg-violet-500/5",
                  "text-slate-400 hover:text-violet-400"
                )}
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Palantir Action
              </Button>
            </div>

            {/* Empty state */}
            {flowNodes.length === 0 && (
              <div className="text-center py-8">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-800/50 border border-slate-700 flex items-center justify-center mb-4">
                  <Sparkles className="w-8 h-8 text-slate-600" />
                </div>
                <p className="text-sm text-slate-400">
                  Add Palantir-powered actions to your agent flow
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Click "Add Palantir Action" or drag from the library
                </p>
              </div>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
