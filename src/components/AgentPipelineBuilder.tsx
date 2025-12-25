import { useCallback, useState } from "react";
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  BackgroundVariant,
  Panel,
} from "reactflow";
import "reactflow/dist/style.css";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Zap, 
  Clock, 
  MessageSquare, 
  Check, 
  GitBranch,
  Play,
  Plus,
  Database,
  Bell,
  Mail,
  Webhook
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AgentPipelineBuilderProps {
  onSave: (nodes: Node[], edges: Edge[]) => void;
}

// Custom Node Components
const TriggerNode = ({ data }: any) => (
  <div className="glass-card p-4 rounded-2xl border-2 border-newton-accent shadow-lg min-w-[200px]">
    <div className="flex items-center gap-3 mb-2">
      <div className="p-2 rounded-xl bg-newton-accent/20">
        {data.icon === "zap" && <Zap className="w-5 h-5 text-newton-accent" />}
        {data.icon === "clock" && <Clock className="w-5 h-5 text-newton-accent" />}
        {data.icon === "message" && <MessageSquare className="w-5 h-5 text-newton-accent" />}
      </div>
      <div className="flex-1">
        <p className="text-xs font-semibold text-muted-foreground">TRIGGER</p>
        <p className="font-semibold">{data.label}</p>
      </div>
    </div>
    {data.config && (
      <div className="text-xs text-muted-foreground mt-2">
        {data.config}
      </div>
    )}
  </div>
);

const ConditionNode = ({ data }: any) => (
  <div className="glass-card p-4 rounded-2xl border-2 border-warning shadow-lg min-w-[200px]">
    <div className="flex items-center gap-3 mb-2">
      <div className="p-2 rounded-xl bg-warning/20">
        <GitBranch className="w-5 h-5 text-warning" />
      </div>
      <div className="flex-1">
        <p className="text-xs font-semibold text-muted-foreground">CONDITION</p>
        <p className="font-semibold">{data.label}</p>
      </div>
    </div>
    {data.conditions && (
      <div className="space-y-1 mt-2">
        {data.conditions.map((condition: string, i: number) => (
          <Badge key={i} variant="outline" className="text-xs">
            {condition}
          </Badge>
        ))}
      </div>
    )}
  </div>
);

const ActionNode = ({ data }: any) => (
  <div className="glass-card p-4 rounded-2xl border-2 border-newton-success shadow-lg min-w-[200px]">
    <div className="flex items-center gap-3 mb-2">
      <div className="p-2 rounded-xl bg-newton-success/20">
        {data.icon === "check" && <Check className="w-5 h-5 text-newton-success" />}
        {data.icon === "bell" && <Bell className="w-5 h-5 text-newton-success" />}
        {data.icon === "mail" && <Mail className="w-5 h-5 text-newton-success" />}
        {data.icon === "database" && <Database className="w-5 h-5 text-newton-success" />}
        {data.icon === "webhook" && <Webhook className="w-5 h-5 text-newton-success" />}
      </div>
      <div className="flex-1">
        <p className="text-xs font-semibold text-muted-foreground">ACTION</p>
        <p className="font-semibold">{data.label}</p>
      </div>
    </div>
    {data.description && (
      <div className="text-xs text-muted-foreground mt-2">
        {data.description}
      </div>
    )}
  </div>
);

const nodeTypes = {
  trigger: TriggerNode,
  condition: ConditionNode,
  action: ActionNode,
};

