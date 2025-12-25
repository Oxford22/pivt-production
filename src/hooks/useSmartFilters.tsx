import { useState, useEffect, useCallback } from "react";

interface FilterState {
  [key: string]: any;
}

interface FilterHistory {
  filters: FilterState;
  count: number;
  lastUsed: number;
}

interface SmartFiltersState {
  [context: string]: {
    history: FilterHistory[];
    current: FilterState;
  };
}

const STORAGE_KEY = "pivt_smart_filters";
const MAX_HISTORY = 5;

export function useSmartFilters(context: string) {
  const [state, setState] = useState<SmartFiltersState>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const [currentFilters, setCurrentFilters] = useState<FilterState>(
    state[context]?.current || {}
  );

  // Persist state
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Track filter usage
  const applyFilters = useCallback(
    (filters: FilterState) => {
      setCurrentFilters(filters);

      // Skip empty filters
      if (Object.keys(filters).length === 0) return;

      setState((prev) => {
        const contextData = prev[context] || { history: [], current: {} };
        const history = [...contextData.history];

        // Find if this exact filter combination exists
        const existingIndex = history.findIndex((h) =>
          JSON.stringify(h.filters) === JSON.stringify(filters)
        );

        if (existingIndex >= 0) {
          // Update existing
          history[existingIndex] = {
            filters,
            count: history[existingIndex].count + 1,
            lastUsed: Date.now(),
          };
        } else {
          // Add new
          history.push({
            filters,
            count: 1,
            lastUsed: Date.now(),
          });
        }

        // Sort by usage frequency and recency
        history.sort((a, b) => {
          const scoreA = a.count * 10 + (Date.now() - a.lastUsed) / (1000 * 60 * 60 * 24);
          const scoreB = b.count * 10 + (Date.now() - b.lastUsed) / (1000 * 60 * 60 * 24);
          return scoreB - scoreA;
        });

        // Keep only top combinations
        const trimmedHistory = history.slice(0, MAX_HISTORY);

        return {
          ...prev,
          [context]: {
            history: trimmedHistory,
            current: filters,
          },
        };
      });
    },
    [context]
  );

  // Get suggested filters based on history
  const getSuggestedFilters = useCallback((): FilterHistory[] => {
    return state[context]?.history || [];
  }, [context, state]);

  // Get the last used filters for this context
  const getLastUsedFilters = useCallback((): FilterState | null => {
    const contextData = state[context];
    if (!contextData || contextData.history.length === 0) return null;
    return contextData.history[0].filters;
  }, [context, state]);

  // Reset filters
  const resetFilters = useCallback(() => {
    setCurrentFilters({});
  }, []);

  // Get filter label for display
  const getFilterLabel = useCallback((filters: FilterState): string => {
    const entries = Object.entries(filters).filter(([_, value]) => value);
    if (entries.length === 0) return "All";
    
    return entries
      .map(([key, value]) => {
        // Convert camelCase to Title Case
        const label = key.replace(/([A-Z])/g, " $1").trim();
        const capitalizedLabel = label.charAt(0).toUpperCase() + label.slice(1);
        return `${capitalizedLabel}: ${value}`;
      })
      .join(", ");
  }, []);

  return {
    currentFilters,
    applyFilters,
    getSuggestedFilters,
    getLastUsedFilters,
    resetFilters,
    getFilterLabel,
  };
}

