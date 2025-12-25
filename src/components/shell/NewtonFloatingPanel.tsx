import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, X, Minus, Send, Paperclip, 
  ExternalLink, FileText, AlertTriangle,
  Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useNewtonChat, ChatMessage } from '@/hooks/useNewtonChat';

function NewtonMessageContent({ message }: { message: ChatMessage }) {
  if (message.type === 'table' && message.data) {
    return (
      <div className="space-y-3">
        <p className="text-sm">{message.content}</p>
        
        <div className="bg-background/50 rounded-lg border overflow-hidden">
          <div className="px-3 py-2 border-b bg-muted/50">
            <span className="font-medium text-sm">{message.data.title}</span>
          </div>
          
          {message.data.rows && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-muted/30">
                    {Object.keys(message.data.rows[0]).map((key) => (
                      <th key={key} className="px-3 py-2 text-left font-medium capitalize">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {message.data.rows.map((row: any, i: number) => (
                    <tr key={i} className="border-b last:border-0">
                      {Object.entries(row).map(([key, value]: [string, any], j) => (
                        <td key={j} className={cn(
                          "px-3 py-2 font-mono",
                          key === 'status' && value === 'compliant' && 'text-emerald-500',
                          key === 'status' && value === 'warning' && 'text-amber-500',
                          key === 'status' && value === 'breach' && 'text-red-500',
                          key === 'impact' && value === 'Breach' && 'text-amber-500',
                          key === 'impact' && value === 'Severe' && 'text-red-500',
                        )}>
                          {String(value)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          
          {message.data.warning && (
            <div className="px-3 py-2 bg-amber-500/10 border-t flex items-center gap-2 text-amber-500 text-xs">
              <AlertTriangle className="h-3 w-3" />
              {message.data.warning}
            </div>
          )}
          
          {message.data.summary && (
            <div className="px-3 py-2 bg-muted/30 border-t text-xs text-muted-foreground">
              {message.data.summary}
            </div>
          )}
        </div>
        
        {message.sources && message.sources.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {message.sources.map((source, i) => (
              <Button key={i} variant="ghost" size="sm" className="h-6 text-xs text-muted-foreground hover:text-primary">
                <FileText className="h-3 w-3 mr-1" />
                {source.label}{source.page && `, p.${source.page}`}
                <ExternalLink className="h-3 w-3 ml-1" />
              </Button>
            ))}
          </div>
        )}
        
        {message.actions && message.actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.actions.map((action, i) => (
              <Button 
                key={i} 
                variant={action.variant === 'destructive' ? 'destructive' : 'outline'} 
                size="sm" 
                className="h-7 text-xs"
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (message.type === 'document' && message.data) {
    return (
      <div className="space-y-3">
        <p className="text-sm">{message.content}</p>
        
        <div className="bg-background/50 rounded-lg border overflow-hidden">
          <div className="px-3 py-2 border-b bg-muted/50 flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <span className="font-medium text-sm">{message.data.title}</span>
            <Badge variant="outline" className="ml-auto text-xs">{message.data.status}</Badge>
          </div>
          
          <div className="p-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Borrower:</span>
              <span className="font-medium">{message.data.borrower}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Covenant:</span>
              <span className="font-medium">{message.data.covenant}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Period:</span>
              <span className="font-medium">{message.data.period}</span>
            </div>
          </div>
        </div>
        
        {message.actions && (
          <div className="flex flex-wrap gap-2">
            {message.actions.map((action, i) => (
              <Button key={i} variant="outline" size="sm" className="h-7 text-xs">
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (message.type === 'action' && message.data) {
    return (
      <div className="space-y-3">
        <p className="text-sm">{message.content}</p>
        
        <div className="bg-background/50 rounded-lg border overflow-hidden">
          <div className="px-3 py-2 border-b bg-muted/50">
            <span className="font-medium text-sm">{message.data.title}</span>
          </div>
          
          {message.data.lps && (
            <div className="divide-y">
              {message.data.lps.map((lp: any, i: number) => (
                <div key={i} className="px-3 py-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-medium">{lp.name}</span>
                    <span className="text-muted-foreground ml-2">{lp.commitment}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Avg: {lp.avgDays} days</span>
                    <Badge variant={
                      lp.riskLevel === 'high' ? 'destructive' : 
                      lp.riskLevel === 'medium' ? 'secondary' : 'outline'
                    } className="text-xs">
                      {lp.riskLevel}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {message.data.recommendation && (
            <div className="px-3 py-2 bg-primary/5 border-t text-xs flex items-center gap-2">
              <Zap className="h-3 w-3 text-primary" />
              {message.data.recommendation}
            </div>
          )}
        </div>
        
        {message.actions && (
          <div className="flex flex-wrap gap-2">
            {message.actions.map((action, i) => (
              <Button 
                key={i} 
                variant={i === 0 ? 'default' : 'outline'} 
                size="sm" 
                className="h-7 text-xs"
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return <p className="text-sm whitespace-pre-wrap">{message.content}</p>;
}

export function NewtonFloatingPanel() {
  const {
    messages,
    isOpen,
    setIsOpen,
    isTyping,
    typingStatus,
    notifications,
    context,
    suggestions,
    sendMessage,
    clearMessages,
    dismissNotifications,
  } = useNewtonChat();

  const [input, setInput] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage(input.trim());
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    sendMessage(suggestion);
  };

  const handleOpen = () => {
    setIsOpen(true);
    setIsMinimized(false);
    dismissNotifications();
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-6 right-6 z-50"
          >
            <Button
              onClick={handleOpen}
              className={cn(
                "h-14 w-14 rounded-full shadow-lg",
                "bg-gradient-to-br from-emerald-500 to-blue-600 hover:from-emerald-400 hover:to-blue-500",
                "transition-transform hover:scale-105"
              )}
            >
              <Sparkles className="h-6 w-6 text-white" />
            </Button>
            
            {notifications > 0 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1"
              >
                <span className="relative flex h-5 w-5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex items-center justify-center h-5 w-5 rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {notifications}
                  </span>
                </span>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.9 }}
            animate={{ 
              opacity: 1, 
              y: 0, 
              scale: 1,
              height: isMinimized ? 'auto' : '70vh',
            }}
            exit={{ opacity: 0, y: 100, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={cn(
              "fixed bottom-6 right-6 z-50",
              "w-96 max-h-[70vh] rounded-2xl",
              "bg-card border shadow-2xl",
              "flex flex-col overflow-hidden"
            )}
          >
            {/* Header */}
            <div className="flex-shrink-0 px-4 py-3 border-b bg-muted/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center">
                    <Sparkles className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">NEWTON</span>
                      <Badge variant="outline" className="text-[10px] h-4">v2.1</Badge>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Connected to Ontology
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7"
                    onClick={() => setIsMinimized(!isMinimized)}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7"
                    onClick={() => setIsOpen(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Context Bar */}
                <div className="flex-shrink-0 px-4 py-2 border-b bg-muted/20 flex items-center gap-2 text-xs">
                  <Badge variant="secondary" className="font-normal">
                    {context.page}
                  </Badge>
                  {context.entity && (
                    <Badge variant="outline" className="font-normal">
                      {context.entityType}: {context.entity}
                    </Badge>
                  )}
                </div>

                {/* Messages Area */}
                <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                  <div className="space-y-4">
                    {/* Suggestions (show when no messages) */}
                    {messages.length === 0 && (
                      <div className="space-y-3">
                        <p className="text-xs text-muted-foreground">Suggested actions:</p>
                        <div className="flex flex-wrap gap-2">
                          {suggestions.map((suggestion, i) => (
                            <Button
                              key={i}
                              variant="outline"
                              size="sm"
                              className="h-auto py-1.5 px-3 text-xs font-normal whitespace-normal text-left"
                              onClick={() => handleSuggestionClick(suggestion)}
                            >
                              {suggestion}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Messages */}
                    {messages.map((message) => (
                      <motion.div
                        key={message.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn(
                          "flex gap-2",
                          message.role === 'user' && "justify-end"
                        )}
                      >
                        {message.role === 'newton' && (
                          <div className="h-6 w-6 rounded-md bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <Sparkles className="h-3 w-3 text-white" />
                          </div>
                        )}
                        
                        <div className={cn(
                          "max-w-[85%] rounded-xl px-3 py-2",
                          message.role === 'user' 
                            ? "bg-primary text-primary-foreground" 
                            : "bg-muted"
                        )}>
                          <NewtonMessageContent message={message} />
                        </div>
                      </motion.div>
                    ))}

                    {/* Typing Indicator */}
                    {isTyping && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex gap-2"
                      >
                        <div className="h-6 w-6 rounded-md bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center flex-shrink-0">
                          <Sparkles className="h-3 w-3 text-white animate-pulse" />
                        </div>
                        <div className="bg-muted rounded-xl px-3 py-2">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <div className="flex gap-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                            <span>{typingStatus}</span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </ScrollArea>

                {/* Input Area */}
                <div className="flex-shrink-0 p-3 border-t bg-muted/20">
                  <div className="flex items-end gap-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                      <Paperclip className="h-4 w-4" />
                    </Button>
                    
                    <Textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Ask NEWTON anything..."
                      className="min-h-[36px] max-h-[120px] resize-none text-sm"
                      rows={1}
                    />
                    
                    <Button 
                      size="icon" 
                      className="h-8 w-8 flex-shrink-0"
                      onClick={handleSend}
                      disabled={!input.trim() || isTyping}
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>Press Enter to send, Shift+Enter for new line</span>
                    {messages.length > 0 && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-5 text-[10px] px-2"
                        onClick={clearMessages}
                      >
                        Clear chat
                      </Button>
                    )}
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
