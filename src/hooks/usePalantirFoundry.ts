import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { PalantirDeal, DealStatus, DealType } from '@/lib/palantir/types';
import { toast } from 'sonner';

export interface PalantirOntology {
  rid: string;
  displayName: string;
  description?: string;
}

export interface PalantirObjectType {
  rid: string;
  apiName: string;
  displayName: string;
  description?: string;
  properties: Record<string, { type: string; displayName: string }>;
}

export interface PalantirObject {
  rid: string;
  objectType: string;
  properties: Record<string, unknown>;
  links?: Record<string, string[]>;
}

export interface PalantirAction {
  rid: string;
  apiName: string;
  displayName: string;
  description?: string;
  parameters: Record<string, { type: string; required: boolean }>;
}

export interface PalantirPipeline {
  rid: string;
  displayName: string;
  status: 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'PENDING';
  lastRun?: string;
}

export interface PivtObject {
  id: string;
  type: string;
  properties: Record<string, unknown>;
  palantirRid?: string;
}

export interface SyncResult {
  created: number;
  updated: number;
  failed: number;
  errors: string[];
}

export function usePalantirFoundry() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncResult, setLastSyncResult] = useState<SyncResult | null>(null);

  const callPalantir = useCallback(async (action: string, params: Record<string, unknown> = {}) => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('palantir-foundry', {
        body: { action, ...params },
      });

      if (fnError) throw fnError;
      if (!data.success) throw new Error(data.error);

      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Palantir API error';
      setError(message);
      toast.error(`Palantir error: ${message}`);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const listOntologies = useCallback(async (): Promise<PalantirOntology[] | null> => {
    const result = await callPalantir('list_ontologies');
    return result?.data?.data || null;
  }, [callPalantir]);

  const getOntology = useCallback(async (ontologyRid: string) => {
    return callPalantir('get_ontology', { ontologyRid });
  }, [callPalantir]);

  const listObjects = useCallback(async (ontologyRid: string, objectType: string, limit = 100) => {
    const result = await callPalantir('list_objects', { ontologyRid, objectType, limit });
    return result?.data?.data || null;
  }, [callPalantir]);

  const getObject = useCallback(async (ontologyRid: string, objectType: string, objectId: string) => {
    return callPalantir('get_object', { ontologyRid, objectType, objectId });
  }, [callPalantir]);

  const listActions = useCallback(async (ontologyRid: string): Promise<PalantirAction[] | null> => {
    const result = await callPalantir('list_actions', { ontologyRid });
    return result?.data?.data || null;
  }, [callPalantir]);

  const executeAction = useCallback(async (
    ontologyRid: string, 
    actionType: string, 
    actionParams: Record<string, unknown> = {}
  ) => {
    const result = await callPalantir('execute_action', { ontologyRid, actionType, actionParams });
    if (result?.success) {
      toast.success('Action executed successfully');
    }
    return result;
  }, [callPalantir]);

  const queryObjects = useCallback(async (ontologyRid: string, objectType: string, query: string) => {
    const result = await callPalantir('query_objects', { ontologyRid, objectType, query });
    return result?.data?.data || null;
  }, [callPalantir]);

  const syncToPivt = useCallback(async (ontologyRid: string, objectType: string) => {
    const result = await callPalantir('sync_to_pivt', { ontologyRid, objectType });
    if (result?.success) {
      toast.success(`Synced ${result.objects?.length || 0} objects from Palantir`);
    }
    return result?.objects || null;
  }, [callPalantir]);

  const listPipelines = useCallback(async (): Promise<PalantirPipeline[] | null> => {
    const result = await callPalantir('list_pipelines');
    return result?.data?.data || null;
  }, [callPalantir]);

  const runPipeline = useCallback(async (pipelineRid: string) => {
    const result = await callPalantir('run_pipeline', { pipelineRid });
    if (result?.success) {
      toast.success('Pipeline started');
    }
    return result;
  }, [callPalantir]);

  const getPipelineStatus = useCallback(async (pipelineRid: string) => {
    return callPalantir('get_pipeline_status', { pipelineRid });
  }, [callPalantir]);

  // ===== BI-DIRECTIONAL SYNC: PUSH TO PALANTIR =====

  const pushToPalantir = useCallback(async (ontologyRid: string, pivtObjects: PivtObject[]) => {
    setIsSyncing(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('palantir-foundry', {
        body: { action: 'push_to_palantir', ontologyRid, pivtObjects },
      });

      if (fnError) throw fnError;
      if (!data.success) throw new Error(data.error);

      const result = data.results as SyncResult;
      setLastSyncResult(result);

      if (result.failed > 0) {
        toast.warning(`Pushed ${result.created + result.updated} objects, ${result.failed} failed`);
      } else {
        toast.success(`Pushed ${result.created} new, ${result.updated} updated to Palantir`);
      }

      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Push failed';
      setError(message);
      toast.error(`Push to Palantir failed: ${message}`);
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const syncDealToPalantir = useCallback(async (ontologyRid: string, dealId: string) => {
    setIsSyncing(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('palantir-foundry', {
        body: { action: 'sync_changes', ontologyRid, dealId },
      });

      if (fnError) throw fnError;
      if (!data.success) throw new Error(data.error);

      const result = data.results as SyncResult;
      setLastSyncResult(result);

      toast.success(`Synced ${data.objectsSynced} objects to Palantir (${result.created} new, ${result.updated} updated)`);

      return { objectsSynced: data.objectsSynced, results: result };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed';
      setError(message);
      toast.error(`Sync to Palantir failed: ${message}`);
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const createObjectInPalantir = useCallback(async (
    ontologyRid: string,
    objectType: string,
    objectData: Record<string, unknown>
  ) => {
    const result = await callPalantir('create_object', { ontologyRid, objectType, objectData });
    if (result?.success) {
      toast.success('Object created in Palantir');
    }
    return result;
  }, [callPalantir]);

  const updateObjectInPalantir = useCallback(async (
    ontologyRid: string,
    objectType: string,
    objectId: string,
    objectData: Record<string, unknown>
  ) => {
    const result = await callPalantir('update_object', { ontologyRid, objectType, objectId, objectData });
    if (result?.success) {
      toast.success('Object updated in Palantir');
    }
    return result;
  }, [callPalantir]);

  const deleteObjectInPalantir = useCallback(async (
    ontologyRid: string,
    objectType: string,
    objectId: string
  ) => {
    const result = await callPalantir('delete_object', { ontologyRid, objectType, objectId });
    if (result?.success) {
      toast.success('Object deleted from Palantir');
    }
    return result;
  }, [callPalantir]);

  const getSyncStatus = useCallback(async () => {
    return callPalantir('get_sync_status');
  }, [callPalantir]);

  return {
    isLoading,
    isSyncing,
    error,
    lastSyncResult,
    // Pull from Palantir
    listOntologies,
    getOntology,
    listObjects,
    getObject,
    listActions,
    executeAction,
    queryObjects,
    syncToPivt,
    listPipelines,
    runPipeline,
    getPipelineStatus,
    // Push to Palantir (bi-directional)
    pushToPalantir,
    syncDealToPalantir,
    createObjectInPalantir,
    updateObjectInPalantir,
    deleteObjectInPalantir,
    getSyncStatus,
  };
}

// Hook to fetch deals with optional filters
export function useDeals(filters?: { status?: DealStatus; dealType?: DealType }) {
  const [deals, setDeals] = useState<PalantirDeal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchDeals = useCallback(async () => {
    setIsLoading(true);
    try {
      // Fetch from local database (deals synced from Palantir or created locally)
      const query = supabase.from('deals').select('*');
      
      const { data, error: dbError } = await query.order('updated_at', { ascending: false });
      
      if (dbError) throw dbError;
      
      // Map database deals to PalantirDeal interface
      const mappedDeals: PalantirDeal[] = (data || []).map(d => ({
        dealId: d.id,
        dealName: d.name,
        dealType: 'acquisition' as const,
        status: mapDealStatus(d.status),
        targetCompanyName: d.target_company || '',
        acquirerCompanyName: d.buyer_name || '',
        dealValue: d.total_consideration,
        currency: 'USD',
        expectedClosingDate: d.closing_date,
        confidentialityLevel: 'restricted' as const,
        createdAt: d.created_at,
        updatedAt: d.updated_at,
      }));
      
      setDeals(mappedDeals);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [filters?.status]);

  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  return { deals, isLoading, error, refetch: fetchDeals };
}

// Map database status to DealStatus
function mapDealStatus(dbStatus: string): DealStatus {
  const statusMap: Record<string, DealStatus> = {
    'setup': 'pipeline',
    'in_progress': 'due_diligence',
    'ready': 'definitive_agreement',
    'executed': 'closing',
    'completed': 'closed',
  };
  return statusMap[dbStatus] || 'pipeline';
}

// Hook to fetch deal KPIs
export function useDealKPIs() {
  const [kpis, setKpis] = useState({
    activeDeals: 0,
    totalDeals: 0,
    aggregateDealValue: 0,
    pendingCompliance: 0,
    upcomingMilestones: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchKPIs() {
      try {
        // Get deal counts and values
        const { data: deals } = await supabase.from('deals').select('total_consideration, status');
        
        const activeDeals = deals?.filter(d => d.status !== 'completed') || [];
        const totalValue = activeDeals.reduce((sum, d) => sum + (d.total_consideration || 0), 0);
        
        // Get pending compliance items
        const { count: pendingCount } = await supabase
          .from('recipients')
          .select('*', { count: 'exact', head: true })
          .in('kyc_status', ['not_started', 'submitted', 'in_review']);
        
        // Get upcoming milestones (deals closing in next 30 days)
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
        
        const { count: milestonesCount } = await supabase
          .from('deals')
          .select('*', { count: 'exact', head: true })
          .lte('closing_date', thirtyDaysFromNow.toISOString())
          .neq('status', 'completed');
        
        setKpis({
          activeDeals: activeDeals.length,
          totalDeals: deals?.length || 0,
          aggregateDealValue: totalValue,
          pendingCompliance: pendingCount || 0,
          upcomingMilestones: milestonesCount || 0,
        });
      } catch (err) {
        console.error('Error fetching KPIs:', err);
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchKPIs();
  }, []);

  return { kpis, isLoading };
}
