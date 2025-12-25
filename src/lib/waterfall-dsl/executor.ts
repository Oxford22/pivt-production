/**
 * Waterfall DSL Executor
 * Deterministic calculation engine for PE/M&A waterfall distributions
 */

import type {
  WaterfallDefinition,
  WaterfallTier,
  WaterfallParticipant,
  WaterfallExecutionResult,
  TierAllocation,
  ParticipantDistribution,
  IRRCalculation,
  ClawbackEntry,
  AuditEntry,
  CashFlow,
} from './types';

// ============================================
// CONSTANTS
// ============================================

const MAX_IRR_ITERATIONS = 100;
const IRR_TOLERANCE = 1e-10;
const DAYS_PER_YEAR = 365.25;

// ============================================
// EXECUTOR CLASS
// ============================================

export class WaterfallExecutor {
  private auditTrail: AuditEntry[] = [];
  private clawbackLedger: ClawbackEntry[] = [];

  /**
   * Execute waterfall distribution calculation
   */
  execute(
    definition: WaterfallDefinition,
    distributionAmount: number,
    asOfDate: Date = new Date()
  ): WaterfallExecutionResult {
    this.auditTrail = [];
    this.clawbackLedger = [];

    this.log('initialization', 'N/A', 
      { distributionAmount, asOfDate: asOfDate.toISOString() },
      {},
      'Starting waterfall execution'
    );

    // Calculate LP contributed capital for ROC tier
    const lpContributions = definition.participants
      .filter(p => p.type === 'lp')
      .reduce((sum, p) => sum + p.contributedCapital, 0);

    // Calculate IRR for each participant (needed for preferred return)
    const irrCalculations = this.calculateAllIRRs(definition.participants, asOfDate);

    // Execute tiers sequentially
    const tierAllocations: TierAllocation[] = [];
    let remainingDistributable = distributionAmount;
    
    const sortedTiers = [...definition.tiers].sort((a, b) => a.priority - b.priority);

    for (const tier of sortedTiers) {
      if (remainingDistributable <= 0) {
        tierAllocations.push(this.createEmptyTierAllocation(tier));
        continue;
      }

      const allocation = this.executeTier(
        tier,
        remainingDistributable,
        lpContributions,
        irrCalculations,
        definition,
        asOfDate
      );

      tierAllocations.push(allocation);
      remainingDistributable -= allocation.amountAllocated;

      this.log(
        'tier_execution',
        tier.type,
        { remainingBefore: remainingDistributable + allocation.amountAllocated },
        { allocated: allocation.amountAllocated, remaining: remainingDistributable },
        allocation.formula
      );
    }

    // Calculate per-participant distributions
    const participantDistributions = this.calculateParticipantDistributions(
      definition.participants,
      tierAllocations,
      definition
    );

    // Track clawback for American waterfall
    if (definition.model === 'american' && definition.clawbackEnabled) {
      this.calculateClawback(participantDistributions, definition);
    }

    return {
      waterfallId: definition.id,
      executionTimestamp: new Date(),
      model: definition.model,
      totalDistributable: distributionAmount,
      tierAllocations,
      participantDistributions,
      irrCalculations,
      clawbackLedger: this.clawbackLedger,
      auditTrail: this.auditTrail,
      validationErrors: [],
      isValid: true,
    };
  }

  /**
   * Execute a single tier
   */
  private executeTier(
    tier: WaterfallTier,
    available: number,
    lpContributions: number,
    irrCalcs: IRRCalculation[],
    definition: WaterfallDefinition,
    asOfDate: Date
  ): TierAllocation {
    switch (tier.type) {
      case 'roc':
        return this.executeROCTier(tier, available, lpContributions, definition);
      case 'preferred_return':
        return this.executePreferredReturnTier(tier, available, irrCalcs, definition, asOfDate);
      case 'gp_catchup':
        return this.executeGPCatchupTier(tier, available, definition);
      case 'carried_interest':
        return this.executeCarriedInterestTier(tier, available);
      default:
        return this.executeCustomTier(tier, available);
    }
  }

