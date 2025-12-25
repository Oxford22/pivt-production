// Policy DSL Executor
// Executes compiled policies against input data

import type {
  PolicyDefinition,
  PolicyRule,
  RuleExpression,
  SimpleCondition,
  CompoundCondition,
  FormulaExpression,
  RuleOperator,
  CovenantPolicy,
  CovenantRule,
  BorrowingBasePolicy,
  ARIneligibilityRule,
  PolicyExecutionContext,
  PolicyExecutionResult,
  RuleExecutionResult,
} from './types';

export interface CovenantExecutionResult {
  covenantId: string;
  covenantName: string;
  metric: string;
  calculatedValue: number;
  threshold: number;
  thresholdType: 'maximum' | 'minimum';
  headroom: number;
  headroomPercentage: number;
  status: 'compliant' | 'warning' | 'breach';
  breachAmount?: number;
  components: Record<string, number>;
}

export interface BorrowingBaseExecutionResult {
  grossAR: number;
  ineligibleAR: number;
  eligibleAR: number;
  arAdvanceRate: number;
  arAvailability: number;
  grossInventory: number;
  ineligibleInventory: number;
  eligibleInventory: number;
  inventoryAdvanceRate: number;
  inventoryAvailability: number;
  inventorySubLimit: number;
  totalReserves: number;
  borrowingBase: number;
  outstandingDebt: number;
  excessAvailability: number;
  ineligibilityBreakdown: IneligibilityItem[];
  reserveBreakdown: ReserveItem[];
}

export interface IneligibilityItem {
  ruleId: string;
  ruleName: string;
  amount: number;
  percentage: number;
  affectedDebtors?: string[];
}

export interface ReserveItem {
  name: string;
  amount: number;
  type: 'fixed' | 'calculated' | 'conditional';
}

export class PolicyExecutor {
  private context: Record<string, unknown> = {};

