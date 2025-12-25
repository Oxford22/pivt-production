import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface FraudFactor {
  name: string;
  score: number;
  weight: number;
  description: string;
}

interface RecipientScore {
  recipient_id: string;
  recipient_name: string;
  fraud_score: number;
  risk_level: 'low' | 'medium' | 'high';
  factors: FraudFactor[];
  can_proceed: boolean;
  requires_override: boolean;
}

interface DealScoringResult {
  deal_id: string;
  recipients_scored: number;
  blocked: number;
  warnings: number;
  can_proceed_all: boolean;
  results: RecipientScore[];
}

interface PrePaymentCheckResult {
  can_execute: boolean;
  blocked_count: number;
  warning_count: number;
  blocked_recipients: string[];
  warning_recipients: string[];
  results: RecipientScore[];
  message: string;
}

export function useFraudScoring(dealId?: string) {
  const [isScoring, setIsScoring] = useState(false);
  const [dealResult, setDealResult] = useState<DealScoringResult | null>(null);
  const [prePaymentResult, setPrePaymentResult] = useState<PrePaymentCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scoreRecipient = useCallback(async (recipientId: string) => {
    if (!dealId) {
      setError('No deal ID provided');
      return null;
    }

    setIsScoring(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('fraud-scoring', {
        body: { action: 'score_recipient', dealId, recipientId },
      });

      if (fnError) throw fnError;

      return data as RecipientScore;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to score recipient';
      setError(message);
      return null;
    } finally {
      setIsScoring(false);
    }
  }, [dealId]);

  const scoreDeal = useCallback(async () => {
    if (!dealId) {
      setError('No deal ID provided');
      return null;
    }

    setIsScoring(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('fraud-scoring', {
        body: { action: 'score_deal', dealId },
      });

      if (fnError) throw fnError;

      setDealResult(data as DealScoringResult);
      return data as DealScoringResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to score deal';
      setError(message);
      return null;
    } finally {
      setIsScoring(false);
    }
  }, [dealId]);

  const runPrePaymentCheck = useCallback(async (recipientIds: string[]) => {
    if (!dealId) {
      setError('No deal ID provided');
      return null;
    }

    setIsScoring(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('fraud-scoring', {
        body: { action: 'pre_payment_check', dealId, recipientIds },
      });

      if (fnError) throw fnError;

      setPrePaymentResult(data as PrePaymentCheckResult);
      return data as PrePaymentCheckResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to run pre-payment check';
      setError(message);
      return null;
    } finally {
      setIsScoring(false);
    }
  }, [dealId]);

  const canProceedWithWire = prePaymentResult?.can_execute ?? true;
  const blockedRecipients = prePaymentResult?.blocked_recipients ?? [];
  const warningRecipients = prePaymentResult?.warning_recipients ?? [];

  return {
    isScoring,
    dealResult,
    prePaymentResult,
    error,
    scoreRecipient,
    scoreDeal,
    runPrePaymentCheck,
    canProceedWithWire,
    blockedRecipients,
    warningRecipients,
  };
}

export default useFraudScoring;