export function AgentPipelineBuilder({ onSave }: AgentPipelineBuilderProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNodeType, setSelectedNodeType] = useState<string | null>(null);

  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const addNode = (type: string, data: any) => {
    const newNode: Node = {
      id: `${type}-${Date.now()}`,
      type,
      position: {
        x: Math.random() * 400 + 100,
        y: nodes.length * 150 + 100,
      },
      data,
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeType(null);
  };

  const triggerLibrary = [
    { 
      type: "trigger", 
      label: "Event Trigger", 
      icon: "zap", 
      config: "When something happens" 
    },
    { 
      type: "trigger", 
      label: "Scheduled", 
      icon: "clock", 
      config: "Run at specific times" 
    },
    { 
      type: "trigger", 
      label: "Conversation", 
      icon: "message", 
      config: "From Newton chat" 
    },
  ];

  const conditionLibrary = [
    { 
      type: "condition", 
      label: "Compare Values", 
      conditions: ["Amount > $50k", "Status = Active"] 
    },
    { 
      type: "condition", 
      label: "Field Exists", 
      conditions: ["Has email", "Has phone"] 
    },
    { 
      type: "condition", 
      label: "Time-based", 
      conditions: ["Business hours", "Weekday only"] 
    },
  ];

  const actionLibrary = [
    { 
      type: "action", 
      label: "Send Notification", 
      icon: "bell", 
      description: "Alert team via Slack/Email" 
    },
    { 
      type: "action", 
      label: "Update Database", 
      icon: "database", 
      description: "Modify records" 
    },
    { 
      type: "action", 
      label: "Send Email", 
      icon: "mail", 
      description: "Send email to recipients" 
    },
    { 
      type: "action", 
      label: "Call Webhook", 
      icon: "webhook", 
      description: "Trigger external API" 
    },
    { 
      type: "action", 
      label: "Create Task", 
      icon: "check", 
      description: "Add to task list" 
    },
  ];

  return (
    <div className="flex h-full gap-6">
      {/* Left Sidebar - Component Library */}
      <div className="w-64 space-y-4 overflow-y-auto">
        {/* Triggers */}
        <div className="glass-card p-4 rounded-2xl border border-glass-border">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4 text-newton-accent" />
            Triggers
          </h3>
          <div className="space-y-2">
            {triggerLibrary.map((trigger, i) => (
              <button
                key={i}
                onClick={() => addNode(trigger.type, trigger)}
                className={cn(
                  "w-full text-left p-3 rounded-xl border-2 transition-all hover:shadow-md",
                  "border-border hover:border-newton-accent/50 bg-background/50"
                )}
              >
                <div className="flex items-center gap-2">
                  {trigger.icon === "zap" && <Zap className="w-4 h-4 text-newton-accent" />}
                  {trigger.icon === "clock" && <Clock className="w-4 h-4 text-newton-accent" />}
                  {trigger.icon === "message" && <MessageSquare className="w-4 h-4 text-newton-accent" />}
                  <p className="text-sm font-medium">{trigger.label}</p>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{trigger.config}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Conditions */}
        <div className="glass-card p-4 rounded-2xl border border-glass-border">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-warning" />
            Conditions
          </h3>
          <div className="space-y-2">
            {conditionLibrary.map((condition, i) => (
              <button
                key={i}
                onClick={() => addNode(condition.type, condition)}
                className={cn(
                  "w-full text-left p-3 rounded-xl border-2 transition-all hover:shadow-md",
                  "border-border hover:border-warning/50 bg-background/50"
                )}
              >
                <p className="text-sm font-medium">{condition.label}</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {condition.conditions.map((c, j) => (
                    <Badge key={j} variant="outline" className="text-xs">
                      {c}
                    </Badge>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="glass-card p-4 rounded-2xl border border-glass-border">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Check className="w-4 h-4 text-newton-success" />
            Actions
          </h3>
          <div className="space-y-2">
            {actionLibrary.map((action, i) => (
              <button
                key={i}
                onClick={() => addNode(action.type, action)}
                className={cn(
                  "w-full text-left p-3 rounded-xl border-2 transition-all hover:shadow-md",
                  "border-border hover:border-newton-success/50 bg-background/50"
                )}
              >
                <div className="flex items-center gap-2">
                  {action.icon === "bell" && <Bell className="w-4 h-4 text-newton-success" />}
                  {action.icon === "database" && <Database className="w-4 h-4 text-newton-success" />}
                  {action.icon === "mail" && <Mail className="w-4 h-4 text-newton-success" />}
                  {action.icon === "webhook" && <Webhook className="w-4 h-4 text-newton-success" />}
                  {action.icon === "check" && <Check className="w-4 h-4 text-newton-success" />}
                  <p className="text-sm font-medium">{action.label}</p>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{action.description}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Canvas */}
      <div className="flex-1 glass-card rounded-3xl border-2 border-glass-border overflow-hidden relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          className="bg-gradient-to-br from-background to-newton-primary/5"
        >
          <Controls className="glass-card rounded-xl border border-glass-border" />
          <MiniMap 
            className="glass-card rounded-xl border border-glass-border" 
            nodeColor={(node) => {
              if (node.type === "trigger") return "hsl(var(--newton-accent))";
              if (node.type === "condition") return "hsl(var(--warning))";
              if (node.type === "action") return "hsl(var(--newton-success))";
              return "#999";
            }}
          />
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
          
          <Panel position="top-center" className="glass-card p-4 rounded-2xl border border-glass-border">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-newton-accent" />
                <span className="text-xs font-medium">Drag components to build your pipeline</span>
              </div>
              <Button
                size="sm"
                onClick={() => onSave(nodes, edges)}
                disabled={nodes.length === 0}
                className="rounded-xl bg-gradient-to-r from-newton-accent to-newton-primary"
              >
                <Play className="w-4 h-4 mr-2" />
                Save Pipeline
              </Button>
            </div>
          </Panel>

          {nodes.length === 0 && (
            <Panel position="top-center" className="mt-32">
              <div className="glass-card p-8 rounded-3xl border-2 border-glass-border text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 flex items-center justify-center border-2 border-newton-accent/30">
                  <Plus className="w-8 h-8 text-newton-accent" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Build Your Pipeline</h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  Click components from the left panel to add them to the canvas, then connect them to create your workflow
                </p>
              </div>
            </Panel>
          )}
        </ReactFlow>
      </div>
    </div>
  );
}
