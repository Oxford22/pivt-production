import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface CreditFacility {
  id: string;
  name: string;
  type: string;
  commitment: number;
  drawn: number;
  available: number;
  rate: string | null;
  maturity: string | null;
  status: string | null;
  borrower_name: string | null;
  sponsor: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export function useCreditFacilities() {
  const [facilities, setFacilities] = useState<CreditFacility[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFacilities = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('credit_facilities')
        .select('*')
        .is('archived_at', null)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFacilities(data || []);
    } catch (error: any) {
      console.error('Error fetching credit facilities:', error);
      toast.error('Failed to load credit facilities');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFacilities();
  }, [fetchFacilities]);

  const archiveFacility = async (id: string) => {
    try {
      const { error } = await supabase
        .from('credit_facilities')
        .update({ archived_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      setFacilities(prev => prev.filter(f => f.id !== id));
      toast.success('Facility archived');
    } catch (error: any) {
      toast.error(error.message || 'Failed to archive facility');
    }
  };

  const deleteFacility = async (id: string) => {
    try {
      const { error } = await supabase
        .from('credit_facilities')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setFacilities(prev => prev.filter(f => f.id !== id));
      toast.success('Facility deleted');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete facility');
    }
  };

  return {
    facilities,
    loading,
    refetch: fetchFacilities,
    archiveFacility,
    deleteFacility,
  };
}
