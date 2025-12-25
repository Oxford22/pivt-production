/**
 * PIVT 2.0 Ontology Graph Store
 * Zustand-based state management for the graph interface
 */

import { create } from 'zustand';
import { Node, Edge, Viewport } from 'reactflow';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export type EntityType = 
  | 'fund' | 'deal' | 'party' | 'person' | 'document' 
  | 'extracted_field' | 'money_flow' | 'payment_instruction'
  | 'discrepancy' | 'closing_condition' | 'milestone'
  | 'covenant' | 'metric' | 'lp' | 'commitment';

export type EntityStatus = 'verified' | 'pending' | 'problem' | 'inactive';

export type DealStage = 
  | 'sourcing' | 'diligence' | 'negotiation' | 'documentation'
  | 'signing' | 'closing' | 'post_close' | 'terminated';

export type PartyRole = 
  | 'buyer' | 'seller' | 'target' | 'escrow_agent' | 'paying_agent'
  | 'buyer_counsel' | 'seller_counsel' | 'lender' | 'guarantor' | 'indemnitor';

// ═══════════════════════════════════════════════════════════════
// ENTITY INTERFACES
// ═══════════════════════════════════════════════════════════════

export interface BaseEntity {
  id: string;
  type: EntityType;
  displayName: string;
  status: EntityStatus;
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, unknown>;
}

export interface FundEntity extends BaseEntity {
  type: 'fund';
  vintage: number;
  targetSize: number;
  deployedCapital: number;
  remainingCapital: number;
  currency: string;
  dealCount: number;
  healthScore: number;
}

export interface DealEntity extends BaseEntity {
  type: 'deal';
  fundId: string;
  purchasePrice: number;
  currency: string;
  targetCloseDate: Date;
  actualCloseDate?: Date;
  stage: DealStage;
  healthScore: number;
  problemCount: number;
  documentCount: number;
  partyCount: number;
  daysToClose: number;
}

export interface PartyEntity extends BaseEntity {
  type: 'party';
  dealId: string;
  role: PartyRole;
  legalName: string;
  jurisdiction: string;
  taxId?: string;
  verificationStatus: {
    kyc: boolean;
    bankAccount: boolean;
    signers: boolean;
    wireInstructions: boolean;
    taxDocuments: boolean;
  };
  primaryContact?: string;
  bankAccountCount: number;
}

export interface DocumentEntity extends BaseEntity {
  type: 'document';
  dealId: string;
  partyId?: string;
  documentType: string;
  fileName: string;
  extractionStatus: 'pending' | 'processing' | 'complete' | 'failed';
  extractionConfidence: number;
  fieldCount: number;
  discrepancyCount: number;
  pageCount: number;
}

export interface MoneyFlowEntity extends BaseEntity {
  type: 'money_flow';
  dealId: string;
  sourcePartyId: string;
  destinationPartyId: string;
  amount: number;
  currency: string;
  purpose: string;
  tier: number;
  paymentMethod: 'wire' | 'ach' | 'check' | 'escrow_release';
  flowStatus: 'pending' | 'ready' | 'sent' | 'confirmed' | 'failed';
}

export interface DiscrepancyEntity extends BaseEntity {
  type: 'discrepancy';
  dealId: string;
  fieldName: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  sourceAValue: string;
  sourceBValue: string;
  sourceAName: string;
  sourceBName: string;
  impact: string;
  resolution?: string;
}

export type AnyEntity = FundEntity | DealEntity | PartyEntity | DocumentEntity | MoneyFlowEntity | DiscrepancyEntity | BaseEntity;

// ═══════════════════════════════════════════════════════════════
// GRAPH NODE DATA
// ═══════════════════════════════════════════════════════════════

export interface OntologyNodeData {
  entity: AnyEntity;
  connectionCount: number;
  primaryMetric?: string | number;
  secondaryMetric?: string | number;
}

export type OntologyNode = Node<OntologyNodeData>;
export type OntologyEdge = Edge;

// ═══════════════════════════════════════════════════════════════
// NAVIGATION STATE
// ═══════════════════════════════════════════════════════════════

export interface NavigationState {
  entityId: string | null;
  zoomLevel: number;
  viewportCenter: { x: number; y: number };
  timestamp: Date;
}

// ═══════════════════════════════════════════════════════════════
// STORE INTERFACE
// ═══════════════════════════════════════════════════════════════

