import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Sparkles, 
  Zap, 
  MessageSquare, 
  Activity,
  Shield,
  Clock,
  TrendingUp,
  Terminal,
  Cpu
} from "lucide-react";
import { useNewtonAgents, Agent } from "@/hooks/useNewtonAgents";
import { AgentCardGlass } from "@/components/AgentCardGlass";
import { TextAgentCreator } from "@/components/TextAgentCreator";
import { AgentConnectionLines } from "@/components/AgentConnectionLines";
import { cn } from "@/lib/utils";

export default function Agents() {
  const { agents, loading, createAgent, deleteAgent, toggleAgentStatus } = useNewtonAgents();
  const [searchQuery, setSearchQuery] = useState("");
  const [creatorOpen, setCreatorOpen] = useState(false);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  const filteredAgents = agents.filter((agent) =>
    agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    agent.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateAgent = async (agentData: {
    name: string;
    description?: string;
    trigger_type: string;
    trigger_config?: Record<string, any>;
    flow_definition?: any[];
  }) => {
    return await createAgent(agentData);
  };

  const handleAgentClick = (agent: Agent) => {
    window.location.href = `/agent-builder?id=${agent.id}`;
  };

  const activeAgents = agents.filter(a => a.status === 'active').length;
  const totalRuns = agents.reduce((sum, a) => sum + a.run_count, 0);
  const avgSuccess = agents.length > 0 
    ? Math.round(agents.reduce((sum, a) => sum + (a.run_count > 0 ? (a.success_count / a.run_count) * 100 : 0), 0) / agents.length)
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="relative text-center space-y-4">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-violet-500/20 to-cyan-500/10 flex items-center justify-center border border-violet-500/30 shadow-lg">
            <Cpu className="w-10 h-10 text-violet-500 animate-pulse" />
          </div>
          <p className="text-muted-foreground text-sm font-mono">Initializing agent systems...</p>
        </div>
      </div>
    );
  }

  // Empty state with centered prompt
  if (agents.length === 0 && !searchQuery) {
    return (
      <>
        <div className="min-h-screen bg-background relative overflow-hidden">
          {/* Subtle grid background */}
          <div className="absolute inset-0 bg-[linear-gradient(hsl(var(--muted)/0.3)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--muted)/0.3)_1px,transparent_1px)] bg-[size:60px_60px]" />
          
          <div className="relative z-10 px-6 lg:px-10 pt-10 pb-6">
            {/* Header */}
            <div className="max-w-5xl mx-auto mb-16">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-violet-500/20 to-cyan-500/10 border border-violet-500/30 shadow-lg">
                  <Terminal className="w-6 h-6 text-violet-600" />
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-semibold text-foreground tracking-tight">Autonomous Agents</h1>
                    <span className="px-2 py-0.5 rounded-md bg-violet-500/20 border border-violet-500/30 text-violet-600 text-xs font-medium">
                      Powered by Palantir
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground font-mono">Intelligent automation layer</p>
                </div>
              </div>
            </div>

            {/* Main content */}
            <div className="max-w-2xl mx-auto space-y-10 animate-fade-in">
              <div className="text-center space-y-5">
                <div className="w-24 h-24 mx-auto rounded-[2rem] bg-gradient-to-br from-violet-500/20 via-cyan-500/10 to-transparent flex items-center justify-center border border-violet-500/20 shadow-xl">
                  <MessageSquare className="w-12 h-12 text-violet-500" />
                </div>
                <div className="space-y-3">
                  <h2 className="text-4xl font-semibold text-foreground tracking-tight">Create agents with words</h2>
                  <p className="text-lg text-muted-foreground max-w-md mx-auto leading-relaxed">
                    Describe what you want to automate. We'll handle the rest.
                  </p>
                </div>
              </div>

              {/* Main CTA */}
              <div className="p-1 rounded-[1.25rem] bg-gradient-to-r from-violet-500/30 via-cyan-500/20 to-violet-500/30">
                <Button
                  onClick={() => setCreatorOpen(true)}
                  size="lg"
                  className="w-full h-16 text-lg rounded-2xl bg-background hover:bg-muted text-foreground border border-border transition-all duration-300 hover:shadow-xl"
                >
                  <Sparkles className="w-5 h-5 mr-3 text-violet-500" />
                  Create New Agent
                </Button>
              </div>

              {/* Quick templates */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
                  <p className="text-xs font-medium text-muted-foreground tracking-wider uppercase font-mono">Templates</p>
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    { icon: Activity, name: "Daily Summary", desc: "Metrics digest at 9am" },
                    { icon: Zap, name: "Deal Alerts", desc: "High-value notifications" },
                    { icon: Clock, name: "KYC Reminders", desc: "Auto follow-ups" },
                  ].map((template, i) => (
                    <button
                      key={i}
                      onClick={() => setCreatorOpen(true)}
                      className={cn(
                        "group p-5 rounded-2xl text-left transition-all duration-300",
                        "bg-card backdrop-blur-sm border border-border",
                        "hover:border-violet-500/40 hover:bg-muted hover:shadow-lg"
                      )}
                    >
                      <template.icon className="w-5 h-5 text-muted-foreground group-hover:text-violet-500 transition-colors mb-3" />
                      <p className="font-medium text-foreground">{template.name}</p>
                      <p className="text-sm text-muted-foreground mt-1">{template.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <TextAgentCreator
          open={creatorOpen}
          onClose={() => setCreatorOpen(false)}
          onCreateAgent={handleCreateAgent}
        />
      </>
    );
  }

  // Main agent grid view
  return (
    <>
      <div className="min-h-screen bg-background relative">
        {/* Subtle grid background */}
        <div className="fixed inset-0 bg-[linear-gradient(hsl(var(--muted)/0.3)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--muted)/0.3)_1px,transparent_1px)] bg-[size:60px_60px] pointer-events-none" />
        
        {/* Header - Sticky with blur */}
        <div className="sticky top-0 z-20 bg-background/90 backdrop-blur-xl border-b border-border">
          <div className="max-w-[1600px] mx-auto px-6 lg:px-10 py-5">
            <div className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-500/10 border border-violet-500/30 shadow-lg">
                  <Terminal className="w-5 h-5 text-violet-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-semibold text-foreground tracking-tight">Autonomous Agents</h1>
                    <span className="px-1.5 py-0.5 rounded bg-violet-500/20 border border-violet-500/30 text-violet-600 text-[10px] font-medium">
                      Powered by Palantir
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground font-mono">{agents.length} agents configured</p>
                </div>
              </div>

              {/* Search + Create */}
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search agents..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-11 h-11 w-64 rounded-xl bg-muted/50 border-border text-foreground placeholder:text-muted-foreground focus:border-violet-500/50 focus:ring-violet-500/20"
                  />
                </div>
                <Button
                  onClick={() => setCreatorOpen(true)}
                  className="h-11 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-medium transition-all hover:shadow-lg"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  New Agent
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Rail */}
        <div className="border-b border-border bg-muted/30 backdrop-blur-sm relative z-10">
          <div className="max-w-[1600px] mx-auto px-6 lg:px-10 py-4">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/50 animate-pulse" />
                <span className="text-sm text-muted-foreground font-mono">Active</span>
                <span className="text-lg font-semibold text-foreground">{activeAgents}</span>
              </div>
              <div className="w-px h-6 bg-border" />
              <div className="flex items-center gap-3">
                <Activity className="w-4 h-4 text-cyan-500" />
                <span className="text-sm text-muted-foreground font-mono">Total Runs</span>
                <span className="text-lg font-semibold text-foreground">{totalRuns.toLocaleString()}</span>
              </div>
              <div className="w-px h-6 bg-border" />
              <div className="flex items-center gap-3">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <span className="text-sm text-muted-foreground font-mono">Avg Success</span>
                <span className="text-lg font-semibold text-emerald-600">{avgSuccess}%</span>
              </div>
              <div className="w-px h-6 bg-border" />
              <div className="flex items-center gap-3">
                <Shield className="w-4 h-4 text-violet-500" />
                <span className="text-sm text-muted-foreground font-mono">System</span>
                <Badge className="bg-emerald-500/20 text-emerald-600 border-emerald-500/30 text-xs font-mono">
                  OPERATIONAL
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Agent Grid */}
        <div className="relative z-10 max-w-[1600px] mx-auto px-6 lg:px-10 py-8">
          {filteredAgents.length === 0 ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center space-y-4">
                <div className="w-20 h-20 mx-auto rounded-2xl bg-muted border border-border flex items-center justify-center">
                  <Search className="w-10 h-10 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">No agents found</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    Try adjusting your search or create a new agent
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative" ref={gridContainerRef}>
              {/* Connection lines between active agents */}
              <AgentConnectionLines agents={filteredAgents} containerRef={gridContainerRef} />
              
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 animate-fade-in relative z-10">
                {filteredAgents.map((agent, index) => (
                  <div
                    key={agent.id}
                    data-agent-id={agent.id}
                    className="animate-scale-in"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <AgentCardGlass
                      agent={agent}
                      onClick={() => handleAgentClick(agent)}
                      onToggleStatus={() => toggleAgentStatus(agent.id, agent.status)}
                      onDelete={() => deleteAgent(agent.id)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <TextAgentCreator
        open={creatorOpen}
        onClose={() => setCreatorOpen(false)}
        onCreateAgent={handleCreateAgent}
      />
    </>
  );
}
