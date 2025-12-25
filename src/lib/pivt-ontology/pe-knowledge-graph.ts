/**
 * PE Knowledge Graph Ontology
 * 
 * Based on research: "Knowledge Graphs for Private Equity: The Next Frontier for PIVT"
 * 
 * This module implements the seven transformative PE problems that knowledge graphs solve:
 * 1. Deal sourcing relationship mapping
 * 2. Cross-portfolio synergy identification
 * 3. Portfolio performance attribution
 * 4. Management team performance tracking
 * 5. Competitive intelligence
 * 6. Optimal exit timing
 * 7. LP relationship mapping
 * 
 * Architecture follows Palantir Foundry's three-layer ontology:
 * - Semantic Layer: Entity types, properties, relationships
 * - Kinetic Layer: Actions, workflows, validations
 * - Dynamic Layer: Security, access control, audit
 */

import { v4 as uuidv4 } from 'uuid';

// =============================================================================
// CORE ENTITY TYPES (Semantic Layer)
// =============================================================================

/**
 * Base entity interface for all knowledge graph nodes
 */
export interface KGEntity {
  id: string;
  type: KGEntityType;
  name: string;
  createdAt: string;
  updatedAt: string;
  validFrom?: string;  // Bitemporal: when fact became true
  validTo?: string;    // Bitemporal: when fact ceased to be true
  recordedAt?: string; // Bitemporal: when fact was recorded
  confidence?: number; // 0-100 confidence score
  source?: string;     // Data provenance
  metadata?: Record<string, unknown>;
}

export type KGEntityType =
  | 'fund'
  | 'portfolio_company'
  | 'executive'
  | 'investor'
  | 'deal'
  | 'document'
  | 'vendor'
  | 'customer_segment'
  | 'geography'
  | 'industry'
  | 'legal_entity'
  | 'covenant'
  | 'kpi'
  | 'synergy'
  | 'relationship';

// -----------------------------------------------------------------------------
// Fund Entity
// -----------------------------------------------------------------------------

export interface FundEntity extends KGEntity {
  type: 'fund';
  properties: {
    fundName: string;
    vintage: number;
    targetSize: number;
    currentSize: number;
    currency: string;
    strategy: FundStrategy;
    status: FundStatus;
    gpCommitment: number;
    managementFee: number;
    carriedInterest: number;
    hurdleRate: number;
    investmentPeriodEnd?: string;
    fundTermEnd?: string;
    // Performance metrics
    tvpi?: number;
    dpi?: number;
    rvpi?: number;
    irr?: number;
    moic?: number;
  };
}

export type FundStrategy = 
  | 'buyout' 
  | 'growth_equity' 
  | 'venture' 
  | 'distressed' 
  | 'infrastructure' 
  | 'real_estate'
  | 'secondaries'
  | 'fund_of_funds';

export type FundStatus = 
  | 'fundraising' 
  | 'investing' 
  | 'harvesting' 
  | 'fully_realized' 
  | 'extended';

// -----------------------------------------------------------------------------
// Portfolio Company Entity
// -----------------------------------------------------------------------------

export interface PortfolioCompanyEntity extends KGEntity {
  type: 'portfolio_company';
  properties: {
    companyName: string;
    legalName: string;
    industry: string;
    sector: string;
    subSector?: string;
    headquarters: string;
    foundedYear?: number;
    employeeCount?: number;
    website?: string;
    description?: string;
    // Investment details
    investmentDate: string;
    investmentType: InvestmentType;
    ownershipPercentage: number;
    boardSeats: number;
    // Financials
    revenue?: number;
    revenueGrowth?: number;
    ebitda?: number;
    ebitdaMargin?: number;
    netDebt?: number;
    enterpriseValue?: number;
    // Technology stack (for synergy detection)
    techStack?: string[];
    erpSystem?: string;
    crmSystem?: string;
    cloudProvider?: string;
    // Status
    status: PortfolioCompanyStatus;
    exitDate?: string;
    exitType?: ExitType;
    exitValue?: number;
  };
}

