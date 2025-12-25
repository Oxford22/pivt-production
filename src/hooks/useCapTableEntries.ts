import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CapTableEntryDB {
  id: string;
  deal_id: string;
  party_id: string;
  share_class: string;
  shares_owned: number;
  ownership_percentage: number | null;
  liquidation_preference_multiple: number | null;
  is_participating: boolean | null;
  participation_cap: number | null;
  seniority: number | null;
  created_at: string;
  updated_at: string;
  // Joined party data
  party?: {
    id: string;
    name: string;
    entity_type: string | null;
    metadata: Record<string, any>;
  };
}

export function useCapTableEntries(dealId: string | null | undefined) {
  return useQuery({
    queryKey: ["cap_table_entries", dealId],
    queryFn: async () => {
      if (!dealId) return [];

      const { data, error } = await supabase
        .from("cap_table_entries")
        .select(`
          *,
          party:parties(id, name, entity_type, metadata)
        `)
        .eq("deal_id", dealId)
        .order("seniority", { ascending: true });

      if (error) {
        console.error("Failed to fetch cap table entries:", error);
        throw error;
      }

      return data as CapTableEntryDB[];
    },
    enabled: !!dealId,
  });
}

export function useCapTableStats(dealId: string | null | undefined) {
  const { data: entries, ...rest } = useCapTableEntries(dealId);

  const stats = {
    totalEntries: entries?.length || 0,
    totalShares: entries?.reduce((sum, e) => sum + e.shares_owned, 0) || 0,
    shareClasses: [...new Set(entries?.map(e => e.share_class) || [])],
    preferredCount: entries?.filter(e => (e.liquidation_preference_multiple || 0) > 0).length || 0,
    commonCount: entries?.filter(e => (e.liquidation_preference_multiple || 0) === 0).length || 0,
  };

  return { entries, stats, ...rest };
}