  /**
   * Return of Capital Tier
   */
  private executeROCTier(
    tier: WaterfallTier,
    available: number,
    lpContributions: number,
    definition: WaterfallDefinition
  ): TierAllocation {
    // Calculate how much LP capital has already been returned
    const lpDistributed = definition.participants
      .filter(p => p.type === 'lp')
      .reduce((sum, p) => sum + p.distributedCapital, 0);

    const targetAmount = lpContributions;
    const alreadyReturned = lpDistributed;
    const stillNeeded = Math.max(0, targetAmount - alreadyReturned);
    const allocated = Math.min(available, stillNeeded);

    return {
      tierId: `tier_${tier.priority}`,
      tierType: 'roc',
      tierPriority: tier.priority,
      amountAllocated: allocated,
      lpShare: allocated,
      gpShare: 0,
      isFilled: allocated >= stillNeeded,
      remainingCapacity: stillNeeded - allocated,
      formula: `min(${this.formatCurrency(available)}, ${this.formatCurrency(targetAmount)} - ${this.formatCurrency(alreadyReturned)}) = ${this.formatCurrency(allocated)}`,
    };
  }

  /**
   * Preferred Return Tier (IRR Hurdle)
   */
  private executePreferredReturnTier(
    tier: WaterfallTier & { type: 'preferred_return' },
    available: number,
    irrCalcs: IRRCalculation[],
    definition: WaterfallDefinition,
    asOfDate: Date
  ): TierAllocation {
    // Calculate total preferred return owed to LPs
    const lpParticipants = definition.participants.filter(p => p.type === 'lp');
    let totalPreferredOwed = 0;

    for (const lp of lpParticipants) {
      const irrCalc = irrCalcs.find(c => c.participantId === lp.id);
      if (irrCalc && !irrCalc.hurdleMet) {
        totalPreferredOwed += irrCalc.hurdleShortfall;
      } else if (tier.calculationMethod === 'compound') {
        // Simple compound calculation as fallback
        const yearsHeld = this.calculateYearsHeld(lp.cashFlows, asOfDate);
        const targetValue = lp.contributedCapital * Math.pow(1 + tier.hurdleRate, yearsHeld);
        const shortfall = Math.max(0, targetValue - lp.contributedCapital - lp.distributedCapital);
        totalPreferredOwed += shortfall;
      }
    }

    const allocated = Math.min(available, totalPreferredOwed);

    return {
      tierId: `tier_${tier.priority}`,
      tierType: 'preferred_return',
      tierPriority: tier.priority,
      amountAllocated: allocated,
      lpShare: allocated,
      gpShare: 0,
      isFilled: allocated >= totalPreferredOwed,
      remainingCapacity: totalPreferredOwed - allocated,
      formula: `Preferred Return @ ${(tier.hurdleRate * 100).toFixed(1)}% IRR: ${this.formatCurrency(allocated)} of ${this.formatCurrency(totalPreferredOwed)} owed`,
    };
  }

  /**
   * GP Catch-up Tier
   */
  private executeGPCatchupTier(
    tier: WaterfallTier & { type: 'gp_catchup' },
    available: number,
    definition: WaterfallDefinition
  ): TierAllocation {
    // Calculate total profit distributed so far (to LPs)
    const totalLPProfit = definition.participants
      .filter(p => p.type === 'lp')
      .reduce((sum, p) => {
        const profit = p.distributedCapital - p.contributedCapital;
        return sum + Math.max(0, profit);
      }, 0);

    // GP should have targetCarryPercentage of total profits
    const targetGPProfit = (totalLPProfit + available) * tier.targetCarryPercentage / (1 - tier.targetCarryPercentage);
    
    // Current GP distributions
    const currentGPDistributions = definition.participants
      .filter(p => p.type === 'gp')
      .reduce((sum, p) => sum + p.distributedCapital, 0);

    const gpCatchupNeeded = Math.max(0, targetGPProfit - currentGPDistributions);
    const allocated = Math.min(available, gpCatchupNeeded);

    const lpShare = allocated * (1 - tier.catchupPercentage);
    const gpShare = allocated * tier.catchupPercentage;

    return {
      tierId: `tier_${tier.priority}`,
      tierType: 'gp_catchup',
      tierPriority: tier.priority,
      amountAllocated: allocated,
      lpShare,
      gpShare,
      isFilled: allocated >= gpCatchupNeeded,
      remainingCapacity: gpCatchupNeeded - allocated,
      formula: `Catch-up @ ${(tier.catchupPercentage * 100).toFixed(0)}% to GP until ${(tier.targetCarryPercentage * 100).toFixed(0)}% carry achieved: ${this.formatCurrency(allocated)}`,
    };
  }

