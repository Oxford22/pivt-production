import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sparkles,
  Send,
  Loader2,
  Check,
  Zap,
  Clock,
  MessageSquare,
  Play,
  X,
  Bot,
  User,
  FileText,
  Bell,
  TrendingUp,
  Users,
  Shield,
  Mail,
  ChevronLeft,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  agentConfig?: AgentConfig;
}

interface AgentConfig {
  name: string;
  description: string;
  trigger_type: string;
  trigger_config: Record<string, any>;
  actions: string[];
  conditions?: string[];
}

interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  category: string;
  config: AgentConfig;
}

interface TextAgentCreatorProps {
  open: boolean;
  onClose: () => void;
  onCreateAgent: (agentData: {
    name: string;
    description?: string;
    trigger_type: string;
    trigger_config?: Record<string, any>;
    flow_definition?: any[];
  }) => Promise<any>;
}

const agentTemplates: AgentTemplate[] = [
  {
    id: "deal-monitor",
    name: "Deal Monitor",
    description: "Alert when high-value deals are created",
    icon: <TrendingUp className="w-5 h-5" />,
    category: "Deals",
    config: {
      name: "High-Value Deal Alert",
      description: "Monitor for new deals over $100k and notify the team",
      trigger_type: "event",
      trigger_config: { event: "new_deal", description: "When a new deal is created" },
      actions: ["Check deal value", "Send team notification", "Update dashboard"],
      conditions: ["Deal amount > $100,000"],
    },
  },
  {
    id: "kyc-reminder",
    name: "KYC Reminder",
    description: "Follow up on pending KYC submissions",
    icon: <Shield className="w-5 h-5" />,
    category: "Compliance",
    config: {
      name: "KYC Follow-up",
      description: "Send reminders to recipients who have not completed KYC in 3 days",
      trigger_type: "scheduled",
      trigger_config: { schedule: "0 9 * * *", description: "Every day at 9 AM" },
      actions: ["Find pending KYC submissions", "Send reminder email", "Log outreach"],
      conditions: ["KYC status is pending", "Submitted more than 3 days ago"],
    },
  },
  {
    id: "daily-summary",
    name: "Daily Summary",
    description: "Get a daily digest of key metrics",
    icon: <FileText className="w-5 h-5" />,
    category: "Reports",
    config: {
      name: "Daily Metrics Summary",
      description: "Send a daily summary of deals, payments, and KYC status every morning",
      trigger_type: "scheduled",
      trigger_config: { schedule: "0 8 * * *", description: "Every day at 8 AM" },
      actions: ["Aggregate deal statistics", "Summarize payment status", "Generate report", "Send email digest"],
    },
  },
  {
    id: "payment-alert",
    name: "Payment Alert",
    description: "Notify when payments are processed",
    icon: <Bell className="w-5 h-5" />,
    category: "Payments",
    config: {
      name: "Payment Notification",
      description: "Alert stakeholders when payments are executed",
      trigger_type: "event",
      trigger_config: { event: "payment_processed", description: "When a payment is processed" },
      actions: ["Get payment details", "Notify recipient", "Update audit log"],
    },
  },
  {
    id: "recipient-welcome",
    name: "Welcome Email",
    description: "Onboard new recipients automatically",
    icon: <Mail className="w-5 h-5" />,
    category: "Onboarding",
    config: {
      name: "Recipient Welcome",
      description: "Send welcome email and onboarding instructions when a new recipient is added",
      trigger_type: "event",
      trigger_config: { event: "new_recipient", description: "When a recipient is added" },
      actions: ["Send welcome email", "Create KYC request", "Assign to deal team"],
    },
  },
  {
    id: "weekly-review",
    name: "Weekly Review",
    description: "Compile weekly deal progress report",
    icon: <Clock className="w-5 h-5" />,
    category: "Reports",
    config: {
      name: "Weekly Deal Review",
      description: "Generate a comprehensive weekly report every Monday",
      trigger_type: "scheduled",
      trigger_config: { schedule: "0 9 * * 1", description: "Every Monday at 9 AM" },
      actions: ["Compile deal updates", "Calculate week-over-week changes", "Generate charts", "Send to stakeholders"],
    },
  },
];

