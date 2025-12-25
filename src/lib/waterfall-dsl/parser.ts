/**
 * Waterfall DSL Parser
 * Converts JSON/text waterfall definitions into executable structures
 */

import type {
  WaterfallDefinition,
  WaterfallTier,
  WaterfallParticipant,
  DSLParseResult,
  ParsedWaterfallRule,
  TierType,
  WaterfallModel,
  ReturnOfCapitalTier,
  PreferredReturnTier,
  GPCatchupTier,
  CarriedInterestTier,
  CustomTier,
} from './types';

// ============================================
// DSL SCHEMA DEFINITIONS
// ============================================

interface RawWaterfallInput {
  id?: string;
  name: string;
  model: 'american' | 'european';
  tiers: RawTierInput[];
  participants: RawParticipantInput[];
  managementFeeRate?: number;
  clawbackEnabled?: boolean;
  clawbackThreshold?: number;
}

interface RawTierInput {
  type: string;
  priority: number;
  hurdleRate?: number;
  compoundingFrequency?: string;
  calculationMethod?: string;
  catchupPercentage?: number;
  targetCarryPercentage?: number;
  carryPercentage?: number;
  lpAllocation?: number;
  gpAllocation?: number;
  name?: string;
  condition?: string;
  targetAmount?: number;
}

interface RawParticipantInput {
  id: string;
  name: string;
  type: 'lp' | 'gp';
  commitmentAmount: number;
  contributedCapital?: number;
  distributedCapital?: number;
  ownershipPercentage?: number;
  cashFlows?: Array<{
    date: string;
    amount: number;
    description?: string;
    dealId?: string;
  }>;
}

// ============================================
// PARSER CLASS
// ============================================

export class WaterfallDSLParser {
  private errors: string[] = [];
  private warnings: string[] = [];

  /**
   * Parse a JSON waterfall definition into a structured WaterfallDefinition
   */
  parse(input: RawWaterfallInput | string): DSLParseResult {
    this.errors = [];
    this.warnings = [];

    try {
      const rawInput = typeof input === 'string' ? JSON.parse(input) : input;
      
      // Validate required fields
      if (!rawInput.name) {
        this.errors.push('Missing required field: name');
      }
      if (!rawInput.model) {
        this.errors.push('Missing required field: model');
      }
      if (!rawInput.tiers || !Array.isArray(rawInput.tiers)) {
        this.errors.push('Missing or invalid field: tiers (must be an array)');
      }
      if (!rawInput.participants || !Array.isArray(rawInput.participants)) {
        this.errors.push('Missing or invalid field: participants (must be an array)');
      }

      if (this.errors.length > 0) {
        return { success: false, errors: this.errors, warnings: this.warnings };
      }

      // Parse tiers
      const tiers = this.parseTiers(rawInput.tiers);
      
      // Parse participants
      const participants = this.parseParticipants(rawInput.participants);

      // Calculate totals
      const totalCommitment = participants.reduce((sum, p) => sum + p.commitmentAmount, 0);
      const totalContributions = participants.reduce((sum, p) => sum + p.contributedCapital, 0);

      const definition: WaterfallDefinition = {
        id: rawInput.id || crypto.randomUUID(),
        name: rawInput.name,
        model: rawInput.model as WaterfallModel,
        tiers,
        participants,
        totalCommitment,
        totalContributions,
        managementFeeRate: rawInput.managementFeeRate,
        clawbackEnabled: rawInput.clawbackEnabled ?? (rawInput.model === 'american'),
        clawbackThreshold: rawInput.clawbackThreshold,
      };

      // Validate the complete definition
      this.validateDefinition(definition);

      return {
        success: this.errors.length === 0,
        definition: this.errors.length === 0 ? definition : undefined,
        errors: this.errors,
        warnings: this.warnings,
      };
    } catch (e) {
      this.errors.push(`Parse error: ${e instanceof Error ? e.message : 'Unknown error'}`);
      return { success: false, errors: this.errors, warnings: this.warnings };
    }
  }

