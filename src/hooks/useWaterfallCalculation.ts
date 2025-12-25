import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface WaterfallResult {
  party_id: string;
  share_class: string;
  preference_paid: number;
  participation_paid: number;
  common_paid: number;
  total_payout: number;
}

interface WaterfallOutput {
  results: WaterfallResult[];
  metadata: {
    total_proceeds: number;
    total_distributed: number;
    remainder: number;
    price_per_share: number;
    calculation_timestamp: string;
    tiers_processed: number;
  };
}

export function useWaterfallCalculation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WaterfallOutput | null>(null);

  const calculateWaterfall = async (
    dealId: string,
    totalProceeds: number,
    pricePerShare?: number
  ) => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('calculate-waterfall', {
        body: {
          deal_id: dealId,
          total_proceeds: totalProceeds,
          price_per_share: pricePerShare,
        },
      });

      if (fnError) throw fnError;

      setResult(data);
      toast.success('Waterfall calculation complete');
      return data;
    } catch (err: any) {
      const message = err.message || 'Failed to calculate waterfall';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    calculateWaterfall,
    loading,
    error,
    result,
  };
}
