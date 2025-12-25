import { useState, useEffect, useRef } from "react";
import { Send, MessageSquare, X, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NewtonLogo } from "@/components/NewtonLogo";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const quickActions = [
  { label: "Revenue insights", query: "Show me this month's revenue breakdown" },
  { label: "Customer analytics", query: "Analyze my customer segments" },
  { label: "Invoice status", query: "What's the status of pending invoices?" },
];

export function NewtonLiveDemo() {
  const [messages, setMessages] = useState<Array<{ role: string; content: string; timestamp?: Date }>>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === "/" && !isExpanded) {
        e.preventDefault();
        setIsExpanded(true);
        setTimeout(() => inputRef.current?.focus(), 100);
      }
      if (e.key === "Escape" && isExpanded) {
        setIsExpanded(false);
        setInput("");
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [isExpanded]);

  const handleSend = async (messageText?: string) => {
    const textToSend = messageText || input.trim();
    if (!textToSend) return;

    const userMessage = { role: "user", content: textToSend, timestamp: new Date() };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);
    setIsExpanded(false);

    try {
      const { data, error } = await supabase.functions.invoke("newton-demo", {
        body: { message: textToSend }
      });

      if (error) throw error;

      const aiMessage = { 
        role: "assistant", 
        content: data.reply,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error("Newton error:", error);
      toast({
        title: "Connection issue",
        description: "Unable to reach Newton. Please try again.",
        variant: "destructive"
      });
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: "I'm having trouble connecting right now. Please try again in a moment.",
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
    setInput("");
    setIsExpanded(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background py-20 px-4">
      <div className="max-w-4xl mx-auto px-4 w-full">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-4xl md:text-5xl font-light text-foreground mb-2">
              Experience Newton
            </h2>
            <p className="text-lg text-muted-foreground">
              Real AI-powered conversations. Press <kbd className="px-2 py-1 text-sm bg-muted rounded">/</kbd> to start.
            </p>
          </div>
          {messages.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleClear}
              className="gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Clear
            </Button>
          )}
        </div>
        
        <div className="glass-card rounded-2xl border border-glass-border p-8 min-h-[500px] flex flex-col relative">
          {/* Messages */}
          <div className="flex-1 space-y-6 mb-6 overflow-y-auto pb-32">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-6 animate-fade-in">
                <Sparkles className="h-16 w-16 text-newton-primary animate-breathing" />
                <div>
                  <h3 className="text-xl font-light text-foreground mb-2">Ask Newton anything</h3>
                  <p className="text-muted-foreground">Try these quick actions to get started</p>
                </div>
                <div className="flex flex-wrap gap-3 justify-center">
                  {quickActions.map((action) => (
                    <Button
                      key={action.label}
                      variant="outline"
                      onClick={() => handleSend(action.query)}
                      className="glass-card hover:bg-newton-primary/10 transition-colors"
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-4 ${
                  message.role === "user" ? "justify-end" : "justify-start"
                } animate-fade-in`}
              >
                {message.role === "assistant" && (
                  <div className="flex-shrink-0">
                    <NewtonLogo size={32} />
                  </div>
                )}
                
                <div className="flex flex-col gap-1">
                  <div
                    className={`rounded-2xl px-6 py-4 max-w-[80%] transition-all hover:shadow-lg ${
                      message.role === "user"
                        ? "bg-newton-primary text-white"
                        : "bg-muted text-foreground"
                    }`}
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                  </div>
                  {message.timestamp && (
                    <p className="text-xs text-muted-foreground px-2">
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                </div>
                
                {message.role === "user" && (
                  <div className="flex-shrink-0 w-8" />
                )}
              </div>
            ))}
            
            {isTyping && (
              <div className="flex gap-4 justify-start animate-fade-in">
                <div className="flex-shrink-0">
                  <NewtonLogo size={32} />
                </div>
                <div className="bg-muted rounded-2xl px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground">Newton is thinking</span>
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-newton-primary rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-newton-primary rounded-full animate-bounce [animation-delay:0.1s]" />
                      <div className="w-2 h-2 bg-newton-primary rounded-full animate-bounce [animation-delay:0.2s]" />
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Floating Expandable Input */}
          <div className="absolute bottom-4 left-4 right-4 z-50">
            {!isExpanded ? (
              <div className="space-y-3">
                {messages.length > 0 && (
                  <div className="flex gap-2 justify-center flex-wrap">
                    {quickActions.map((action) => (
                      <Button
                        key={action.label}
                        variant="outline"
                        size="sm"
                        onClick={() => handleSend(action.query)}
                        disabled={isTyping}
                        className="glass-card hover:bg-newton-primary/10 text-xs"
                      >
                        {action.label}
                      </Button>
                    ))}
                  </div>
                )}
                <Button
                  onClick={() => {
                    setIsExpanded(true);
                    setTimeout(() => inputRef.current?.focus(), 100);
                  }}
                  className="w-full h-14 bg-newton-primary hover:bg-newton-primary/90 text-white shadow-lg hover:shadow-xl transition-all group"
                >
                  <MessageSquare className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
                  Ask Newton anything...
                  <kbd className="ml-auto px-2 py-1 text-xs bg-white/20 rounded">/</kbd>
                </Button>
              </div>
            ) : (
              <div className="glass-card rounded-2xl border border-glass-border p-4 shadow-2xl bg-background/95 backdrop-blur-xl animate-scale-in">
                <div className="flex gap-3 items-start">
                  <Input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && !isTyping && handleSend()}
                    placeholder="Ask about revenue, customers, invoices..."
                    className="flex-1 bg-background border-newton-glass-border h-12"
                    disabled={isTyping}
                  />
                  <Button 
                    onClick={() => handleSend()}
                    disabled={!input.trim() || isTyping}
                    className="bg-newton-primary hover:bg-newton-primary/90 h-12 px-4"
                  >
                    <Send className="h-5 w-5" />
                  </Button>
                  <Button
                    onClick={() => {
                      setIsExpanded(false);
                      setInput("");
                    }}
                    variant="ghost"
                    className="h-12 px-3"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">Enter</kbd> to send • <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">Esc</kbd> to close
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