  /**
   * Carried Interest Tier
   */
  private executeCarriedInterestTier(
    tier: WaterfallTier & { type: 'carried_interest' },
    available: number
  ): TierAllocation {
    const lpShare = available * (1 - tier.carryPercentage);
    const gpShare = available * tier.carryPercentage;

    return {
      tierId: `tier_${tier.priority}`,
      tierType: 'carried_interest',
      tierPriority: tier.priority,
      amountAllocated: available,
      lpShare,
      gpShare,
      isFilled: true,
      remainingCapacity: 0,
      formula: `Split ${((1 - tier.carryPercentage) * 100).toFixed(0)}% LP / ${(tier.carryPercentage * 100).toFixed(0)}% GP: LP=${this.formatCurrency(lpShare)}, GP=${this.formatCurrency(gpShare)}`,
    };
  }

  /**
   * Custom Tier
   */
  private executeCustomTier(
    tier: WaterfallTier & { type: 'custom' },
    available: number
  ): TierAllocation {
    const allocated = tier.targetAmount 
      ? Math.min(available, tier.targetAmount)
      : available;

    const lpShare = allocated * (tier.lpAllocation / 100);
    const gpShare = allocated * (tier.gpAllocation / 100);

    return {
      tierId: `tier_${tier.priority}`,
      tierType: 'custom',
      tierPriority: tier.priority,
      amountAllocated: allocated,
      lpShare,
      gpShare,
      isFilled: !tier.targetAmount || allocated >= tier.targetAmount,
      remainingCapacity: tier.targetAmount ? tier.targetAmount - allocated : 0,
      formula: `${tier.name}: ${tier.lpAllocation}% LP / ${tier.gpAllocation}% GP`,
    };
  }

  private createEmptyTierAllocation(tier: WaterfallTier): TierAllocation {
    return {
      tierId: `tier_${tier.priority}`,
      tierType: tier.type,
      tierPriority: tier.priority,
      amountAllocated: 0,
      lpShare: 0,
      gpShare: 0,
      isFilled: false,
      remainingCapacity: 0,
      formula: 'No funds available for this tier',
    };
  }

  /**
   * Calculate distributions per participant
   */
  private calculateParticipantDistributions(
    participants: WaterfallParticipant[],
    tierAllocations: TierAllocation[],
    definition: WaterfallDefinition
  ): ParticipantDistribution[] {
    const lpParticipants = participants.filter(p => p.type === 'lp');
    const gpParticipants = participants.filter(p => p.type === 'gp');
    
    const totalLPCommitment = lpParticipants.reduce((sum, p) => sum + p.commitmentAmount, 0);
    const totalGPCommitment = gpParticipants.reduce((sum, p) => sum + p.commitmentAmount, 0);

    return participants.map(participant => {
      const isLP = participant.type === 'lp';
      const proRataShare = isLP 
        ? participant.commitmentAmount / totalLPCommitment
        : participant.commitmentAmount / (totalGPCommitment || 1);

      const byTier = tierAllocations.map(tier => {
        const pool = isLP ? tier.lpShare : tier.gpShare;
        return {
          tierType: tier.tierType,
          amount: pool * proRataShare,
        };
      });

      const grossDistribution = byTier.reduce((sum, t) => sum + t.amount, 0);
      const carriedInterestEarned = isLP ? 0 : byTier
        .filter(t => t.tierType === 'carried_interest' || t.tierType === 'gp_catchup')
        .reduce((sum, t) => sum + t.amount, 0);

      return {
        participantId: participant.id,
        participantName: participant.name,
        participantType: participant.type,
        grossDistribution,
        byTier,
        carriedInterestEarned,
        clawbackLiability: 0, // Calculated separately
        netDistribution: grossDistribution,
      };
    });
  }

  /**
   * Calculate clawback liabilities (American waterfall)
   */
  private calculateClawback(
    distributions: ParticipantDistribution[],
    definition: WaterfallDefinition
  ): void {
    // In American waterfall, track GP carry by deal
    // If total fund goes underwater, GP may owe clawback
    const gpDistributions = distributions.filter(d => d.participantType === 'gp');
    
    for (const gp of gpDistributions) {
      if (gp.carriedInterestEarned > 0) {
        this.clawbackLedger.push({
          dealId: 'aggregate',
          dealName: 'Current Distribution',
          gpCarryReceived: gp.carriedInterestEarned,
          dealProfit: gp.grossDistribution,
          potentialClawback: gp.carriedInterestEarned, // Full carry is potential clawback
          isRealized: false,
        });
      }
    }
  }

  // ============================================
  // IRR CALCULATION (Newton-Raphson)
  // ============================================

