/**
 * SpotlightSearch Component
 * 
 * Apple Spotlight-like search that filters and highlights items
 * Everything else fades to 30% when searching
 */

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Command, ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { COLORS } from './colors';

export interface SearchableItem {
  id: string;
  type: 'party' | 'document' | 'money' | 'problem' | 'deal';
  name: string;
  searchableText: string;
  metadata?: Record<string, string | number>;
}

export interface SpotlightSearchProps {
  items: SearchableItem[];
  onSearch: (query: string, matchedIds: string[]) => void;
  onSelect?: (item: SearchableItem) => void;
  placeholder?: string;
  showSuggestions?: boolean;
  className?: string;
}

interface SearchSuggestion {
  query: string;
  label: string;
  icon?: React.ReactNode;
}

const DEFAULT_SUGGESTIONS: SearchSuggestion[] = [
  { query: 'blocked', label: 'Show blocked items' },
  { query: 'pending', label: 'Show pending items' },
  { query: 'high severity', label: 'Show high severity issues' },
  { query: 'unverified', label: 'Show unverified parties' },
];

export function SpotlightSearch({
  items,
  onSearch,
  onSelect,
  placeholder = 'Search anything...',
  showSuggestions = true,
  className,
}: SpotlightSearchProps) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Filter items based on query
  const matchedItems = useMemo(() => {
    if (!query.trim()) return [];
    
    const lowerQuery = query.toLowerCase();
    return items.filter(item => 
      item.searchableText.toLowerCase().includes(lowerQuery) ||
      item.name.toLowerCase().includes(lowerQuery)
    );
  }, [items, query]);
  
  // Get matched IDs for parent component
  const matchedIds = useMemo(() => matchedItems.map(item => item.id), [matchedItems]);
  
  // Notify parent of search changes
  useEffect(() => {
    onSearch(query, matchedIds);
  }, [query, matchedIds, onSearch]);
  
  // Handle keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!showSuggestions || matchedItems.length === 0) return;
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < matchedItems.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : matchedItems.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && matchedItems[selectedIndex]) {
          onSelect?.(matchedItems[selectedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setQuery('');
        inputRef.current?.blur();
        break;
    }
  }, [matchedItems, selectedIndex, onSelect, showSuggestions]);
  
  // Clear search
  const handleClear = useCallback(() => {
    setQuery('');
    setSelectedIndex(-1);
    inputRef.current?.focus();
  }, []);
  
  // Apply suggestion
  const handleSuggestion = useCallback((suggestion: SearchSuggestion) => {
    setQuery(suggestion.query);
    inputRef.current?.focus();
  }, []);
  
  // Get type color
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'party': return COLORS.party;
      case 'document': return COLORS.document;
      case 'money': return COLORS.money;
      case 'problem': return COLORS.problem;
      case 'deal': return COLORS.deal;
      default: return COLORS.textSecondary;
    }
  };
  
  return (
    <div className={cn("relative", className)}>
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <Input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 200)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            "pl-10 pr-10 h-12 text-lg border-gray-200 transition-all",
            "focus:border-blue-500 focus:ring-2 focus:ring-blue-100",
            isFocused && "shadow-lg"
          )}
        />
        
        {/* Clear button */}
        {query && (
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
            onClick={handleClear}
          >
            <X className="w-4 h-4" />
          </Button>
        )}
        
        {/* Keyboard shortcut hint */}
        {!query && !isFocused && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-gray-400">
            <Command className="w-3 h-3" />
            <span className="text-xs">K</span>
          </div>
        )}
      </div>
      
      {/* Dropdown Results */}
      <AnimatePresence>
        {isFocused && (query || showSuggestions) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden z-50"
          >
            {/* Search Results */}
            {query && matchedItems.length > 0 && (
              <div className="max-h-80 overflow-y-auto">
                <div className="px-3 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50">
                  {matchedItems.length} result{matchedItems.length !== 1 ? 's' : ''}
                </div>
                {matchedItems.slice(0, 10).map((item, index) => (
                  <button
                    key={item.id}
                    onClick={() => onSelect?.(item)}
                    className={cn(
                      "w-full px-4 py-3 flex items-center gap-3 text-left transition-colors",
                      "hover:bg-gray-50",
                      selectedIndex === index && "bg-blue-50"
                    )}
                  >
                    <div 
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: getTypeColor(item.type) }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 truncate">{item.name}</div>
                      <div className="text-xs text-gray-500 capitalize">{item.type}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-400" />
                  </button>
                ))}
                {matchedItems.length > 10 && (
                  <div className="px-4 py-2 text-xs text-gray-500 bg-gray-50">
                    +{matchedItems.length - 10} more results
                  </div>
                )}
              </div>
            )}
            
            {/* No Results */}
            {query && matchedItems.length === 0 && (
              <div className="px-4 py-8 text-center">
                <div className="text-gray-400 mb-2">No results found</div>
                <div className="text-sm text-gray-500">
                  Try searching for parties, documents, or amounts
                </div>
              </div>
            )}
            
            {/* Suggestions (when no query) */}
            {!query && showSuggestions && (
              <div>
                <div className="px-3 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50">
                  Suggestions
                </div>
                {DEFAULT_SUGGESTIONS.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => handleSuggestion(suggestion)}
                    className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-gray-50 transition-colors"
                  >
                    <Search className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-700">{suggestion.label}</span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================================================
// HOOK FOR SEARCH STATE
// ============================================================================

export interface UseSpotlightSearchResult {
  query: string;
  matchedIds: string[];
  isItemHighlighted: (id: string) => boolean;
  isItemFaded: (id: string) => boolean;
  setSearchState: (query: string, matchedIds: string[]) => void;
  clearSearch: () => void;
}

export function useSpotlightSearch(): UseSpotlightSearchResult {
  const [query, setQuery] = useState('');
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  
  const setSearchState = useCallback((newQuery: string, newMatchedIds: string[]) => {
    setQuery(newQuery);
    setMatchedIds(newMatchedIds);
  }, []);
  
  const clearSearch = useCallback(() => {
    setQuery('');
    setMatchedIds([]);
  }, []);
  
  const isItemHighlighted = useCallback((id: string) => {
    if (!query) return false;
    return matchedIds.includes(id);
  }, [query, matchedIds]);
  
  const isItemFaded = useCallback((id: string) => {
    if (!query) return false;
    return !matchedIds.includes(id);
  }, [query, matchedIds]);
  
  return {
    query,
    matchedIds,
    isItemHighlighted,
    isItemFaded,
    setSearchState,
    clearSearch,
  };
}
