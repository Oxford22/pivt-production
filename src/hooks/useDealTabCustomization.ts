import { useState, useCallback, useEffect } from 'react';

/**
 * Configuration for a customizable metric display
 */
export interface MetricConfig {
  id: string;
  label: string;
  visible: boolean;
  order: number;
  size: 'small' | 'medium' | 'large';
  color?: string;
}

/**
 * Configuration for a customizable section
 */
export interface SectionConfig {
  id: string;
  label: string;
  visible: boolean;
  collapsed: boolean;
  order: number;
}

/**
 * Configuration for display preferences
 */
export interface DisplayPreferences {
  compactNumbers: boolean;
  showTimestamps: boolean;
  autoRefresh: boolean;
  autoRefreshInterval: number; // seconds
  animationsEnabled: boolean;
  theme: 'system' | 'light' | 'dark';
}

/**
 * Full customization state for a deal tab
 */
export interface TabCustomization {
  metrics: MetricConfig[];
  sections: SectionConfig[];
  preferences: DisplayPreferences;
}

const DEFAULT_PREFERENCES: DisplayPreferences = {
  compactNumbers: true,
  showTimestamps: true,
  autoRefresh: false,
  autoRefreshInterval: 30,
  animationsEnabled: true,
  theme: 'system',
};

/**
 * Hook for managing deal tab customization
 * Persists settings to localStorage and provides methods for updating
 */
export function useDealTabCustomization(
  tabId: string,
  defaultMetrics: MetricConfig[] = [],
  defaultSections: SectionConfig[] = []
) {
  const storageKey = `pivt-tab-customization-${tabId}`;

  // Initialize state from localStorage or defaults
  const [customization, setCustomization] = useState<TabCustomization>(() => {
    if (typeof window === 'undefined') {
      return {
        metrics: defaultMetrics,
        sections: defaultSections,
        preferences: DEFAULT_PREFERENCES,
      };
    }

    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          metrics: parsed.metrics || defaultMetrics,
          sections: parsed.sections || defaultSections,
          preferences: { ...DEFAULT_PREFERENCES, ...parsed.preferences },
        };
      }
    } catch (e) {
      console.warn('Failed to load tab customization:', e);
    }

    return {
      metrics: defaultMetrics,
      sections: defaultSections,
      preferences: DEFAULT_PREFERENCES,
    };
  });

  // Persist to localStorage on changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKey, JSON.stringify(customization));
      } catch (e) {
        console.warn('Failed to save tab customization:', e);
      }
    }
  }, [customization, storageKey]);

  // Metric management
  const toggleMetricVisibility = useCallback((metricId: string) => {
    setCustomization(prev => ({
      ...prev,
      metrics: prev.metrics.map(m =>
        m.id === metricId ? { ...m, visible: !m.visible } : m
      ),
    }));
  }, []);

  const updateMetricOrder = useCallback((metricId: string, newOrder: number) => {
    setCustomization(prev => ({
      ...prev,
      metrics: prev.metrics.map(m =>
        m.id === metricId ? { ...m, order: newOrder } : m
      ),
    }));
  }, []);

  const updateMetricSize = useCallback((metricId: string, size: MetricConfig['size']) => {
    setCustomization(prev => ({
      ...prev,
      metrics: prev.metrics.map(m =>
        m.id === metricId ? { ...m, size } : m
      ),
    }));
  }, []);

  const reorderMetrics = useCallback((orderedIds: string[]) => {
    setCustomization(prev => ({
      ...prev,
      metrics: prev.metrics.map(m => ({
        ...m,
        order: orderedIds.indexOf(m.id),
      })),
    }));
  }, []);

  // Section management
  const toggleSectionVisibility = useCallback((sectionId: string) => {
    setCustomization(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.id === sectionId ? { ...s, visible: !s.visible } : s
      ),
    }));
  }, []);

  const toggleSectionCollapsed = useCallback((sectionId: string) => {
    setCustomization(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.id === sectionId ? { ...s, collapsed: !s.collapsed } : s
      ),
    }));
  }, []);

  const reorderSections = useCallback((orderedIds: string[]) => {
    setCustomization(prev => ({
      ...prev,
      sections: prev.sections.map(s => ({
        ...s,
        order: orderedIds.indexOf(s.id),
      })),
    }));
  }, []);

  // Preference management
  const updatePreference = useCallback(<K extends keyof DisplayPreferences>(
    key: K,
    value: DisplayPreferences[K]
  ) => {
    setCustomization(prev => ({
      ...prev,
      preferences: { ...prev.preferences, [key]: value },
    }));
  }, []);

  const updatePreferences = useCallback((updates: Partial<DisplayPreferences>) => {
    setCustomization(prev => ({
      ...prev,
      preferences: { ...prev.preferences, ...updates },
    }));
  }, []);

  // Reset to defaults
  const resetToDefaults = useCallback(() => {
    setCustomization({
      metrics: defaultMetrics,
      sections: defaultSections,
      preferences: DEFAULT_PREFERENCES,
    });
  }, [defaultMetrics, defaultSections]);

  // Computed values
  const visibleMetrics = customization.metrics
    .filter(m => m.visible)
    .sort((a, b) => a.order - b.order);

  const visibleSections = customization.sections
    .filter(s => s.visible)
    .sort((a, b) => a.order - b.order);

  return {
    // State
    customization,
    visibleMetrics,
    visibleSections,
    preferences: customization.preferences,

    // Metric actions
    toggleMetricVisibility,
    updateMetricOrder,
    updateMetricSize,
    reorderMetrics,

    // Section actions
    toggleSectionVisibility,
    toggleSectionCollapsed,
    reorderSections,

    // Preference actions
    updatePreference,
    updatePreferences,

    // Reset
    resetToDefaults,
  };
}

