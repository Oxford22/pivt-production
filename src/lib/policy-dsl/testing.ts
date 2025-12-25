// Policy Testing Framework
// Automated testing for policy definitions

import type {
  PolicyDefinition,
  PolicyTestSuite,
  PolicyTestCase,
  PolicyTestRun,
  TestCaseResult,
  TestAssertion,
  AssertionResult,
  RuleOperator,
} from './types';
import { policyExecutor } from './executor';

export interface TestRunnerOptions {
  stopOnFirstFailure?: boolean;
  timeout?: number;
  verbose?: boolean;
}

export interface RegressionResult {
  hasRegressions: boolean;
  regressions: RegressionItem[];
  improvements: RegressionItem[];
  unchanged: number;
}

export interface RegressionItem {
  testCaseId: string;
  testCaseName: string;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  direction: 'regression' | 'improvement';
}

export class PolicyTestRunner {
  private options: TestRunnerOptions;

  constructor(options: TestRunnerOptions = {}) {
    this.options = {
      stopOnFirstFailure: false,
      timeout: 5000,
      verbose: false,
      ...options,
    };
  }

  /**
   * Run all tests in a suite against a policy
   */
  async runTests(
    policy: PolicyDefinition,
    suite: PolicyTestSuite
  ): Promise<PolicyTestRun> {
    const startTime = Date.now();
    const results: TestCaseResult[] = [];
    let passedCount = 0;
    let failedCount = 0;

    for (const testCase of suite.testCases) {
      const result = await this.runTestCase(policy, testCase);
      results.push(result);

      if (result.passed) {
        passedCount++;
      } else {
        failedCount++;
        if (this.options.stopOnFirstFailure) break;
      }
    }

    return {
      id: `run_${Date.now()}`,
      suiteId: suite.id,
      commitId: policy.id,
      status: failedCount === 0 ? 'passed' : 'failed',
      passedCount,
      failedCount,
      results,
      runBy: 'system',
      runAt: new Date().toISOString(),
      durationMs: Date.now() - startTime,
    };
  }

  /**
   * Run a single test case
   */
  async runTestCase(
    policy: PolicyDefinition,
    testCase: PolicyTestCase
  ): Promise<TestCaseResult> {
    const startTime = Date.now();
    const assertionResults: AssertionResult[] = [];

    try {
      // Execute the policy with test inputs
      const executionResult = policyExecutor.execute(policy, testCase.inputs);

      // Flatten outputs for assertion checking
      const actualOutputs = this.flattenOutputs(executionResult.outputs);

      // Run assertions
      for (const assertion of testCase.assertions) {
        const actualValue = this.getNestedValue(actualOutputs, assertion.field);
        const passed = this.evaluateAssertion(assertion, actualValue);

        assertionResults.push({
          assertion,
          passed,
          actualValue,
          message: passed
            ? undefined
            : `Expected ${assertion.field} ${assertion.operator} ${assertion.value}, got ${actualValue}`,
        });
      }

      const allPassed = assertionResults.every(r => r.passed);

      return {
        testCaseId: testCase.id,
        passed: allPassed,
        actualOutputs,
        assertionResults,
        durationMs: Date.now() - startTime,
      };
    } catch (error) {
      return {
        testCaseId: testCase.id,
        passed: false,
        actualOutputs: {},
        assertionResults,
        error: error instanceof Error ? error.message : 'Unknown error',
        durationMs: Date.now() - startTime,
      };
    }
  }

