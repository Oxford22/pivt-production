import React, { useState, useRef, useEffect } from 'react';
import { Search, Sparkles, ArrowRight, X, Command } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface GraphFilter {
  type: 'node' | 'edge' | 'path';
  value: string;
  nodeIds?: string[];
}

interface NewtonCommandBarProps {
  onFilterGraph?: (query: string, filters: GraphFilter[]) => void;
  onExecuteAction?: (action: string) => void;
  onHighlightNodes?: (nodeIds: string[]) => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const SUGGESTIONS = [
  { text: 'Show distressed borrowers', icon: '🔴' },
  { text: 'Map Sequoia connections', icon: '🔗' },
  { text: 'Find covenant breaches', icon: '⚠️' },
  { text: 'Draft waiver letter', icon: '📝' },
];

const RECENT_QUERIES = [
  'Show all high-risk borrowers',
  'Trace capital flow from CalPERS',
  'Expand TechFlow relationships',
];

export const NewtonCommandBar: React.FC<NewtonCommandBarProps> = ({
  onFilterGraph,
  onExecuteAction,
  onHighlightNodes,
  isOpen: controlledIsOpen,
  onOpenChange,
}) => {
  const [internalExpanded, setInternalExpanded] = useState(false);
  
  // Support both controlled and uncontrolled modes
  const isExpanded = controlledIsOpen !== undefined ? controlledIsOpen : internalExpanded;
  const setIsExpanded = onOpenChange || setInternalExpanded;
  
  const [query, setQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsExpanded(true);
        setTimeout(() => inputRef.current?.focus(), 100);
      }
      if (e.key === '/' && !isExpanded && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        setIsExpanded(true);
        setTimeout(() => inputRef.current?.focus(), 100);
      }
      if (e.key === 'Escape') {
        setIsExpanded(false);
        setQuery('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isExpanded]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsProcessing(true);

    // Simulate processing - in production this would call Newton AI
    await new Promise(resolve => setTimeout(resolve, 800));

    // Parse query for actions vs filters
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.startsWith('draft') || lowerQuery.startsWith('create') || lowerQuery.startsWith('generate')) {
      onExecuteAction?.(query);
    } else if (lowerQuery.includes('show') || lowerQuery.includes('find') || lowerQuery.includes('map')) {
      onFilterGraph?.(query, [{ type: 'node', value: query }]);
    } else {
      onHighlightNodes?.([]);
    }

    setIsProcessing(false);
    setIsExpanded(false);
    setQuery('');
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    inputRef.current?.focus();
  };

  // Only render the floating button in uncontrolled mode
  const showFloatingButton = controlledIsOpen === undefined;

  return (
    <>
      {/* Collapsed State - Only show in uncontrolled mode */}
      <AnimatePresence>
        {showFloatingButton && !isExpanded && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => setIsExpanded(true)}
            className={cn(
              "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40",
              "flex flex-col items-center gap-2 px-6 py-4",
              "bg-slate-900/60 backdrop-blur-2xl",
              "border border-cyan-500/30 rounded-2xl",
              "shadow-[0_0_60px_rgba(34,211,238,0.15)]",
              "hover:border-cyan-400/50 hover:shadow-[0_0_80px_rgba(34,211,238,0.25)]",
              "transition-all duration-300 group"
            )}
          >
            {/* Brain Glow Ring */}
            <div className="relative">
              <motion.div
                className="absolute inset-0 rounded-full bg-cyan-500/20 blur-xl"
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
              <div className="relative w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
            </div>
            
            <div className="text-center">
              <span className="text-white font-medium text-sm block">Newton Intelligence</span>
              <span className="text-cyan-400/70 text-[10px] font-mono uppercase tracking-wider">Ontology Brain</span>
            </div>
            
            <kbd className="flex items-center gap-1 px-2 py-1 text-[10px] font-mono text-slate-400 bg-slate-800/50 rounded-lg border border-slate-700/50">
              <Command className="h-2.5 w-2.5" />K to query
            </kbd>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Expanded State - Full Command Bar */}
      <AnimatePresence>
        {isExpanded && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExpanded(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            />

            {/* Command Bar */}
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className={cn(
                "fixed top-[10%] left-1/2 -translate-x-1/2 z-50",
                "w-[90vw] max-w-[640px]",
                "bg-slate-900/95 backdrop-blur-xl",
                "border border-slate-700/50 rounded-2xl",
                "shadow-2xl shadow-black/50 overflow-hidden"
              )}
            >
              {/* Input Area */}
              <form onSubmit={handleSubmit} className="relative">
                <div className="flex items-center gap-3 p-4 border-b border-slate-700/50">
                  {isProcessing ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    >
                      <Sparkles className="h-5 w-5 text-cyan-400" />
                    </motion.div>
                  ) : (
                    <Search className="h-5 w-5 text-slate-500" />
                  )}
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ask Newton to map relationships, analyze covenants, or find risks..."
                    className={cn(
                      "flex-1 bg-transparent text-white text-base",
                      "placeholder:text-slate-500 outline-none"
                    )}
                    autoFocus
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="p-1 text-slate-500 hover:text-slate-300"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!query.trim() || isProcessing}
                    className={cn(
                      "p-2 rounded-lg transition-colors",
                      query.trim() && !isProcessing
                        ? "bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30"
                        : "bg-slate-800 text-slate-600"
                    )}
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>

              {/* Suggestions */}
              <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
                {/* Quick Actions */}
                <div>
                  <p className="text-[10px] font-mono uppercase text-slate-500 mb-2">Quick Actions</p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((s, i) => (
                      <button
                        key={i}
                        onClick={() => handleSuggestionClick(s.text)}
                        className={cn(
                          "flex items-center gap-2 px-3 py-1.5",
                          "bg-slate-800/50 hover:bg-slate-700/50",
                          "border border-slate-700/50 rounded-full",
                          "text-sm text-slate-300 transition-colors"
                        )}
                      >
                        <span>{s.icon}</span>
                        <span>{s.text}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recent */}
                <div>
                  <p className="text-[10px] font-mono uppercase text-slate-500 mb-2">Recent</p>
                  <div className="space-y-1">
                    {RECENT_QUERIES.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => handleSuggestionClick(q)}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2",
                          "hover:bg-slate-800/50 rounded-lg",
                          "text-sm text-slate-400 text-left transition-colors"
                        )}
                      >
                        <Search className="h-3.5 w-3.5 text-slate-600" />
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Keyboard Hints */}
                <div className="flex items-center gap-4 pt-2 border-t border-slate-800">
                  <span className="text-[10px] text-slate-600">
                    <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-500">↵</kbd> to search
                  </span>
                  <span className="text-[10px] text-slate-600">
                    <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-500">esc</kbd> to close
                  </span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default NewtonCommandBar;