export type InvestmentType = 
  | 'platform' 
  | 'add_on' 
  | 'co_investment' 
  | 'minority' 
  | 'majority' 
  | 'control';

export type PortfolioCompanyStatus = 
  | 'active' 
  | 'monitoring' 
  | 'exit_planning' 
  | 'exited' 
  | 'written_off';

export type ExitType = 
  | 'ipo' 
  | 'strategic_sale' 
  | 'secondary_sale' 
  | 'recapitalization' 
  | 'dividend_recap'
  | 'write_off';

// -----------------------------------------------------------------------------
// Executive Entity (for management team tracking)
// -----------------------------------------------------------------------------

export interface ExecutiveEntity extends KGEntity {
  type: 'executive';
  properties: {
    fullName: string;
    title?: string;
    currentCompany?: string;
    linkedInUrl?: string;
    email?: string;
    phone?: string;
    // Career history (temporal)
    careerHistory: CareerPosition[];
    // Performance tracking
    dealsInvolved: number;
    successfulExits: number;
    averageHoldingPeriod?: number;
    // Vista Mavericks-style tracking
    playbook: string[];
    specializations: string[];
    trustScore?: number; // 0-100 based on track record
    // Network
    boardPositions: string[];
    advisoryRoles: string[];
  };
}

export interface CareerPosition {
  company: string;
  title: string;
  startDate: string;
  endDate?: string;
  companyOutcome?: 'successful_exit' | 'growth' | 'stable' | 'decline' | 'bankruptcy';
  responsibilities?: string[];
}

// -----------------------------------------------------------------------------
// Investor/LP Entity
// -----------------------------------------------------------------------------

export interface InvestorEntity extends KGEntity {
  type: 'investor';
  properties: {
    investorName: string;
    investorType: InvestorType;
    aum?: number;
    headquarters: string;
    // Allocation preferences
    targetAllocation: {
      privateEquity?: number;
      venture?: number;
      realEstate?: number;
      infrastructure?: number;
      hedge?: number;
      publicEquity?: number;
      fixedIncome?: number;
    };
    // Relationship tracking
    relationshipManager?: string;
    relationshipStrength: RelationshipStrength;
    lastContactDate?: string;
    // Commitment history
    totalCommitments: number;
    activeCommitments: number;
    reUpProbability?: number; // 0-100
    // Preferences
    preferredFundSize?: { min: number; max: number };
    preferredStrategy?: FundStrategy[];
    esgRequirements?: string[];
    sideLetter?: boolean;
  };
}

export type InvestorType = 
  | 'pension' 
  | 'endowment' 
  | 'foundation' 
  | 'sovereign_wealth' 
  | 'family_office' 
  | 'insurance'
  | 'fund_of_funds'
  | 'high_net_worth'
  | 'corporate';

export type RelationshipStrength = 'strong' | 'moderate' | 'developing' | 'cold';

// -----------------------------------------------------------------------------
// Deal Entity
// -----------------------------------------------------------------------------

export interface DealEntity extends KGEntity {
  type: 'deal';
  properties: {
    dealName: string;
    targetCompany: string;
    dealType: DealType;
    status: DealStatus;
    // Financials
    enterpriseValue?: number;
    equityValue?: number;
    evToEbitda?: number;
    evToRevenue?: number;
    // Thesis
    investmentThesis?: string;
    valueCreationPlan?: string[];
    keyRisks?: string[];
    // Timeline
    sourcedDate?: string;
    ndaDate?: string;
    loiDate?: string;
    signedDate?: string;
    closedDate?: string;
    // Sourcing
    sourceType: DealSourceType;
    sourcedBy?: string;
    introductionPath?: string[]; // Relationship path for warm intros
    // Competition
    competitors?: string[];
    competitorBids?: { firm: string; amount?: number }[];
  };
}

export type DealType = 
  | 'platform' 
  | 'add_on' 
  | 'carve_out' 
  | 'take_private' 
  | 'growth_investment'
  | 'recapitalization'
  | 'secondary';

