import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { 
  Save, Sparkles, Play, Trash2, Clock, Zap, MessageSquare, ArrowLeft, Loader2,
  PanelRightOpen, PanelRightClose, Brain
} from "lucide-react";
import { useNewtonAgents } from "@/hooks/useNewtonAgents";
import { ExecutionPanel } from "@/components/agent-builder/ExecutionPanel";
import { RunHistoryPanel } from "@/components/agent-builder/RunHistoryPanel";
import { PalantirActionLibrary } from "@/components/agent-builder/PalantirActionLibrary";
import { VisualFlowBuilder } from "@/components/agent-builder/VisualFlowBuilder";
import { ActionConfigPanel } from "@/components/agent-builder/ActionConfigPanel";
import { FlowNodeData } from "@/components/agent-builder/PalantirFlowNode";
import { PalantirAction } from "@/data/palantirActions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function AgentBuilder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const agentId = searchParams.get("id");

  const { agents, updateAgent, deleteAgent, loadAgents, loadAgentRuns, agentRuns, runsLoading } = useNewtonAgents();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [triggerType, setTriggerType] = useState("manual");
  const [triggerConfig, setTriggerConfig] = useState<Record<string, any>>({});
  const [flowNodes, setFlowNodes] = useState<FlowNodeData[]>([]);
  const [status, setStatus] = useState<"active" | "paused" | "draft">("draft");
  const [isSaving, setIsSaving] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  
  // UI state
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showActionLibrary, setShowActionLibrary] = useState(true);
  const [showConfigPanel, setShowConfigPanel] = useState(false);

  // Load agents on mount
  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  // Load agent data when agents are loaded
  useEffect(() => {
    if (agentId && agents.length > 0) {
      const agent = agents.find((a) => a.id === agentId);
      if (agent) {
        setSelectedAgent(agent);
        setName(agent.name);
        setDescription(agent.description || "");
        setTriggerType(agent.trigger_type);
        setTriggerConfig(agent.trigger_config || {});
        // Convert flow_definition to FlowNodeData format
        const nodes = (agent.flow_definition || []).map((step: any) => ({
          id: step.id || `node-${Date.now()}-${Math.random()}`,
          type: step.type || 'action',
          label: step.label || 'Action',
          icon: step.icon || 'Zap',
          config: step.config || {},
          palantirAction: step.palantirAction
        }));
        setFlowNodes(nodes);
        setStatus(agent.status);
        loadAgentRuns(agent.id);
      }
    }
  }, [agentId, agents, loadAgentRuns]);

  const handleSave = async () => {
    if (!name.trim() || !agentId) return;

    setIsSaving(true);
    try {
      // Convert FlowNodeData back to flow_definition format
      const flowDefinition = flowNodes.map(node => ({
        id: node.id,
        type: node.type,
        label: node.label,
        icon: node.icon,
        config: node.config,
        palantirAction: node.palantirAction
      }));

      await updateAgent(agentId, {
        name,
        description: description || undefined,
        trigger_type: triggerType,
        trigger_config: triggerConfig,
        flow_definition: flowDefinition,
        status,
      });
      toast.success("Agent saved");
    } catch (error) {
      console.error("Failed to save agent:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!agentId) return;
    if (!confirm("Are you sure you want to delete this agent?")) return;

    await deleteAgent(agentId);
    navigate("/agents");
  };

  const handleAddPalantirAction = (action: PalantirAction) => {
    const newNode: FlowNodeData = {
      id: `palantir-${Date.now()}`,
      type: 'palantir',
      label: action.name,
      icon: action.icon,
      config: {},
      palantirAction: action
    };
    setFlowNodes([...flowNodes, newNode]);
    setSelectedNodeId(newNode.id);
    setShowConfigPanel(true);
    toast.success(`Added "${action.name}" action`);
  };

  const handleSelectNode = (node: FlowNodeData | null) => {
    setSelectedNodeId(node?.id || null);
    if (node) {
      setShowConfigPanel(true);
    }
  };

  const handleUpdateNodeConfig = (nodeId: string, config: Record<string, any>) => {
    setFlowNodes(nodes => nodes.map(n => 
      n.id === nodeId ? { ...n, config } : n
    ));
  };

  const selectedNode = flowNodes.find(n => n.id === selectedNodeId) || null;
  const hasPalantirActions = flowNodes.some(n => n.type === 'palantir');

  if (!agentId) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-950">
        <p className="text-slate-400">No agent selected</p>
      </div>
    );
  }

  if (!selectedAgent) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center space-y-4">
          <Loader2 className="w-10 h-10 mx-auto animate-spin text-emerald-400" />
          <p className="text-slate-400">Loading agent...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-950">
      {/* Header */}
      <div className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/90 backdrop-blur-xl">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => navigate("/agents")} 
                className="rounded-xl hover:bg-slate-800"
              >
                <ArrowLeft className="w-5 h-5 text-slate-400" />
              </Button>
              <div>
                <h1 className="text-xl font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-violet-400" />
                  {name || "Edit Agent"}
                  {hasPalantirActions && (
                    <Badge className="bg-violet-500/20 text-violet-400 border-violet-500/30 text-xs ml-2">
                      <Brain className="w-3 h-3 mr-1" />
                      Palantir-Powered
                    </Badge>
                  )}
                </h1>
                <p className="text-sm text-slate-400">Configure your Palantir-powered automation</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Status toggle */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/50 border border-slate-700">
                <span className="text-xs text-slate-400">Status:</span>
                <Badge 
                  variant={status === "active" ? "default" : "secondary"} 
                  className={status === "active" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-slate-700 text-slate-400"}
                >
                  {status === "active" ? "Active" : status === "paused" ? "Paused" : "Draft"}
                </Badge>
                <Switch
                  checked={status === "active"}
                  onCheckedChange={(checked) => setStatus(checked ? "active" : "paused")}
                />
              </div>

              <Button 
                variant="outline" 
                size="icon" 
                onClick={handleDelete} 
                className="rounded-xl border-slate-700 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving || !name.trim()}
                className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500"
              >
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? "Saving..." : "Save Agent"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <Tabs defaultValue="flow" className="flex-1 flex flex-col">
          {/* Tabs header */}
          <div className="border-b border-slate-800 px-6">
            <TabsList className="bg-transparent h-12">
              <TabsTrigger 
                value="flow" 
                className="data-[state=active]:bg-slate-800 data-[state=active]:text-white text-slate-400 rounded-lg"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Flow Builder
              </TabsTrigger>
              <TabsTrigger 
                value="settings" 
                className="data-[state=active]:bg-slate-800 data-[state=active]:text-white text-slate-400 rounded-lg"
              >
                Settings
              </TabsTrigger>
              <TabsTrigger 
                value="test" 
                className="data-[state=active]:bg-slate-800 data-[state=active]:text-white text-slate-400 rounded-lg"
              >
                Test & Run
              </TabsTrigger>
              <TabsTrigger 
                value="history" 
                className="data-[state=active]:bg-slate-800 data-[state=active]:text-white text-slate-400 rounded-lg"
              >
                History
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Flow Builder Tab */}
          <TabsContent value="flow" className="flex-1 flex m-0 overflow-hidden">
            {/* Visual Flow Builder */}
            <div className="flex-1 flex">
              <VisualFlowBuilder
                triggerType={triggerType}
                triggerConfig={triggerConfig}
                flowNodes={flowNodes}
                onNodesChange={setFlowNodes}
                onSelectNode={handleSelectNode}
                selectedNodeId={selectedNodeId}
                onAddPalantirAction={() => setShowActionLibrary(true)}
              />
            </div>

            {/* Right panels */}
            <div className={cn(
              "flex transition-all duration-300",
              showConfigPanel && selectedNode ? "w-[600px]" : showActionLibrary ? "w-80" : "w-0"
            )}>
              {/* Config panel */}
              {showConfigPanel && selectedNode && (
                <div className="w-80 border-l border-slate-800">
                  <ActionConfigPanel
                    node={selectedNode}
                    onClose={() => {
                      setShowConfigPanel(false);
                      setSelectedNodeId(null);
                    }}
                    onUpdate={handleUpdateNodeConfig}
                  />
                </div>
              )}
              
              {/* Action library */}
              {showActionLibrary && (
                <div className="w-80">
                  <PalantirActionLibrary
                    onSelectAction={handleAddPalantirAction}
                    selectedActionId={selectedNode?.palantirAction?.id}
                  />
                </div>
              )}
            </div>

            {/* Toggle button for action library */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-20 z-10 rounded-lg bg-slate-800/80 hover:bg-slate-700"
              onClick={() => setShowActionLibrary(!showActionLibrary)}
            >
              {showActionLibrary ? (
                <PanelRightClose className="w-4 h-4 text-slate-400" />
              ) : (
                <PanelRightOpen className="w-4 h-4 text-slate-400" />
              )}
            </Button>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="flex-1 overflow-auto m-0 p-6">
            <div className="max-w-2xl mx-auto space-y-6">
              {/* Basic Info */}
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white text-base">Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-slate-300">Name</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Agent name"
                      className="rounded-xl bg-slate-800 border-slate-700 text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-slate-300">Description</Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="What does this agent do?"
                      rows={3}
                      className="rounded-xl resize-none bg-slate-800 border-slate-700 text-white"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Trigger */}
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white text-base">Trigger</CardTitle>
                  <CardDescription className="text-slate-400">When should this agent run?</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { id: "manual", label: "Manual", icon: Play, desc: "Run on demand" },
                      { id: "scheduled", label: "Scheduled", icon: Clock, desc: "At specific times" },
                      { id: "event", label: "Event", icon: Zap, desc: "When data changes" },
                      { id: "conversation", label: "Chat", icon: MessageSquare, desc: "From Newton" },
                    ].map((trigger) => (
                      <button
                        key={trigger.id}
                        onClick={() => setTriggerType(trigger.id)}
                        className={cn(
                          "p-4 rounded-xl border-2 text-left transition-all",
                          triggerType === trigger.id
                            ? "border-emerald-500/50 bg-emerald-500/10"
                            : "border-slate-700 hover:border-slate-600 bg-slate-800/50"
                        )}
                      >
                        <trigger.icon className={cn(
                          "w-5 h-5 mb-2",
                          triggerType === trigger.id ? "text-emerald-400" : "text-slate-500"
                        )} />
                        <p className="font-medium text-sm text-white">{trigger.label}</p>
                        <p className="text-xs text-slate-400">{trigger.desc}</p>
                      </button>
                    ))}
                  </div>

                  {triggerType === "scheduled" && (
                    <div className="mt-4 p-4 rounded-xl bg-slate-800/50 border border-slate-700">
                      <Label className="text-sm text-slate-300">Schedule</Label>
                      <Input
                        value={triggerConfig.description || ""}
                        onChange={(e) => setTriggerConfig({ ...triggerConfig, description: e.target.value })}
                        placeholder="e.g., Every day at 9 AM"
                        className="mt-2 rounded-xl bg-slate-800 border-slate-700 text-white"
                      />
                    </div>
                  )}

                  {triggerType === "event" && (
                    <div className="mt-4 p-4 rounded-xl bg-slate-800/50 border border-slate-700">
                      <Label className="text-sm text-slate-300">Event Type</Label>
                      <Input
                        value={triggerConfig.event || ""}
                        onChange={(e) => setTriggerConfig({ ...triggerConfig, event: e.target.value })}
                        placeholder="e.g., new_deal, payment_received"
                        className="mt-2 rounded-xl bg-slate-800 border-slate-700 text-white"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Test & Run Tab */}
          <TabsContent value="test" className="flex-1 overflow-auto m-0 p-6">
            <ExecutionPanel agentId={selectedAgent.id} agentName={selectedAgent.name} />
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="flex-1 overflow-auto m-0 p-6">
            <RunHistoryPanel runs={agentRuns} loading={runsLoading} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
