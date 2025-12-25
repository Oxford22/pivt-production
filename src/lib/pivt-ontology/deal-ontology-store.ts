/**
 * Deal Ontology Store
 * Zustand store for managing deal-centric knowledge graph
 * Persists to localStorage for cross-session access
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ============================================================================
// NODE TYPES - Deal-Centric Ontology
// ============================================================================

/**
 * Base node interface
 */
export interface OntologyNodeBase {
  id: string;
  type: OntologyNodeType;
  createdAt: string;
  updatedAt: string;
}

/**
 * All node types in the deal-centric ontology
 */
export type OntologyNodeType = 
  | 'deal' 
  | 'party' 
  | 'document' 
  | 'metric' 
  | 'money' 
  | 'discrepancy';

/**
 * PE Rating based on institutional thresholds
 */
export type PERating = 'elite' | 'strong' | 'acceptable' | 'weak' | 'danger';

/**
 * Discrepancy severity
 */
export type DiscrepancySeverity = 'critical' | 'high' | 'medium' | 'low';

/**
 * Deal Node - The center of the ontology
 */
export interface DealNode extends OntologyNodeBase {
  type: 'deal';
  name: string;
  purchasePrice: number;
  currency: string;
  status: 'draft' | 'diligence' | 'negotiation' | 'signing' | 'closing' | 'closed';
  peScore: number;
  dealType: string;
  expectedCloseDate?: string;
  buyerName?: string;
  sellerName?: string;
  targetName?: string;
}

/**
 * Party Node - Buyer, Seller, Target, Counsel, Escrow Agent, etc.
 */
export interface PartyNode extends OntologyNodeBase {
  type: 'party';
  name: string;
  role: 'buyer' | 'seller' | 'target' | 'counsel' | 'escrow_agent' | 'lender' | 'investor' | 'advisor' | 'shareholder';
  entityType: 'corporation' | 'llc' | 'partnership' | 'individual' | 'trust' | 'fund';
  jurisdiction?: string;
  contactName?: string;
  contactEmail?: string;
  kycStatus?: 'pending' | 'verified' | 'failed';
  sourceDocId?: string;
}

/**
 * Document Node - Each uploaded/extracted document
 */
export interface DocumentNode extends OntologyNodeBase {
  type: 'document';
  name: string;
  docType: 'cim' | 'spa' | 'loi' | 'nda' | 'cap_table' | 'waterfall' | 'financials' | 'diligence' | 'legal' | 'other';
  fileName: string;
  fileSize?: number;
  confidence: number; // 0-100 extraction confidence
  fieldsExtracted: number;
  status: 'uploaded' | 'processing' | 'extracted' | 'verified' | 'error';
  extractedAt?: string;
  pageCount?: number;
}

/**
 * Metric Node - Extracted financial metrics with PE ratings
 */
export interface MetricNode extends OntologyNodeBase {
  type: 'metric';
  name: string;
  displayName: string;
  value: number;
  unit: string; // '%', '$', 'x', 'years', etc.
  peRating: PERating;
  peThreshold: string; // Description of threshold
  sourceDocId: string;
  sourceDocName: string;
  category: 'growth' | 'profitability' | 'leverage' | 'liquidity' | 'efficiency' | 'risk';
  confidence: number;
}

/**
 * Money Node - Waterfall recipients and payment amounts
 */
export interface MoneyNode extends OntologyNodeBase {
  type: 'money';
  recipientName: string;
  recipientId?: string;
  amount: number;
  currency: string;
  tier: number; // Waterfall tier (1, 2, 3, etc.)
  tierName: string; // 'Senior Debt', 'Preferred', 'Common', etc.
  percentage?: number;
  status: 'calculated' | 'verified' | 'approved' | 'paid' | 'blocked';
  paymentMethod?: 'wire' | 'ach' | 'check';
  bankVerified?: boolean;
}

/**
 * Discrepancy Node - Cross-document conflicts
 */
export interface DiscrepancyNode extends OntologyNodeBase {
  type: 'discrepancy';
  field: string; // e.g., 'purchase_price', 'ebitda', 'revenue'
  displayField: string; // Human-readable field name
  values: DiscrepancyValue[];
  severity: DiscrepancySeverity;
  resolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  resolution?: string;
  resolvedValue?: number | string;
}

/**
 * Value from a specific source in a discrepancy
 */
export interface DiscrepancyValue {
  sourceDocId: string;
  sourceDocName: string;
  value: number | string;
  confidence: number;
}

/**
 * Union type for all nodes
 */
export type OntologyNode = 
  | DealNode 
  | PartyNode 
  | DocumentNode 
  | MetricNode 
  | MoneyNode 
  | DiscrepancyNode;

// ============================================================================
// EDGE TYPES
// ============================================================================

/**
 * Edge types showing relationships
 */