export type DealStatus = 
  | 'sourced' 
  | 'preliminary_review' 
  | 'deep_dive' 
  | 'due_diligence' 
  | 'negotiation'
  | 'signed'
  | 'closed'
  | 'passed'
  | 'lost';

export type DealSourceType = 
  | 'proprietary' 
  | 'intermediary' 
  | 'network' 
  | 'cold_outreach' 
  | 'inbound';

// -----------------------------------------------------------------------------
// Vendor Entity (for synergy detection)
// -----------------------------------------------------------------------------

export interface VendorEntity extends KGEntity {
  type: 'vendor';
  properties: {
    vendorName: string;
    category: VendorCategory;
    annualSpend?: number;
    contractEndDate?: string;
    // For group purchasing synergies
    portfolioCompaniesUsing: string[];
    potentialSavings?: number;
    groupPurchasingEligible: boolean;
  };
}

export type VendorCategory = 
  | 'erp' 
  | 'crm' 
  | 'cloud_infrastructure' 
  | 'cybersecurity' 
  | 'hr_payroll'
  | 'insurance'
  | 'banking'
  | 'legal'
  | 'accounting'
  | 'marketing'
  | 'logistics'
  | 'raw_materials'
  | 'equipment';

// -----------------------------------------------------------------------------
// Covenant Entity (for compliance monitoring)
// -----------------------------------------------------------------------------

export interface CovenantEntity extends KGEntity {
  type: 'covenant';
  properties: {
    covenantName: string;
    covenantType: CovenantType;
    description: string;
    // Thresholds
    threshold: number;
    currentValue?: number;
    headroom?: number; // % cushion before breach
    // Status
    status: CovenantStatus;
    lastTestedDate?: string;
    nextTestDate?: string;
    // Breach handling
    breachHistory: CovenantBreach[];
    waiverStatus?: 'none' | 'requested' | 'granted' | 'denied';
  };
}

export type CovenantType = 
  | 'leverage_ratio' 
  | 'interest_coverage' 
  | 'fixed_charge_coverage' 
  | 'debt_to_ebitda'
  | 'minimum_ebitda'
  | 'maximum_capex'
  | 'minimum_liquidity'
  | 'asset_coverage';

export type CovenantStatus = 
  | 'compliant' 
  | 'warning' 
  | 'breach' 
  | 'waived' 
  | 'cured';

export interface CovenantBreach {
  date: string;
  value: number;
  threshold: number;
  resolution: 'waiver' | 'cure' | 'amendment' | 'default';
  notes?: string;
}

// -----------------------------------------------------------------------------
// Synergy Entity (for cross-portfolio opportunities)
// -----------------------------------------------------------------------------

export interface SynergyEntity extends KGEntity {
  type: 'synergy';
  properties: {
    synergyName: string;
    synergyType: SynergyType;
    description: string;
    // Companies involved
    sourceCompany: string;
    targetCompany: string;
    // Value
    estimatedValue: number;
    confidenceLevel: 'high' | 'medium' | 'low';
    // Status
    status: SynergyStatus;
    identifiedDate: string;
    implementedDate?: string;
    realizedValue?: number;
  };
}

export type SynergyType = 
  | 'group_purchasing' 
  | 'cross_sell' 
  | 'technology_sharing' 
  | 'talent_sharing'
  | 'geographic_expansion'
  | 'product_bundling'
  | 'shared_services'
  | 'best_practice_transfer';

export type SynergyStatus = 
  | 'identified' 
  | 'evaluating' 
  | 'approved' 
  | 'implementing' 
  | 'realized' 
  | 'rejected';

// =============================================================================
// RELATIONSHIP TYPES (Edges)
// =============================================================================

export interface KGRelationship {
  id: string;
  type: KGRelationshipType;
  sourceId: string;
  sourceType: KGEntityType;
  targetId: string;
  targetType: KGEntityType;
  properties?: Record<string, unknown>;
  strength?: number; // 0-100 relationship strength
  validFrom?: string;
  validTo?: string;
  createdAt: string;
}

