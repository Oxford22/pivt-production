import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ResolutionResult {
  discrepancyId: string;
  resolved: boolean;
  method: string;
  reason?: string;
  correctValue?: string;
  confidence?: number;
  sourcesUsed?: string[];
}

interface Prediction {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  recipientId?: string;
  recipientName?: string;
  description: string;
  recommendation: string;
  autoAction?: string;
  metadata?: Record<string, unknown>;
}

interface UseAutonomousOpsOptions {
  dealId: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

export function useAutonomousOps({ dealId, autoRefresh = false, refreshInterval = 30000 }: UseAutonomousOpsOptions) {
  const [isResolving, setIsResolving] = useState(false);
  const [isPredicting, setIsPredicting] = useState(false);
  const [resolutionResults, setResolutionResults] = useState<ResolutionResult[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [predictionSummary, setPredictionSummary] = useState<{
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    blockers: number;
  } | null>(null);

  const runAutonomousResolve = useCallback(async (discrepancyId?: string) => {
    setIsResolving(true);
    try {
      const { data, error } = await supabase.functions.invoke('autonomous-resolve', {
        body: { dealId, discrepancyId }
      });

      if (error) throw error;

      setResolutionResults(data.results || []);
      
      const resolved = data.summary?.resolved || 0;
      const escalated = data.summary?.escalated || 0;
      
      if (resolved > 0) {
        toast.success(`Auto-resolved ${resolved} discrepanc${resolved === 1 ? 'y' : 'ies'}`);
      }
      if (escalated > 0) {
        toast.info(`${escalated} issue${escalated === 1 ? '' : 's'} require${escalated === 1 ? 's' : ''} human review`);
      }

      return data;
    } catch (error) {
      console.error('Autonomous resolve error:', error);
      toast.error('Failed to run autonomous resolution');
      throw error;
    } finally {
      setIsResolving(false);
    }
  }, [dealId]);

  const runPredictiveAnalysis = useCallback(async () => {
    setIsPredicting(true);
    try {
      const { data, error } = await supabase.functions.invoke('predict-issues', {
        body: { dealId }
      });

      if (error) throw error;

      setPredictions(data.predictions || []);
      setPredictionSummary(data.summary || null);

      if (data.summary?.critical > 0) {
        toast.warning(`${data.summary.critical} critical issue${data.summary.critical === 1 ? '' : 's'} detected`);
      }

      return data;
    } catch (error) {
      console.error('Predictive analysis error:', error);
      toast.error('Failed to run predictive analysis');
      throw error;
    } finally {
      setIsPredicting(false);
    }
  }, [dealId]);

  // Auto-refresh predictions if enabled
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      runPredictiveAnalysis();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, runPredictiveAnalysis]);

  const executeAutoAction = useCallback(async (prediction: Prediction) => {
    // Handle different auto-actions
    switch (prediction.autoAction) {
      case 'SEND_PLAID_VERIFICATION':
        toast.info('Bank verification request would be sent');
        break;
      case 'SEND_KYC_REMINDER':
        toast.info('KYC reminder would be sent');
        break;
      case 'REQUIRE_IDENTITY_CONFIRMATION':
        toast.info('Identity verification request would be sent');
        break;
      case 'SEND_ALL_VERIFICATION_REQUESTS_NOW':
        toast.info('All verification requests would be sent');
        break;
      default:
        toast.info(`Action: ${prediction.autoAction}`);
    }
  }, []);

  return {
    // Resolution
    isResolving,
    resolutionResults,
    runAutonomousResolve,
    
    // Predictions
    isPredicting,
    predictions,
    predictionSummary,
    runPredictiveAnalysis,
    executeAutoAction,
    
    // Combined loading state
    isLoading: isResolving || isPredicting
  };
}
