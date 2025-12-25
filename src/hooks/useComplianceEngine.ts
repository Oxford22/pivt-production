import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ComplianceCheckResult {
  rule_id: string;
  rule_name: string;
  passed: boolean;
  action: string;
  severity: string;
  message: string;
  details?: Record<string, unknown>;
}

interface RecipientComplianceStatus {
  recipient_id: string;
  recipient_name: string;
  overall_status: 'compliant' | 'blocked' | 'pending_review' | 'warning';
  checks: ComplianceCheckResult[];
  can_proceed: boolean;
  blockers: string[];
  warnings: string[];
}

interface DealComplianceSummary {
  deal_id: string;
  total_recipients: number;
  compliant: number;
  blocked: number;
  pending_review: number;
  warning: number;
  can_proceed_with_deal: boolean;
  recipients: RecipientComplianceStatus[];
}

interface ComplianceRule {
  id: string;
  name: string;
  type: string;
  condition: string;
  action: 'block' | 'warn' | 'require_approval';
  severity: 'critical' | 'high' | 'medium' | 'low';
  enabled: boolean;
}

export function useComplianceEngine() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkRecipientCompliance = useCallback(async (
    recipientId: string,
    dealId: string,
    customRules?: ComplianceRule[]
  ): Promise<RecipientComplianceStatus | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-engine', {
        body: {
          action: 'check_recipient',
          recipientId,
          dealId,
          rules: customRules,
        },
      });

      if (fnError) throw fnError;
      return data as RecipientComplianceStatus;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to check compliance';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const checkDealCompliance = useCallback(async (
    dealId: string,
    customRules?: ComplianceRule[]
  ): Promise<DealComplianceSummary | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-engine', {
        body: {
          action: 'check_deal',
          dealId,
          rules: customRules,
        },
      });

      if (fnError) throw fnError;
      return data as DealComplianceSummary;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to check deal compliance';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const overrideCompliance = useCallback(async (
    recipientId: string,
    dealId: string,
    overrideData: {
      type: string;
      reason: string;
      rules: string[];
    }
  ): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-engine', {
        body: {
          action: 'override',
          recipientId,
          dealId,
          overrideData,
        },
      });

      if (fnError) throw fnError;
      toast.success('Compliance override recorded');
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to record override';
      setError(message);
      toast.error(message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getRules = useCallback(async (): Promise<ComplianceRule[]> => {
    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-engine', {
        body: { action: 'get_rules' },
      });

      if (fnError) throw fnError;
      return data?.rules || [];
    } catch (err) {
      console.error('Failed to fetch rules:', err);
      return [];
    }
  }, []);

  return {
    isLoading,
    error,
    checkRecipientCompliance,
    checkDealCompliance,
    overrideCompliance,
    getRules,
  };
}
