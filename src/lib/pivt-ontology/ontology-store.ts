/**
 * PIVT Ontology Store
 * Zustand store for managing ontology state with localStorage persistence
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  OntologyGraph,
  OntologyNode,
  OntologyEdge,
  ExtractionResult,
  DiscrepancyResult,
} from './types';
import {
  buildOntologyFromExtractions,
  addDiscrepanciesToOntology,
  ontologyToReactFlow,
  getOntologyStats,
} from './ontology-builder';

interface OntologyState {
  // Current ontology graph
  currentGraph: OntologyGraph | null;
  
  // All graphs by deal ID
  graphsByDeal: Record<string, OntologyGraph>;
  
  // Extraction results by document ID
  extractionResults: Record<string, ExtractionResult>;
  
  // Processing state
  isProcessing: boolean;
  processingProgress: number;
  processingStatus: string;
  
  // Actions
  setCurrentGraph: (graph: OntologyGraph | null) => void;
  loadGraphForDeal: (dealId: string) => OntologyGraph | null;
  
  // Build ontology from extractions
  buildOntology: (dealId: string, dealName: string, extractions: ExtractionResult[]) => OntologyGraph;
  
  // Add discrepancies
  addDiscrepancies: (dealId: string, discrepancies: DiscrepancyResult) => void;
  
  // Store extraction result
  storeExtraction: (documentId: string, result: ExtractionResult) => void;
  
  // Get extractions for a deal
  getExtractionsForDeal: (dealId: string) => ExtractionResult[];
  
  // Update processing state
  setProcessing: (isProcessing: boolean, progress?: number, status?: string) => void;
  
  // Get React Flow data
  getReactFlowData: () => { nodes: any[]; edges: any[] } | null;
  
  // Get stats
  getStats: () => ReturnType<typeof getOntologyStats> | null;
  
  // Clear all data
  clearAll: () => void;
  
  // Delete graph for deal
  deleteGraph: (dealId: string) => void;
}

export const useOntologyStore = create<OntologyState>()(
  persist(
    (set, get) => ({
      currentGraph: null,
      graphsByDeal: {},
      extractionResults: {},
      isProcessing: false,
      processingProgress: 0,
      processingStatus: '',
      
      setCurrentGraph: (graph) => set({ currentGraph: graph }),
      
      loadGraphForDeal: (dealId) => {
        const graph = get().graphsByDeal[dealId] || null;
        set({ currentGraph: graph });
        return graph;
      },
      
      buildOntology: (dealId, dealName, extractions) => {
        const graph = buildOntologyFromExtractions(dealId, dealName, extractions);
        
        set((state) => ({
          currentGraph: graph,
          graphsByDeal: {
            ...state.graphsByDeal,
            [dealId]: graph,
          },
        }));
        
        return graph;
      },
      
      addDiscrepancies: (dealId, discrepancies) => {
        const state = get();
        const existingGraph = state.graphsByDeal[dealId];
        
        if (existingGraph) {
          const updatedGraph = addDiscrepanciesToOntology(existingGraph, discrepancies);
          
          set({
            currentGraph: updatedGraph,
            graphsByDeal: {
              ...state.graphsByDeal,
              [dealId]: updatedGraph,
            },
          });
        }
      },
      
      storeExtraction: (documentId, result) => {
        set((state) => ({
          extractionResults: {
            ...state.extractionResults,
            [documentId]: result,
          },
        }));
      },
      
      getExtractionsForDeal: (dealId) => {
        const state = get();
        const graph = state.graphsByDeal[dealId];
        
        if (!graph) return [];
        
        const docNodes = graph.nodes.filter(n => n.type === 'document');
        return docNodes
          .map(doc => state.extractionResults[doc.id])
          .filter(Boolean);
      },
      
      setProcessing: (isProcessing, progress = 0, status = '') => {
        set({
          isProcessing,
          processingProgress: progress,
          processingStatus: status,
        });
      },
      
      getReactFlowData: () => {
        const graph = get().currentGraph;
        if (!graph) return null;
        return ontologyToReactFlow(graph);
      },
      
      getStats: () => {
        const graph = get().currentGraph;
        if (!graph) return null;
        return getOntologyStats(graph);
      },
      
      clearAll: () => {
        set({
          currentGraph: null,
          graphsByDeal: {},
          extractionResults: {},
          isProcessing: false,
          processingProgress: 0,
          processingStatus: '',
        });
      },
      
      deleteGraph: (dealId) => {
        set((state) => {
          const { [dealId]: _, ...remainingGraphs } = state.graphsByDeal;
          return {
            graphsByDeal: remainingGraphs,
            currentGraph: state.currentGraph?.dealId === dealId ? null : state.currentGraph,
          };
        });
      },
    }),
    {
      name: 'pivt-ontology-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        graphsByDeal: state.graphsByDeal,
        extractionResults: state.extractionResults,
      }),
    }
  )
);

// Helper hook for getting ontology for current deal
export function useCurrentOntology(dealId?: string) {
  const store = useOntologyStore();
  
  if (dealId && !store.currentGraph) {
    store.loadGraphForDeal(dealId);
  }
  
  return {
    graph: store.currentGraph,
    stats: store.getStats(),
    reactFlowData: store.getReactFlowData(),
    isProcessing: store.isProcessing,
    processingProgress: store.processingProgress,
    processingStatus: store.processingStatus,
  };
}
