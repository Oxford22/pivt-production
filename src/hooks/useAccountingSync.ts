import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { AccountingSyncStatus } from '@/lib/pe-law-firm/types';

export type AccountingProvider = 'quickbooks' | 'xero' | 'netsuite' | 'sage';

export function useAccountingSync(dealId?: string) {
  const [syncStatuses, setSyncStatuses] = useState<AccountingSyncStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const { toast } = useToast();

  const fetchSyncStatuses = useCallback(async () => {
    setIsLoading(true);
    try {
      let query = supabase.from('accounting_sync_status').select('*');
      if (dealId) query = query.eq('deal_id', dealId);
      
      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      setSyncStatuses(data?.map(s => ({
        id: s.id,
        dealId: s.deal_id,
        provider: s.provider as AccountingSyncStatus['provider'],
        syncType: s.sync_type as AccountingSyncStatus['syncType'],
        status: s.status as AccountingSyncStatus['status'],
        recordsSynced: s.records_synced,
        lastSyncAt: s.last_sync_at,
        errorMessage: s.error_message,
        metadata: (s.metadata as Record<string, unknown>) || {},
        createdAt: s.created_at,
      })) || []);
    } catch (error) {
      console.error('Error fetching sync statuses:', error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const startSync = async (provider: AccountingProvider, syncType: AccountingSyncStatus['syncType'] = 'full') => {
    if (!dealId) return;
    setIsSyncing(true);
    try {
      // Create pending record
      const { data: record, error: insertError } = await supabase.from('accounting_sync_status').insert({
        deal_id: dealId,
        provider,
        sync_type: syncType,
        status: 'pending',
      }).select().single();

      if (insertError) throw insertError;

      // Call edge function for actual sync
      const { data, error } = await supabase.functions.invoke('accounting-sync', {
        body: { dealId, provider, syncType, syncId: record.id },
      });

      if (error) throw error;

      toast({ 
        title: 'Sync Started', 
        description: `${provider} sync initiated. ${data.recordsQueued || 0} records queued.` 
      });
      fetchSyncStatuses();
      return data;
    } catch (error) {
      console.error('Error starting sync:', error);
      toast({ title: 'Error', description: 'Failed to start sync', variant: 'destructive' });
    } finally {
      setIsSyncing(false);
    }
  };

  const connectProvider = async (provider: AccountingProvider) => {
    try {
      // This would redirect to OAuth flow in production
      const { data, error } = await supabase.functions.invoke('accounting-connect', {
        body: { provider },
      });

      if (error) throw error;

      if (data.authUrl) {
        window.open(data.authUrl, '_blank', 'width=600,height=700');
      }
      
      toast({ title: 'Connect', description: `Redirecting to ${provider} authorization...` });
      return data;
    } catch (error) {
      console.error('Error connecting provider:', error);
      toast({ title: 'Error', description: 'Failed to connect provider', variant: 'destructive' });
    }
  };

  const disconnectProvider = async (provider: AccountingProvider) => {
    try {
      const { error } = await supabase.functions.invoke('accounting-disconnect', {
        body: { provider },
      });

      if (error) throw error;
      toast({ title: 'Disconnected', description: `${provider} has been disconnected` });
    } catch (error) {
      console.error('Error disconnecting:', error);
      toast({ title: 'Error', description: 'Failed to disconnect', variant: 'destructive' });
    }
  };

  const retrySync = async (syncId: string) => {
    try {
      const sync = syncStatuses.find(s => s.id === syncId);
      if (!sync) return;

      await supabase.from('accounting_sync_status').update({
        status: 'pending',
        error_message: null,
      }).eq('id', syncId);

      await supabase.functions.invoke('accounting-sync', {
        body: { 
          dealId: sync.dealId, 
          provider: sync.provider, 
          syncType: sync.syncType, 
          syncId,
          retry: true,
        },
      });

      toast({ title: 'Retry Started', description: 'Sync retry initiated' });
      fetchSyncStatuses();
    } catch (error) {
      console.error('Error retrying sync:', error);
      toast({ title: 'Error', description: 'Failed to retry sync', variant: 'destructive' });
    }
  };

  useEffect(() => {
    fetchSyncStatuses();
  }, [fetchSyncStatuses]);

  // Group by provider
  const byProvider = syncStatuses.reduce((acc, s) => {
    if (!acc[s.provider]) acc[s.provider] = [];
    acc[s.provider].push(s);
    return acc;
  }, {} as Record<string, AccountingSyncStatus[]>);

  const latestByProvider = Object.entries(byProvider).reduce((acc, [provider, statuses]) => {
    acc[provider] = statuses[0];
    return acc;
  }, {} as Record<string, AccountingSyncStatus>);

  const stats = {
    totalSyncs: syncStatuses.length,
    completedSyncs: syncStatuses.filter(s => s.status === 'completed').length,
    failedSyncs: syncStatuses.filter(s => s.status === 'failed').length,
    pendingSyncs: syncStatuses.filter(s => ['pending', 'in_progress'].includes(s.status)).length,
    totalRecordsSynced: syncStatuses.reduce((sum, s) => sum + s.recordsSynced, 0),
    connectedProviders: Object.keys(latestByProvider).filter(
      p => latestByProvider[p]?.status === 'completed'
    ),
  };

  return {
    syncStatuses,
    byProvider,
    latestByProvider,
    isLoading,
    isSyncing,
    stats,
    startSync,
    connectProvider,
    disconnectProvider,
    retrySync,
    refresh: fetchSyncStatuses,
  };
}
