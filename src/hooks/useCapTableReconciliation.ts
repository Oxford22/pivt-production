import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface CapTableEntry {
  id: string;
  deal_id: string;
  source: string;
  stakeholder_name: string;
  stakeholder_email?: string;
  entity_type?: string;
  security_class: string;
  share_count: number;
  share_type?: string;
  vesting_status?: string;
  exercise_price?: number;
  confidence_score?: number;
}

export interface CapTableConflict {
  id: string;
  stakeholder_name: string;
  conflict_type: string;
  severity: string;
  source_a: string;
  source_a_value: any;
  source_b: string;
  source_b_value: any;
  ai_recommendation?: string;
  ai_confidence?: number;
  ai_reasoning?: string;
  resolution?: string;
  resolved_at?: string;
}

export interface GoldenCapTableEntry {
  id: string;
  stakeholder_name: string;
  stakeholder_email?: string;
  entity_type?: string;
  security_class: string;
  share_count: number;
  ownership_percentage?: number;
  vesting_status?: string;
  accelerated_shares?: number;
  exercise_price?: number;
  in_the_money?: boolean;
  spread_value?: number;
  tax_treatment?: string;
  payout_amount?: number;
  data_sources: string[];
  confidence_score?: number;
}

export interface ReconciliationSummary {
  totalStakeholders: number;
  totalShares: number;
  conflictsFound: number;
  autoResolved: number;
  pendingReview: number;
  status: string;
}

interface UseCapTableReconciliationReturn {
  isLoading: boolean;
  entries: CapTableEntry[];
  conflicts: CapTableConflict[];
  goldenCapTable: GoldenCapTableEntry[];
  reconciliationSummary: ReconciliationSummary | null;
  
  runReconciliation: (dealId: string, sources?: string[], autoResolveThreshold?: number) => Promise<void>;
  resolveConflict: (conflictId: string, resolution: string, notes?: string) => Promise<void>;
  fetchGoldenCapTable: (dealId: string) => Promise<void>;
  fetchConflicts: (dealId: string) => Promise<void>;
}

export function useCapTableReconciliation(): UseCapTableReconciliationReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [entries, setEntries] = useState<CapTableEntry[]>([]);
  const [conflicts, setConflicts] = useState<CapTableConflict[]>([]);
  const [goldenCapTable, setGoldenCapTable] = useState<GoldenCapTableEntry[]>([]);
  const [reconciliationSummary, setReconciliationSummary] = useState<ReconciliationSummary | null>(null);

  const runReconciliation = useCallback(async (
    dealId: string,
    sources: string[] = ['carta', 'document', 'manual'],
    autoResolveThreshold: number = 80
  ) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('cap-table-reconciliation', {
        body: {
          action: 'reconcile',
          dealId,
          sources,
          autoResolveThreshold
        }
      });

      if (error) throw error;

      setGoldenCapTable(data.goldenCapTable || []);
      setConflicts(data.conflicts || []);
      setReconciliationSummary(data.summary);

      toast({
        title: 'Reconciliation Complete',
        description: `${data.summary.totalStakeholders} stakeholders processed. ${data.summary.conflictsFound} conflicts found, ${data.summary.autoResolved} auto-resolved.`
      });
    } catch (err) {
      console.error('Reconciliation error:', err);
      toast({
        title: 'Reconciliation Failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const resolveConflict = useCallback(async (
    conflictId: string,
    resolution: string,
    notes?: string
  ) => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase.functions.invoke('cap-table-reconciliation', {
        body: {
          action: 'resolve_conflict',
          conflictId,
          resolution,
          resolvedBy: user?.id,
          notes
        }
      });

      if (error) throw error;

      // Update local state
      setConflicts(prev => prev.map(c => 
        c.id === conflictId 
          ? { ...c, resolution, resolved_at: new Date().toISOString() }
          : c
      ));

      toast({
        title: 'Conflict Resolved',
        description: `Applied resolution: ${resolution}`
      });
    } catch (err) {
      console.error('Resolve conflict error:', err);
      toast({
        title: 'Resolution Failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchGoldenCapTable = useCallback(async (dealId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('cap-table-reconciliation', {
        body: {
          action: 'get_golden_cap_table',
          dealId
        }
      });

      if (error) throw error;

      setGoldenCapTable(data.entries || []);
      setReconciliationSummary({
        totalStakeholders: data.summary.totalStakeholders,
        totalShares: data.summary.totalShares,
        conflictsFound: 0,
        autoResolved: 0,
        pendingReview: 0,
        status: 'completed'
      });
    } catch (err) {
      console.error('Fetch golden cap table error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchConflicts = useCallback(async (dealId: string) => {
    try {
      const { data, error } = await supabase
        .from('cap_table_conflicts' as any)
        .select('*')
        .eq('deal_id', dealId)
        .is('resolved_at', null)
        .order('severity', { ascending: true });

      if (error) throw error;

      setConflicts((data as unknown as CapTableConflict[]) || []);
    } catch (err) {
      console.error('Fetch conflicts error:', err);
    }
  }, []);

  return {
    isLoading,
    entries,
    conflicts,
    goldenCapTable,
    reconciliationSummary,
    runReconciliation,
    resolveConflict,
    fetchGoldenCapTable,
    fetchConflicts
  };
}