export type EdgeType = 
  | 'has_party'        // Deal → Party
  | 'has_document'     // Deal → Document
  | 'has_metric'       // Deal → Metric
  | 'pays_to'          // Deal → Money
  | 'extracted_from'   // Metric/Party → Document
  | 'conflicts_with'   // Document/Metric → Discrepancy
  | 'belongs_to'       // Party → Party (subsidiary)
  | 'represents'       // Party → Party (counsel represents client)
  | 'verified_by';     // Money → Party (escrow agent)

/**
 * Ontology Edge
 */
export interface OntologyEdge {
  id: string;
  source: string;
  target: string;
  type: EdgeType;
  label?: string;
  data?: Record<string, unknown>;
}

// ============================================================================
// STORE STATE
// ============================================================================

/**
 * Ontology store state
 */
export interface DealOntologyState {
  // Data
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  dealId: string | null;
  dealName: string | null;
  peScore: number;
  discrepancyCount: number;
  
  // Computed counts
  partyCount: number;
  documentCount: number;
  metricCount: number;
  moneyCount: number;
  
  // Actions
  setDealOntology: (dealId: string, dealName: string, nodes: OntologyNode[], edges: OntologyEdge[]) => void;
  addNode: (node: OntologyNode) => void;
  updateNode: (nodeId: string, updates: Partial<OntologyNode>) => void;
  removeNode: (nodeId: string) => void;
  addEdge: (edge: OntologyEdge) => void;
  removeEdge: (edgeId: string) => void;
  addDiscrepancy: (discrepancy: DiscrepancyNode) => void;
  resolveDiscrepancy: (discrepancyId: string, resolution: string, resolvedValue: number | string, resolvedBy: string) => void;
  updatePEScore: (score: number) => void;
  clearOntology: () => void;
  
  // Selectors
  getNodeById: (id: string) => OntologyNode | undefined;
  getNodesByType: <T extends OntologyNode>(type: OntologyNodeType) => T[];
  getEdgesByNode: (nodeId: string) => OntologyEdge[];
  getConnectedNodes: (nodeId: string) => OntologyNode[];
  getDealNode: () => DealNode | undefined;
  getUnresolvedDiscrepancies: () => DiscrepancyNode[];
  
  // Convenience selectors for UI components
  currentDeal: DealNode | null;
  parties: PartyNode[];
  documents: DocumentNode[];
  metrics: MetricNode[];
  moneyNodes: MoneyNode[];
  discrepancies: DiscrepancyNode[];
  getReadyAmount: () => number;
  getBlockedAmount: () => number;
}

// ============================================================================
// STORE IMPLEMENTATION
// ============================================================================

/**
 * Calculate counts from nodes
 */
const calculateCounts = (nodes: OntologyNode[]) => ({
  partyCount: nodes.filter(n => n.type === 'party').length,
  documentCount: nodes.filter(n => n.type === 'document').length,
  metricCount: nodes.filter(n => n.type === 'metric').length,
  moneyCount: nodes.filter(n => n.type === 'money').length,
  discrepancyCount: nodes.filter(n => n.type === 'discrepancy' && !(n as DiscrepancyNode).resolved).length,
});

/**
 * Deal Ontology Store with localStorage persistence
 */
