import { useState, useEffect, useCallback } from 'react';
import type { OntologyFilters } from '@/components/ontology/OntologyFilterPanel';

export interface SavedView {
  id: string;
  name: string;
  createdAt: string;
  filters: OntologyFilters;
  viewMode: string;
  layoutMode: string;
  visibleTypes: string[];
}

const STORAGE_KEY = 'pivt-ontology-saved-views';

export function useSavedViews(dealId?: string) {
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  
  // Load saved views from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}-${dealId || 'global'}`);
      if (stored) {
        setSavedViews(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load saved views:', e);
    }
  }, [dealId]);

  // Persist to localStorage whenever savedViews changes
  useEffect(() => {
    try {
      localStorage.setItem(
        `${STORAGE_KEY}-${dealId || 'global'}`,
        JSON.stringify(savedViews)
      );
    } catch (e) {
      console.error('Failed to save views:', e);
    }
  }, [savedViews, dealId]);

  const saveView = useCallback((
    name: string,
    filters: OntologyFilters,
    viewMode: string,
    layoutMode: string,
    visibleTypes: Set<string>
  ): SavedView => {
    const newView: SavedView = {
      id: crypto.randomUUID(),
      name,
      createdAt: new Date().toISOString(),
      filters,
      viewMode,
      layoutMode,
      visibleTypes: Array.from(visibleTypes),
    };
    
    setSavedViews(prev => [newView, ...prev]);
    return newView;
  }, []);

  const deleteView = useCallback((viewId: string) => {
    setSavedViews(prev => prev.filter(v => v.id !== viewId));
  }, []);

  const renameView = useCallback((viewId: string, newName: string) => {
    setSavedViews(prev => 
      prev.map(v => v.id === viewId ? { ...v, name: newName } : v)
    );
  }, []);

  const updateView = useCallback((
    viewId: string,
    filters: OntologyFilters,
    viewMode: string,
    layoutMode: string,
    visibleTypes: Set<string>
  ) => {
    setSavedViews(prev =>
      prev.map(v =>
        v.id === viewId
          ? {
              ...v,
              filters,
              viewMode,
              layoutMode,
              visibleTypes: Array.from(visibleTypes),
            }
          : v
      )
    );
  }, []);

  return {
    savedViews,
    saveView,
    deleteView,
    renameView,
    updateView,
  };
}
