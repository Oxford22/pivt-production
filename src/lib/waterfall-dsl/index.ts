/**
 * Waterfall DSL - Computational Law Engine
 * 
 * Deterministic execution of PE/M&A waterfall distributions
 * with formal verification and complete audit trails.
 */

// Types
export * from './types';

// Parser
export { WaterfallDSLParser, parseWaterfall } from './parser';

// Executor
export { WaterfallExecutor, executeWaterfall } from './executor';

// Validator
export { WaterfallValidator, validateWaterfall } from './validator';

// Convenience function for full pipeline
import { parseWaterfall } from './parser';
import { executeWaterfall } from './executor';
import { validateWaterfall } from './validator';
import type { WaterfallExecutionResult, DSLParseResult } from './types';

export interface WaterfallPipelineResult {
  parseResult: DSLParseResult;
  executionResult?: WaterfallExecutionResult;
  isValid: boolean;
  errors: string[];
}

/**
 * Run the complete waterfall pipeline:
 * 1. Parse the definition
 * 2. Execute the calculation
 * 3. Validate the results
 */
export function runWaterfallPipeline(
  input: unknown,
  distributionAmount: number,
  asOfDate?: Date
): WaterfallPipelineResult {
  // Step 1: Parse
  const parseResult = parseWaterfall(input as Parameters<typeof parseWaterfall>[0]);
  
  if (!parseResult.success || !parseResult.definition) {
    return {
      parseResult,
      isValid: false,
      errors: parseResult.errors,
    };
  }

  // Step 2: Execute
  const executionResult = executeWaterfall(
    parseResult.definition,
    distributionAmount,
    asOfDate
  );

  // Step 3: Validate
  const validationErrors = validateWaterfall(executionResult, parseResult.definition);
  
  // Annotate execution result
  executionResult.validationErrors = validationErrors;
  executionResult.isValid = !validationErrors.some(e => e.severity === 'error');

  return {
    parseResult,
    executionResult,
    isValid: executionResult.isValid,
    errors: validationErrors.map(e => e.message),
  };
}