export type KGRelationshipType =
  // Fund relationships
  | 'fund_owns_company'
  | 'fund_has_investor'
  | 'fund_managed_by'
  // Company relationships
  | 'company_uses_vendor'
  | 'company_serves_segment'
  | 'company_competes_with'
  | 'company_partners_with'
  | 'company_acquired_by'
  | 'company_has_subsidiary'
  // Executive relationships
  | 'executive_works_at'
  | 'executive_worked_at'
  | 'executive_board_member_of'
  | 'executive_knows'
  | 'executive_introduced'
  // Deal relationships
  | 'deal_targets_company'
  | 'deal_sourced_by'
  | 'deal_competed_by'
  // Synergy relationships
  | 'synergy_between'
  | 'synergy_involves_vendor'
  // Covenant relationships
  | 'covenant_applies_to'
  | 'covenant_tested_by';

// =============================================================================
// GRAPH QUERIES (Natural Language to Cypher patterns)
// =============================================================================

export interface KGQuery {
  id: string;
  naturalLanguage: string;
  pattern: string; // Cypher-like pattern
  parameters?: Record<string, unknown>;
  category: QueryCategory;
}

export type QueryCategory =
  | 'deal_sourcing'
  | 'synergy_detection'
  | 'performance_attribution'
  | 'management_tracking'
  | 'competitive_intelligence'
  | 'exit_timing'
  | 'lp_relationship';

/**
 * Pre-defined query templates for common PE use cases
 */
export const PE_QUERY_TEMPLATES: KGQuery[] = [
  // Deal Sourcing
  {
    id: 'warm_intro_path',
    naturalLanguage: 'Find the warmest introduction path to {targetExecutive}',
    pattern: 'MATCH path = (me:Executive)-[:knows*1..3]-(target:Executive {name: $targetExecutive}) RETURN path ORDER BY length(path)',
    category: 'deal_sourcing',
  },
  {
    id: 'executive_overlap',
    naturalLanguage: 'Find executives who worked at companies we exited',
    pattern: 'MATCH (e:Executive)-[:worked_at]->(c:PortfolioCompany {status: "exited"})-[:fund_owns_company]-(f:Fund) RETURN e, c',
    category: 'deal_sourcing',
  },
  // Synergy Detection
  {
    id: 'shared_vendors',
    naturalLanguage: 'Which portfolio companies share vendors for group purchasing?',
    pattern: 'MATCH (c1:PortfolioCompany)-[:uses_vendor]->(v:Vendor)<-[:uses_vendor]-(c2:PortfolioCompany) WHERE c1 <> c2 RETURN v, collect(c1), collect(c2)',
    category: 'synergy_detection',
  },
  {
    id: 'cross_sell_opportunities',
    naturalLanguage: 'Find cross-sell opportunities between portfolio companies',
    pattern: 'MATCH (c1:PortfolioCompany)-[:serves_segment]->(s:CustomerSegment)<-[:serves_segment]-(c2:PortfolioCompany) WHERE c1 <> c2 AND NOT (c1)-[:competes_with]-(c2) RETURN c1, c2, s',
    category: 'synergy_detection',
  },
  // Performance Attribution
  {
    id: 'value_creation_by_initiative',
    naturalLanguage: 'Attribute value creation to specific initiatives for {company}',
    pattern: 'MATCH (c:PortfolioCompany {name: $company})-[:has_initiative]->(i:Initiative)-[:impacted]->(kpi:KPI) RETURN i, kpi',
    category: 'performance_attribution',
  },
  // Management Tracking
  {
    id: 'proven_operators',
    naturalLanguage: 'Find executives with successful exits in {sector}',
    pattern: 'MATCH (e:Executive)-[:worked_at]->(c:PortfolioCompany {status: "exited", sector: $sector}) WHERE c.exitType IN ["ipo", "strategic_sale"] RETURN e, count(c) as exits ORDER BY exits DESC',
    category: 'management_tracking',
  },
  // Competitive Intelligence
  {
    id: 'competitor_activity',
    naturalLanguage: 'What deals are {competitor} pursuing in our sectors?',
    pattern: 'MATCH (d:Deal)-[:competed_by]->(f:Fund {name: $competitor})-[:targets]->(c:Company)-[:in_sector]->(s:Sector) WHERE s.name IN $ourSectors RETURN d, c, s',
    category: 'competitive_intelligence',
  },
  // Exit Timing
  {
    id: 'exit_readiness',
    naturalLanguage: 'Which portfolio companies are ready for exit?',
    pattern: 'MATCH (c:PortfolioCompany) WHERE c.holdingPeriod > 3 AND c.ebitdaMargin > 0.15 AND c.revenueGrowth > 0.10 RETURN c ORDER BY c.enterpriseValue DESC',
    category: 'exit_timing',
  },
  // LP Relationships
  {
    id: 'reup_candidates',
    naturalLanguage: 'Which LPs have capacity for Fund {fundNumber}?',
    pattern: 'MATCH (lp:Investor)-[r:committed_to]->(f:Fund) WHERE lp.reUpProbability > 70 AND lp.targetAllocation.privateEquity > r.amount RETURN lp ORDER BY lp.reUpProbability DESC',
    category: 'lp_relationship',
  },
];

