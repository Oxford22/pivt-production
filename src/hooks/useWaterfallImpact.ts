import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface StakeholderImpact {
  stakeholder_name: string;
  security_class: string;
  baseline_payout: number;
  projected_payout: number;
  delta: number;
  delta_percent: number;
}

export interface ScenarioResult {
  scenario: string;
  changeType: string;
  parameters: Record<string, any>;
  baselineTotal: number;
  projectedTotal: number;
  totalDelta: number;
  impacts: StakeholderImpact[];
  gainers: number;
  losers: number;
  newStakeholders: number;
  warnings: string[];
}

export interface SensitivityResult {
  purchasePrice: number;
  perSharePrice: number;
  totalDistributed: number;
  percentOfBase: number;
  topPayouts: { stakeholder: string; payout: number }[];
}

interface WaterfallScenario {
  name: string;
  changeType: 'add_stakeholder' | 'modify_shares' | 'change_price' | 'adjust_escrow' | 'remove_stakeholder' | 'change_security_class';
  parameters: Record<string, any>;
}

interface UseWaterfallImpactReturn {
  isLoading: boolean;
  scenarioResults: ScenarioResult[];
  sensitivityResults: SensitivityResult[];
  
  analyzeImpact: (dealId: string, scenarios: WaterfallScenario[]) => Promise<void>;
  quickWhatIf: (dealId: string, changeType: string, parameters: Record<string, any>) => Promise<{ baselineTotal: number; projectedTotal: number; delta: number }>;
  runSensitivityAnalysis: (dealId: string, priceRange?: { low: number; high: number; steps: number }) => Promise<void>;
}

export function useWaterfallImpact(): UseWaterfallImpactReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [scenarioResults, setScenarioResults] = useState<ScenarioResult[]>([]);
  const [sensitivityResults, setSensitivityResults] = useState<SensitivityResult[]>([]);

  const analyzeImpact = useCallback(async (dealId: string, scenarios: WaterfallScenario[]) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('waterfall-impact-analyzer', {
        body: {
          action: 'analyze_impact',
          dealId,
          scenarios
        }
      });

      if (error) throw error;

      setScenarioResults(data.scenarios || []);

      const totalWarnings = data.scenarios.reduce((sum: number, s: ScenarioResult) => sum + s.warnings.length, 0);

      toast({
        title: 'Impact Analysis Complete',
        description: `Analyzed ${scenarios.length} scenario(s). ${totalWarnings} warning(s) generated.`
      });
    } catch (err) {
      console.error('Impact analysis error:', err);
      toast({
        title: 'Analysis Failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const quickWhatIf = useCallback(async (
    dealId: string,
    changeType: string,
    parameters: Record<string, any>
  ): Promise<{ baselineTotal: number; projectedTotal: number; delta: number }> => {
    try {
      const { data, error } = await supabase.functions.invoke('waterfall-impact-analyzer', {
        body: {
          action: 'quick_what_if',
          dealId,
          changeType,
          parameters
        }
      });

      if (error) throw error;

      return {
        baselineTotal: data.quickAnalysis.baselineTotal,
        projectedTotal: data.quickAnalysis.projectedTotal,
        delta: data.quickAnalysis.delta
      };
    } catch (err) {
      console.error('Quick what-if error:', err);
      throw err;
    }
  }, []);

  const runSensitivityAnalysis = useCallback(async (
    dealId: string,
    priceRange?: { low: number; high: number; steps: number }
  ) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('waterfall-impact-analyzer', {
        body: {
          action: 'sensitivity_analysis',
          dealId,
          priceRange
        }
      });

      if (error) throw error;

      setSensitivityResults(data.sensitivityAnalysis || []);

      toast({
        title: 'Sensitivity Analysis Complete',
        description: `Analyzed ${data.sensitivityAnalysis.length} price scenarios`
      });
    } catch (err) {
      console.error('Sensitivity analysis error:', err);
      toast({
        title: 'Analysis Failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    scenarioResults,
    sensitivityResults,
    analyzeImpact,
    quickWhatIf,
    runSensitivityAnalysis
  };
}
