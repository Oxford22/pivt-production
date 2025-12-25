/**
 * PE Knowledge Graph Store
 * 
 * Zustand store for managing the PE knowledge graph state
 * Implements the seven transformative PE problems with graph operations
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  KGEntity,
  KGEntityType,
  KGRelationship,
  KGRelationshipType,
  FundEntity,
  PortfolioCompanyEntity,
  ExecutiveEntity,
  InvestorEntity,
  DealEntity,
  VendorEntity,
  CovenantEntity,
  SynergyEntity,
  KGQuery,
  KGAction,
  AgentWorkflow,
  PE_QUERY_TEMPLATES,
  createRelationship,
} from './pe-knowledge-graph';

// =============================================================================
// STORE TYPES
// =============================================================================

interface PEKnowledgeGraphState {
  // Entities by type
  funds: Map<string, FundEntity>;
  portfolioCompanies: Map<string, PortfolioCompanyEntity>;
  executives: Map<string, ExecutiveEntity>;
  investors: Map<string, InvestorEntity>;
  deals: Map<string, DealEntity>;
  vendors: Map<string, VendorEntity>;
  covenants: Map<string, CovenantEntity>;
  synergies: Map<string, SynergyEntity>;
  
  // Relationships
  relationships: Map<string, KGRelationship>;
  
  // Query history
  queryHistory: KGQuery[];
  savedQueries: KGQuery[];
  
  // Actions & Workflows
  actions: KGAction[];
  workflows: AgentWorkflow[];
  
  // UI State
  selectedEntityId: string | null;
  selectedRelationshipId: string | null;
  searchQuery: string;
  filters: {
    entityTypes: KGEntityType[];
    relationshipTypes: KGRelationshipType[];
    dateRange?: { start: string; end: string };
  };
  
  // Stats
  stats: {
    totalEntities: number;
    totalRelationships: number;
    totalSynergies: number;
    totalCovenantBreaches: number;
    lastUpdated: string;
  };
}

interface PEKnowledgeGraphActions {
  // Entity CRUD
  addEntity: <T extends KGEntity>(entity: T) => void;
  updateEntity: <T extends KGEntity>(id: string, updates: Partial<T>) => void;
  deleteEntity: (id: string, type: KGEntityType) => void;
  getEntity: (id: string, type: KGEntityType) => KGEntity | undefined;
  
  // Relationship CRUD
  addRelationship: (relationship: KGRelationship) => void;
  deleteRelationship: (id: string) => void;
  getRelationshipsForEntity: (entityId: string) => KGRelationship[];
  
  // Graph Queries
  findPath: (sourceId: string, targetId: string, maxHops?: number) => KGRelationship[][];
  findConnectedEntities: (entityId: string, depth?: number) => KGEntity[];
  runQuery: (query: KGQuery) => KGEntity[];
  
  // PE-Specific Operations
  detectSynergies: () => SynergyEntity[];
  checkCovenants: () => CovenantEntity[];
  findWarmIntroPath: (targetExecutiveId: string) => ExecutiveEntity[];
  findCrossSellOpportunities: () => { source: PortfolioCompanyEntity; target: PortfolioCompanyEntity; segment: string }[];
  findGroupPurchasingOpportunities: () => { vendor: VendorEntity; companies: PortfolioCompanyEntity[]; savings: number }[];
  getExitReadyCompanies: () => PortfolioCompanyEntity[];
  getLPReupCandidates: (fundId: string) => InvestorEntity[];
  
  // Workflow Management
  startWorkflow: (workflowId: string) => void;
  pauseWorkflow: (workflowId: string) => void;
  approveWorkflowCheckpoint: (workflowId: string, checkpoint: string) => void;
  
  // UI Actions
  setSelectedEntity: (id: string | null) => void;
  setSelectedRelationship: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setFilters: (filters: Partial<PEKnowledgeGraphState['filters']>) => void;
  
  // Bulk Operations
  importEntities: (entities: KGEntity[]) => void;
  importRelationships: (relationships: KGRelationship[]) => void;
  clearAll: () => void;
  
  // Stats
  updateStats: () => void;
}

type PEKnowledgeGraphStore = PEKnowledgeGraphState & PEKnowledgeGraphActions;

// =============================================================================
// INITIAL STATE
// =============================================================================

const initialState: PEKnowledgeGraphState = {
  funds: new Map(),
  portfolioCompanies: new Map(),
  executives: new Map(),
  investors: new Map(),
  deals: new Map(),
  vendors: new Map(),
  covenants: new Map(),
  synergies: new Map(),
  relationships: new Map(),
  queryHistory: [],
  savedQueries: PE_QUERY_TEMPLATES,
  actions: [],
  workflows: [],
  selectedEntityId: null,
  selectedRelationshipId: null,
  searchQuery: '',
  filters: {
    entityTypes: [],
    relationshipTypes: [],
  },
  stats: {
    totalEntities: 0,
    totalRelationships: 0,
    totalSynergies: 0,
    totalCovenantBreaches: 0,
    lastUpdated: new Date().toISOString(),
  },
};

// =============================================================================
// STORE IMPLEMENTATION
// =============================================================================

export const usePEKnowledgeGraphStore = create<PEKnowledgeGraphStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      // -------------------------------------------------------------------------
      // Entity CRUD
      // -------------------------------------------------------------------------
      
      addEntity: <T extends KGEntity>(entity: T) => {
        set((state) => {
          const newState = { ...state };
          switch (entity.type) {
            case 'fund':
              newState.funds = new Map(state.funds).set(entity.id, entity as FundEntity);
              break;
            case 'portfolio_company':
              newState.portfolioCompanies = new Map(state.portfolioCompanies).set(entity.id, entity as PortfolioCompanyEntity);
              break;
            case 'executive':
              newState.executives = new Map(state.executives).set(entity.id, entity as ExecutiveEntity);
              break;
            case 'investor':
              newState.investors = new Map(state.investors).set(entity.id, entity as InvestorEntity);
              break;
            case 'deal':
              newState.deals = new Map(state.deals).set(entity.id, entity as DealEntity);
              break;
            case 'vendor':
              newState.vendors = new Map(state.vendors).set(entity.id, entity as VendorEntity);
              break;
            case 'covenant':
              newState.covenants = new Map(state.covenants).set(entity.id, entity as CovenantEntity);
              break;
            case 'synergy':
              newState.synergies = new Map(state.synergies).set(entity.id, entity as SynergyEntity);
              break;
          }
          return newState;
        });
        get().updateStats();
      },

      updateEntity: <T extends KGEntity>(id: string, updates: Partial<T>) => {
        set((state) => {
          const newState = { ...state };
          // Find entity across all maps
          for (const [mapName, map] of Object.entries({
            funds: state.funds,
            portfolioCompanies: state.portfolioCompanies,
            executives: state.executives,
            investors: state.investors,
            deals: state.deals,
            vendors: state.vendors,
            covenants: state.covenants,
            synergies: state.synergies,
          })) {
            if ((map as Map<string, KGEntity>).has(id)) {
              const entity = (map as Map<string, KGEntity>).get(id)!;
              const updated = {
                ...entity,
                ...updates,
                updatedAt: new Date().toISOString(),
              };
              (newState[mapName as keyof typeof newState] as Map<string, KGEntity>) = 
                new Map(map as Map<string, KGEntity>).set(id, updated);
              break;
            }
          }
          return newState;
        });
      },

      deleteEntity: (id: string, type: KGEntityType) => {
        set((state) => {
          const newState = { ...state };
          switch (type) {
            case 'fund':
              newState.funds = new Map(state.funds);
              newState.funds.delete(id);
              break;
            case 'portfolio_company':
              newState.portfolioCompanies = new Map(state.portfolioCompanies);
              newState.portfolioCompanies.delete(id);
              break;
            case 'executive':
              newState.executives = new Map(state.executives);
              newState.executives.delete(id);
              break;
            case 'investor':
              newState.investors = new Map(state.investors);
              newState.investors.delete(id);
              break;
            case 'deal':
              newState.deals = new Map(state.deals);
              newState.deals.delete(id);
              break;
            case 'vendor':
              newState.vendors = new Map(state.vendors);
              newState.vendors.delete(id);
              break;
            case 'covenant':
              newState.covenants = new Map(state.covenants);
              newState.covenants.delete(id);
              break;
            case 'synergy':
              newState.synergies = new Map(state.synergies);
              newState.synergies.delete(id);
              break;
          }
          // Also delete related relationships
          newState.relationships = new Map(
            Array.from(state.relationships.entries()).filter(
              ([_, rel]) => rel.sourceId !== id && rel.targetId !== id
            )
          );
          return newState;
        });
        get().updateStats();
      },

      getEntity: (id: string, type: KGEntityType) => {
        const state = get();
        switch (type) {
          case 'fund': return state.funds.get(id);
          case 'portfolio_company': return state.portfolioCompanies.get(id);
          case 'executive': return state.executives.get(id);
          case 'investor': return state.investors.get(id);
          case 'deal': return state.deals.get(id);
          case 'vendor': return state.vendors.get(id);
          case 'covenant': return state.covenants.get(id);
          case 'synergy': return state.synergies.get(id);
          default: return undefined;
        }
      },

      // -------------------------------------------------------------------------
      // Relationship CRUD
      // -------------------------------------------------------------------------

      addRelationship: (relationship: KGRelationship) => {
        set((state) => ({
          relationships: new Map(state.relationships).set(relationship.id, relationship),
        }));
        get().updateStats();
      },

      deleteRelationship: (id: string) => {
        set((state) => {
          const newRelationships = new Map(state.relationships);
          newRelationships.delete(id);
          return { relationships: newRelationships };
        });
        get().updateStats();
      },

      getRelationshipsForEntity: (entityId: string) => {
        const state = get();
        return Array.from(state.relationships.values()).filter(
          (rel) => rel.sourceId === entityId || rel.targetId === entityId
        );
      },

      // -------------------------------------------------------------------------
      // Graph Queries
      // -------------------------------------------------------------------------

      findPath: (sourceId: string, targetId: string, maxHops = 3) => {
        const state = get();
        const paths: KGRelationship[][] = [];
        const visited = new Set<string>();
        
        function dfs(currentId: string, currentPath: KGRelationship[], depth: number) {
          if (depth > maxHops) return;
          if (currentId === targetId && currentPath.length > 0) {
            paths.push([...currentPath]);
            return;
          }
          
          visited.add(currentId);
          
          const relationships = Array.from(state.relationships.values()).filter(
            (rel) => rel.sourceId === currentId || rel.targetId === currentId
          );
          
          for (const rel of relationships) {
            const nextId = rel.sourceId === currentId ? rel.targetId : rel.sourceId;
            if (!visited.has(nextId)) {
              currentPath.push(rel);
              dfs(nextId, currentPath, depth + 1);
              currentPath.pop();
            }
          }
          
          visited.delete(currentId);
        }
        
        dfs(sourceId, [], 0);
        return paths.sort((a, b) => a.length - b.length);
      },

      findConnectedEntities: (entityId: string, depth = 2) => {
        const state = get();
        const connected: KGEntity[] = [];
        const visited = new Set<string>();
        
        function bfs(startId: string) {
          const queue: { id: string; level: number }[] = [{ id: startId, level: 0 }];
          
          while (queue.length > 0) {
            const { id, level } = queue.shift()!;
            if (level > depth || visited.has(id)) continue;
            visited.add(id);
            
            const relationships = Array.from(state.relationships.values()).filter(
              (rel) => rel.sourceId === id || rel.targetId === id
            );
            
            for (const rel of relationships) {
              const nextId = rel.sourceId === id ? rel.targetId : rel.sourceId;
              if (!visited.has(nextId)) {
                // Find the entity
                const entity = 
                  state.portfolioCompanies.get(nextId) ||
                  state.executives.get(nextId) ||
                  state.funds.get(nextId) ||
                  state.investors.get(nextId) ||
                  state.deals.get(nextId) ||
                  state.vendors.get(nextId);
                
                if (entity) {
                  connected.push(entity);
                  queue.push({ id: nextId, level: level + 1 });
                }
              }
            }
          }
        }
        
        bfs(entityId);
        return connected;
      },

      runQuery: (query: KGQuery) => {
        // Add to history
        set((state) => ({
          queryHistory: [...state.queryHistory, query],
        }));
        
        // For now, return empty array - actual implementation would parse Cypher
        // In production, this would send to Neo4j or similar
        return [];
      },

      // -------------------------------------------------------------------------
      // PE-Specific Operations
      // -------------------------------------------------------------------------

      detectSynergies: () => {
        const state = get();
        const synergies: SynergyEntity[] = [];
        const companies = Array.from(state.portfolioCompanies.values());
        
        // Detect shared vendor synergies
        const vendorUsage = new Map<string, PortfolioCompanyEntity[]>();
        
        for (const company of companies) {
          const vendorRels = Array.from(state.relationships.values()).filter(
            (rel) => rel.sourceId === company.id && rel.type === 'company_uses_vendor'
          );
          
          for (const rel of vendorRels) {
            const existing = vendorUsage.get(rel.targetId) || [];
            existing.push(company);
            vendorUsage.set(rel.targetId, existing);
          }
        }
        
        // Create synergy entities for vendors used by 2+ companies
        for (const [vendorId, companiesUsing] of vendorUsage.entries()) {
          if (companiesUsing.length >= 2) {
            const vendor = state.vendors.get(vendorId);
            if (vendor) {
              synergies.push({
                id: `synergy-${vendorId}`,
                type: 'synergy',
                name: `Group Purchasing: ${vendor.properties.vendorName}`,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                properties: {
                  synergyName: `Group Purchasing: ${vendor.properties.vendorName}`,
                  synergyType: 'group_purchasing',
                  description: `${companiesUsing.length} portfolio companies use ${vendor.properties.vendorName}`,
                  sourceCompany: companiesUsing[0].id,
                  targetCompany: companiesUsing[1].id,
                  estimatedValue: (vendor.properties.annualSpend || 0) * 0.15 * companiesUsing.length,
                  confidenceLevel: 'high',
                  status: 'identified',
                  identifiedDate: new Date().toISOString(),
                },
              });
            }
          }
        }
        
        return synergies;
      },

      checkCovenants: () => {
        const state = get();
        const breaches: CovenantEntity[] = [];
        
        for (const covenant of state.covenants.values()) {
          if (covenant.properties.currentValue !== undefined) {
            const { threshold, currentValue, covenantType } = covenant.properties;
            
            // Check for breach based on covenant type
            let isBreach = false;
            if (covenantType === 'leverage_ratio' || covenantType === 'debt_to_ebitda') {
              isBreach = currentValue > threshold;
            } else if (covenantType === 'interest_coverage' || covenantType === 'minimum_ebitda') {
              isBreach = currentValue < threshold;
            }
            
            if (isBreach) {
              breaches.push({
                ...covenant,
                properties: {
                  ...covenant.properties,
                  status: 'breach',
                },
              });
            }
          }
        }
        
        return breaches;
      },

      findWarmIntroPath: (targetExecutiveId: string) => {
        const state = get();
        const paths = get().findPath('current-user', targetExecutiveId, 3);
        
        if (paths.length === 0) return [];
        
        // Return executives in the shortest path
        const shortestPath = paths[0];
        const executives: ExecutiveEntity[] = [];
        
        for (const rel of shortestPath) {
          const exec = state.executives.get(rel.sourceId) || state.executives.get(rel.targetId);
          if (exec && !executives.find(e => e.id === exec.id)) {
            executives.push(exec);
          }
        }
        
        return executives;
      },

      findCrossSellOpportunities: () => {
        const state = get();
        const opportunities: { source: PortfolioCompanyEntity; target: PortfolioCompanyEntity; segment: string }[] = [];
        const companies = Array.from(state.portfolioCompanies.values());
        
        // Find companies serving same customer segments
        const segmentMap = new Map<string, PortfolioCompanyEntity[]>();
        
        for (const company of companies) {
          const segmentRels = Array.from(state.relationships.values()).filter(
            (rel) => rel.sourceId === company.id && rel.type === 'company_serves_segment'
          );
          
          for (const rel of segmentRels) {
            const segment = rel.targetId;
            const existing = segmentMap.get(segment) || [];
            existing.push(company);
            segmentMap.set(segment, existing);
          }
        }
        
        // Create opportunities for overlapping segments
        for (const [segment, companiesInSegment] of segmentMap.entries()) {
          if (companiesInSegment.length >= 2) {
            for (let i = 0; i < companiesInSegment.length; i++) {
              for (let j = i + 1; j < companiesInSegment.length; j++) {
                // Check they don't compete
                const competing = Array.from(state.relationships.values()).some(
                  (rel) => 
                    rel.type === 'company_competes_with' &&
                    ((rel.sourceId === companiesInSegment[i].id && rel.targetId === companiesInSegment[j].id) ||
                     (rel.sourceId === companiesInSegment[j].id && rel.targetId === companiesInSegment[i].id))
                );
                
                if (!competing) {
                  opportunities.push({
                    source: companiesInSegment[i],
                    target: companiesInSegment[j],
                    segment,
                  });
                }
              }
            }
          }
        }
        
        return opportunities;
      },

      findGroupPurchasingOpportunities: () => {
        const state = get();
        const opportunities: { vendor: VendorEntity; companies: PortfolioCompanyEntity[]; savings: number }[] = [];
        
        for (const vendor of state.vendors.values()) {
          if (vendor.properties.groupPurchasingEligible) {
            const companiesUsing: PortfolioCompanyEntity[] = [];
            
            for (const companyId of vendor.properties.portfolioCompaniesUsing) {
              const company = state.portfolioCompanies.get(companyId);
              if (company) companiesUsing.push(company);
            }
            
            if (companiesUsing.length >= 2) {
              opportunities.push({
                vendor,
                companies: companiesUsing,
                savings: vendor.properties.potentialSavings || 0,
              });
            }
          }
        }
        
        return opportunities.sort((a, b) => b.savings - a.savings);
      },

      getExitReadyCompanies: () => {
        const state = get();
        const exitReady: PortfolioCompanyEntity[] = [];
        
        for (const company of state.portfolioCompanies.values()) {
          const { status, investmentDate, ebitdaMargin, revenueGrowth, enterpriseValue } = company.properties;
          
          if (status !== 'active') continue;
          
          // Calculate holding period
          const holdingYears = (Date.now() - new Date(investmentDate).getTime()) / (365 * 24 * 60 * 60 * 1000);
          
          // Exit readiness criteria
          const isReady = 
            holdingYears >= 3 &&
            (ebitdaMargin || 0) >= 0.15 &&
            (revenueGrowth || 0) >= 0.10;
          
          if (isReady) {
            exitReady.push(company);
          }
        }
        
        return exitReady.sort((a, b) => (b.properties.enterpriseValue || 0) - (a.properties.enterpriseValue || 0));
      },

      getLPReupCandidates: (fundId: string) => {
        const state = get();
        const candidates: InvestorEntity[] = [];
        
        for (const investor of state.investors.values()) {
          const { reUpProbability, relationshipStrength, targetAllocation } = investor.properties;
          
          // Check if LP has capacity and likelihood to re-up
          const isCandidate = 
            (reUpProbability || 0) >= 70 &&
            relationshipStrength !== 'cold' &&
            (targetAllocation.privateEquity || 0) > 0;
          
          if (isCandidate) {
            candidates.push(investor);
          }
        }
        
        return candidates.sort((a, b) => (b.properties.reUpProbability || 0) - (a.properties.reUpProbability || 0));
      },

      // -------------------------------------------------------------------------
      // Workflow Management
      // -------------------------------------------------------------------------

      startWorkflow: (workflowId: string) => {
        set((state) => ({
          workflows: state.workflows.map((w) =>
            w.id === workflowId ? { ...w, status: 'running' as const, lastRun: new Date().toISOString() } : w
          ),
        }));
      },

      pauseWorkflow: (workflowId: string) => {
        set((state) => ({
          workflows: state.workflows.map((w) =>
            w.id === workflowId ? { ...w, status: 'paused' as const } : w
          ),
        }));
      },

      approveWorkflowCheckpoint: (workflowId: string, checkpoint: string) => {
        set((state) => ({
          workflows: state.workflows.map((w) =>
            w.id === workflowId && w.pendingApproval?.checkpoint === checkpoint
              ? { ...w, pendingApproval: undefined }
              : w
          ),
        }));
      },

      // -------------------------------------------------------------------------
      // UI Actions
      // -------------------------------------------------------------------------

      setSelectedEntity: (id: string | null) => set({ selectedEntityId: id }),
      setSelectedRelationship: (id: string | null) => set({ selectedRelationshipId: id }),
      setSearchQuery: (query: string) => set({ searchQuery: query }),
      setFilters: (filters) => set((state) => ({ filters: { ...state.filters, ...filters } })),

      // -------------------------------------------------------------------------
      // Bulk Operations
      // -------------------------------------------------------------------------

      importEntities: (entities: KGEntity[]) => {
        for (const entity of entities) {
          get().addEntity(entity);
        }
      },

      importRelationships: (relationships: KGRelationship[]) => {
        set((state) => {
          const newRelationships = new Map(state.relationships);
          for (const rel of relationships) {
            newRelationships.set(rel.id, rel);
          }
          return { relationships: newRelationships };
        });
        get().updateStats();
      },

      clearAll: () => set(initialState),

      // -------------------------------------------------------------------------
      // Stats
      // -------------------------------------------------------------------------

      updateStats: () => {
        const state = get();
        const totalEntities = 
          state.funds.size +
          state.portfolioCompanies.size +
          state.executives.size +
          state.investors.size +
          state.deals.size +
          state.vendors.size +
          state.covenants.size +
          state.synergies.size;
        
        const totalCovenantBreaches = Array.from(state.covenants.values()).filter(
          (c) => c.properties.status === 'breach'
        ).length;
        
        set({
          stats: {
            totalEntities,
            totalRelationships: state.relationships.size,
            totalSynergies: state.synergies.size,
            totalCovenantBreaches,
            lastUpdated: new Date().toISOString(),
          },
        });
      },
    }),
    {
      name: 'pivt-pe-knowledge-graph',
      // Custom serialization for Maps
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name);
          if (!str) return null;
          const parsed = JSON.parse(str);
          // Convert arrays back to Maps
          return {
            ...parsed,
            state: {
              ...parsed.state,
              funds: new Map(parsed.state.funds || []),
              portfolioCompanies: new Map(parsed.state.portfolioCompanies || []),
              executives: new Map(parsed.state.executives || []),
              investors: new Map(parsed.state.investors || []),
              deals: new Map(parsed.state.deals || []),
              vendors: new Map(parsed.state.vendors || []),
              covenants: new Map(parsed.state.covenants || []),
              synergies: new Map(parsed.state.synergies || []),
              relationships: new Map(parsed.state.relationships || []),
            },
          };
        },
        setItem: (name, value) => {
          // Convert Maps to arrays for serialization
          const toSerialize = {
            ...value,
            state: {
              ...value.state,
              funds: Array.from(value.state.funds?.entries() || []),
              portfolioCompanies: Array.from(value.state.portfolioCompanies?.entries() || []),
              executives: Array.from(value.state.executives?.entries() || []),
              investors: Array.from(value.state.investors?.entries() || []),
              deals: Array.from(value.state.deals?.entries() || []),
              vendors: Array.from(value.state.vendors?.entries() || []),
              covenants: Array.from(value.state.covenants?.entries() || []),
              synergies: Array.from(value.state.synergies?.entries() || []),
              relationships: Array.from(value.state.relationships?.entries() || []),
            },
          };
          localStorage.setItem(name, JSON.stringify(toSerialize));
        },
        removeItem: (name) => localStorage.removeItem(name),
      },
    }
  )
);

// =============================================================================
// SELECTOR HOOKS
// =============================================================================

export const useFunds = () => usePEKnowledgeGraphStore((state) => Array.from(state.funds.values()));
export const usePortfolioCompanies = () => usePEKnowledgeGraphStore((state) => Array.from(state.portfolioCompanies.values()));
export const useExecutives = () => usePEKnowledgeGraphStore((state) => Array.from(state.executives.values()));
export const useInvestors = () => usePEKnowledgeGraphStore((state) => Array.from(state.investors.values()));
export const useDeals = () => usePEKnowledgeGraphStore((state) => Array.from(state.deals.values()));
export const useVendors = () => usePEKnowledgeGraphStore((state) => Array.from(state.vendors.values()));
export const useCovenants = () => usePEKnowledgeGraphStore((state) => Array.from(state.covenants.values()));
export const useSynergies = () => usePEKnowledgeGraphStore((state) => Array.from(state.synergies.values()));
export const useRelationships = () => usePEKnowledgeGraphStore((state) => Array.from(state.relationships.values()));
export const useKGStats = () => usePEKnowledgeGraphStore((state) => state.stats);