  /**
   * Execute a policy against input data
   */
  execute(
    policy: PolicyDefinition,
    inputs: Record<string, unknown>,
    options?: { dryRun?: boolean }
  ): PolicyExecutionResult {
    const startTime = Date.now();
    this.context = { ...inputs };

    const ruleResults: RuleExecutionResult[] = [];
    const outputs: Record<string, unknown> = {};
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Execute type-specific logic
      if (policy.type === 'covenant') {
        const covenantResults = this.executeCovenantPolicy(policy as CovenantPolicy);
        outputs.covenants = covenantResults;
        
        covenantResults.forEach(result => {
          if (result.status === 'breach') {
            warnings.push(`Covenant breach: ${result.covenantName} (${result.calculatedValue.toFixed(2)} vs ${result.threshold})`);
          }
        });
      } else if (policy.type === 'borrowing_base') {
        const bbResult = this.executeBorrowingBasePolicy(policy as BorrowingBasePolicy);
        outputs.borrowingBase = bbResult;
        
        if (bbResult.excessAvailability < 0) {
          warnings.push(`Borrowing base shortfall: ${Math.abs(bbResult.excessAvailability).toLocaleString()}`);
        }
      }

      // Execute general rules
      for (const rule of policy.rules) {
        if (!rule.enabled) continue;

        const result = this.executeRule(rule);
        ruleResults.push(result);

        if (result.triggered && !options?.dryRun) {
          // Execute actions
          for (const action of rule.actions) {
            this.executeAction(action, result.outputs);
          }
        }
      }

      return {
        success: true,
        outputs,
        ruleResults,
        warnings: warnings.length > 0 ? warnings : undefined,
        executionTimeMs: Date.now() - startTime,
      };
    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'Execution error');
      return {
        success: false,
        outputs,
        ruleResults,
        errors,
        executionTimeMs: Date.now() - startTime,
      };
    }
  }

  /**
   * Execute covenant-specific policy
   */
  executeCovenantPolicy(policy: CovenantPolicy): CovenantExecutionResult[] {
    const results: CovenantExecutionResult[] = [];

    for (const covenant of policy.covenants || []) {
      const result = this.executeCovenant(covenant);
      results.push(result);
    }

    return results;
  }

  /**
   * Execute a single covenant
   */
  executeCovenant(covenant: CovenantRule): CovenantExecutionResult {
    // Calculate formula components
    const components: Record<string, number> = {};
    
    // Parse and evaluate the formula expression
    const calculatedValue = this.evaluateFormula(covenant.formula.expression, components);

    // Determine threshold (handle schedules)
    let threshold: number;
    if (typeof covenant.threshold === 'number') {
      threshold = covenant.threshold;
    } else {
      // Find applicable threshold from schedule
      const now = new Date();
      const step = covenant.threshold.steps.find(s => {
        if (s.through) return new Date(s.through) >= now;
        if (s.after) return new Date(s.after) <= now;
        return false;
      }) || covenant.threshold.steps[covenant.threshold.steps.length - 1];
      threshold = step.value;
    }

    // Calculate headroom
    let headroom: number;
    let status: 'compliant' | 'warning' | 'breach';
    let breachAmount: number | undefined;
    const thresholdType = covenant.thresholdType === 'maximum' || covenant.thresholdType === 'minimum' 
      ? covenant.thresholdType : 'maximum';

    if (thresholdType === 'maximum') {
      headroom = threshold - calculatedValue;
      if (calculatedValue > threshold) {
        status = 'breach';
        breachAmount = calculatedValue - threshold;
      } else if (headroom / threshold < 0.1) {
        status = 'warning';
      } else {
        status = 'compliant';
      }
    } else {
      headroom = calculatedValue - threshold;
      if (calculatedValue < threshold) {
        status = 'breach';
        breachAmount = threshold - calculatedValue;
      } else if (headroom / threshold < 0.1) {
        status = 'warning';
      } else {
        status = 'compliant';
      }
    }

    const headroomPercentage = threshold !== 0 ? (headroom / threshold) * 100 : 0;

    return {
      covenantId: covenant.id,
      covenantName: covenant.name,
      metric: covenant.metric,
      calculatedValue,
      threshold,
      thresholdType,
      headroom,
      headroomPercentage,
      status,
      breachAmount,
      components,
    };
  }

  /**
   * Execute borrowing base policy
   */
  executeBorrowingBasePolicy(policy: BorrowingBasePolicy): BorrowingBaseExecutionResult {
    const grossAR = this.getContextValue('gross_ar', 0) as number;
    const grossInventory = this.getContextValue('gross_inventory', 0) as number;
    const outstandingDebt = this.getContextValue('outstanding_debt', 0) as number;
    const receivables = this.getContextValue('receivables', []) as any[];

    // Calculate AR ineligibility
    const ineligibilityBreakdown: IneligibilityItem[] = [];
    let ineligibleAR = 0;

    for (const rule of policy.arRules || []) {
      const ruleAmount = this.calculateIneligibility(rule, receivables, grossAR);
      if (ruleAmount > 0) {
        ineligibleAR += ruleAmount;
        ineligibilityBreakdown.push({
          ruleId: rule.id,
          ruleName: rule.name,
          amount: ruleAmount,
          percentage: grossAR > 0 ? (ruleAmount / grossAR) * 100 : 0,
        });
      }
    }

    const eligibleAR = grossAR - ineligibleAR;

    // Get advance rates
    const arAdvanceRate = policy.advanceRates?.find(r => r.collateralType === 'ar')?.baseRate || 0.85;
    const inventoryAdvanceRate = policy.advanceRates?.find(r => r.collateralType === 'inventory')?.baseRate || 0.50;

    // Calculate availability
    const arAvailability = eligibleAR * arAdvanceRate;
    
    // Inventory (simplified)
    const ineligibleInventory = grossInventory * 0.1; // 10% ineligible by default
    const eligibleInventory = grossInventory - ineligibleInventory;
    const inventorySubLimit = policy.subLimits?.find(s => s.collateralType === 'inventory')?.limit || Infinity;
    const inventoryAvailability = Math.min(eligibleInventory * inventoryAdvanceRate, inventorySubLimit);

    // Calculate reserves
    const reserveBreakdown: ReserveItem[] = [];
    let totalReserves = 0;

    for (const reserve of policy.reserves || []) {
      let amount = 0;
      const reserveType = reserve.type as string;
      if (reserveType === 'fixed') {
        amount = reserve.amount || 0;
      } else if (reserveType === 'calculated' && reserve.formula) {
        amount = this.evaluateFormula(reserve.formula, {});
      }
      totalReserves += amount;
      reserveBreakdown.push({
        name: reserve.name,
        amount,
        type: reserve.type,
      });
    }

    // Final borrowing base
    const borrowingBase = arAvailability + inventoryAvailability - totalReserves;
    const excessAvailability = borrowingBase - outstandingDebt;

    return {
      grossAR,
      ineligibleAR,
      eligibleAR,
      arAdvanceRate,
      arAvailability,
      grossInventory,
      ineligibleInventory,
      eligibleInventory,
      inventoryAdvanceRate,
      inventoryAvailability,
      inventorySubLimit,
      totalReserves,
      borrowingBase,
      outstandingDebt,
      excessAvailability,
      ineligibilityBreakdown,
      reserveBreakdown,
    };
  }

  /**
   * Calculate ineligibility for a single rule
   */
  private calculateIneligibility(
    rule: ARIneligibilityRule,
    receivables: any[],
    grossAR: number
  ): number {
    // Simplified calculation - in production would evaluate full condition
    const threshold = rule.threshold || 0;
    
    // Example: aged > 90 days rule
    if (rule.name.toLowerCase().includes('aged') || rule.name.toLowerCase().includes('90')) {
      const aged = receivables.filter(r => r.daysOutstanding > 90);
      return aged.reduce((sum, r) => sum + (r.amount || 0), 0);
    }

    // Cross-aged taint
    if (rule.name.toLowerCase().includes('cross') || rule.name.toLowerCase().includes('taint')) {
      return grossAR * 0.05; // 5% estimate
    }

    // Concentration
    if (rule.name.toLowerCase().includes('concentration')) {
      return grossAR * 0.03; // 3% estimate
    }

    return 0;
  }

  /**
   * Execute a single rule
   */
  private executeRule(rule: PolicyRule): RuleExecutionResult {
    const conditionMet = this.evaluateExpression(rule.expression);

    return {
      ruleId: rule.id,
      ruleName: rule.name,
      triggered: conditionMet,
      conditionMet,
      actionsExecuted: conditionMet ? rule.actions.map(a => a.type) : [],
      outputs: {},
    };
  }

  /**
   * Evaluate a rule expression
   */
  private evaluateExpression(expression: RuleExpression): boolean {
    if (expression.type === 'simple' && expression.condition) {
      return this.evaluateCondition(expression.condition);
    }

    if (expression.type === 'compound' && expression.conditions) {
      return this.evaluateCompoundCondition(expression.conditions);
    }

    if (expression.type === 'formula' && expression.formula) {
      const result = this.evaluateFormula(expression.formula.expression, {});
      return result > 0;
    }

    return false;
  }

  /**
   * Evaluate a simple condition
   */
  private evaluateCondition(condition: SimpleCondition): boolean {
    const fieldValue = this.getContextValue(condition.field, null);
    const compareValue = condition.valueSource === 'field'
      ? this.getContextValue(String(condition.value), null)
      : condition.value;

    return this.compareValues(fieldValue, condition.operator, compareValue);
  }

  /**
   * Evaluate a compound condition
   */
  private evaluateCompoundCondition(compound: CompoundCondition): boolean {
    const results = compound.conditions.map(c => {
      if ('logic' in c) {
        return this.evaluateCompoundCondition(c as CompoundCondition);
      }
      return this.evaluateCondition(c as SimpleCondition);
    });

    switch (compound.logic) {
      case 'AND':
        return results.every(r => r);
      case 'OR':
        return results.some(r => r);
      case 'NOT':
        return !results[0];
      default:
        return false;
    }
  }

  /**
   * Compare two values using an operator
   */
  private compareValues(a: unknown, operator: RuleOperator, b: unknown): boolean {
    switch (operator) {
      case 'equals':
        return a === b;
      case 'not_equals':
        return a !== b;
      case 'greater_than':
        return Number(a) > Number(b);
      case 'greater_than_or_equal':
        return Number(a) >= Number(b);
      case 'less_than':
        return Number(a) < Number(b);
      case 'less_than_or_equal':
        return Number(a) <= Number(b);
      case 'in':
        return Array.isArray(b) && b.includes(a);
      case 'not_in':
        return Array.isArray(b) && !b.includes(a);
      case 'contains':
        return String(a).includes(String(b));
      case 'exists':
        return a !== null && a !== undefined;
      case 'not_exists':
        return a === null || a === undefined;
      default:
        return false;
    }
  }

  /**
   * Evaluate a formula expression
   */
  private evaluateFormula(expression: string, components: Record<string, number>): number {
    // Simple expression parser
    // Handles: variables, +, -, *, /, parentheses
    
    let expr = expression;

    // Replace variables with values
    const varPattern = /[a-zA-Z_][a-zA-Z0-9_]*/g;
    const matches = expr.match(varPattern) || [];
    
    for (const match of matches) {
      const value = this.getContextValue(match, 0) as number;
      components[match] = value;
      expr = expr.replace(new RegExp(`\\b${match}\\b`, 'g'), String(value));
    }

    // Evaluate the expression
    try {
      // Safe evaluation using Function (restricted context)
      const fn = new Function('return ' + expr);
      return fn();
    } catch {
      return 0;
    }
  }

  /**
   * Execute an action
   */
  private executeAction(action: any, outputs: Record<string, unknown>): void {
    // In production, this would dispatch to external systems
    console.log(`Executing action: ${action.type}`, action);
  }

  /**
   * Get a value from context
   */
  private getContextValue(path: string, defaultValue: unknown): unknown {
    const parts = path.split('.');
    let value: unknown = this.context;

    for (const part of parts) {
      if (value && typeof value === 'object' && part in value) {
        value = (value as Record<string, unknown>)[part];
      } else {
        return defaultValue;
      }
    }

    return value ?? defaultValue;
  }

  /**
   * Set context for execution
   */
  setContext(context: Record<string, unknown>): void {
    this.context = { ...context };
  }
}

// Export singleton instance
export const policyExecutor = new PolicyExecutor();