  /**
   * Run regression tests between two policy versions
   */
  async runRegressionTests(
    oldPolicy: PolicyDefinition,
    newPolicy: PolicyDefinition,
    suite: PolicyTestSuite
  ): Promise<RegressionResult> {
    const regressions: RegressionItem[] = [];
    const improvements: RegressionItem[] = [];
    let unchanged = 0;

    for (const testCase of suite.testCases) {
      const oldResult = await this.runTestCase(oldPolicy, testCase);
      const newResult = await this.runTestCase(newPolicy, testCase);

      // Compare outputs
      const allKeys = new Set([
        ...Object.keys(oldResult.actualOutputs),
        ...Object.keys(newResult.actualOutputs),
      ]);

      let caseUnchanged = true;

      for (const key of allKeys) {
        const oldValue = oldResult.actualOutputs[key];
        const newValue = newResult.actualOutputs[key];

        if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
          caseUnchanged = false;

          // Determine if this is a regression or improvement
          const isNumeric = typeof oldValue === 'number' && typeof newValue === 'number';
          const isRegression = this.isRegression(key, oldValue, newValue);

          const item: RegressionItem = {
            testCaseId: testCase.id,
            testCaseName: testCase.name,
            field: key,
            oldValue,
            newValue,
            direction: isRegression ? 'regression' : 'improvement',
          };

          if (isRegression) {
            regressions.push(item);
          } else {
            improvements.push(item);
          }
        }
      }

      if (caseUnchanged) unchanged++;
    }

