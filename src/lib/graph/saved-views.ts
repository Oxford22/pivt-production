/**
 * Saved Views and Presets System for PIVT Knowledge Graph
 * Allows users to save, load, and share graph configurations
 */

import { Node, Edge, Viewport } from 'reactflow';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { LayoutOptions, LAYOUT_PRESETS } from './elk-layout';
import { FilterCriteria } from './search-filter';

// ============================================================================
// TYPES
// ============================================================================

export type ViewCategory = 
  | 'deal_overview'
  | 'party_relationships'
  | 'document_lineage'
  | 'payment_waterfall'
  | 'discrepancy_focus'
  | 'closing_workflow'
  | 'custom';

export interface SavedView {
  id: string;
  name: string;
  description?: string;
  category: ViewCategory;
  
  // Graph state
  viewport: Viewport;
  layoutOptions: LayoutOptions;
  
  // Filtering
  searchQuery?: string;
  filterCriteria?: FilterCriteria;
  highlightedNodeIds?: string[];
  
  // Display options
  showLabels: boolean;
  showMetrics: boolean;
  showConfidence: boolean;
  showDiscrepancies: boolean;
  compactMode: boolean;
  
  // Node visibility
  visibleNodeTypes: string[];
  collapsedNodeIds?: string[];
  
  // Metadata
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  isDefault?: boolean;
  isShared?: boolean;
}

export interface ViewPreset {
  id: string;
  name: string;
  description: string;
  category: ViewCategory;
  icon: string;
  layoutOptions: LayoutOptions;
  filterCriteria?: FilterCriteria;
  visibleNodeTypes: string[];
  displayOptions: {
    showLabels: boolean;
    showMetrics: boolean;
    showConfidence: boolean;
    showDiscrepancies: boolean;
    compactMode: boolean;
  };
}

// ============================================================================
// DEFAULT PRESETS
// ============================================================================

/**
 * Built-in view presets that analysts use repeatedly
 */
export const VIEW_PRESETS: ViewPreset[] = [
  {
    id: 'deal-overview',
    name: 'Deal Overview',
    description: 'High-level view of the entire deal structure',
    category: 'deal_overview',
    icon: '🏢',
    layoutOptions: LAYOUT_PRESETS.dealHierarchy,
    visibleNodeTypes: ['deal', 'party', 'document', 'metric'],
    displayOptions: {
      showLabels: true,
      showMetrics: true,
      showConfidence: false,
      showDiscrepancies: true,
      compactMode: false,
    },
  },
  {
    id: 'party-network',
    name: 'Party Relationships',
    description: 'Focus on parties and their relationships',
    category: 'party_relationships',
    icon: '👥',
    layoutOptions: LAYOUT_PRESETS.partyNetwork,
    filterCriteria: {
      nodeTypes: ['deal', 'party'],
    },
    visibleNodeTypes: ['deal', 'party'],
    displayOptions: {
      showLabels: true,
      showMetrics: false,
      showConfidence: false,
      showDiscrepancies: false,
      compactMode: false,
    },
  },
  {
    id: 'document-lineage',
    name: 'Document Lineage',
    description: 'Track document sources and extracted data',
    category: 'document_lineage',
    icon: '📄',
    layoutOptions: LAYOUT_PRESETS.documentLineage,
    filterCriteria: {
      nodeTypes: ['deal', 'document', 'metric'],
    },
    visibleNodeTypes: ['deal', 'document', 'metric'],
    displayOptions: {
      showLabels: true,
      showMetrics: false,
      showConfidence: true,
      showDiscrepancies: true,
      compactMode: false,
    },
  },
  {
    id: 'payment-waterfall',
    name: 'Payment Waterfall',
    description: 'Visualize payment distribution by tier',
    category: 'payment_waterfall',
    icon: '💰',
    layoutOptions: LAYOUT_PRESETS.waterfallFlow,
    filterCriteria: {
      nodeTypes: ['deal', 'money', 'party'],
    },
    visibleNodeTypes: ['deal', 'money', 'party'],
    displayOptions: {
      showLabels: true,
      showMetrics: true,
      showConfidence: false,
      showDiscrepancies: false,
      compactMode: false,
    },
  },
  {
    id: 'discrepancy-focus',
    name: 'Discrepancy Focus',
    description: 'Highlight data conflicts and issues',
    category: 'discrepancy_focus',
    icon: '⚠️',
    layoutOptions: LAYOUT_PRESETS.dealHierarchy,
    filterCriteria: {
      nodeTypes: ['deal', 'document', 'metric', 'discrepancy'],
    },
    visibleNodeTypes: ['deal', 'document', 'metric', 'discrepancy'],
    displayOptions: {
      showLabels: true,
      showMetrics: true,
      showConfidence: true,
      showDiscrepancies: true,
      compactMode: false,
    },
  },
  {
    id: 'closing-workflow',
    name: 'Closing Workflow',
    description: 'Track closing actions and milestones',
    category: 'closing_workflow',
    icon: '✅',
    layoutOptions: LAYOUT_PRESETS.closingWorkflow,
    filterCriteria: {
      nodeTypes: ['deal', 'action', 'milestone'],
    },
    visibleNodeTypes: ['deal', 'action', 'milestone'],
    displayOptions: {
      showLabels: true,
      showMetrics: false,
      showConfidence: false,
      showDiscrepancies: true,
      compactMode: false,
    },
  },
  {
    id: 'compact-overview',
    name: 'Compact Overview',
    description: 'Condensed view for large graphs',
    category: 'deal_overview',
    icon: '📊',
    layoutOptions: {
      ...LAYOUT_PRESETS.dealHierarchy,
      nodeSpacing: 40,
      layerSpacing: 60,
    },
    visibleNodeTypes: ['deal', 'party', 'document', 'metric', 'money', 'discrepancy'],
    displayOptions: {
      showLabels: true,
      showMetrics: false,
      showConfidence: false,
      showDiscrepancies: true,
      compactMode: true,
    },
  },
];

