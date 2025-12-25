import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface RiskFactor {
  category: string;
  factor: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  score: number;
  description: string;
}

interface ComplianceRecommendation {
  priority: 'immediate' | 'high' | 'medium' | 'low';
  action: string;
  reason: string;
  automatable: boolean;
}

interface RecipientRiskAnalysis {
  recipient_id?: string;
  recipient_name?: string;
  riskScore: number;
  factors: RiskFactor[];
  recommendations: ComplianceRecommendation[];
}

interface AnomalyDetection {
  type: string;
  description: string;
  severity: 'warning' | 'alert' | 'critical';
  affectedEntity: string;
  evidence: string[];
}

interface FullAnalysisResult {
  dealId: string;
  overallRiskScore: number;
  anomalies: AnomalyDetection[];
  recipientAnalyses: RecipientRiskAnalysis[];
  insights: string;
  analyzedAt: string;
}

export function useComplianceIntelligence() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeRecipientRisk = useCallback(async (
    recipientId?: string,
    recipientData?: any,
    dealId?: string
  ): Promise<RecipientRiskAnalysis | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-intelligence', {
        body: {
          action: 'analyze_recipient_risk',
          recipientId,
          recipientData,
          dealId,
        },
      });

      if (fnError) throw fnError;
      return data as RecipientRiskAnalysis;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to analyze recipient risk';
      setError(message);
      
      if (message.includes('Rate limit')) {
        toast.error('Rate limit exceeded. Please try again later.');
      } else if (message.includes('Payment required')) {
        toast.error('AI credits exhausted. Please add funds to continue.');
      } else {
        toast.error(message);
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const detectAnomalies = useCallback(async (
    dealId?: string,
    dealData?: any
  ): Promise<AnomalyDetection[]> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-intelligence', {
        body: {
          action: 'detect_anomalies',
          dealId,
          dealData,
        },
      });

      if (fnError) throw fnError;
      return data?.anomalies || [];
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to detect anomalies';
      setError(message);
      toast.error(message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const generateInsights = useCallback(async (
    dealId?: string,
    complianceStatus?: any
  ): Promise<string | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-intelligence', {
        body: {
          action: 'generate_insights',
          dealId,
          complianceStatus,
        },
      });

      if (fnError) throw fnError;
      return data?.insights || null;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate insights';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const runFullAnalysis = useCallback(async (
    dealId: string
  ): Promise<FullAnalysisResult | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-intelligence', {
        body: {
          action: 'full_analysis',
          dealId,
        },
      });

      if (fnError) throw fnError;
      toast.success('AI compliance analysis complete');
      return data as FullAnalysisResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to run full analysis';
      setError(message);
      
      if (message.includes('Rate limit')) {
        toast.error('Rate limit exceeded. Please try again later.');
      } else if (message.includes('Payment required')) {
        toast.error('AI credits exhausted. Please add funds to continue.');
      } else {
        toast.error(message);
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    analyzeRecipientRisk,
    detectAnomalies,
    generateInsights,
    runFullAnalysis,
  };
}
