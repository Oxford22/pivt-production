import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Command, Send, Loader2, X, Sparkles, ChevronUp, History, Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useNewtonMemory } from "@/hooks/useNewtonMemory";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
  action?: any;
}

interface NewtonProps {
  variant?: "bar" | "panel";
  onClose?: () => void;
}

export function Newton({ variant = "bar", onClose }: NewtonProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(variant === "panel");
  const [showHistory, setShowHistory] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const memory = useNewtonMemory();

  // Keyboard shortcut: ⌘N or Ctrl+N to focus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "n" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (variant === "bar") {
          setExpanded(true);
          setTimeout(() => inputRef.current?.focus(), 100);
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [variant]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Add context message when route changes or load existing conversation
  useEffect(() => {
    const initializeConversation = async () => {
      if (!memory.currentConversation) {
        // No active conversation, show greeting
        if (messages.length === 0) {
          const contextMessage: Message = {
            role: "system",
            content: getContextualGreeting(),
            timestamp: Date.now(),
          };
          setMessages([contextMessage]);
        }
      } else {
        // Load existing conversation
        const loadedMessages = await memory.loadMessages(memory.currentConversation);
        setMessages(
          loadedMessages.map((msg) => ({
            role: msg.role,
            content: msg.content,
            timestamp: new Date(msg.created_at).getTime(),
            action: msg.action || undefined,
          }))
        );
      }
    };

    initializeConversation();
  }, [location.pathname, memory.currentConversation]);

  const getContextualGreeting = () => {
    const path = location.pathname;
    const greetings: Record<string, string> = {
      "/": "I can help you analyze your overview metrics, navigate to specific deals, or answer questions about your platform.",
      "/deals": "I can help you find specific deals, explain statuses, or create new transactions.",
      "/kyc": "I can help you review KYC documents, explain compliance requirements, or find flagged entities.",
      "/payments": "I can help you track payments, retry failed wires, or analyze payment patterns.",
      "/waterfall": "I can help you understand waterfall structures, approve distributions, or explain calculations.",
      "/liquidity": "I can help you analyze float, calculate early payout costs, or review secondary market offers.",
      "/audit": "I can help you search the audit trail, compare events, or export compliance reports.",
      "/messages": "I can help you find conversations, reference linked items, or draft secure messages.",
    };

    return greetings[path] || "Ask me anything about your operations, or tell me what you'd like to do.";
  };

  const getPageContext = () => {
    const path = location.pathname;
    const contexts: Record<string, string> = {
      "/": "dashboard overview",
      "/deals": "deals management",
      "/kyc": "KYC and compliance",
      "/payments": "payments execution",
      "/waterfall": "waterfall distributions",
      "/liquidity": "liquidity management",
      "/audit": "audit trail",
      "/messages": "secure messaging",
    };
    return contexts[path] || "general platform";
  };

  const processQuery = async (query: string) => {
    if (!query.trim()) return;

    // Ensure we have a conversation
    let conversationId = memory.currentConversation;
    if (!conversationId) {
      conversationId = await memory.createConversation(getPageContext());
      if (!conversationId) {
        toast.error("Failed to create conversation");
        return;
      }
    }

    // Add user message
    const userMessage: Message = {
      role: "user",
      content: query,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    // Save to database
    await memory.saveMessage(conversationId, "user", query);
    await memory.trackQuery(query);

    try {
      const { data, error } = await supabase.functions.invoke("newton-ai", {
        body: {
          query,
          context: getPageContext(),
          conversationId,
          history: messages.slice(-5), // Last 5 messages for context
        },
      });

      if (error) throw error;

      // Add assistant response
      const assistantMessage: Message = {
        role: "assistant",
        content: data.response,
        timestamp: Date.now(),
        action: data.action,
      };
      setMessages((prev) => [...prev, assistantMessage]);

      // Save to database
      await memory.saveMessage(conversationId, "assistant", data.response, data.action);

      // Execute any actions
      if (data.action) {
        executeAction(data.action);
      }

      // Reload conversations to update title/timestamp
      await memory.loadConversations();
    } catch (error) {
      console.error("Newton error:", error);
      toast.error("Failed to process query");
      
      // Add error message
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I encountered an error processing your request. Please try again.",
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const executeAction = (action: any) => {
    if (action.type === "navigate" && action.path) {
      setTimeout(() => {
        navigate(action.path);
        if (variant === "bar") {
          setExpanded(false);
        }
      }, 500);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processQuery(input);
  };

  const suggestedQueries = memory.preferences.frequently_used_queries.length > 0
    ? memory.preferences.frequently_used_queries.slice(0, 5)
    : [
        "Summarize KPIs for this week",
        "Show me pending approvals",
        "List all incomplete KYC verifications",
        "What's the total float on platform?",
        "Open Deal 142",
      ];

  // Bar variant (compact, expandable)
  if (variant === "bar") {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-50 pointer-events-none">
        <div className="max-w-4xl mx-auto px-4 pb-4 pointer-events-auto">
          {expanded && (
            <Card className="mb-2 border-border/40 bg-background/95 backdrop-blur-sm shadow-lg">
              <ScrollArea className="h-96 p-4" ref={scrollRef}>
                <div className="space-y-4">
                  {messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "flex gap-3",
                        msg.role === "user" && "justify-end"
                      )}
                    >
                      {msg.role === "assistant" && (
                        <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                          <Sparkles className="w-4 h-4 text-accent" />
                        </div>
                      )}
                      <div
                        className={cn(
                          "px-4 py-2 rounded-lg max-w-[80%]",
                          msg.role === "user"
                            ? "bg-accent text-accent-foreground"
                            : "bg-muted text-foreground"
                        )}
                      >
                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                        {msg.action && (
                          <Badge variant="outline" className="mt-2">
                            {msg.action.type}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
                        <Loader2 className="w-4 h-4 text-accent animate-spin" />
                      </div>
                      <div className="px-4 py-2 rounded-lg bg-muted">
                        <p className="text-sm text-muted-foreground">Thinking...</p>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </Card>
          )}

          <form onSubmit={handleSubmit} className="relative">
            <div className="relative flex items-center gap-2 bg-background border border-border/40 rounded-lg shadow-lg p-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 flex-shrink-0"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? (
                  <ChevronUp className="w-4 h-4 text-muted-foreground" />
                ) : (
                  <Sparkles className="w-4 h-4 text-accent" />
                )}
              </Button>
              <Input
                placeholder="Ask Newton..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent"
                ref={inputRef}
              />
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim() || loading}
                className="h-8 w-8 flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <div className="absolute -top-6 left-2 text-[10px] text-muted-foreground">
              <kbd className="px-1 bg-muted rounded text-[10px]">⌘N</kbd> to focus
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Panel variant (full page)
  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="border-b border-border/40 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h2 className="text-lg font-light tracking-tight text-foreground">Newton</h2>
              <p className="text-xs text-muted-foreground">
                At the top of your trust-and-execution stack
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* New conversation */}
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                const newId = await memory.createConversation(getPageContext());
                if (newId) {
                  setMessages([{
                    role: "system",
                    content: getContextualGreeting(),
                    timestamp: Date.now(),
                  }]);
                  toast.success("New conversation started");
                }
              }}
            >
              <Plus className="w-4 h-4 mr-2" />
              New
            </Button>

            {/* Conversation history */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <History className="w-4 h-4 mr-2" />
                  History
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <div className="p-2">
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    Recent Conversations
                  </p>
                  {memory.conversations.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-2">
                      No conversation history yet
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {memory.conversations.map((conv) => (
                        <div
                          key={conv.id}
                          className="flex items-center justify-between gap-2 p-2 rounded hover:bg-muted/50 group"
                        >
                          <button
                            onClick={async () => {
                              memory.setCurrentConversation(conv.id);
                              const msgs = await memory.loadMessages(conv.id);
                              setMessages(
                                msgs.map((msg) => ({
                                  role: msg.role,
                                  content: msg.content,
                                  timestamp: new Date(msg.created_at).getTime(),
                                  action: msg.action || undefined,
                                }))
                              );
                            }}
                            className="flex-1 text-left"
                          >
                            <p className="text-xs font-medium truncate">
                              {conv.title || "Untitled conversation"}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {new Date(conv.updated_at).toLocaleDateString()}
                            </p>
                          </button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 opacity-0 group-hover:opacity-100"
                            onClick={(e) => {
                              e.stopPropagation();
                              memory.deleteConversation(conv.id);
                            }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {onClose && (
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-6" ref={scrollRef}>
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={cn(
                "flex gap-4",
                msg.role === "user" && "justify-end"
              )}
            >
              {msg.role === "assistant" && (
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-5 h-5 text-accent" />
                </div>
              )}
              <div
                className={cn(
                  "px-4 py-3 rounded-lg max-w-[75%]",
                  msg.role === "user"
                    ? "bg-accent text-accent-foreground"
                    : msg.role === "system"
                    ? "bg-muted/50 text-muted-foreground"
                    : "bg-muted text-foreground"
                )}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                {msg.action && (
                  <Badge variant="outline" className="mt-2">
                    Action: {msg.action.type}
                  </Badge>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-accent animate-spin" />
              </div>
              <div className="px-4 py-3 rounded-lg bg-muted">
                <p className="text-sm text-muted-foreground">Processing your request...</p>
              </div>
            </div>
          )}

          {/* Suggested queries */}
          {messages.length <= 1 && !loading && (
            <div className="space-y-3 pt-6">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">
                Suggested queries:
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestedQueries.map((query, idx) => (
                  <Button
                    key={idx}
                    variant="outline"
                    size="sm"
                    onClick={() => processQuery(query)}
                    className="text-xs"
                  >
                    {query}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="border-t border-border/40 p-6">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
          <div className="flex items-center gap-2 bg-muted/30 border border-border/40 rounded-lg p-2">
            <Command className="w-4 h-4 text-muted-foreground ml-2" />
            <Input
              placeholder="Ask Newton anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent"
              autoFocus
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || loading}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