// ============================================================================
// SAVED VIEWS STORE
// ============================================================================

interface SavedViewsState {
  // Views
  savedViews: SavedView[];
  activeViewId: string | null;
  
  // Current view state (unsaved)
  currentViewport: Viewport;
  currentLayoutOptions: LayoutOptions;
  currentSearchQuery: string;
  currentFilterCriteria: FilterCriteria;
  currentDisplayOptions: {
    showLabels: boolean;
    showMetrics: boolean;
    showConfidence: boolean;
    showDiscrepancies: boolean;
    compactMode: boolean;
  };
  currentVisibleNodeTypes: string[];
  
  // Actions
  saveView: (name: string, description?: string, category?: ViewCategory) => SavedView;
  loadView: (viewId: string) => SavedView | null;
  deleteView: (viewId: string) => void;
  updateView: (viewId: string, updates: Partial<SavedView>) => void;
  duplicateView: (viewId: string, newName: string) => SavedView | null;
  
  // Preset actions
  applyPreset: (presetId: string) => ViewPreset | null;
  
  // Current state actions
  setViewport: (viewport: Viewport) => void;
  setLayoutOptions: (options: LayoutOptions) => void;
  setSearchQuery: (query: string) => void;
  setFilterCriteria: (criteria: FilterCriteria) => void;
  setDisplayOptions: (options: Partial<SavedViewsState['currentDisplayOptions']>) => void;
  setVisibleNodeTypes: (types: string[]) => void;
  toggleNodeType: (type: string) => void;
  
  // Utility
  getViewsByCategory: (category: ViewCategory) => SavedView[];
  exportView: (viewId: string) => string | null;
  importView: (viewJson: string) => SavedView | null;
  resetToDefault: () => void;
}

/**
 * Generate unique ID
 */