// =============================================================================
// KINETIC LAYER (Actions & Workflows)
// =============================================================================

export interface KGAction {
  id: string;
  type: KGActionType;
  entityId: string;
  entityType: KGEntityType;
  triggeredBy: 'user' | 'system' | 'agent';
  triggeredAt: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  payload?: Record<string, unknown>;
  result?: Record<string, unknown>;
  auditTrail: AuditEntry[];
}

export type KGActionType =
  | 'create_entity'
  | 'update_entity'
  | 'delete_entity'
  | 'create_relationship'
  | 'delete_relationship'
  | 'run_query'
  | 'detect_synergies'
  | 'check_covenants'
  | 'generate_report'
  | 'trigger_alert'
  | 'request_approval';

export interface AuditEntry {
  timestamp: string;
  action: string;
  userId?: string;
  agentId?: string;
  details?: string;
}

// =============================================================================
// AGENTIC WORKFLOWS (LangGraph-style)
// =============================================================================

export interface AgentWorkflow {
  id: string;
  name: string;
  description: string;
  type: AgentWorkflowType;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'failed';
  // State management
  currentState: string;
  stateHistory: WorkflowState[];
  // Human-in-the-loop
  requiresApproval: boolean;
  approvalCheckpoints: string[];
  pendingApproval?: {
    checkpoint: string;
    requestedAt: string;
    requestedBy: string;
    data: Record<string, unknown>;
  };
  // Execution
  schedule?: string; // Cron expression
  lastRun?: string;
  nextRun?: string;
}

export type AgentWorkflowType =
  | 'deal_sourcing'
  | 'due_diligence'
  | 'covenant_monitoring'
  | 'portfolio_optimization'
  | 'synergy_detection'
  | 'exit_analysis';

export interface WorkflowState {
  name: string;
  enteredAt: string;
  exitedAt?: string;
  data?: Record<string, unknown>;
}

/**
 * Pre-defined agent workflow templates
 */
export const AGENT_WORKFLOW_TEMPLATES: Partial<AgentWorkflow>[] = [
  {
    name: 'Covenant Monitoring Agent',
    description: 'Real-time breach detection with auto-generated waiver drafts',
    type: 'covenant_monitoring',
    requiresApproval: true,
    approvalCheckpoints: ['waiver_draft_review', 'breach_notification'],
  },
  {
    name: 'Deal Sourcing Agent',
    description: 'Scan PitchBook, news, SEC filings to identify thesis-aligned targets',
    type: 'deal_sourcing',
    requiresApproval: true,
    approvalCheckpoints: ['target_qualification', 'outreach_approval'],
  },
  {
    name: 'Due Diligence Agent',
    description: 'Automated CIM processing, DDQ population from prior submissions',
    type: 'due_diligence',
    requiresApproval: false,
    approvalCheckpoints: [],
  },
  {
    name: 'Portfolio Optimization Agent',
    description: '24/7 KPI monitoring with pricing recommendations',
    type: 'portfolio_optimization',
    requiresApproval: true,
    approvalCheckpoints: ['pricing_change_approval'],
  },
];

