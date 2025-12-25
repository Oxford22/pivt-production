import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface DataSource {
  id: string;
  deal_id: string | null;
  name: string;
  source_type: string;
  provider: string | null;
  status: string;
  last_sync: string | null;
  record_count: number | null;
  metadata: Record<string, unknown> | null;
  credentials_id: string | null;
  created_at: string;
}

export interface DataSourceWithFreshness extends Omit<DataSource, 'metadata'> {
  metadata: Record<string, unknown> | null;
  freshnessIndicator: 'fresh' | 'stale' | 'outdated';
}

function calculateFreshness(lastSync: string | null): 'fresh' | 'stale' | 'outdated' {
  if (!lastSync) return 'outdated';
  
  const syncTime = new Date(lastSync).getTime();
  const now = Date.now();
  const hoursSinceSync = (now - syncTime) / (1000 * 60 * 60);
  
  if (hoursSinceSync < 4) return 'fresh';
  if (hoursSinceSync < 24) return 'stale';
  return 'outdated';
}

export function useDataSources(dealId?: string) {
  const [dataSources, setDataSources] = useState<DataSourceWithFreshness[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchDataSources = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      let query = supabase
        .from('deal_data_sources')
        .select('*')
        .order('created_at', { ascending: false });

      if (dealId) {
        query = query.eq('deal_id', dealId);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) {
        throw fetchError;
      }

      const sourcesWithFreshness: DataSourceWithFreshness[] = (data || []).map(source => ({
        ...source,
        metadata: source.metadata as Record<string, unknown> | null,
        freshnessIndicator: calculateFreshness(source.last_sync),
      }));

      setDataSources(sourcesWithFreshness);
    } catch (err) {
      console.error('Error fetching data sources:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch data sources');
      setDataSources([]);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    fetchDataSources();
  }, [fetchDataSources]);

  const syncDataSource = useCallback(async (sourceId: string) => {
    try {
      // Update status to syncing
      await supabase
        .from('deal_data_sources')
        .update({ status: 'syncing' })
        .eq('id', sourceId);

      // Get the source details
      const source = dataSources.find(s => s.id === sourceId);
      if (!source) throw new Error('Source not found');

      // Call the appropriate sync edge function based on provider
      let syncResult;
      if (source.provider === 'carta') {
        syncResult = await supabase.functions.invoke('carta-sync', {
          body: { dealId: source.deal_id, sourceId },
        });
      } else {
        // Generic sync - simulate for now
        await new Promise(resolve => setTimeout(resolve, 2000));
        syncResult = { data: { success: true, recordCount: source.record_count || 0 } };
      }

      // Update with sync results
      const { error: updateError } = await supabase
        .from('deal_data_sources')
        .update({
          status: 'connected',
          last_sync: new Date().toISOString(),
          record_count: syncResult.data?.recordCount || source.record_count,
        })
        .eq('id', sourceId);

      if (updateError) throw updateError;

      toast({
        title: 'Sync complete',
        description: `${source.name} synced successfully.`,
      });

      await fetchDataSources();
      return true;
    } catch (err) {
      console.error('Error syncing data source:', err);
      
      // Update status to error
      await supabase
        .from('deal_data_sources')
        .update({ status: 'error' })
        .eq('id', sourceId);

      toast({
        title: 'Sync failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });

      await fetchDataSources();
      return false;
    }
  }, [dataSources, fetchDataSources, toast]);

  const addDataSource = useCallback(async (
    name: string,
    sourceType: 'api' | 'file' | 'manual',
    provider?: string,
    targetDealId?: string
  ) => {
    try {
      const { data, error: insertError } = await supabase
        .from('deal_data_sources')
        .insert({
          name,
          source_type: sourceType,
          provider,
          deal_id: targetDealId || dealId,
          status: 'connected',
          record_count: 0,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      toast({
        title: 'Data source added',
        description: `${name} has been connected.`,
      });

      await fetchDataSources();
      return data;
    } catch (err) {
      console.error('Error adding data source:', err);
      toast({
        title: 'Failed to add source',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
      return null;
    }
  }, [dealId, fetchDataSources, toast]);

  const removeDataSource = useCallback(async (sourceId: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('deal_data_sources')
        .delete()
        .eq('id', sourceId);

      if (deleteError) throw deleteError;

      toast({
        title: 'Data source removed',
        description: 'The data source has been disconnected.',
      });

      await fetchDataSources();
    } catch (err) {
      console.error('Error removing data source:', err);
      toast({
        title: 'Failed to remove source',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    }
  }, [fetchDataSources, toast]);

  const connectedCount = dataSources.filter(s => s.status === 'connected').length;
  const totalRecords = dataSources.reduce((sum, s) => sum + (s.record_count || 0), 0);

  return {
    dataSources,
    isLoading,
    error,
    fetchDataSources,
    syncDataSource,
    addDataSource,
    removeDataSource,
    connectedCount,
    totalRecords,
  };
}