/**
 * Hook for auto-refresh functionality
 */
export function useAutoRefresh(
  enabled: boolean,
  intervalSeconds: number,
  onRefresh: () => Promise<void>
) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const interval = setInterval(async () => {
      setIsRefreshing(true);
      try {
        await onRefresh();
        setLastRefresh(new Date());
      } finally {
        setIsRefreshing(false);
      }
    }, intervalSeconds * 1000);

    return () => clearInterval(interval);
  }, [enabled, intervalSeconds, onRefresh]);

  const manualRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await onRefresh();
      setLastRefresh(new Date());
    } finally {
      setIsRefreshing(false);
    }
  }, [onRefresh]);

  return {
    isRefreshing,
    lastRefresh,
    manualRefresh,
  };
}

/**
 * Hook for managing expanded/collapsed state of multiple items
 */
export function useExpandedState(defaultExpanded: string[] = []) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set(defaultExpanded));

  const toggle = useCallback((id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const expand = useCallback((id: string) => {
    setExpanded(prev => new Set(prev).add(id));
  }, []);

  const collapse = useCallback((id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const expandAll = useCallback((ids: string[]) => {
    setExpanded(new Set(ids));
  }, []);

  const collapseAll = useCallback(() => {
    setExpanded(new Set());
  }, []);

  const isExpanded = useCallback((id: string) => expanded.has(id), [expanded]);

  return {
    expanded,
    toggle,
    expand,
    collapse,
    expandAll,
    collapseAll,
    isExpanded,
  };
}

/**
 * Hook for managing filter state
 */
export function useFilterState<T extends Record<string, any>>(defaultFilters: T) {
  const [filters, setFilters] = useState<T>(defaultFilters);

  const updateFilter = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
  }, [defaultFilters]);

  const hasActiveFilters = Object.entries(filters).some(
    ([key, value]) => value !== defaultFilters[key as keyof T]
  );

  return {
    filters,
    updateFilter,
    resetFilters,
    hasActiveFilters,
  };
}
