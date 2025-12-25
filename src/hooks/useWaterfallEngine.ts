import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type {
  WaterfallDefinition,
  WaterfallExecutionResult,
  DSLParseResult,
} from '@/lib/waterfall-dsl/types';
import { parseWaterfall } from '@/lib/waterfall-dsl/parser';
import { executeWaterfall } from '@/lib/waterfall-dsl/executor';
import { validateWaterfall } from '@/lib/waterfall-dsl/validator';

interface UseWaterfallEngineReturn {
  // State
  isLoading: boolean;
  executionResult: WaterfallExecutionResult | null;
  parseResult: DSLParseResult | null;
  
  // Local execution (in-browser)
  parseDefinition: (input: unknown) => DSLParseResult;
  executeLocal: (definition: WaterfallDefinition, amount: number, asOfDate?: Date) => WaterfallExecutionResult;
  
  // Server execution (edge function)
  executeOnServer: (definition: unknown, amount: number, asOfDate?: Date) => Promise<void>;
  loadFromDeal: (dealId: string) => Promise<{ deal: unknown; waterfallDefinition: unknown } | null>;
  calculateIRR: (cashFlows: Array<{ date: string; amount: number }>) => Promise<{ irr: number; converged: boolean } | null>;
}

export function useWaterfallEngine(): UseWaterfallEngineReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [executionResult, setExecutionResult] = useState<WaterfallExecutionResult | null>(null);
  const [parseResult, setParseResult] = useState<DSLParseResult | null>(null);

  /**
   * Parse waterfall definition locally
   */
  const parseDefinition = useCallback((input: unknown): DSLParseResult => {
    const result = parseWaterfall(input as Parameters<typeof parseWaterfall>[0]);
    setParseResult(result);
    return result;
  }, []);

  /**
   * Execute waterfall locally (in browser)
   */
  const executeLocal = useCallback((
    definition: WaterfallDefinition,
    amount: number,
    asOfDate?: Date
  ): WaterfallExecutionResult => {
    const result = executeWaterfall(definition, amount, asOfDate);
    const errors = validateWaterfall(result, definition);
    
    result.validationErrors = errors;
    result.isValid = !errors.some(e => e.severity === 'error');
    
    setExecutionResult(result);
    return result;
  }, []);

  /**
   * Execute waterfall on server (edge function)
   */
  const executeOnServer = useCallback(async (
    definition: unknown,
    amount: number,
    asOfDate?: Date
  ): Promise<void> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('waterfall-engine', {
        body: {
          action: 'execute',
          waterfallDefinition: definition,
          distributionAmount: amount,
          asOfDate: asOfDate?.toISOString(),
        },
      });

      if (error) throw error;

      setExecutionResult(data as WaterfallExecutionResult);
      
      toast({
        title: 'Waterfall Calculated',
        description: `Distributed $${amount.toLocaleString()} across ${(data as WaterfallExecutionResult).tierAllocations?.length || 0} tiers`,
      });
    } catch (err) {
      console.error('Waterfall execution error:', err);
      toast({
        title: 'Calculation Failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Load waterfall definition from deal
   */
  const loadFromDeal = useCallback(async (dealId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('waterfall-engine', {
        body: {
          action: 'load_from_deal',
          dealId,
        },
      });

      if (error) throw error;
      return data;
    } catch (err) {
      console.error('Load from deal error:', err);
      toast({
        title: 'Failed to Load Deal',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Calculate IRR for cash flows
   */
  const calculateIRR = useCallback(async (
    cashFlows: Array<{ date: string; amount: number }>
  ) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('waterfall-engine', {
        body: {
          action: 'calculate_irr',
          cashFlows,
        },
      });

      if (error) throw error;
      return data as { irr: number; converged: boolean };
    } catch (err) {
      console.error('IRR calculation error:', err);
      toast({
        title: 'IRR Calculation Failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    executionResult,
    parseResult,
    parseDefinition,
    executeLocal,
    executeOnServer,
    loadFromDeal,
    calculateIRR,
  };
}