interface OntologyGraphState {
  // View state
  zoomLevel: number;
  viewport: Viewport;
  focusedEntityId: string | null;
  selectedEntityId: string | null;
  hoveredEntityId: string | null;
  
  // Data
  entities: Map<string, AnyEntity>;
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  
  // UI state
  sidebarExpanded: boolean;
  detailPanelEntityId: string | null;
  commandPaletteOpen: boolean;
  xRayMode: boolean;
  searchQuery: string;
  
  // Navigation history
  navigationStack: NavigationState[];
  
  // Actions
  setZoom: (level: number) => void;
  setViewport: (viewport: Viewport) => void;
  focusEntity: (id: string | null) => void;
  selectEntity: (id: string | null) => void;
  hoverEntity: (id: string | null) => void;
  toggleSidebar: () => void;
  openDetailPanel: (entityId: string) => void;
  closeDetailPanel: () => void;
  toggleCommandPalette: () => void;
  setXRayMode: (active: boolean) => void;
  setSearchQuery: (query: string) => void;
  navigateBack: () => void;
  
  // Data actions
  setEntities: (entities: AnyEntity[]) => void;
  setNodes: (nodes: OntologyNode[]) => void;
  setEdges: (edges: OntologyEdge[]) => void;
  addEntity: (entity: AnyEntity) => void;
  updateEntity: (id: string, updates: Partial<AnyEntity>) => void;
  
  // Computed
  getEntity: (id: string) => AnyEntity | undefined;
  getEntitiesByType: (type: EntityType) => AnyEntity[];
  getConnectedEntities: (id: string) => AnyEntity[];
}

// ═══════════════════════════════════════════════════════════════
// STORE IMPLEMENTATION
// ═══════════════════════════════════════════════════════════════

export const useOntologyGraphStore = create<OntologyGraphState>((set, get) => ({
  // Initial state
  zoomLevel: 0.5,
  viewport: { x: 0, y: 0, zoom: 0.5 },
  focusedEntityId: null,
  selectedEntityId: null,
  hoveredEntityId: null,
  
  entities: new Map(),
  nodes: [],
  edges: [],
  
  sidebarExpanded: true,
  detailPanelEntityId: null,
  commandPaletteOpen: false,
  xRayMode: false,
  searchQuery: '',
  
  navigationStack: [],
  
  // Actions
  setZoom: (level) => set({ zoomLevel: level }),
  
  setViewport: (viewport) => set({ viewport, zoomLevel: viewport.zoom }),
  
  focusEntity: (id) => {
    const state = get();
    if (id) {
      // Push current state to navigation stack
      set({
        focusedEntityId: id,
        navigationStack: [
          ...state.navigationStack,
          {
            entityId: state.focusedEntityId,
            zoomLevel: state.zoomLevel,
            viewportCenter: { x: state.viewport.x, y: state.viewport.y },
            timestamp: new Date(),
          },
        ],
      });
    } else {
      set({ focusedEntityId: null });
    }
  },
  
  selectEntity: (id) => set({ selectedEntityId: id }),
  
  hoverEntity: (id) => set({ hoveredEntityId: id }),
  
  toggleSidebar: () => set((state) => ({ sidebarExpanded: !state.sidebarExpanded })),
  
  openDetailPanel: (entityId) => set({ detailPanelEntityId: entityId, selectedEntityId: entityId }),
  
  closeDetailPanel: () => set({ detailPanelEntityId: null }),
  
  toggleCommandPalette: () => set((state) => ({ commandPaletteOpen: !state.commandPaletteOpen })),
  
  setXRayMode: (active) => set({ xRayMode: active }),
  
  setSearchQuery: (query) => set({ searchQuery: query }),
  
  navigateBack: () => {
    const state = get();
    if (state.navigationStack.length > 0) {
      const previous = state.navigationStack[state.navigationStack.length - 1];
      set({
        focusedEntityId: previous.entityId,
        zoomLevel: previous.zoomLevel,
        viewport: { ...state.viewport, zoom: previous.zoomLevel },
        navigationStack: state.navigationStack.slice(0, -1),
      });
    }
  },
  
  // Data actions
  setEntities: (entities) => {
    const map = new Map<string, AnyEntity>();
    entities.forEach((e) => map.set(e.id, e));
    set({ entities: map });
  },
  
  setNodes: (nodes) => set({ nodes }),
  
  setEdges: (edges) => set({ edges }),
  
  addEntity: (entity) => {
    const state = get();
    const newEntities = new Map(state.entities);
    newEntities.set(entity.id, entity);
    set({ entities: newEntities });
  },
  
  updateEntity: (id, updates) => {
    const state = get();
    const entity = state.entities.get(id);
    if (entity) {
      const newEntities = new Map(state.entities);
      newEntities.set(id, { ...entity, ...updates, updatedAt: new Date() });
      set({ entities: newEntities });
    }
  },
  
  // Computed
  getEntity: (id) => get().entities.get(id),
  
  getEntitiesByType: (type) => {
    const entities: AnyEntity[] = [];
    get().entities.forEach((e) => {
      if (e.type === type) entities.push(e);
    });
    return entities;
  },
  
  getConnectedEntities: (id) => {
    const state = get();
    const connectedIds = new Set<string>();
    
    state.edges.forEach((edge) => {
      if (edge.source === id) connectedIds.add(edge.target);
      if (edge.target === id) connectedIds.add(edge.source);
    });
    
    const connected: AnyEntity[] = [];
    connectedIds.forEach((connId) => {
      const entity = state.entities.get(connId);
      if (entity) connected.push(entity);
    });
    
    return connected;
  },
}));

