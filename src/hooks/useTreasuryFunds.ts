import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface TreasuryFund {
  id: string;
  name: string;
  vintage: number | null;
  total_commitment: number;
  called_capital: number | null;
  uncalled_capital: number | null;
  distributed: number | null;
  nav: number | null;
  irr: number | null;
  tvpi: number | null;
  lp_count: number | null;
  status: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export function useTreasuryFunds() {
  const [funds, setFunds] = useState<TreasuryFund[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFunds = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('treasury_funds')
        .select('*')
        .is('archived_at', null)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFunds(data || []);
    } catch (error: any) {
      console.error('Error fetching treasury funds:', error);
      toast.error('Failed to load treasury funds');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFunds();
  }, [fetchFunds]);

  const archiveFund = async (id: string) => {
    try {
      const { error } = await supabase
        .from('treasury_funds')
        .update({ archived_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      setFunds(prev => prev.filter(f => f.id !== id));
      toast.success('Fund archived');
    } catch (error: any) {
      toast.error(error.message || 'Failed to archive fund');
    }
  };

  const deleteFund = async (id: string) => {
    try {
      const { error } = await supabase
        .from('treasury_funds')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setFunds(prev => prev.filter(f => f.id !== id));
      toast.success('Fund deleted');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete fund');
    }
  };

  return {
    funds,
    loading,
    refetch: fetchFunds,
    archiveFund,
    deleteFund,
  };
}
