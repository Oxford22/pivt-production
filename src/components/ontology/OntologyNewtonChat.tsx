import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, X, Minimize2, Maximize2, Loader2, Lightbulb } from 'lucide-react';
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

interface OntologyNewtonChatProps {
  dealId: string;
  onHighlightObjects?: (objectIds: string[]) => void;
  onSelectObject?: (objectId: string) => void;
  initialQuery?: string;
}

const SUGGESTED_QUESTIONS = [
  "Who are the largest shareholders?",
  "Which recipients are missing wire instructions?",
  "What discrepancies need resolution?",
  "Show me the waterfall distribution",
  "Who is connected to escrow?",
];

export function OntologyNewtonChat({ 
  dealId, 
  onHighlightObjects,
  onSelectObject,
  initialQuery,
}: OntologyNewtonChatProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasProcessedInitialQuery = useRef(false);
  
  const { queryOntology, isProcessing, error } = useOntologyAI(dealId);
  const { findObjectById } = useOntology(dealId);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Handle initial query from context menu
  useEffect(() => {
    if (initialQuery && !hasProcessedInitialQuery.current) {
      hasProcessedInitialQuery.current = true;
      setIsMinimized(false);
      setInput(initialQuery);
      // Automatically send the query after a brief delay
      setTimeout(() => {
        setInput('');
        const userMessage: Message = {
          id: `user-${Date.now()}`,
          role: 'user',
          content: initialQuery,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, userMessage]);
        
        queryOntology(initialQuery).then(result => {
          const assistantMessage: Message = {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: result?.answer || 'I encountered an error processing your question. Please try again.',
            queryResult: result || undefined,
            timestamp: new Date(),
          };
          setMessages(prev => [...prev, assistantMessage]);
          
          if (result?.visualize?.data?.highlightObjects) {
            onHighlightObjects?.(result.visualize.data.highlightObjects);
          } else if (result?.supportingData) {
            onHighlightObjects?.(result.supportingData.map(d => d.objectId));
          }
        });
      }, 300);
    }
  }, [initialQuery, queryOntology, onHighlightObjects]);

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
          className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all"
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
      className={`fixed bottom-4 left-4 z-50 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300 ${
        isExpanded ? 'w-[500px] h-[600px]' : 'w-[380px] h-[420px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-slate-100 bg-slate-50/80 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg shadow-blue-500/20">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Newton</h3>
            <p className="text-[10px] text-slate-500 uppercase tracking-wide font-medium">Ontology Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-400 hover:text-slate-600"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-400 hover:text-slate-600"
            onClick={() => setIsMinimized(true)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea ref={scrollRef} className="flex-1 p-3" style={{ height: isExpanded ? '480px' : '300px' }}>
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="text-center py-6">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center mb-3">
                <Lightbulb className="h-6 w-6 text-blue-600" />
              </div>
              <p className="text-sm text-slate-600 font-medium">Ask me about this deal's data structure</p>
              <p className="text-xs text-slate-400 mt-1">I can analyze relationships and find insights</p>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide px-1">Suggestions</p>
              {SUGGESTED_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSuggestionClick(q)}
                  className="block w-full text-left text-sm p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 hover:border-slate-200 transition-colors text-slate-600"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3 ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  
                  {/* Query result visualization */}
                  {msg.queryResult?.visualize?.type === 'table' && msg.queryResult.visualize.data?.rows && (
                    <div className="mt-3 overflow-x-auto bg-white rounded-lg border border-slate-200">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50">
                            {msg.queryResult.visualize.data.columns?.map((col: string, i: number) => (
                              <th key={i} className="py-2 px-2.5 text-left font-semibold text-slate-600">{col}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {msg.queryResult.visualize.data.rows.map((row: any[], i: number) => (
                            <tr key={i} className="border-b border-slate-100 last:border-0">
                              {row.map((cell, j) => (
                                <td key={j} className="py-2 px-2.5 text-slate-700">{String(cell)}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Supporting data cards */}
                  {msg.queryResult?.supportingData && msg.queryResult.supportingData.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Related objects:</p>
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
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {msg.queryResult.followUpSuggestions.map((suggestion, i) => (
                        <Badge
                          key={i}
                          variant="outline"
                          className="text-[10px] cursor-pointer hover:bg-slate-200 transition-colors bg-white"
                          onClick={() => handleSuggestionClick(suggestion)}
                        >
                          {suggestion}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <span className={`text-[10px] mt-2 block ${msg.role === 'user' ? 'text-white/50' : 'text-slate-400'}`}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
            
            {isProcessing && (
              <div className="flex items-center gap-2 text-slate-400 p-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Analyzing ontology...</span>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Input */}
      <div className="p-3 border-t border-slate-100 bg-white">
        {error && (
          <p className="text-xs text-red-500 mb-2">{error}</p>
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
            className="flex-1 border-slate-200 bg-slate-50 focus:bg-white transition-colors rounded-xl"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isProcessing}
            className="rounded-xl bg-slate-900 hover:bg-slate-800 shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </motion.div>
  );
}