    return {
      hasRegressions: regressions.length > 0,
      regressions,
      improvements,
      unchanged,
    };
  }

  /**
   * Generate edge case tests automatically
   */
  generateEdgeCases(policy: PolicyDefinition): PolicyTestCase[] {
    const edgeCases: PolicyTestCase[] = [];

    // Zero values test
    edgeCases.push({
      id: 'edge_zero_values',
      name: 'Zero Values',
      description: 'Test with all zero numeric inputs',
      inputs: this.generateZeroInputs(policy),
      expectedOutputs: {},
      assertions: [
        { field: 'success', operator: 'equals', value: true },
      ],
    });

    // Large values test
    edgeCases.push({
      id: 'edge_large_values',
      name: 'Large Values',
      description: 'Test with very large numeric inputs',
      inputs: this.generateLargeInputs(policy),
      expectedOutputs: {},
      assertions: [
        { field: 'success', operator: 'equals', value: true },
      ],
    });

    // Negative values test
    edgeCases.push({
      id: 'edge_negative_values',
      name: 'Negative Values',
      description: 'Test with negative numeric inputs',
      inputs: this.generateNegativeInputs(policy),
      expectedOutputs: {},
      assertions: [
        { field: 'success', operator: 'equals', value: true },
      ],
    });

    // Boundary values test (for thresholds)
    if (policy.type === 'covenant') {
      edgeCases.push(...this.generateCovenantBoundaryTests(policy));
    }

    return edgeCases;
  }

  // ============ Private Methods ============

  private evaluateAssertion(assertion: TestAssertion, actualValue: unknown): boolean {
    const { operator, value: expectedValue } = assertion;

    switch (operator) {
      case 'equals':
        return actualValue === expectedValue;
      case 'not_equals':
        return actualValue !== expectedValue;
      case 'greater_than':
        return Number(actualValue) > Number(expectedValue);
      case 'greater_than_or_equal':
        return Number(actualValue) >= Number(expectedValue);
      case 'less_than':
        return Number(actualValue) < Number(expectedValue);
      case 'less_than_or_equal':
        return Number(actualValue) <= Number(expectedValue);
      case 'contains':
        return String(actualValue).includes(String(expectedValue));
      case 'in':
        return Array.isArray(expectedValue) && expectedValue.includes(actualValue);
      case 'exists':
        return actualValue !== null && actualValue !== undefined;
      case 'not_exists':
        return actualValue === null || actualValue === undefined;
      default:
        return false;
    }
  }

  private flattenOutputs(outputs: Record<string, unknown>, prefix = ''): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(outputs)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;

      if (value && typeof value === 'object' && !Array.isArray(value)) {
        Object.assign(result, this.flattenOutputs(value as Record<string, unknown>, fullKey));
      } else {
        result[fullKey] = value;
      }
    }

    return result;
  }

  private getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    const parts = path.split('.');
    let value: unknown = obj;

    for (const part of parts) {
      if (value && typeof value === 'object') {
        value = (value as Record<string, unknown>)[part];
      } else {
        return undefined;
      }
    }

    return value;
  }

  private isRegression(field: string, oldValue: unknown, newValue: unknown): boolean {
    const lowerField = field.toLowerCase();

    // For headroom/availability, lower is worse
    if (lowerField.includes('headroom') || lowerField.includes('availability')) {
      return Number(newValue) < Number(oldValue);
    }

    // For ineligible amounts, higher is worse
    if (lowerField.includes('ineligible')) {
      return Number(newValue) > Number(oldValue);
    }

    // For compliance status
    if (lowerField.includes('status')) {
      const statusRank: Record<string, number> = {
        compliant: 3,
        warning: 2,
        breach: 1,
      };
      return (statusRank[String(newValue)] || 0) < (statusRank[String(oldValue)] || 0);
    }

    // Default: change is not necessarily a regression
    return false;
  }

  private generateZeroInputs(policy: PolicyDefinition): Record<string, unknown> {
    return {
      total_debt: 0,
      adjusted_ebitda: 1, // Avoid division by zero
      gross_ar: 0,
      gross_inventory: 0,
      outstanding_debt: 0,
    };
  }

  private generateLargeInputs(policy: PolicyDefinition): Record<string, unknown> {
    return {
      total_debt: 1e12,
      adjusted_ebitda: 1e11,
      gross_ar: 1e10,
      gross_inventory: 1e9,
      outstanding_debt: 1e8,
    };
  }

  private generateNegativeInputs(policy: PolicyDefinition): Record<string, unknown> {
    return {
      total_debt: -1000000,
      adjusted_ebitda: -100000,
      gross_ar: -500000,
      gross_inventory: -200000,
      outstanding_debt: -50000,
    };
  }

  private generateCovenantBoundaryTests(policy: PolicyDefinition): PolicyTestCase[] {
    const cases: PolicyTestCase[] = [];
    const covenantPolicy = policy as any;

    for (const covenant of covenantPolicy.covenants || []) {
      const threshold = typeof covenant.threshold === 'number'
        ? covenant.threshold
        : covenant.threshold?.steps?.[0]?.value || 4.0;

      // Just below threshold
      cases.push({
        id: `boundary_${covenant.id}_below`,
        name: `${covenant.name} - Just Below Threshold`,
        inputs: {
          total_debt: threshold * 0.99 * 10000000,
          adjusted_ebitda: 10000000,
        },
        expectedOutputs: { status: 'compliant' },
        assertions: [
          { field: 'covenants.0.status', operator: 'equals', value: 'compliant' },
        ],
      });

      // Just above threshold
      cases.push({
        id: `boundary_${covenant.id}_above`,
        name: `${covenant.name} - Just Above Threshold`,
        inputs: {
          total_debt: threshold * 1.01 * 10000000,
          adjusted_ebitda: 10000000,
        },
        expectedOutputs: { status: 'breach' },
        assertions: [
          { field: 'covenants.0.status', operator: 'equals', value: 'breach' },
        ],
      });

      // Exactly at threshold
      cases.push({
        id: `boundary_${covenant.id}_exact`,
        name: `${covenant.name} - Exactly At Threshold`,
        inputs: {
          total_debt: threshold * 10000000,
          adjusted_ebitda: 10000000,
        },
        expectedOutputs: {},
        assertions: [
          { field: 'covenants.0.calculatedValue', operator: 'equals', value: threshold },
        ],
      });
    }

    return cases;
  }
}

// Export singleton
export const policyTestRunner = new PolicyTestRunner();

/**
 * Convenience function to create a test suite
 */
export function createTestSuite(
  name: string,
  repositoryId: string,
  testCases: PolicyTestCase[]
): Omit<PolicyTestSuite, 'id' | 'createdAt'> {
  return {
    repositoryId,
    name,
    testCases,
    createdBy: 'system',
  };
}

/**
 * Convenience function to create a test case
 */
export function createTestCase(
  name: string,
  inputs: Record<string, unknown>,
  assertions: TestAssertion[]
): PolicyTestCase {
  return {
    id: `test_${name.replace(/\s+/g, '_').toLowerCase()}`,
    name,
    inputs,
    expectedOutputs: {},
    assertions,
  };
}
