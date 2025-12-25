import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface StakeholderPayout {
  stakeholder_name: string;
  security_class: string;
  shares: number;
  ownership_percentage: number;
  gross_entitlement: number;
  escrow_holdback: number;
  tax_withholding: number;
  net_payout: number;
  payout_tier: string;
}

export interface VestingAcceleration {
  stakeholder: string;
  originalVested: number;
  acceleratedShares: number;
  newTotalVested: number;
  totalShares: number;
}

export interface OptionExerciseScenario {
  stakeholder_name: string;
  option_shares: number;
  exercise_price: number;
  deal_price_per_share: number;
  is_in_the_money: boolean;
  spread_per_share: number;
  total_spread_value: number;
  exercise_method: string;
  cash_required: number;
  shares_after_exercise: number;
  tax_type: string;
  federal_withholding: number;
  state_withholding: number;
  fica_withholding: number;
  net_proceeds: number;
}

export interface PreferredConversionAnalysis {
  stakeholder_name: string;
  security_class: string;
  shares: number;
  ownership_percentage: number;
  participation_payout: number;
  conversion_payout: number;
  recommendation: 'participate' | 'convert';
  advantage: number;
  advantage_percentage: number;
}

export interface WaterfallResult {
  purchasePrice: number;
  totalDistributed: number;
  totalEscrow: number;
  totalWithholding: number;
  totalNetPayouts: number;
  stakeholderPayouts: StakeholderPayout[];
}

interface UseIntelligentWaterfallReturn {
  isLoading: boolean;
  waterfallResult: WaterfallResult | null;
  vestingAccelerations: VestingAcceleration[];
  optionScenarios: OptionExerciseScenario[];
  conversionAnalyses: PreferredConversionAnalysis[];
  
  calculateFullWaterfall: (dealId: string) => Promise<void>;
  calculateVestingAcceleration: (dealId: string, triggerType: 'single' | 'double', percentage?: number) => Promise<void>;
  calculateOptionExercise: (dealId: string, exerciseMethod?: 'cash' | 'net' | 'cashless') => Promise<void>;
  analyzePreferredConversion: (dealId: string) => Promise<void>;
}

export function useIntelligentWaterfall(): UseIntelligentWaterfallReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [waterfallResult, setWaterfallResult] = useState<WaterfallResult | null>(null);
  const [vestingAccelerations, setVestingAccelerations] = useState<VestingAcceleration[]>([]);
  const [optionScenarios, setOptionScenarios] = useState<OptionExerciseScenario[]>([]);
  const [conversionAnalyses, setConversionAnalyses] = useState<PreferredConversionAnalysis[]>([]);

  const calculateFullWaterfall = useCallback(async (dealId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('intelligent-waterfall', {
        body: {
          action: 'calculate_full_waterfall',
          dealId
        }
      });

      if (error) throw error;

      setWaterfallResult(data.waterfall);

      toast({
        title: 'Waterfall Calculated',
        description: `Distributed $${data.waterfall.totalNetPayouts.toLocaleString()} to ${data.waterfall.stakeholderPayouts.length} stakeholders`
      });
    } catch (err) {
      console.error('Waterfall calculation error:', err);
      toast({
        title: 'Calculation Failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const calculateVestingAcceleration = useCallback(async (
    dealId: string,
    triggerType: 'single' | 'double',
    percentage: number = 100
  ) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('intelligent-waterfall', {
        body: {
          action: 'calculate_vesting_acceleration',
          dealId,
          triggerType,
          accelerationPercentage: percentage
        }
      });

      if (error) throw error;

      setVestingAccelerations(data.accelerations || []);

      toast({
        title: 'Vesting Acceleration Applied',
        description: `${data.totalAccelerated.toLocaleString()} shares accelerated for ${data.accelerations.length} stakeholders`
      });
    } catch (err) {
      console.error('Vesting acceleration error:', err);
      toast({
        title: 'Acceleration Failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const calculateOptionExercise = useCallback(async (
    dealId: string,
    exerciseMethod: 'cash' | 'net' | 'cashless' = 'net'
  ) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('intelligent-waterfall', {
        body: {
          action: 'calculate_option_exercise',
          dealId,
          exerciseMethod
        }
      });

      if (error) throw error;

      setOptionScenarios(data.scenarios || []);

      toast({
        title: 'Option Analysis Complete',
        description: `${data.summary.itmCount} ITM options worth $${data.summary.totalITMValue.toLocaleString()}`
      });
    } catch (err) {
      console.error('Option exercise error:', err);
      toast({
        title: 'Analysis Failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const analyzePreferredConversion = useCallback(async (dealId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('intelligent-waterfall', {
        body: {
          action: 'analyze_preferred_conversion',
          dealId
        }
      });

      if (error) throw error;

      setConversionAnalyses(data.analyses || []);

      toast({
        title: 'Conversion Analysis Complete',
        description: `${data.summary.participateCount} should participate, ${data.summary.convertCount} should convert`
      });
    } catch (err) {
      console.error('Conversion analysis error:', err);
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
    waterfallResult,
    vestingAccelerations,
    optionScenarios,
    conversionAnalyses,
    calculateFullWaterfall,
    calculateVestingAcceleration,
    calculateOptionExercise,
    analyzePreferredConversion
  };
}
