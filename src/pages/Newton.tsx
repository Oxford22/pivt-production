import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Send, Trash2, ChevronLeft, ChevronRight, Brain, Shield, TrendingUp } from "lucide-react";
import { useNewtonMemory } from "@/hooks/useNewtonMemory";
import { useNewtonIntelligence } from "@/hooks/useNewtonIntelligence";
import { supabase } from "@/integrations/supabase/client";
import { AgentSuggestionCard } from "@/components/AgentSuggestionCard";
import { NewtonLogo } from "@/components/NewtonLogo";
import { GlassMessage, IntelligenceCard } from "@/components/newton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useDeal } from "@/contexts/DealContext";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  action?: Record<string, any>;
  intelligence?: { type: string; data: any };
  agentSuggestion?: {
    pattern: string;
    frequency?: number;
    suggestedName: string;
    suggestedDescription: string;
    triggerType: string;
    estimatedTimeSaved: string;
  };
}

const ROTATING_PLACEHOLDERS = [
  "Run fraud detection on Deal 142...",
  "Show me platform statistics...",
  "Analyze risk for pending payments...",
  "Find cross-deal recipients...",
  "What's the total capital verified?",
];

const QUICK_ACTIONS = [
  { label: "Platform Stats", icon: TrendingUp, action: "get_platform_stats" },
  { label: "Risk Assessment", icon: Shield, action: "run_risk_assessment" },
  { label: "Cross-Deal Analysis", icon: Brain, action: "cross_deal_analysis" },
];

