/**
 * Waterfall DSL Validator
 * Formal verification rules for PE/M&A waterfall distributions
 */

import type {
  WaterfallDefinition,
  WaterfallExecutionResult,
  ValidationError,
  ValidationRule,
} from './types';

// ============================================
// VALIDATION RULES
// ============================================

/**
 * Rule: GP never receives carry before LP ROC is complete
 */
const gpNeverBeforeLPROC: ValidationRule = {
  id: 'GP_AFTER_LP_ROC',
  name: 'GP Carry After LP ROC',
  description: 'GP should not receive carried interest until all LP capital has been returned',
  validate: (result, definition) => {
    const rocTier = result.tierAllocations.find(t => t.tierType === 'roc');
    const gpCarryTiers = result.tierAllocations.filter(
      t => t.tierType === 'carried_interest' || t.tierType === 'gp_catchup'
    );

    // If ROC tier is not fully filled
    if (rocTier && !rocTier.isFilled) {
      // Check if any GP carry was distributed
      const gpCarryDistributed = gpCarryTiers.reduce((sum, t) => sum + t.gpShare, 0);
      if (gpCarryDistributed > 0) {
        return {
          code: 'GP_CARRY_BEFORE_ROC',
          message: `GP received $${gpCarryDistributed.toLocaleString()} in carry before LP capital was fully returned`,
          severity: 'error',
          tier: 'carried_interest',
        };
      }
    }

    return null;
  },
};

/**
 * Rule: Preferred return must be satisfied before GP catch-up
 */
const preferredBeforeCatchup: ValidationRule = {
  id: 'PREF_BEFORE_CATCHUP',
  name: 'Preferred Return Before Catch-up',
  description: 'LP preferred return must be satisfied before GP catch-up begins',
  validate: (result) => {
    const prefTier = result.tierAllocations.find(t => t.tierType === 'preferred_return');
    const catchupTier = result.tierAllocations.find(t => t.tierType === 'gp_catchup');

    if (prefTier && catchupTier && !prefTier.isFilled && catchupTier.amountAllocated > 0) {
      return {
        code: 'CATCHUP_BEFORE_PREF',
        message: `GP catch-up received funds before LP preferred return was fully satisfied`,
        severity: 'error',
        tier: 'gp_catchup',
      };
    }

    return null;
  },
};

/**
 * Rule: Total distributions must equal input amount
 */
const distributionsSumToTotal: ValidationRule = {
  id: 'DISTRIBUTIONS_SUM',
  name: 'Distribution Sum Validation',
  description: 'Total participant distributions must equal total distributable amount',
  validate: (result) => {
    const totalDistributed = result.participantDistributions
      .reduce((sum, p) => sum + p.grossDistribution, 0);
    
    const difference = Math.abs(result.totalDistributable - totalDistributed);
    
    if (difference > 0.01) { // Allow for floating point errors
      return {
        code: 'DISTRIBUTION_MISMATCH',
        message: `Total distributions ($${totalDistributed.toLocaleString()}) do not match distributable amount ($${result.totalDistributable.toLocaleString()})`,
        severity: 'error',
      };
    }

    return null;
  },
};

/**
 * Rule: LP/GP splits within each tier must sum to 100%
 */
const tierSplitValidation: ValidationRule = {
  id: 'TIER_SPLIT_100',
  name: 'Tier Split Validation',
  description: 'LP and GP allocations within each tier must sum to 100%',
  validate: (result, definition) => {
    for (const tier of definition.tiers) {
      const sum = tier.lpAllocation + tier.gpAllocation;
      if (Math.abs(sum - 100) > 0.01) {
        return {
          code: 'TIER_SPLIT_INVALID',
          message: `Tier ${tier.priority} has LP/GP split of ${sum}% (should be 100%)`,
          severity: 'error',
          tier: tier.type,
        };
      }
    }
    return null;
  },
};

/**
 * Rule: IRR calculation must converge
 */
const irrConvergence: ValidationRule = {
  id: 'IRR_CONVERGENCE',
  name: 'IRR Calculation Convergence',
  description: 'IRR calculations must converge within iteration limit',
  validate: (result) => {
    const nonConverged = result.irrCalculations.filter(c => !c.converged);
    
    if (nonConverged.length > 0) {
      return {
        code: 'IRR_NOT_CONVERGED',
        message: `IRR calculation did not converge for ${nonConverged.length} participant(s)`,
        severity: 'warning',
      };
    }

    return null;
  },
};