export function TextAgentCreator({ open, onClose, onCreateAgent }: TextAgentCreatorProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [pendingConfig, setPendingConfig] = useState<AgentConfig | null>(null);
  const [showTemplates, setShowTemplates] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<AgentTemplate | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      setShowTemplates(true);
      setSelectedTemplate(null);
      setMessages([]);
      setPendingConfig(null);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (open && !showTemplates) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open, showTemplates]);

  const startFromScratch = () => {
    setShowTemplates(false);
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content:
          "Hi! Tell me what you want to automate in plain English.\n\nFor example:\n• \"Send me a daily summary of new deals over $50k\"\n• \"Alert the team when a recipient completes KYC\"\n• \"Generate a weekly payment status report\"\n\nWhat would you like your agent to do?",
      },
    ]);
  };

  const selectTemplate = (template: AgentTemplate) => {
    setSelectedTemplate(template);
    setShowTemplates(false);
    setPendingConfig(template.config);
    setMessages([
      {
        id: "template-intro",
        role: "assistant",
        content: `Great choice! Here is the **${template.name}** template:\n\n**${template.config.name}**\n${template.config.description}\n\n**Trigger:** ${formatTrigger(template.config.trigger_type, template.config.trigger_config)}\n\n**Actions:**\n${template.config.actions.map((a) => `• ${a}`).join("\n")}${template.config.conditions?.length ? `\n\n**Conditions:**\n${template.config.conditions.map((c) => `• ${c}`).join("\n")}` : ""}\n\nWant to customize it? Tell me what to change, or say "create" to use it as-is.`,
        agentConfig: template.config,
      },
    ]);
  };

  const processUserIntent = async (userMessage: string, baseConfig?: AgentConfig) => {
    setIsProcessing(true);

    try {
      const { data, error } = await supabase.functions.invoke("agent-executor", {
        body: {
          action: "parse_intent",
          message: userMessage,
          baseConfig: baseConfig,
        },
      });

      if (error) throw error;

      const config: AgentConfig = data.config;
      setPendingConfig(config);

      const responseMessage = `I understand! Here is what I will create:\n\n**${config.name}**\n${config.description}\n\n**Trigger:** ${formatTrigger(config.trigger_type, config.trigger_config)}\n\n**Actions:**\n${config.actions.map((a) => `• ${a}`).join("\n")}${config.conditions?.length ? `\n\n**Conditions:**\n${config.conditions.map((c) => `• ${c}`).join("\n")}` : ""}\n\nDoes this look right? Say "yes" to create it, or tell me what to change.`;

      return { content: responseMessage, agentConfig: config };
    } catch (error) {
      console.error("Failed to process intent:", error);
      const config = parseIntentLocally(userMessage, baseConfig);
      setPendingConfig(config);

      const responseMessage = `I will create an agent for you:\n\n**${config.name}**\n${config.description}\n\n**Trigger:** ${formatTrigger(config.trigger_type, config.trigger_config)}\n\n**Actions:**\n${config.actions.map((a) => `• ${a}`).join("\n")}\n\nDoes this look right? Say "yes" to create it, or tell me what to change.`;

      return { content: responseMessage, agentConfig: config };
    } finally {
      setIsProcessing(false);
    }
  };

  const parseIntentLocally = (message: string, baseConfig?: AgentConfig): AgentConfig => {
    const lowerMessage = message.toLowerCase();

    // Start with base config if provided (for modifications)
    let trigger_type = baseConfig?.trigger_type || "manual";
    let trigger_config = baseConfig?.trigger_config || {};
    let actions = baseConfig?.actions ? [...baseConfig.actions] : [];
    let conditions = baseConfig?.conditions ? [...baseConfig.conditions] : [];
    let name = baseConfig?.name || "";
    let description = baseConfig?.description || message;

    // Check for trigger modifications
    if (lowerMessage.includes("every morning") || lowerMessage.includes("daily")) {
      trigger_type = "scheduled";
      trigger_config = { schedule: "0 9 * * *", description: "Every day at 9 AM" };
    } else if (lowerMessage.includes("every hour") || lowerMessage.includes("hourly")) {
      trigger_type = "scheduled";
      trigger_config = { schedule: "0 * * * *", description: "Every hour" };
    } else if (lowerMessage.includes("every week") || lowerMessage.includes("weekly") || lowerMessage.includes("monday")) {
      trigger_type = "scheduled";
      trigger_config = { schedule: "0 9 * * 1", description: "Every Monday at 9 AM" };
    } else if (lowerMessage.includes("when") || lowerMessage.includes("if") || lowerMessage.includes("new")) {
      trigger_type = "event";
      trigger_config = { event: "database_change", description: "When data changes" };
    }

    // Check for action modifications
    if (lowerMessage.includes("also") || lowerMessage.includes("add")) {
      if (lowerMessage.includes("email")) actions.push("Send email notification");
      if (lowerMessage.includes("slack")) actions.push("Send Slack message");
      if (lowerMessage.includes("alert") || lowerMessage.includes("notify")) actions.push("Send alert");
    } else if (!baseConfig) {
      // New agent, extract actions
      if (lowerMessage.includes("email") || lowerMessage.includes("send")) actions.push("Send notification email");
      if (lowerMessage.includes("slack") || lowerMessage.includes("message")) actions.push("Send Slack message");
      if (lowerMessage.includes("alert") || lowerMessage.includes("notify")) actions.push("Send alert notification");
      if (lowerMessage.includes("summary") || lowerMessage.includes("report")) actions.push("Generate summary report");
      if (actions.length === 0) actions.push("Execute custom action");
    }

    // Check for condition modifications
    const amountMatch = message.match(/\$[\d,]+k?/i) || message.match(/over (\d+)/i);
    if (amountMatch) {
      const newCondition = `Amount threshold: ${amountMatch[0]}`;
      if (!conditions.includes(newCondition)) conditions.push(newCondition);
    }

    // Generate name if not from base
    if (!name) {
      const words = message.split(" ").filter(w => w.length > 3 && !["that", "this", "with", "from", "when", "every"].includes(w.toLowerCase()));
      name = words.slice(0, 4).join(" ").replace(/[^\w\s]/g, "") || "Custom Agent";
      name = name.charAt(0).toUpperCase() + name.slice(1);
    }

    return {
      name,
      description,
      trigger_type,
      trigger_config,
      actions,
      conditions: conditions.length > 0 ? conditions : undefined,
    };
  };

  const formatTrigger = (type: string, config: Record<string, any>) => {
    switch (type) {
      case "scheduled":
        return `⏰ Scheduled - ${config.description || config.schedule}`;
      case "event":
        return `⚡ Event-based - ${config.description || config.event || "Database changes"}`;
      case "conversation":
        return "💬 Chat command";
      default:
        return "👆 Manual - Run on demand";
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isProcessing) return;

    const userMessage = input.trim();
    setInput("");

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: userMessage,
    };
    setMessages((prev) => [...prev, userMsg]);

    // Check if user is confirming
    const isConfirmation = /^(yes|yep|yeah|correct|create|do it|looks good|perfect|go ahead)/i.test(userMessage);

    if (isConfirmation && pendingConfig) {
      setIsProcessing(true);
      try {
        const flowDefinition = pendingConfig.actions.map((action, index) => ({
          id: `action-${index}`,
          type: "action",
          label: action,
          config: { description: action },
        }));

        await onCreateAgent({
          name: pendingConfig.name,
          description: pendingConfig.description,
          trigger_type: pendingConfig.trigger_type,
          trigger_config: pendingConfig.trigger_config,
          flow_definition: flowDefinition,
        });

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: "assistant",
            content: `✅ Done! I have created **${pendingConfig.name}**.\n\nYour agent is now in draft mode. You can activate it from the agents list whenever you are ready.\n\nWant to create another agent?`,
          },
        ]);
        setPendingConfig(null);
        setSelectedTemplate(null);
      } catch (error) {
        toast.error("Failed to create agent");
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    // Check if user wants to start over
    if (/^(start over|reset|new|another|back)/i.test(userMessage)) {
      setPendingConfig(null);
      setSelectedTemplate(null);
      setShowTemplates(true);
      setMessages([]);
      return;
    }

    // Check if user wants to modify
    if (pendingConfig && /^(no|change|modify|actually|different|instead)/i.test(userMessage)) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: "assistant",
          content: "No problem! Tell me what you would like to change.",
        },
      ]);
      return;
    }

    // Process intent (new or modification)
    const response = await processUserIntent(userMessage, pendingConfig || undefined);
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        role: "assistant",
        content: response.content,
        agentConfig: response.agentConfig,
      },
    ]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!open) return null;

  // Template selection view
  if (showTemplates) {
    return (
      <div className="fixed inset-0 z-50 bg-background/98 backdrop-blur-xl flex flex-col animate-fade-in">
        {/* Header */}
        <div className="flex-shrink-0 border-b border-border/20 bg-background/50 backdrop-blur-lg">
          <div className="max-w-4xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 border border-newton-accent/30">
                  <Sparkles className="w-5 h-5 text-newton-accent" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">Create Agent</h2>
                  <p className="text-xs text-muted-foreground">Choose a template or start from scratch</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl">
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Templates */}
        <ScrollArea className="flex-1">
          <div className="max-w-4xl mx-auto px-6 py-8">
            {/* Start from scratch */}
            <button
              onClick={startFromScratch}
              className="w-full mb-8 p-6 rounded-2xl border-2 border-dashed border-newton-accent/30 hover:border-newton-accent/60 bg-newton-accent/5 hover:bg-newton-accent/10 transition-all text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 group-hover:from-newton-accent/30 group-hover:to-newton-primary/30 transition-colors">
                  <MessageSquare className="w-6 h-6 text-newton-accent" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Start from scratch</h3>
                  <p className="text-sm text-muted-foreground">Describe what you want in plain English</p>
                </div>
              </div>
            </button>

            {/* Template categories */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-muted-foreground mb-4">OR CHOOSE A TEMPLATE</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {agentTemplates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => selectTemplate(template)}
                  className="p-5 rounded-2xl border-2 border-border/50 hover:border-newton-accent/50 bg-card hover:bg-muted/30 transition-all text-left group"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-2.5 rounded-xl bg-muted group-hover:bg-newton-accent/10 transition-colors">
                      {template.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold">{template.name}</h4>
                        <Badge variant="secondary" className="text-xs">{template.category}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{template.description}</p>
                      <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                        {template.config.trigger_type === "scheduled" && (
                          <>
                            <Clock className="w-3 h-3" />
                            <span>{template.config.trigger_config.description}</span>
                          </>
                        )}
                        {template.config.trigger_type === "event" && (
                          <>
                            <Zap className="w-3 h-3" />
                            <span>{template.config.trigger_config.description}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </ScrollArea>
      </div>
    );
  }

  // Chat view
  return (
    <div className="fixed inset-0 z-50 bg-background/98 backdrop-blur-xl flex flex-col animate-fade-in">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-border/20 bg-background/50 backdrop-blur-lg">
        <div className="max-w-3xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setShowTemplates(true);
                  setMessages([]);
                  setPendingConfig(null);
                  setSelectedTemplate(null);
                }}
                className="rounded-xl"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <div className="p-2.5 rounded-2xl bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 border border-newton-accent/30">
                <Sparkles className="w-5 h-5 text-newton-accent" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">
                  {selectedTemplate ? `Customize: ${selectedTemplate.name}` : "Create Agent"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {selectedTemplate ? "Tell me what to change" : "Describe what you want"}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1" ref={scrollRef}>
        <div className="max-w-3xl mx-auto px-6 py-6 space-y-6">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}
            >
              {message.role === "assistant" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 flex items-center justify-center border border-newton-accent/30">
                  <Bot className="w-4 h-4 text-newton-accent" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  message.role === "user"
                    ? "bg-newton-accent text-newton-accent-foreground"
                    : "bg-muted/50 border border-border/50"
                }`}
              >
                <div className="text-sm whitespace-pre-wrap prose prose-sm dark:prose-invert max-w-none">
                  {message.content.split("\n").map((line, i) => {
                    if (line.startsWith("**") && line.endsWith("**")) {
                      return <p key={i} className="font-semibold my-1">{line.replace(/\*\*/g, "")}</p>;
                    }
                    if (line.startsWith("• ")) {
                      return <p key={i} className="ml-2 my-0.5">{line}</p>;
                    }
                    return <p key={i} className="my-1">{line}</p>;
                  })}
                </div>
              </div>
              {message.role === "user" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-muted flex items-center justify-center">
                  <User className="w-4 h-4 text-muted-foreground" />
                </div>
              )}
            </div>
          ))}

          {isProcessing && (
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 flex items-center justify-center border border-newton-accent/30">
                <Bot className="w-4 h-4 text-newton-accent" />
              </div>
              <div className="bg-muted/50 border border-border/50 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Thinking...
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="flex-shrink-0 border-t border-border/20 bg-background/50 backdrop-blur-lg">
        <div className="max-w-3xl mx-auto px-6 py-4">
          <div className="flex gap-3">
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                pendingConfig
                  ? "Say 'create' to use as-is, or describe changes..."
                  : "Describe what you want your agent to do..."
              }
              className="flex-1 min-h-[52px] max-h-32 rounded-2xl resize-none border-2 border-border hover:border-newton-accent/50 focus:border-newton-accent transition-colors"
              rows={1}
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isProcessing}
              size="icon"
              className="h-[52px] w-[52px] rounded-2xl bg-gradient-to-r from-newton-accent to-newton-primary hover:shadow-lg transition-all"
            >
              {isProcessing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </Button>
          </div>

          {pendingConfig && (
            <div className="flex flex-wrap gap-2 mt-3">
              <Badge
                variant="outline"
                className="cursor-pointer hover:bg-newton-accent/10 hover:border-newton-accent transition-colors"
                onClick={() => {
                  setInput("create");
                  setTimeout(handleSend, 100);
                }}
              >
                <Check className="w-3 h-3 mr-1" />
                Create agent
              </Badge>
              <Badge
                variant="outline"
                className="cursor-pointer hover:bg-muted transition-colors"
                onClick={() => setInput("change the trigger to daily at 8 AM")}
              >
                <Clock className="w-3 h-3 mr-1" />
                Change schedule
              </Badge>
              <Badge
                variant="outline"
                className="cursor-pointer hover:bg-muted transition-colors"
                onClick={() => setInput("also send a Slack notification")}
              >
                <MessageSquare className="w-3 h-3 mr-1" />
                Add Slack
              </Badge>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