export default function Newton() {
  const { selectedDeal } = useDeal();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<"ready" | "thinking" | "action" | "analyzing">("ready");
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const { conversations, currentConversation, loadMessages, createConversation, saveMessage, deleteConversation } = useNewtonMemory();
  const intelligence = useNewtonIntelligence();

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_PLACEHOLDERS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleQuickAction = async (action: string) => {
    setIsLoading(true);
    setStatus("analyzing");
    try {
      const data = await intelligence.executeAction(action);
      const assistantMessage: Message = {
        role: "assistant",
        content: `Here's the ${action.replace(/_/g, " ")} analysis:`,
        timestamp: new Date(),
        intelligence: { type: action, data },
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      toast.error("Failed to execute action");
    } finally {
      setIsLoading(false);
      setStatus("ready");
    }
  };

  const processQuery = async (query: string) => {
    if (!query.trim()) return;

    const userMessage: Message = { role: "user", content: query, timestamp: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);
    setStatus("thinking");

    try {
      let conversationId = currentConversation;
      if (!conversationId) conversationId = await createConversation("newton");
      await saveMessage(conversationId!, "user", query);

      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      setStatus("analyzing");

      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase.functions.invoke("newton-ai", {
        body: { 
          query, 
          context: { 
            page: "newton", 
            conversationId,
            dealId: selectedDeal?.id,
            dealName: selectedDeal?.name,
          }, 
          history, 
          userId: user?.id 
        },
      });

      if (error) throw error;

      const assistantMessage: Message = {
        role: "assistant",
        content: data.response,
        timestamp: new Date(),
        action: data.action,
        intelligence: data.intelligence,
        agentSuggestion: data.agentSuggestion,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      await saveMessage(conversationId!, "assistant", data.response, data.action);

      if (data.action?.type === "navigate" && data.action?.path) {
        setStatus("action");
        setTimeout(() => navigate(data.action.path), 1000);
      } else {
        setStatus("ready");
      }
    } catch (error) {
      console.error("Newton AI error:", error);
      setMessages((prev) => [...prev, { role: "assistant", content: "I encountered an error. Please try again.", timestamp: new Date() }]);
      setStatus("ready");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); processQuery(input); };
  const handleLoadConversation = async (id: string) => {
    const loaded = await loadMessages(id);
    setMessages(loaded.map((m) => ({ role: m.role as any, content: m.content, timestamp: new Date(m.created_at), action: m.action })));
  };

  const getStatusColor = () => {
    switch (status) {
      case "ready": return "bg-emerald-500";
      case "thinking": return "bg-newton-primary";
      case "action": return "bg-amber-500";
      case "analyzing": return "bg-newton-primary animate-pulse";
      default: return "bg-emerald-500";
    }
  };

  return (
    <div className="h-screen flex bg-background">
      {/* Memory Lane Sidebar */}
      <motion.div
        initial={false}
        animate={{ x: sidebarOpen ? 0 : -320 }}
        className="absolute left-0 top-0 h-full w-80 z-10 glass-card-ive border-r border-border/30"
      >
        <div className="p-6 border-b border-border/20">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-newton-primary" />
            Memory Lane
          </h2>
        </div>
        <ScrollArea className="h-[calc(100%-5rem)]">
          <div className="p-4 space-y-2">
            <Button onClick={() => { setMessages([]); createConversation("newton"); }} variant="outline" className="w-full justify-start squircle">
              New Conversation
            </Button>
            {conversations.map((conv) => (
              <div key={conv.id} className="group relative flex items-center gap-2 p-3 squircle bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => handleLoadConversation(conv.id)}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{conv.title || "Untitled"}</p>
                  <p className="text-xs text-muted-foreground">{new Date(conv.created_at).toLocaleDateString()}</p>
                </div>
                <Button size="icon" variant="ghost" className="opacity-0 group-hover:opacity-100" onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id); }}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </ScrollArea>
      </motion.div>

      {/* Top Controls */}
      <div className="absolute left-4 top-4 z-20 flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)} className="squircle">
          {sidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
        </Button>
        <Button variant="outline" size="sm" onClick={() => navigate("/")} className="text-xs squircle">Back to Dashboard</Button>
      </div>

      {/* Status */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => navigate("/agents")} className="text-xs squircle">View Agents</Button>
        <div className={cn("w-3 h-3 rounded-full", getStatusColor())} />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 relative">
        <div className="w-full max-w-4xl flex flex-col h-full">
          {/* Header */}
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex-shrink-0 text-center mb-8">
            <NewtonLogo size={80} />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-newton-primary to-newton-accent bg-clip-text text-transparent mt-4">Newton</h1>
            <p className="text-muted-foreground mt-2">Palantir-Grade Intelligence at Your Fingertips</p>
            {selectedDeal && (
              <Badge variant="outline" className="mt-3 text-xs">
                Active Deal: {selectedDeal.name}
              </Badge>
            )}
          </motion.div>

          {/* Messages */}
          {messages.length > 0 ? (
            <ScrollArea className="flex-1 mb-8" ref={scrollRef}>
              <div className="space-y-6 pr-4">
                {messages.map((message, idx) => (
                  <div key={idx} className="space-y-4">
                    <GlassMessage role={message.role} content={message.content} timestamp={message.timestamp} />
                    {message.intelligence && (
                      <div className="ml-13">
                        <IntelligenceCard type={message.intelligence.type} data={message.intelligence.data} />
                      </div>
                    )}
                    {message.agentSuggestion && !dismissedSuggestions.has(message.agentSuggestion.pattern) && (
                      <div className="ml-13">
                        <AgentSuggestionCard
                          suggestion={{ ...message.agentSuggestion, frequency: message.agentSuggestion.frequency || 3 }}
                          onCreateAgent={() => navigate(`/agent-builder?suggestedName=${message.agentSuggestion!.suggestedName}`)}
                          onDismiss={() => setDismissedSuggestions((p) => new Set(p).add(message.agentSuggestion!.pattern))}
                        />
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && <GlassMessage role="assistant" content="" isLoading />}
              </div>
            </ScrollArea>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center space-y-8">
              <p className="text-muted-foreground text-center max-w-md">Ask me anything about your deals, run fraud detection, or get platform-wide analytics.</p>
              
              {/* Quick Actions */}
              <div className="flex flex-wrap justify-center gap-3">
                {QUICK_ACTIONS.map((qa, idx) => (
                  <motion.div key={qa.action} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }}>
                    <Button variant="outline" onClick={() => handleQuickAction(qa.action)} className="squircle gap-2 hover:bg-newton-primary/10 hover:border-newton-primary/50">
                      <qa.icon className="w-4 h-4" />
                      {qa.label}
                    </Button>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="flex-shrink-0">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-newton-primary/20 to-newton-accent/20 rounded-full blur-xl -z-10" />
              <div className="flex items-center gap-2 p-2 rounded-full glass-card-ive border border-border/30 shadow-2xl">
                <Sparkles className="w-5 h-5 ml-4 text-newton-primary" />
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={ROTATING_PLACEHOLDERS[placeholderIndex]}
                  className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-base"
                  disabled={isLoading}
                />
                <Button type="submit" size="icon" disabled={isLoading || !input.trim()} className="rounded-full bg-gradient-to-r from-newton-primary to-newton-accent hover:opacity-90">
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
