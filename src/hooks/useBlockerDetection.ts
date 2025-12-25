import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Blocker {
  blocker_type: string;
  description: string;
  severity: 'critical' | 'warning' | 'info';
  entity_type?: string;
  entity_id?: string;
  resolution_action?: string;
}

interface BlockerResult {
  payment_id: string;
  party_id: string;
  blockers: Blocker[];
  is_ready: boolean;
  critical_count: number;
  warning_count: number;
}

export function useBlockerDetection() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blockers, setBlockers] = useState<Blocker[]>([]);

  const detectBlockers = async (params: {
    paymentId?: string;
    partyId?: string;
    dealId?: string;
  }): Promise<BlockerResult | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('detect-payment-blockers', {
        body: {
          payment_id: params.paymentId,
          party_id: params.partyId,
          deal_id: params.dealId,
        },
      });

      if (fnError) throw fnError;

      setBlockers(data.blockers || []);
      return data;
    } catch (err: any) {
      const message = err.message || 'Failed to detect blockers';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const detectAllBlockers = async (dealId: string): Promise<BlockerResult[] | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('detect-payment-blockers', {
        body: {
          deal_id: dealId,
          check_all: true,
        },
      });

      if (fnError) throw fnError;

      const allBlockers = data.results?.flatMap((r: BlockerResult) => r.blockers) || [];
      setBlockers(allBlockers);
      
      const criticalCount = allBlockers.filter((b: Blocker) => b.severity === 'critical').length;
      if (criticalCount > 0) {
        toast.warning(`Found ${criticalCount} critical blockers requiring attention`);
      }

      return data.results;
    } catch (err: any) {
      const message = err.message || 'Failed to detect blockers';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    detectBlockers,
    detectAllBlockers,
    loading,
    error,
    blockers,
  };
}