function generateId(): string {
  return `view_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Default display options
 */
const DEFAULT_DISPLAY_OPTIONS = {
  showLabels: true,
  showMetrics: true,
  showConfidence: false,
  showDiscrepancies: true,
  compactMode: false,
};

/**
 * Default visible node types
 */
const DEFAULT_VISIBLE_NODE_TYPES = ['deal', 'party', 'document', 'metric', 'money', 'discrepancy'];

/**
 * Saved Views Store with localStorage persistence
 */
export const useSavedViewsStore = create<SavedViewsState>()(
  persist(
    (set, get) => ({
      // Initial state
      savedViews: [],
      activeViewId: null,
      currentViewport: { x: 0, y: 0, zoom: 1 },
      currentLayoutOptions: LAYOUT_PRESETS.dealHierarchy,
      currentSearchQuery: '',
      currentFilterCriteria: {},
      currentDisplayOptions: DEFAULT_DISPLAY_OPTIONS,
      currentVisibleNodeTypes: DEFAULT_VISIBLE_NODE_TYPES,
      
      // Save current state as a new view
      saveView: (name, description, category = 'custom') => {
        const state = get();
        const newView: SavedView = {
          id: generateId(),
          name,
          description,
          category,
          viewport: state.currentViewport,
          layoutOptions: state.currentLayoutOptions,
          searchQuery: state.currentSearchQuery,
          filterCriteria: state.currentFilterCriteria,
          showLabels: state.currentDisplayOptions.showLabels,
          showMetrics: state.currentDisplayOptions.showMetrics,
          showConfidence: state.currentDisplayOptions.showConfidence,
          showDiscrepancies: state.currentDisplayOptions.showDiscrepancies,
          compactMode: state.currentDisplayOptions.compactMode,
          visibleNodeTypes: state.currentVisibleNodeTypes,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        
        set(state => ({
          savedViews: [...state.savedViews, newView],
          activeViewId: newView.id,
        }));
        
        return newView;
      },
      
      // Load a saved view
      loadView: (viewId) => {
        const state = get();
        const view = state.savedViews.find(v => v.id === viewId);
        
        if (!view) return null;
        
        set({
          activeViewId: viewId,
          currentViewport: view.viewport,
          currentLayoutOptions: view.layoutOptions,
          currentSearchQuery: view.searchQuery || '',
          currentFilterCriteria: view.filterCriteria || {},
          currentDisplayOptions: {
            showLabels: view.showLabels,
            showMetrics: view.showMetrics,
            showConfidence: view.showConfidence,
            showDiscrepancies: view.showDiscrepancies,
            compactMode: view.compactMode,
          },
          currentVisibleNodeTypes: view.visibleNodeTypes,
        });
        
        return view;
      },
      
      // Delete a saved view
      deleteView: (viewId) => {
        set(state => ({
          savedViews: state.savedViews.filter(v => v.id !== viewId),
          activeViewId: state.activeViewId === viewId ? null : state.activeViewId,
        }));
      },
      
      // Update an existing view
      updateView: (viewId, updates) => {
        set(state => ({
          savedViews: state.savedViews.map(v => 
            v.id === viewId 
              ? { ...v, ...updates, updatedAt: new Date().toISOString() }
              : v
          ),
        }));
      },
      
      // Duplicate a view
      duplicateView: (viewId, newName) => {
        const state = get();
        const original = state.savedViews.find(v => v.id === viewId);
        
        if (!original) return null;
        
        const duplicate: SavedView = {
          ...original,
          id: generateId(),
          name: newName,
          isDefault: false,
          isShared: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        
        set(state => ({
          savedViews: [...state.savedViews, duplicate],
        }));
        
        return duplicate;
      },
      
      // Apply a preset
      applyPreset: (presetId) => {
        const preset = VIEW_PRESETS.find(p => p.id === presetId);
        
        if (!preset) return null;
        
        set({
          activeViewId: null,
          currentLayoutOptions: preset.layoutOptions,
          currentFilterCriteria: preset.filterCriteria || {},
          currentDisplayOptions: preset.displayOptions,
          currentVisibleNodeTypes: preset.visibleNodeTypes,
        });
        
        return preset;
      },
      
      // Current state setters
      setViewport: (viewport) => set({ currentViewport: viewport }),
      
      setLayoutOptions: (options) => set({ currentLayoutOptions: options }),
      
      setSearchQuery: (query) => set({ currentSearchQuery: query }),
      
      setFilterCriteria: (criteria) => set({ currentFilterCriteria: criteria }),
      
      setDisplayOptions: (options) => set(state => ({
        currentDisplayOptions: { ...state.currentDisplayOptions, ...options },
      })),
      
      setVisibleNodeTypes: (types) => set({ currentVisibleNodeTypes: types }),
      
      toggleNodeType: (type) => set(state => {
        const types = state.currentVisibleNodeTypes;
        if (types.includes(type)) {
          return { currentVisibleNodeTypes: types.filter(t => t !== type) };
        } else {
          return { currentVisibleNodeTypes: [...types, type] };
        }
      }),
      
      // Get views by category
      getViewsByCategory: (category) => {
        return get().savedViews.filter(v => v.category === category);
      },
      
      // Export view as JSON
      exportView: (viewId) => {
        const view = get().savedViews.find(v => v.id === viewId);
        if (!view) return null;
        return JSON.stringify(view, null, 2);
      },
      
      // Import view from JSON
      importView: (viewJson) => {
        try {
          const view = JSON.parse(viewJson) as SavedView;
          // Generate new ID to avoid conflicts
          view.id = generateId();
          view.createdAt = new Date().toISOString();
          view.updatedAt = new Date().toISOString();
          view.isDefault = false;
          view.isShared = false;
          
          set(state => ({
            savedViews: [...state.savedViews, view],
          }));
          
          return view;
        } catch (error) {
          console.error('Failed to import view:', error);
          return null;
        }
      },
      
      // Reset to default state
      resetToDefault: () => {
        set({
          activeViewId: null,
          currentViewport: { x: 0, y: 0, zoom: 1 },
          currentLayoutOptions: LAYOUT_PRESETS.dealHierarchy,
          currentSearchQuery: '',
          currentFilterCriteria: {},
          currentDisplayOptions: DEFAULT_DISPLAY_OPTIONS,
          currentVisibleNodeTypes: DEFAULT_VISIBLE_NODE_TYPES,
        });
      },
    }),
    {
      name: 'pivt-saved-views',
      partialize: (state) => ({
        savedViews: state.savedViews,
      }),
    }
  )
);

// ============================================================================
// VIEW UTILITIES
// ============================================================================

/**
 * Get preset by ID
 */
export function getPresetById(presetId: string): ViewPreset | undefined {
  return VIEW_PRESETS.find(p => p.id === presetId);
}

/**
 * Get presets by category
 */
export function getPresetsByCategory(category: ViewCategory): ViewPreset[] {
  return VIEW_PRESETS.filter(p => p.category === category);
}

/**
 * Get all available presets
 */
export function getAllPresets(): ViewPreset[] {
  return VIEW_PRESETS;
}

/**
 * Create a view from current React Flow state
 */
export function createViewFromState(
  name: string,
  nodes: Node[],
  edges: Edge[],
  viewport: Viewport,
  options: Partial<SavedView> = {}
): Omit<SavedView, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    name,
    category: options.category || 'custom',
    description: options.description,
    viewport,
    layoutOptions: options.layoutOptions || LAYOUT_PRESETS.dealHierarchy,
    searchQuery: options.searchQuery,
    filterCriteria: options.filterCriteria,
    highlightedNodeIds: options.highlightedNodeIds,
    showLabels: options.showLabels ?? true,
    showMetrics: options.showMetrics ?? true,
    showConfidence: options.showConfidence ?? false,
    showDiscrepancies: options.showDiscrepancies ?? true,
    compactMode: options.compactMode ?? false,
    visibleNodeTypes: options.visibleNodeTypes || DEFAULT_VISIBLE_NODE_TYPES,
    collapsedNodeIds: options.collapsedNodeIds,
  };
}

/**
 * Apply view settings to nodes
 */
export function applyViewToNodes(
  nodes: Node[],
  view: SavedView | ViewPreset
): Node[] {
  const visibleTypes = new Set(view.visibleNodeTypes);
  const collapsedIds = new Set('collapsedNodeIds' in view ? view.collapsedNodeIds || [] : []);
  const displayOptions = 'displayOptions' in view ? view.displayOptions : {
    showLabels: (view as SavedView).showLabels,
    showMetrics: (view as SavedView).showMetrics,
    showConfidence: (view as SavedView).showConfidence,
    showDiscrepancies: (view as SavedView).showDiscrepancies,
    compactMode: (view as SavedView).compactMode,
  };
  
  return nodes.map(node => ({
    ...node,
    hidden: !visibleTypes.has(node.type || 'default'),
    data: {
      ...node.data,
      _collapsed: collapsedIds.has(node.id),
      _showLabels: displayOptions.showLabels,
      _showMetrics: displayOptions.showMetrics,
      _showConfidence: displayOptions.showConfidence,
      _showDiscrepancies: displayOptions.showDiscrepancies,
      _compactMode: displayOptions.compactMode,
    },
  }));
}

/**
 * Filter edges based on visible nodes
 */
export function filterEdgesForView(
  edges: Edge[],
  visibleNodeIds: Set<string>
): Edge[] {
  return edges.filter(edge => 
    visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target)
  );
}

// ============================================================================
// CATEGORY METADATA
// ============================================================================

export const VIEW_CATEGORIES: Record<ViewCategory, { name: string; icon: string; description: string }> = {
  deal_overview: {
    name: 'Deal Overview',
    icon: '🏢',
    description: 'High-level deal structure views',
  },
  party_relationships: {
    name: 'Party Relationships',
    icon: '👥',
    description: 'Focus on parties and connections',
  },
  document_lineage: {
    name: 'Document Lineage',
    icon: '📄',
    description: 'Track document sources and data',
  },
  payment_waterfall: {
    name: 'Payment Waterfall',
    icon: '💰',
    description: 'Payment distribution views',
  },
  discrepancy_focus: {
    name: 'Discrepancy Focus',
    icon: '⚠️',
    description: 'Highlight data conflicts',
  },
  closing_workflow: {
    name: 'Closing Workflow',
    icon: '✅',
    description: 'Track closing progress',
  },
  custom: {
    name: 'Custom',
    icon: '⚙️',
    description: 'User-created views',
  },
};

export default {
  VIEW_PRESETS,
  VIEW_CATEGORIES,
  useSavedViewsStore,
  getPresetById,
  getPresetsByCategory,
  getAllPresets,
  createViewFromState,
  applyViewToNodes,
  filterEdgesForView,
};