  /**
   * Parse tier definitions
   */
  private parseTiers(rawTiers: RawTierInput[]): WaterfallTier[] {
    return rawTiers.map((raw, index) => {
      const tierType = this.normalizeTierType(raw.type);
      
      switch (tierType) {
        case 'roc':
          return this.parseROCTier(raw, index);
        case 'preferred_return':
          return this.parsePreferredReturnTier(raw, index);
        case 'gp_catchup':
          return this.parseGPCatchupTier(raw, index);
        case 'carried_interest':
          return this.parseCarriedInterestTier(raw, index);
        default:
          return this.parseCustomTier(raw, index);
      }
    });
  }

  private normalizeTierType(type: string): TierType {
    const normalized = type.toLowerCase().replace(/[_\s-]/g, '');
    const mapping: Record<string, TierType> = {
      'roc': 'roc',
      'returnofcapital': 'roc',
      'capitalreturn': 'roc',
      'preferredreturn': 'preferred_return',
      'prefreturn': 'preferred_return',
      'hurdle': 'preferred_return',
      'gpcatchup': 'gp_catchup',
      'catchup': 'gp_catchup',
      'carriedinterest': 'carried_interest',
      'carry': 'carried_interest',
      'promote': 'carried_interest',
    };
    return mapping[normalized] || 'custom';
  }

  private parseROCTier(raw: RawTierInput, index: number): ReturnOfCapitalTier {
    return {
      type: 'roc',
      priority: raw.priority ?? index + 1,
      lpAllocation: 100,
      gpAllocation: 0,
      targetAmount: raw.targetAmount ?? 0, // Will be calculated from LP contributions
    };
  }

  private parsePreferredReturnTier(raw: RawTierInput, index: number): PreferredReturnTier {
    if (!raw.hurdleRate) {
      this.warnings.push(`Tier ${index + 1}: No hurdle rate specified, defaulting to 8%`);
    }
    return {
      type: 'preferred_return',
      priority: raw.priority ?? index + 1,
      hurdleRate: raw.hurdleRate ?? 0.08,
      compoundingFrequency: (raw.compoundingFrequency as 'annual' | 'quarterly' | 'continuous') ?? 'annual',
      lpAllocation: 100,
      gpAllocation: 0,
      calculationMethod: (raw.calculationMethod as 'irr' | 'simple' | 'compound') ?? 'irr',
    };
  }

  private parseGPCatchupTier(raw: RawTierInput, index: number): GPCatchupTier {
    const catchupPct = raw.catchupPercentage ?? 1.0;
    const targetCarry = raw.targetCarryPercentage ?? 0.20;
    
    return {
      type: 'gp_catchup',
      priority: raw.priority ?? index + 1,
      catchupPercentage: catchupPct,
      targetCarryPercentage: targetCarry,
      lpAllocation: (1 - catchupPct) * 100,
      gpAllocation: catchupPct * 100,
    };
  }

  private parseCarriedInterestTier(raw: RawTierInput, index: number): CarriedInterestTier {
    const carryPct = raw.carryPercentage ?? 0.20;
    return {
      type: 'carried_interest',
      priority: raw.priority ?? index + 1,
      carryPercentage: carryPct,
      lpAllocation: (1 - carryPct) * 100,
      gpAllocation: carryPct * 100,
    };
  }

  private parseCustomTier(raw: RawTierInput, index: number): CustomTier {
    return {
      type: 'custom',
      priority: raw.priority ?? index + 1,
      name: raw.name ?? `Custom Tier ${index + 1}`,
      lpAllocation: raw.lpAllocation ?? 50,
      gpAllocation: raw.gpAllocation ?? 50,
      condition: raw.condition,
      targetAmount: raw.targetAmount,
    };
  }

