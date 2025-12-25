import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Sparkles, 
  Zap, 
  Clock, 
  Database,
  MessageSquare,
  Play,
  Check,
  Loader2,
  ChevronRight,
  Link as LinkIcon,
  Brain,
  Workflow
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AgentPipelineBuilder } from "@/components/AgentPipelineBuilder";
import { Node, Edge } from "reactflow";

interface AgentStudioProps {
  open: boolean;
  onClose: () => void;
  onCreateAgent: (agentData: {
    name: string;
    description?: string;
    trigger_type: string;
  }) => void;
}

export function AgentStudio({ open, onClose, onCreateAgent }: AgentStudioProps) {
  const [intent, setIntent] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [parsedFlow, setParsedFlow] = useState<any>(null);
  const [selectedTrigger, setSelectedTrigger] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"builder" | "visual">("visual");
  const [pipelineNodes, setPipelineNodes] = useState<Node[]>([]);
  const [pipelineEdges, setPipelineEdges] = useState<Edge[]>([]);
  const [connectedSystems, setConnectedSystems] = useState([
    { name: "Supabase", status: "connected", icon: Database },
    { name: "Newton AI", status: "connected", icon: Brain },
    { name: "Webhooks", status: "available", icon: Zap },
    { name: "Email", status: "available", icon: MessageSquare },
  ]);

  const placeholders = [
    "When a deal closes over $50k, notify the team...",
    "Every Monday morning, analyze last week's metrics...",
    "Monitor database for new user signups...",
    "Scan support tickets for urgent issues...",
  ];
  
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    if (open) {
      const interval = setInterval(() => {
        setPlaceholderIndex((prev) => (prev + 1) % placeholders.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [open]);

  const handleAnalyzeIntent = async () => {
    if (!intent.trim()) return;
    
    setIsAnalyzing(true);
    
    // Simulate AI parsing
    setTimeout(() => {
      setParsedFlow({
        name: intent.split(' ').slice(0, 3).join(' '),
        trigger: "event",
        conditions: ["Amount > $50,000"],
        actions: ["Update CRM", "Send notification", "Create invoice"],
      });
      setIsAnalyzing(false);
    }, 1500);
  };

  const triggerTypes = [
    {
      id: "event",
      name: "Real-time Event",
      icon: Zap,
      description: "Trigger when something happens",
      examples: ["Database changes", "Webhook received", "Form submitted"],
    },
    {
      id: "scheduled",
      name: "Scheduled",
      icon: Clock,
      description: "Run at specific times",
      examples: ["Daily at 9am", "Every Monday", "Custom cron"],
    },
    {
      id: "conversation",
      name: "From Conversation",
      icon: MessageSquare,
      description: "Triggered by Newton chat",
      examples: ["Natural language commands", "Pattern recognition"],
    },
  ];

  const handleSavePipeline = (nodes: Node[], edges: Edge[]) => {
    setPipelineNodes(nodes);
    setPipelineEdges(edges);
  };

  const handleCreate = async () => {
    if (!parsedFlow && pipelineNodes.length === 0) return;
    
    await onCreateAgent({
      name: parsedFlow?.name || "Custom Pipeline",
      description: intent || "Visual pipeline workflow",
      trigger_type: selectedTrigger || parsedFlow?.trigger || "manual",
    });
    
    setIntent("");
    setParsedFlow(null);
    setSelectedTrigger(null);
    setPipelineNodes([]);
    setPipelineEdges([]);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex flex-col p-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 border-2 border-newton-accent/30">
            <Sparkles className="w-6 h-6 text-newton-accent" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold">Agent Studio</h2>
            <p className="text-sm text-muted-foreground">Design your intelligent automation</p>
          </div>
        </div>
        <Button variant="ghost" onClick={onClose} className="rounded-xl">
          ✕
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="flex-1 flex flex-col">
        <TabsList className="glass-card border border-glass-border rounded-2xl p-1 mb-6 w-fit">
          <TabsTrigger value="visual" className="rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-newton-accent data-[state=active]:to-newton-primary data-[state=active]:text-white">
            <Workflow className="w-4 h-4 mr-2" />
            Visual Pipeline
          </TabsTrigger>
          <TabsTrigger value="builder" className="rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-newton-accent data-[state=active]:to-newton-primary data-[state=active]:text-white">
            <Sparkles className="w-4 h-4 mr-2" />
            AI Builder
          </TabsTrigger>
        </TabsList>

        <TabsContent value="visual" className="flex-1 mt-0">
          <div className="h-full">
            <AgentPipelineBuilder onSave={handleSavePipeline} />
          </div>
        </TabsContent>

        <TabsContent value="builder" className="flex-1 mt-0">
          <div className="w-full h-full flex gap-6">
        {/* Left Panel - Configuration */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Intent Input */}
          <div className="glass-card p-8 rounded-3xl border border-glass-border shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 border border-newton-accent/30">
                  <Sparkles className="w-6 h-6 text-newton-accent" />
                </div>
                <div>
                  <h2 className="text-2xl font-semibold">Create Agent</h2>
                  <p className="text-sm text-muted-foreground">Describe what you want to automate</p>
                </div>
              </div>

              <div className="relative">
                <Input
                  value={intent}
                  onChange={(e) => setIntent(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeIntent()}
                  placeholder={placeholders[placeholderIndex]}
                  className="h-14 px-6 text-base rounded-2xl border-2 border-border hover:border-newton-accent/50 focus:border-newton-accent transition-all bg-background/50"
                />
                <Button
                  onClick={handleAnalyzeIntent}
                  disabled={!intent.trim() || isAnalyzing}
                  size="sm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl bg-gradient-to-r from-newton-accent to-newton-primary hover:shadow-lg transition-all"
                >
                  {isAnalyzing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Analyze
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Connected Systems */}
          <div className="glass-card p-6 rounded-3xl border border-glass-border">
            <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <LinkIcon className="w-4 h-4" />
              Available Integrations
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {connectedSystems.map((system) => (
                <div
                  key={system.name}
                  className="flex items-center gap-3 p-3 rounded-xl bg-background/50 border border-border/50 hover:border-newton-accent/30 transition-all"
                >
                  <system.icon className="w-5 h-5 text-newton-primary" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{system.name}</p>
                    <p className="text-xs text-muted-foreground">{system.status}</p>
                  </div>
                  {system.status === "connected" && (
                    <div className="w-2 h-2 rounded-full bg-newton-success animate-breathing" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Trigger Selection */}
          {parsedFlow && (
            <div className="glass-card p-6 rounded-3xl border border-glass-border animate-scale-in">
              <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Choose Trigger Type
              </h3>
              <div className="space-y-3">
                {triggerTypes.map((trigger) => (
                  <button
                    key={trigger.id}
                    onClick={() => setSelectedTrigger(trigger.id)}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                      (selectedTrigger || parsedFlow.trigger) === trigger.id
                        ? "border-newton-accent bg-newton-accent/5"
                        : "border-border hover:border-newton-accent/30"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <trigger.icon className={`w-5 h-5 mt-0.5 ${
                        (selectedTrigger || parsedFlow.trigger) === trigger.id
                          ? "text-newton-accent"
                          : "text-muted-foreground"
                      }`} />
                      <div className="flex-1">
                        <p className="font-medium">{trigger.name}</p>
                        <p className="text-xs text-muted-foreground mt-1">{trigger.description}</p>
                      </div>
                      {(selectedTrigger || parsedFlow.trigger) === trigger.id && (
                        <Check className="w-5 h-5 text-newton-accent" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel - Visual Flow */}
        <div className="flex-1 flex flex-col gap-6">
          {parsedFlow ? (
            <div className="flex-1 glass-card p-8 rounded-3xl border border-glass-border animate-slide-in-right">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <Play className="w-5 h-5 text-newton-accent" />
                Live Preview
              </h3>
              
              <div className="space-y-4">
                {/* Trigger Node */}
                <div className="flow-node p-4 rounded-2xl bg-gradient-to-br from-newton-accent/10 to-newton-primary/10 border-2 border-newton-accent/30">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-newton-accent/20">
                      <Zap className="w-5 h-5 text-newton-accent" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">Trigger</p>
                      <p className="text-xs text-muted-foreground capitalize">{parsedFlow.trigger}</p>
                    </div>
                  </div>
                </div>

                {/* Flow Arrow */}
                <div className="flex justify-center">
                  <ChevronRight className="w-6 h-6 text-newton-accent rotate-90" />
                </div>

                {/* Conditions */}
                {parsedFlow.conditions.length > 0 && (
                  <>
                    <div className="flow-node p-4 rounded-2xl bg-gradient-to-br from-warning/10 to-warning/5 border-2 border-warning/30">
                      <div className="flex items-center gap-3 mb-2">
                        <p className="text-sm font-semibold">Conditions</p>
                      </div>
                      <div className="space-y-1">
                        {parsedFlow.conditions.map((condition: string, i: number) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {condition}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-center">
                      <ChevronRight className="w-6 h-6 text-newton-accent rotate-90" />
                    </div>
                  </>
                )}

                {/* Actions */}
                <div className="space-y-2">
                  <p className="text-sm font-semibold mb-2">Actions</p>
                  {parsedFlow.actions.map((action: string, i: number) => (
                    <div
                      key={i}
                      className="flow-node p-3 rounded-xl bg-gradient-to-br from-newton-success/10 to-newton-success/5 border-2 border-newton-success/30 animate-scale-in"
                      style={{ animationDelay: `${i * 100}ms` }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-newton-success/20">
                          <Check className="w-4 h-4 text-newton-success" />
                        </div>
                        <p className="text-sm font-medium">{action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Test Button */}
              <div className="mt-8 pt-6 border-t border-border/50">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full rounded-xl"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Test Flow
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex-1 glass-card p-8 rounded-3xl border border-glass-border flex items-center justify-center">
              <div className="text-center space-y-4 max-w-md">
                <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 flex items-center justify-center border border-newton-accent/30">
                  <Sparkles className="w-10 h-10 text-newton-accent animate-breathing" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Describe Your Agent</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    Tell me what you want to automate and I'll build the workflow for you
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Action Bar */}
      <div className="glass-card p-4 rounded-2xl border border-glass-border mt-6">
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {activeTab === "visual" && pipelineNodes.length > 0 && (
              <span>{pipelineNodes.length} nodes • {pipelineEdges.length} connections</span>
            )}
            {activeTab === "builder" && parsedFlow && (
              <span>Flow ready • {parsedFlow.actions.length} actions configured</span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={activeTab === "visual" ? pipelineNodes.length === 0 : !parsedFlow}
              className="rounded-xl bg-gradient-to-r from-newton-accent to-newton-primary hover:shadow-lg transition-all"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Create Agent
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
