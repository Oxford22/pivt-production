import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface IntegrationCredential {
  id: string;
  user_id: string;
  integration_id: string;
  provider: string;
  credential_type: string;
  environment: string;
  status: string;
  last_sync_at: string | null;
  expires_at: string | null;
  created_at: string;
  scopes: string[] | null;
  webhook_url: string | null;
}

export interface IntegrationStatus {
  id: string;
  name: string;
  provider: string;
  status: 'connected' | 'syncing' | 'error' | 'disconnected';
  lastSync: string | null;
  environment: string;
  credentialType: string;
}

export function useIntegrationCredentials() {
  const [credentials, setCredentials] = useState<IntegrationCredential[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchCredentials = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setCredentials([]);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('integration_credentials')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      setCredentials(data || []);
    } catch (err) {
      console.error('Error fetching credentials:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch credentials');
      setCredentials([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCredentials();
  }, [fetchCredentials]);

  const getIntegrationStatus = useCallback((integrationId: string): IntegrationStatus | null => {
    const cred = credentials.find(c => c.integration_id === integrationId || c.provider === integrationId);
    if (!cred) return null;

    return {
      id: cred.id,
      name: cred.integration_id,
      provider: cred.provider,
      status: cred.status as 'connected' | 'syncing' | 'error' | 'disconnected',
      lastSync: cred.last_sync_at,
      environment: cred.environment,
      credentialType: cred.credential_type,
    };
  }, [credentials]);

  const isConnected = useCallback((integrationId: string): boolean => {
    const status = getIntegrationStatus(integrationId);
    return status?.status === 'connected';
  }, [getIntegrationStatus]);

  const updateSyncStatus = useCallback(async (integrationId: string, status: string, lastSyncAt?: string) => {
    try {
      const { error: updateError } = await supabase
        .from('integration_credentials')
        .update({ 
          status, 
          last_sync_at: lastSyncAt || new Date().toISOString() 
        })
        .eq('integration_id', integrationId);

      if (updateError) throw updateError;
      
      await fetchCredentials();
    } catch (err) {
      console.error('Error updating sync status:', err);
      toast({
        title: 'Failed to update status',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    }
  }, [fetchCredentials, toast]);

  const disconnectIntegration = useCallback(async (integrationId: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('integration_credentials')
        .delete()
        .eq('integration_id', integrationId);

      if (deleteError) throw deleteError;

      toast({
        title: 'Integration disconnected',
        description: 'Credentials have been removed.',
      });

      await fetchCredentials();
    } catch (err) {
      console.error('Error disconnecting integration:', err);
      toast({
        title: 'Failed to disconnect',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    }
  }, [fetchCredentials, toast]);

  return {
    credentials,
    isLoading,
    error,
    fetchCredentials,
    getIntegrationStatus,
    isConnected,
    updateSyncStatus,
    disconnectIntegration,
  };
}