  /**
   * Calculate IRR for all participants
   */
  private calculateAllIRRs(
    participants: WaterfallParticipant[],
    asOfDate: Date
  ): IRRCalculation[] {
    return participants
      .filter(p => p.type === 'lp' && p.cashFlows.length > 0)
      .map(p => this.calculateIRR(p, asOfDate, 0.08)); // 8% hurdle
  }

  /**
   * Calculate IRR using Newton-Raphson method
   */
  private calculateIRR(
    participant: WaterfallParticipant,
    asOfDate: Date,
    hurdleRate: number
  ): IRRCalculation {
    const cashFlows = [...participant.cashFlows];
    
    // Add current value as final cash flow if not already distributed
    if (participant.distributedCapital === 0) {
      cashFlows.push({
        date: asOfDate,
        amount: participant.contributedCapital, // Assume at cost for now
        description: 'Current Value',
      });
    }

    if (cashFlows.length < 2) {
      return {
        participantId: participant.id,
        cashFlows,
        irr: 0,
        iterations: 0,
        converged: false,
        hurdleMet: false,
        hurdleShortfall: participant.contributedCapital * hurdleRate,
      };
    }

    // Sort by date
    cashFlows.sort((a, b) => a.date.getTime() - b.date.getTime());
    const firstDate = cashFlows[0].date;

    // Convert to years from first cash flow
    const flows = cashFlows.map(cf => ({
      years: (cf.date.getTime() - firstDate.getTime()) / (DAYS_PER_YEAR * 24 * 60 * 60 * 1000),
      amount: cf.amount,
    }));

    // Newton-Raphson iteration
    let rate = 0.1; // Initial guess
    let converged = false;
    let iterations = 0;

    for (let i = 0; i < MAX_IRR_ITERATIONS; i++) {
      iterations = i + 1;
      const { npv, derivative } = this.calculateNPVAndDerivative(flows, rate);

      if (Math.abs(npv) < IRR_TOLERANCE) {
        converged = true;
        break;
      }

      if (Math.abs(derivative) < IRR_TOLERANCE) {
        break; // Avoid division by zero
      }

      rate = rate - npv / derivative;
      
      // Bound the rate
      rate = Math.max(-0.99, Math.min(10, rate));
    }

    const irr = converged ? rate : 0;
    const hurdleMet = irr >= hurdleRate;
    
    // Calculate shortfall
    let hurdleShortfall = 0;
    if (!hurdleMet) {
      const yearsHeld = flows[flows.length - 1].years;
      const targetValue = Math.abs(flows[0].amount) * Math.pow(1 + hurdleRate, yearsHeld);
      const currentValue = flows.reduce((sum, f) => sum + (f.amount > 0 ? f.amount : 0), 0);
      hurdleShortfall = Math.max(0, targetValue - currentValue);
    }

    return {
      participantId: participant.id,
      cashFlows,
      irr,
      iterations,
      converged,
      hurdleMet,
      hurdleShortfall,
    };
  }

  private calculateNPVAndDerivative(
    flows: Array<{ years: number; amount: number }>,
    rate: number
  ): { npv: number; derivative: number } {
    let npv = 0;
    let derivative = 0;

    for (const flow of flows) {
      const discountFactor = Math.pow(1 + rate, -flow.years);
      npv += flow.amount * discountFactor;
      derivative -= flow.years * flow.amount * discountFactor / (1 + rate);
    }

    return { npv, derivative };
  }

  private calculateYearsHeld(cashFlows: CashFlow[], asOfDate: Date): number {
    if (cashFlows.length === 0) return 1;
    const firstContribution = cashFlows.find(cf => cf.amount < 0);
    if (!firstContribution) return 1;
    return (asOfDate.getTime() - firstContribution.date.getTime()) / (DAYS_PER_YEAR * 24 * 60 * 60 * 1000);
  }

  // ============================================
  // UTILITIES
  // ============================================

  private formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  private log(
    step: string,
    tier: string,
    input: Record<string, unknown>,
    output: Record<string, unknown>,
    formula: string
  ): void {
    this.auditTrail.push({
      timestamp: new Date(),
      step,
      tier,
      input: input as Record<string, number>,
      output: output as Record<string, number>,
      formula,
    });
  }
}

/**
 * Convenience function for execution
 */
export function executeWaterfall(
  definition: WaterfallDefinition,
  distributionAmount: number,
  asOfDate?: Date
): WaterfallExecutionResult {
  const executor = new WaterfallExecutor();
  return executor.execute(definition, distributionAmount, asOfDate);
}