  /**
   * Parse participant definitions
   */
  private parseParticipants(rawParticipants: RawParticipantInput[]): WaterfallParticipant[] {
    return rawParticipants.map((raw) => ({
      id: raw.id,
      name: raw.name,
      type: raw.type,
      commitmentAmount: raw.commitmentAmount,
      contributedCapital: raw.contributedCapital ?? raw.commitmentAmount,
      distributedCapital: raw.distributedCapital ?? 0,
      ownershipPercentage: raw.ownershipPercentage ?? 0,
      cashFlows: (raw.cashFlows ?? []).map(cf => ({
        date: new Date(cf.date),
        amount: cf.amount,
        description: cf.description ?? '',
        dealId: cf.dealId,
      })),
    }));
  }

  /**
   * Validate the complete waterfall definition
   */
  private validateDefinition(definition: WaterfallDefinition): void {
    // Check tier priorities are unique and sequential
    const priorities = definition.tiers.map(t => t.priority).sort((a, b) => a - b);
    for (let i = 0; i < priorities.length; i++) {
      if (priorities[i] !== i + 1) {
        this.warnings.push(`Tier priorities should be sequential starting from 1. Found gap or duplicate.`);
        break;
      }
    }

    // Check LP/GP allocations sum to 100 for each tier
    definition.tiers.forEach((tier, i) => {
      const sum = tier.lpAllocation + tier.gpAllocation;
      if (Math.abs(sum - 100) > 0.01) {
        this.errors.push(`Tier ${i + 1}: LP + GP allocation must equal 100% (got ${sum}%)`);
      }
    });

    // Check at least one LP and one GP
    const hasLP = definition.participants.some(p => p.type === 'lp');
    const hasGP = definition.participants.some(p => p.type === 'gp');
    if (!hasLP) this.errors.push('At least one LP participant is required');
    if (!hasGP) this.warnings.push('No GP participant defined');

    // European waterfall should have clawback enabled
    if (definition.model === 'european' && !definition.clawbackEnabled) {
      this.warnings.push('European waterfall typically requires clawback provisions');
    }

    // Validate ROC tier exists and is first
    const rocTier = definition.tiers.find(t => t.type === 'roc');
    if (rocTier && rocTier.priority !== 1) {
      this.warnings.push('Return of Capital tier is typically priority 1');
    }
  }

  /**
   * Parse natural language waterfall description (simplified)
   */
  static parseNaturalLanguage(text: string): ParsedWaterfallRule[] {
    const rules: ParsedWaterfallRule[] = [];
    const lines = text.split('\n').filter(l => l.trim());

    for (const line of lines) {
      const lowerLine = line.toLowerCase();
      
      // Detect hurdle rate
      const hurdleMatch = lowerLine.match(/(\d+(?:\.\d+)?)\s*%?\s*(?:hurdle|preferred\s*return|pref)/);
      if (hurdleMatch) {
        rules.push({
          type: 'preferred_return',
          priority: 2,
          parameters: { hurdleRate: parseFloat(hurdleMatch[1]) / 100 },
          conditions: [],
        });
      }

      // Detect carry percentage
      const carryMatch = lowerLine.match(/(\d+(?:\.\d+)?)\s*%?\s*(?:carry|carried\s*interest|promote)/);
      if (carryMatch) {
        rules.push({
          type: 'carried_interest',
          priority: 4,
          parameters: { carryPercentage: parseFloat(carryMatch[1]) / 100 },
          conditions: [],
        });
      }

      // Detect catch-up
      const catchupMatch = lowerLine.match(/(\d+(?:\.\d+)?)\s*%?\s*(?:catch-?up|catchup)/);
      if (catchupMatch) {
        rules.push({
          type: 'gp_catchup',
          priority: 3,
          parameters: { catchupPercentage: parseFloat(catchupMatch[1]) / 100 },
          conditions: [],
        });
      }
    }

    // Always include ROC as first tier
    rules.unshift({
      type: 'roc',
      priority: 1,
      parameters: {},
      conditions: [],
    });

    return rules;
  }
}

/**
 * Convenience function for parsing
 */
export function parseWaterfall(input: RawWaterfallInput | string): DSLParseResult {
  const parser = new WaterfallDSLParser();
  return parser.parse(input);
}