// =============================================================================
// GRAPHRAG INTEGRATION
// =============================================================================

export interface GraphRAGConfig {
  // Document processing
  chunkSize: number;
  chunkOverlap: number;
  // Entity extraction
  entityTypes: KGEntityType[];
  relationshipTypes: KGRelationshipType[];
  // Community detection (Leiden algorithm)
  communityResolution: number;
  minCommunitySize: number;
  // Retrieval
  topK: number;
  similarityThreshold: number;
  // Hybrid search weights
  vectorWeight: number;
  graphWeight: number;
}

export const DEFAULT_GRAPHRAG_CONFIG: GraphRAGConfig = {
  chunkSize: 1000,
  chunkOverlap: 200,
  entityTypes: ['portfolio_company', 'executive', 'deal', 'investor', 'covenant'],
  relationshipTypes: ['fund_owns_company', 'executive_works_at', 'company_uses_vendor'],
  communityResolution: 1.0,
  minCommunitySize: 3,
  topK: 10,
  similarityThreshold: 0.7,
  vectorWeight: 0.5,
  graphWeight: 0.5,
};

// =============================================================================
// FACTORY FUNCTIONS
// =============================================================================

export function createFundEntity(data: Partial<FundEntity['properties']>): FundEntity {
  return {
    id: uuidv4(),
    type: 'fund',
    name: data.fundName || 'New Fund',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    properties: {
      fundName: data.fundName || 'New Fund',
      vintage: data.vintage || new Date().getFullYear(),
      targetSize: data.targetSize || 0,
      currentSize: data.currentSize || 0,
      currency: data.currency || 'USD',
      strategy: data.strategy || 'buyout',
      status: data.status || 'fundraising',
      gpCommitment: data.gpCommitment || 0,
      managementFee: data.managementFee || 0.02,
      carriedInterest: data.carriedInterest || 0.20,
      hurdleRate: data.hurdleRate || 0.08,
      ...data,
    },
  };
}

export function createPortfolioCompanyEntity(
  data: Partial<PortfolioCompanyEntity['properties']>
): PortfolioCompanyEntity {
  return {
    id: uuidv4(),
    type: 'portfolio_company',
    name: data.companyName || 'New Company',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    properties: {
      companyName: data.companyName || 'New Company',
      legalName: data.legalName || data.companyName || 'New Company',
      industry: data.industry || 'Technology',
      sector: data.sector || 'Software',
      headquarters: data.headquarters || 'United States',
      investmentDate: data.investmentDate || new Date().toISOString(),
      investmentType: data.investmentType || 'platform',
      ownershipPercentage: data.ownershipPercentage || 0,
      boardSeats: data.boardSeats || 0,
      status: data.status || 'active',
      ...data,
    },
  };
}

export function createExecutiveEntity(
  data: Partial<ExecutiveEntity['properties']>
): ExecutiveEntity {
  return {
    id: uuidv4(),
    type: 'executive',
    name: data.fullName || 'New Executive',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    properties: {
      fullName: data.fullName || 'New Executive',
      careerHistory: data.careerHistory || [],
      dealsInvolved: data.dealsInvolved || 0,
      successfulExits: data.successfulExits || 0,
      playbook: data.playbook || [],
      specializations: data.specializations || [],
      boardPositions: data.boardPositions || [],
      advisoryRoles: data.advisoryRoles || [],
      ...data,
    },
  };
}

export function createRelationship(
  type: KGRelationshipType,
  sourceId: string,
  sourceType: KGEntityType,
  targetId: string,
  targetType: KGEntityType,
  properties?: Record<string, unknown>
): KGRelationship {
  return {
    id: uuidv4(),
    type,
    sourceId,
    sourceType,
    targetId,
    targetType,
    properties,
    createdAt: new Date().toISOString(),
  };
}

// =============================================================================
// EXPORTS
// =============================================================================

export type {
  KGEntity,
  KGRelationship,
  KGQuery,
  KGAction,
  AgentWorkflow,
  GraphRAGConfig,
};