// ═══════════════════════════════════════════════════════════════
// SAMPLE DATA GENERATOR
// ═══════════════════════════════════════════════════════════════

export function generateSampleOntologyData(): { entities: AnyEntity[]; nodes: OntologyNode[]; edges: OntologyEdge[] } {
  const entities: AnyEntity[] = [];
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  
  // Fund
  const fund: FundEntity = {
    id: 'fund-1',
    type: 'fund',
    displayName: 'Summit Fund IV',
    status: 'verified',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date(),
    vintage: 2024,
    targetSize: 500_000_000,
    deployedCapital: 350_000_000,
    remainingCapital: 150_000_000,
    currency: 'USD',
    dealCount: 3,
    healthScore: 92,
  };
  entities.push(fund);
  
  // Deal
  const deal: DealEntity = {
    id: 'deal-1',
    type: 'deal',
    displayName: 'CloudMatrix Acquisition',
    status: 'pending',
    createdAt: new Date('2024-10-01'),
    updatedAt: new Date(),
    fundId: 'fund-1',
    purchasePrice: 125_000_000,
    currency: 'USD',
    targetCloseDate: new Date('2025-01-15'),
    stage: 'closing',
    healthScore: 78,
    problemCount: 3,
    documentCount: 12,
    partyCount: 4,
    daysToClose: 21,
  };
  entities.push(deal);
  
  // Parties
  const parties: PartyEntity[] = [
    {
      id: 'party-buyer',
      type: 'party',
      displayName: 'Summit Partners',
      status: 'verified',
      createdAt: new Date('2024-10-01'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      role: 'buyer',
      legalName: 'Summit Partners LP',
      jurisdiction: 'Delaware',
      verificationStatus: { kyc: true, bankAccount: true, signers: true, wireInstructions: true, taxDocuments: true },
      bankAccountCount: 1,
    },
    {
      id: 'party-seller',
      type: 'party',
      displayName: 'CloudMatrix Inc.',
      status: 'verified',
      createdAt: new Date('2024-10-01'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      role: 'seller',
      legalName: 'CloudMatrix Inc.',
      jurisdiction: 'California',
      verificationStatus: { kyc: true, bankAccount: true, signers: true, wireInstructions: true, taxDocuments: false },
      bankAccountCount: 2,
    },
    {
      id: 'party-escrow',
      type: 'party',
      displayName: 'First Republic Bank',
      status: 'verified',
      createdAt: new Date('2024-10-01'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      role: 'escrow_agent',
      legalName: 'First Republic Bank',
      jurisdiction: 'California',
      verificationStatus: { kyc: true, bankAccount: true, signers: true, wireInstructions: true, taxDocuments: true },
      bankAccountCount: 1,
    },
    {
      id: 'party-counsel',
      type: 'party',
      displayName: 'Kirkland & Ellis',
      status: 'pending',
      createdAt: new Date('2024-10-01'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      role: 'buyer_counsel',
      legalName: 'Kirkland & Ellis LLP',
      jurisdiction: 'Illinois',
      verificationStatus: { kyc: true, bankAccount: false, signers: true, wireInstructions: false, taxDocuments: true },
      bankAccountCount: 0,
    },
  ];
  entities.push(...parties);
  
  // Documents
  const documents: DocumentEntity[] = [
    {
      id: 'doc-spa',
      type: 'document',
      displayName: 'Stock Purchase Agreement',
      status: 'verified',
      createdAt: new Date('2024-11-01'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      documentType: 'purchase_agreement',
      fileName: 'SPA_CloudMatrix_v3.pdf',
      extractionStatus: 'complete',
      extractionConfidence: 96,
      fieldCount: 45,
      discrepancyCount: 1,
      pageCount: 87,
    },
    {
      id: 'doc-escrow',
      type: 'document',
      displayName: 'Escrow Agreement',
      status: 'verified',
      createdAt: new Date('2024-11-15'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      documentType: 'escrow_agreement',
      fileName: 'Escrow_Agreement_Final.pdf',
      extractionStatus: 'complete',
      extractionConfidence: 94,
      fieldCount: 28,
      discrepancyCount: 0,
      pageCount: 32,
    },
    {
      id: 'doc-funds-flow',
      type: 'document',
      displayName: 'Funds Flow Memo',
      status: 'pending',
      createdAt: new Date('2024-12-01'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      documentType: 'funds_flow',
      fileName: 'Funds_Flow_v2.xlsx',
      extractionStatus: 'complete',
      extractionConfidence: 88,
      fieldCount: 15,
      discrepancyCount: 2,
      pageCount: 3,
    },
    {
      id: 'doc-wire',
      type: 'document',
      displayName: 'Wire Instructions',
      status: 'problem',
      createdAt: new Date('2024-12-10'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      partyId: 'party-seller',
      documentType: 'wire_instructions',
      fileName: 'Wire_Instructions_Seller.pdf',
      extractionStatus: 'complete',
      extractionConfidence: 72,
      fieldCount: 8,
      discrepancyCount: 1,
      pageCount: 1,
    },
  ];
  entities.push(...documents);
  
  // Money Flows
  const moneyFlows: MoneyFlowEntity[] = [
    {
      id: 'money-purchase',
      type: 'money_flow',
      displayName: 'Purchase Price',
      status: 'pending',
      createdAt: new Date('2024-12-01'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      sourcePartyId: 'party-buyer',
      destinationPartyId: 'party-seller',
      amount: 112_500_000,
      currency: 'USD',
      purpose: 'purchase_price',
      tier: 1,
      paymentMethod: 'wire',
      flowStatus: 'pending',
    },
    {
      id: 'money-escrow',
      type: 'money_flow',
      displayName: 'Escrow Deposit',
      status: 'verified',
      createdAt: new Date('2024-12-01'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      sourcePartyId: 'party-buyer',
      destinationPartyId: 'party-escrow',
      amount: 12_500_000,
      currency: 'USD',
      purpose: 'escrow_deposit',
      tier: 1,
      paymentMethod: 'wire',
      flowStatus: 'confirmed',
    },
  ];
  entities.push(...moneyFlows);
  
  // Discrepancies
  const discrepancies: DiscrepancyEntity[] = [
    {
      id: 'disc-1',
      type: 'discrepancy',
      displayName: 'Purchase Price Mismatch',
      status: 'problem',
      createdAt: new Date('2024-12-15'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      fieldName: 'Purchase Price',
      severity: 'high',
      sourceAValue: '$125,000,000',
      sourceBValue: '$124,500,000',
      sourceAName: 'Stock Purchase Agreement',
      sourceBName: 'Funds Flow Memo',
      impact: 'Payment amount may be incorrect',
    },
    {
      id: 'disc-2',
      type: 'discrepancy',
      displayName: 'Account Number Mismatch',
      status: 'problem',
      createdAt: new Date('2024-12-18'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      fieldName: 'Bank Account',
      severity: 'critical',
      sourceAValue: '****4521',
      sourceBValue: '****4512',
      sourceAName: 'Wire Instructions',
      sourceBName: 'Escrow Agreement',
      impact: 'Wire may fail or go to wrong account',
    },
    {
      id: 'disc-3',
      type: 'discrepancy',
      displayName: 'Closing Date Conflict',
      status: 'pending',
      createdAt: new Date('2024-12-20'),
      updatedAt: new Date(),
      dealId: 'deal-1',
      fieldName: 'Closing Date',
      severity: 'medium',
      sourceAValue: 'January 15, 2025',
      sourceBValue: 'January 20, 2025',
      sourceAName: 'SPA Section 2.1',
      sourceBName: 'Side Letter',
      impact: 'Timeline uncertainty',
    },
  ];
  entities.push(...discrepancies);
  
  // Generate nodes with positions
  // Fund node at top
  nodes.push({
    id: 'fund-1',
    type: 'fundNode',
    position: { x: 400, y: 0 },
    data: { entity: fund, connectionCount: 1, primaryMetric: '$500M', secondaryMetric: '3 deals' },
  });
  
  // Deal node in center
  nodes.push({
    id: 'deal-1',
    type: 'dealNode',
    position: { x: 400, y: 200 },
    data: { entity: deal, connectionCount: parties.length + documents.length, primaryMetric: '$125M', secondaryMetric: '78%' },
  });
  
  // Party nodes around deal
  const partyPositions = [
    { x: 100, y: 400 },
    { x: 300, y: 500 },
    { x: 500, y: 500 },
    { x: 700, y: 400 },
  ];
  parties.forEach((party, i) => {
    nodes.push({
      id: party.id,
      type: 'partyNode',
      position: partyPositions[i],
      data: { entity: party, connectionCount: 2, primaryMetric: party.role },
    });
  });
  
  // Document nodes
  const docPositions = [
    { x: 50, y: 700 },
    { x: 250, y: 750 },
    { x: 450, y: 750 },
    { x: 650, y: 700 },
  ];
  documents.forEach((doc, i) => {
    nodes.push({
      id: doc.id,
      type: 'documentNode',
      position: docPositions[i],
      data: { entity: doc, connectionCount: 1, primaryMetric: `${doc.extractionConfidence}%` },
    });
  });
  
  // Money flow nodes
  nodes.push({
    id: 'money-purchase',
    type: 'moneyNode',
    position: { x: 200, y: 350 },
    data: { entity: moneyFlows[0], connectionCount: 2, primaryMetric: '$112.5M' },
  });
  nodes.push({
    id: 'money-escrow',
    type: 'moneyNode',
    position: { x: 600, y: 350 },
    data: { entity: moneyFlows[1], connectionCount: 2, primaryMetric: '$12.5M' },
  });
  
  // Discrepancy nodes
  discrepancies.forEach((disc, i) => {
    nodes.push({
      id: disc.id,
      type: 'discrepancyNode',
      position: { x: 800, y: 600 + i * 100 },
      data: { entity: disc, connectionCount: 2, primaryMetric: disc.severity },
    });
  });
  
  // Generate edges
  // Fund to Deal
  edges.push({ id: 'e-fund-deal', source: 'fund-1', target: 'deal-1', type: 'smoothstep' });
  
  // Deal to Parties
  parties.forEach((party) => {
    edges.push({ id: `e-deal-${party.id}`, source: 'deal-1', target: party.id, type: 'smoothstep' });
  });
  
  // Deal to Documents
  documents.forEach((doc) => {
    edges.push({ id: `e-deal-${doc.id}`, source: 'deal-1', target: doc.id, type: 'smoothstep' });
  });
  
  // Money flows
  edges.push({ id: 'e-money-1-src', source: 'party-buyer', target: 'money-purchase', type: 'smoothstep', animated: true });
  edges.push({ id: 'e-money-1-dst', source: 'money-purchase', target: 'party-seller', type: 'smoothstep', animated: true });
  edges.push({ id: 'e-money-2-src', source: 'party-buyer', target: 'money-escrow', type: 'smoothstep', animated: true });
  edges.push({ id: 'e-money-2-dst', source: 'money-escrow', target: 'party-escrow', type: 'smoothstep', animated: true });
  
  // Discrepancies to documents
  edges.push({ id: 'e-disc-1-a', source: 'disc-1', target: 'doc-spa', type: 'smoothstep', style: { stroke: '#EF4444' } });
  edges.push({ id: 'e-disc-1-b', source: 'disc-1', target: 'doc-funds-flow', type: 'smoothstep', style: { stroke: '#EF4444' } });
  edges.push({ id: 'e-disc-2-a', source: 'disc-2', target: 'doc-wire', type: 'smoothstep', style: { stroke: '#EF4444' } });
  edges.push({ id: 'e-disc-2-b', source: 'disc-2', target: 'doc-escrow', type: 'smoothstep', style: { stroke: '#EF4444' } });
  
  return { entities, nodes, edges };
}