export const useDealOntologyStore = create<DealOntologyState>()(
  persist(
    (set, get) => ({
      // Initial state
      nodes: [],
      edges: [],
      dealId: null,
      dealName: null,
      peScore: 0,
      discrepancyCount: 0,
      partyCount: 0,
      documentCount: 0,
      metricCount: 0,
      moneyCount: 0,
      
      // Set entire ontology (used after extraction)
      setDealOntology: (dealId, dealName, nodes, edges) => {
        const counts = calculateCounts(nodes);
        const dealNode = nodes.find(n => n.type === 'deal') as DealNode | undefined;
        
        set({
          dealId,
          dealName,
          nodes,
          edges,
          peScore: dealNode?.peScore || 0,
          ...counts,
        });
      },
      
      // Add a single node
      addNode: (node) => {
        set((state) => {
          const newNodes = [...state.nodes, node];
          return {
            nodes: newNodes,
            ...calculateCounts(newNodes),
          };
        });
      },
      
      // Update a node
      updateNode: (nodeId, updates) => {
        set((state) => {
          const newNodes = state.nodes.map(n => 
            n.id === nodeId 
              ? { ...n, ...updates, updatedAt: new Date().toISOString() } 
              : n
          );
          return {
            nodes: newNodes,
            ...calculateCounts(newNodes),
          };
        });
      },
      
      // Remove a node and its edges
      removeNode: (nodeId) => {
        set((state) => {
          const newNodes = state.nodes.filter(n => n.id !== nodeId);
          const newEdges = state.edges.filter(e => e.source !== nodeId && e.target !== nodeId);
          return {
            nodes: newNodes,
            edges: newEdges,
            ...calculateCounts(newNodes),
          };
        });
      },
      
      // Add an edge
      addEdge: (edge) => {
        set((state) => ({
          edges: [...state.edges, edge],
        }));
      },
      
      // Remove an edge
      removeEdge: (edgeId) => {
        set((state) => ({
          edges: state.edges.filter(e => e.id !== edgeId),
        }));
      },
      
      // Add a discrepancy node
      addDiscrepancy: (discrepancy) => {
        set((state) => {
          const newNodes = [...state.nodes, discrepancy];
          return {
            nodes: newNodes,
            discrepancyCount: state.discrepancyCount + 1,
          };
        });
      },
      
      // Resolve a discrepancy
      resolveDiscrepancy: (discrepancyId, resolution, resolvedValue, resolvedBy) => {
        set((state) => {
          const newNodes = state.nodes.map(n => {
            if (n.id === discrepancyId && n.type === 'discrepancy') {
              return {
                ...n,
                resolved: true,
                resolvedAt: new Date().toISOString(),
                resolvedBy,
                resolution,
                resolvedValue,
                updatedAt: new Date().toISOString(),
              } as DiscrepancyNode;
            }
            return n;
          });
          return {
            nodes: newNodes,
            discrepancyCount: newNodes.filter(n => n.type === 'discrepancy' && !(n as DiscrepancyNode).resolved).length,
          };
        });
      },
      
      // Update PE score
      updatePEScore: (score) => {
        set((state) => {
          // Also update the deal node
          const newNodes = state.nodes.map(n => {
            if (n.type === 'deal') {
              return { ...n, peScore: score, updatedAt: new Date().toISOString() } as DealNode;
            }
            return n;
          });
          return {
            peScore: score,
            nodes: newNodes,
          };
        });
      },
      
      // Clear ontology
      clearOntology: () => {
        set({
          nodes: [],
          edges: [],
          dealId: null,
          dealName: null,
          peScore: 0,
          discrepancyCount: 0,
          partyCount: 0,
          documentCount: 0,
          metricCount: 0,
          moneyCount: 0,
        });
      },
      
      // Get node by ID
      getNodeById: (id) => {
        return get().nodes.find(n => n.id === id);
      },
      
      // Get nodes by type
      getNodesByType: <T extends OntologyNode>(type: OntologyNodeType): T[] => {
        return get().nodes.filter(n => n.type === type) as T[];
      },
      
      // Get edges connected to a node
      getEdgesByNode: (nodeId) => {
        return get().edges.filter(e => e.source === nodeId || e.target === nodeId);
      },
      
      // Get nodes connected to a node
      getConnectedNodes: (nodeId) => {
        const edges = get().getEdgesByNode(nodeId);
        const connectedIds = new Set<string>();
        edges.forEach(e => {
          if (e.source !== nodeId) connectedIds.add(e.source);
          if (e.target !== nodeId) connectedIds.add(e.target);
        });
        return get().nodes.filter(n => connectedIds.has(n.id));
      },
      
      // Get the deal node
      getDealNode: () => {
        return get().nodes.find(n => n.type === 'deal') as DealNode | undefined;
      },
      
      // Get unresolved discrepancies
      getUnresolvedDiscrepancies: () => {
        return get().nodes.filter(n => 
          n.type === 'discrepancy' && !(n as DiscrepancyNode).resolved
        ) as DiscrepancyNode[];
      },
      
      // ========================================================================
      // CONVENIENCE SELECTORS FOR UI COMPONENTS
      // ========================================================================
      
      // Current deal (computed from nodes)
      get currentDeal() {
        const dealNode = get().nodes.find(n => n.type === 'deal') as DealNode | undefined;
        return dealNode || null;
      },
      
      // All parties
      get parties() {
        return get().nodes.filter(n => n.type === 'party') as PartyNode[];
      },
      
      // All documents
      get documents() {
        return get().nodes.filter(n => n.type === 'document') as DocumentNode[];
      },
      
      // All metrics
      get metrics() {
        return get().nodes.filter(n => n.type === 'metric') as MetricNode[];
      },
      
      // All money nodes
      get moneyNodes() {
        return get().nodes.filter(n => n.type === 'money') as MoneyNode[];
      },
      
      // All discrepancies
      get discrepancies() {
        return get().nodes.filter(n => n.type === 'discrepancy') as DiscrepancyNode[];
      },
      
      // Get total ready amount (not blocked)
      getReadyAmount: () => {
        const moneyNodes = get().nodes.filter(n => n.type === 'money') as MoneyNode[];
        return moneyNodes
          .filter(m => m.status !== 'blocked')
          .reduce((sum, m) => sum + m.value, 0);
      },
      
      // Get total blocked amount
      getBlockedAmount: () => {
        const moneyNodes = get().nodes.filter(n => n.type === 'money') as MoneyNode[];
        return moneyNodes
          .filter(m => m.status === 'blocked')
          .reduce((sum, m) => sum + m.value, 0);
      },
    }),
    {
      name: 'pivt-deal-ontology',
      version: 1,
    }
  )
);

export default useDealOntologyStore;
