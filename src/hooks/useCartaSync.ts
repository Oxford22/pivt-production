import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  listStakeholders,
  getSecurityClasses,
  getCapTableSummary,
  syncToSecurityHoldings,
  mapToRecipients,
  isCartaConfigured,
  type CartaStakeholder,
  type CartaSecurityClass,
  type CartaSyncResult,
} from '@/lib/integrations/carta';

interface CapTableSummary {
  totalShares: number;
  totalHolders: number;
  byClass: Record<string, number>;
}

export function useCartaSync() {
  const { toast } = useToast();
  
  const [stakeholders, setStakeholders] = useState<CartaStakeholder[]>([]);
  const [securityClasses, setSecurityClasses] = useState<CartaSecurityClass[]>([]);
  const [capTableSummary, setCapTableSummary] = useState<CapTableSummary | null>(null);
  const [syncResult, setSyncResult] = useState<CartaSyncResult | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const checkConfiguration = useCallback(async () => {
    try {
      const configured = await isCartaConfigured();
      setIsConfigured(configured);
      return configured;
    } catch (error) {
      console.error('Failed to check Carta configuration:', error);
      setIsConfigured(false);
      return false;
    }
  }, []);

  const fetchStakeholders = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await listStakeholders();
      setStakeholders(data);
      return data;
    } catch (error) {
      console.error('Failed to fetch stakeholders:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch stakeholders from Carta',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const fetchSecurityClasses = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getSecurityClasses();
      setSecurityClasses(data);
      return data;
    } catch (error) {
      console.error('Failed to fetch security classes:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch security classes from Carta',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const fetchCapTableSummary = useCallback(async () => {
    setIsLoading(true);
    try {
      const summary = await getCapTableSummary();
      setCapTableSummary(summary);
      return summary;
    } catch (error) {
      console.error('Failed to fetch cap table summary:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch cap table summary',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const syncToHoldings = useCallback(async (dealId: string) => {
    setIsSyncing(true);
    try {
      const result = await syncToSecurityHoldings(dealId);
      setSyncResult(result);
      
      if (result.success) {
        toast({
          title: 'Sync Complete',
          description: `Synced ${result.recordsSynced} records from Carta`,
        });
      } else {
        toast({
          title: 'Sync Failed',
          description: result.errors?.join(', ') || 'Unknown error',
          variant: 'destructive',
        });
      }
      
      return result;
    } catch (error) {
      console.error('Failed to sync to holdings:', error);
      toast({
        title: 'Sync Error',
        description: 'Failed to sync Carta data to holdings',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsSyncing(false);
    }
  }, [toast]);

  const mapStakeholdersToRecipients = useCallback(async (
    dealId: string,
    stakeholderList?: CartaStakeholder[]
  ) => {
    setIsSyncing(true);
    try {
      const toMap = stakeholderList || stakeholders;
      await mapToRecipients(dealId, toMap);
      
      toast({
        title: 'Mapping Complete',
        description: `Mapped ${toMap.length} stakeholders to recipients`,
      });
    } catch (error) {
      console.error('Failed to map stakeholders:', error);
      toast({
        title: 'Mapping Error',
        description: 'Failed to map stakeholders to recipients',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsSyncing(false);
    }
  }, [stakeholders, toast]);

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const [stakeholderData, classData, summary] = await Promise.all([
        listStakeholders(),
        getSecurityClasses(),
        getCapTableSummary(),
      ]);
      
      setStakeholders(stakeholderData);
      setSecurityClasses(classData);
      setCapTableSummary(summary);
      
      return { stakeholders: stakeholderData, securityClasses: classData, summary };
    } catch (error) {
      console.error('Failed to fetch Carta data:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch data from Carta',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  return {
    // State
    stakeholders,
    securityClasses,
    capTableSummary,
    syncResult,
    isConfigured,
    isLoading,
    isSyncing,
    
    // Functions
    checkConfiguration,
    fetchStakeholders,
    fetchSecurityClasses,
    fetchCapTableSummary,
    syncToHoldings,
    mapStakeholdersToRecipients,
    fetchAll,
  };
}