/**
 * Rule: Clawback liabilities must be tracked for American waterfall
 */
const clawbackTracking: ValidationRule = {
  id: 'CLAWBACK_TRACKING',
  name: 'Clawback Liability Tracking',
  description: 'American waterfall must track GP clawback liabilities',
  validate: (result, definition) => {
    if (definition.model !== 'american') return null;

    const gpCarryDistributed = result.participantDistributions
      .filter(p => p.participantType === 'gp')
      .reduce((sum, p) => sum + p.carriedInterestEarned, 0);

    if (gpCarryDistributed > 0 && result.clawbackLedger.length === 0) {
      return {
        code: 'CLAWBACK_NOT_TRACKED',
        message: `GP received $${gpCarryDistributed.toLocaleString()} in carry but clawback liability not tracked`,
        severity: 'warning',
      };
    }

    return null;
  },
};

/**
 * Rule: No negative distributions
 */
const noNegativeDistributions: ValidationRule = {
  id: 'NO_NEGATIVE_DIST',
  name: 'No Negative Distributions',
  description: 'No participant should receive a negative distribution',
  validate: (result) => {
    const negative = result.participantDistributions.find(p => p.grossDistribution < 0);
    
    if (negative) {
      return {
        code: 'NEGATIVE_DISTRIBUTION',
        message: `Participant ${negative.participantName} has negative distribution of $${negative.grossDistribution.toLocaleString()}`,
        severity: 'error',
      };
    }

    return null;
  },
};

/**
 * Rule: European waterfall whole-of-fund check
 */
const europeanWholeOfFund: ValidationRule = {
  id: 'EUROPEAN_WHOLE_FUND',
  name: 'European Whole-of-Fund Verification',
  description: 'European waterfall should consider unrealized investments',
  validate: (result, definition) => {
    if (definition.model !== 'european') return null;

    // Check if all LP capital has been returned across fund
    const totalLPContributed = definition.participants
      .filter(p => p.type === 'lp')
      .reduce((sum, p) => sum + p.contributedCapital, 0);

    const totalLPDistributed = definition.participants
      .filter(p => p.type === 'lp')
      .reduce((sum, p) => sum + p.distributedCapital, 0);

    const rocTier = result.tierAllocations.find(t => t.tierType === 'roc');
    const totalLPFromThisDistribution = rocTier?.lpShare || 0;

    const gpCarryEarned = result.participantDistributions
      .filter(p => p.participantType === 'gp')
      .reduce((sum, p) => sum + p.carriedInterestEarned, 0);

    // If GP is getting carry but total LP distributions < contributions
    if (gpCarryEarned > 0 && (totalLPDistributed + totalLPFromThisDistribution) < totalLPContributed) {
      return {
        code: 'EUROPEAN_ROC_INCOMPLETE',
        message: `European waterfall: GP receiving carry while LP ROC still incomplete across fund`,
        severity: 'warning',
      };
    }

    return null;
  },
};

// ============================================
// VALIDATOR CLASS
// ============================================

export class WaterfallValidator {
  private rules: ValidationRule[] = [
    gpNeverBeforeLPROC,
    preferredBeforeCatchup,
    distributionsSumToTotal,
    tierSplitValidation,
    irrConvergence,
    clawbackTracking,
    noNegativeDistributions,
    europeanWholeOfFund,
  ];

  /**
   * Run all validation rules
   */
  validate(
    result: WaterfallExecutionResult,
    definition: WaterfallDefinition
  ): ValidationError[] {
    const errors: ValidationError[] = [];

    for (const rule of this.rules) {
      const error = rule.validate(result, definition);
      if (error) {
        errors.push(error);
      }
    }

    return errors;
  }

  /**
   * Add a custom validation rule
   */
  addRule(rule: ValidationRule): void {
    this.rules.push(rule);
  }

  /**
   * Validate and annotate result
   */
  validateAndAnnotate(
    result: WaterfallExecutionResult,
    definition: WaterfallDefinition
  ): WaterfallExecutionResult {
    const errors = this.validate(result, definition);
    
    return {
      ...result,
      validationErrors: errors,
      isValid: !errors.some(e => e.severity === 'error'),
    };
  }
}

/**
 * Convenience function for validation
 */
export function validateWaterfall(
  result: WaterfallExecutionResult,
  definition: WaterfallDefinition
): ValidationError[] {
  const validator = new WaterfallValidator();
  return validator.validate(result, definition);
}
