import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, X, Minimize2, Maximize2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useOntologyAI, QueryResult } from '@/hooks/useOntologyAI';
import { ObjectCard } from './ObjectCard';
import { useOntology } from '@/hooks/useOntology';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  queryResult?: QueryResult;
  timestamp: Date;
}

interface NewtonOntologyChatProps {
  dealId: string;
  onHighlightObjects?: (objectIds: string[]) => void;
  onSelectObject?: (objectId: string) => void;
}

const SUGGESTED_QUESTIONS = [
  "Who are the largest shareholders?",
  "Which recipients are missing wire instructions?",
  "What discrepancies need resolution?",
  "Show me the waterfall distribution",
  "Who has pending KYC verification?",
];

export function NewtonOntologyChat({ 
  dealId, 
  onHighlightObjects,
  onSelectObject 
}: NewtonOntologyChatProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { queryOntology, isProcessing, error } = useOntologyAI(dealId);
  const { findObjectById } = useOntology(dealId);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isProcessing) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');

    const result = await queryOntology(input.trim());

    const assistantMessage: Message = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: result?.answer || 'I encountered an error processing your question. Please try again.',
      queryResult: result || undefined,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, assistantMessage]);

    // Highlight relevant objects on the graph
    if (result?.visualize?.data?.highlightObjects) {
      onHighlightObjects?.(result.visualize.data.highlightObjects);
    } else if (result?.supportingData) {
      onHighlightObjects?.(result.supportingData.map(d => d.objectId));
    }
  };

  const handleSuggestionClick = (question: string) => {
    setInput(question);
  };

  if (isMinimized) {
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="fixed bottom-4 left-4 z-50"
      >
        <Button
          onClick={() => setIsMinimized(false)}
          className="h-14 w-14 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg hover:shadow-xl"
        >
          <Sparkles className="h-6 w-6" />
        </Button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className={`fixed bottom-4 left-4 z-50 bg-card border border-border rounded-xl shadow-2xl overflow-hidden transition-all duration-300 ${
        isExpanded ? 'w-[500px] h-[600px]' : 'w-[380px] h-[400px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-border bg-muted/50">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Newton</h3>
            <p className="text-xs text-muted-foreground">Ontology Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setIsMinimized(true)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea ref={scrollRef} className="flex-1 p-3" style={{ height: isExpanded ? '480px' : '280px' }}>
        {messages.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground text-center py-4">
              Ask me anything about this deal's data structure
            </p>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-medium">Suggested questions:</p>
              {SUGGESTED_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSuggestionClick(q)}
                  className="block w-full text-left text-sm p-2 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg p-3 ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  
                  {/* Query result visualization */}
                  {msg.queryResult?.visualize?.type === 'table' && msg.queryResult.visualize.data?.rows && (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-border">
                            {msg.queryResult.visualize.data.columns?.map((col: string, i: number) => (
                              <th key={i} className="py-1 px-2 text-left font-medium">{col}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {msg.queryResult.visualize.data.rows.map((row: any[], i: number) => (
                            <tr key={i} className="border-b border-border/50">
                              {row.map((cell, j) => (
                                <td key={j} className="py-1 px-2">{String(cell)}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Supporting data cards */}
                  {msg.queryResult?.supportingData && msg.queryResult.supportingData.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">Related objects:</p>
                      {msg.queryResult.supportingData.slice(0, 3).map((item) => {
                        const obj = findObjectById(item.objectId);
                        if (!obj) return null;
                        return (
                          <ObjectCard
                            key={item.objectId}
                            object={obj}
                            compact
                            onClick={() => onSelectObject?.(item.objectId)}
                          />
                        );
                      })}
                    </div>
                  )}

                  {/* Follow-up suggestions */}
                  {msg.queryResult?.followUpSuggestions && msg.queryResult.followUpSuggestions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {msg.queryResult.followUpSuggestions.map((suggestion, i) => (
                        <Badge
                          key={i}
                          variant="outline"
                          className="text-xs cursor-pointer hover:bg-muted"
                          onClick={() => handleSuggestionClick(suggestion)}
                        >
                          {suggestion}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <span className="text-xs opacity-50 mt-1 block">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
            
            {isProcessing && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Analyzing ontology...</span>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Input */}
      <div className="p-3 border-t border-border bg-background">
        {error && (
          <p className="text-xs text-destructive mb-2">{error}</p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about the deal structure..."
            disabled={isProcessing}
            className="flex-1"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isProcessing}
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </motion.div>
  );
}
