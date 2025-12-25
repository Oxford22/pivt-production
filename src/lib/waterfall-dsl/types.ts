/**
 * Waterfall DSL Type Definitions
 * Computational Law Engine for PE/M&A Distributions
 */

// ============================================
// CORE WATERFALL TYPES
// ============================================

export type WaterfallModel = 'american' | 'european';
export type TierType = 'roc' | 'preferred_return' | 'gp_catchup' | 'carried_interest' | 'custom';
export type AllocationMethod = 'pro_rata' | 'pari_passu' | 'sequential' | 'waterfall';

export interface CashFlow {
  date: Date;
  amount: number; // Negative for contributions, positive for distributions
  description: string;
  dealId?: string;
}

export interface WaterfallParticipant {
  id: string;
  name: string;
  type: 'lp' | 'gp';
  commitmentAmount: number;
  contributedCapital: number;
  distributedCapital: number;
  ownershipPercentage: number;
  cashFlows: CashFlow[];
}

// ============================================
// TIER DEFINITIONS
// ============================================

export interface ReturnOfCapitalTier {
  type: 'roc';
  priority: number;
  lpAllocation: 100;
  gpAllocation: 0;
  targetAmount: number; // Total LP contributed capital
}

export interface PreferredReturnTier {
  type: 'preferred_return';
  priority: number;
  hurdleRate: number; // e.g., 0.08 for 8%
  compoundingFrequency: 'annual' | 'quarterly' | 'continuous';
  lpAllocation: 100;
  gpAllocation: 0;
  calculationMethod: 'irr' | 'simple' | 'compound';
}

export interface GPCatchupTier {
  type: 'gp_catchup';
  priority: number;
  catchupPercentage: number; // e.g., 1.0 for 100%, 0.8 for 80%
  targetCarryPercentage: number; // e.g., 0.20 for 20% carry
  lpAllocation: number;
  gpAllocation: number;
}

export interface CarriedInterestTier {
  type: 'carried_interest';
  priority: number;
  carryPercentage: number; // e.g., 0.20 for 20%
  lpAllocation: number; // e.g., 80
  gpAllocation: number; // e.g., 20
}

export interface CustomTier {
  type: 'custom';
  priority: number;
  name: string;
  lpAllocation: number;
  gpAllocation: number;
  condition?: string; // DSL condition expression
  targetAmount?: number;
}

export type WaterfallTier = 
  | ReturnOfCapitalTier 
  | PreferredReturnTier 
  | GPCatchupTier 
  | CarriedInterestTier 
  | CustomTier;

// ============================================
// WATERFALL DEFINITION
// ============================================

export interface WaterfallDefinition {
  id: string;
  name: string;
  model: WaterfallModel;
  tiers: WaterfallTier[];
  participants: WaterfallParticipant[];
  totalCommitment: number;
  totalContributions: number;
  managementFeeRate?: number;
  clawbackEnabled: boolean;
  clawbackThreshold?: number;
}

// ============================================
// EXECUTION RESULTS
// ============================================

export interface TierAllocation {
  tierId: string;
  tierType: TierType;
  tierPriority: number;
  amountAllocated: number;
  lpShare: number;
  gpShare: number;
  isFilled: boolean;
  remainingCapacity: number;
  formula: string; // Human-readable formula used
}

export interface ParticipantDistribution {
  participantId: string;
  participantName: string;
  participantType: 'lp' | 'gp';
  grossDistribution: number;
  byTier: {
    tierType: TierType;
    amount: number;
  }[];
  carriedInterestEarned: number;
  clawbackLiability: number;
  netDistribution: number;
}

export interface IRRCalculation {
  participantId: string;
  cashFlows: CashFlow[];
  irr: number;
  iterations: number;
  converged: boolean;
  hurdleMet: boolean;
  hurdleShortfall: number;
}

export interface WaterfallExecutionResult {
  waterfallId: string;
  executionTimestamp: Date;
  model: WaterfallModel;
  totalDistributable: number;
  tierAllocations: TierAllocation[];
  participantDistributions: ParticipantDistribution[];
  irrCalculations: IRRCalculation[];
  clawbackLedger: ClawbackEntry[];
  auditTrail: AuditEntry[];
  validationErrors: ValidationError[];
  isValid: boolean;
}

// ============================================
// CLAWBACK TRACKING (American Waterfall)
// ============================================

export interface ClawbackEntry {
  dealId: string;
  dealName: string;
  gpCarryReceived: number;
  dealProfit: number;
  potentialClawback: number;
  isRealized: boolean;
  realizedDate?: Date;
}

// ============================================
// AUDIT & VALIDATION
// ============================================

export interface AuditEntry {
  timestamp: Date;
  step: string;
  tier: string;
  input: Record<string, number>;
  output: Record<string, number>;
  formula: string;
  notes?: string;
}

export interface ValidationError {
  code: string;
  message: string;
  severity: 'error' | 'warning';
  tier?: string;
  field?: string;
}

export interface ValidationRule {
  id: string;
  name: string;
  description: string;
  validate: (result: WaterfallExecutionResult, definition: WaterfallDefinition) => ValidationError | null;
}

// ============================================
// DSL PARSING
// ============================================

export interface ParsedWaterfallRule {
  type: TierType;
  priority: number;
  parameters: Record<string, number | string | boolean>;
  conditions: ParsedCondition[];
}

export interface ParsedCondition {
  field: string;
  operator: 'eq' | 'gt' | 'lt' | 'gte' | 'lte' | 'between';
  value: number | string | [number, number];
}

export interface DSLParseResult {
  success: boolean;
  definition?: WaterfallDefinition;
  errors: string[];
  warnings: string[];
}
