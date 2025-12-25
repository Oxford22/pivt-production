import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface LedgerAccount {
  id: string;
  name: string;
  category: string;
  amount: number;
  status: string;
}

export interface LedgerSummary {
  exists: boolean;
  ledger_id?: string;
  mt_ledger_id?: string;
  name?: string;
  currency?: string;
  sources: LedgerAccount[];
  uses: LedgerAccount[];
  total_sources: number;
  total_uses: number;
  is_balanced: boolean;
  variance: number;
}

export interface UseModernTreasuryLedgerReturn {
  ledger: LedgerSummary | null;
  isLoading: boolean;
  error: string | null;
  fetchLedger: (dealId: string) => Promise<LedgerSummary | null>;
  createLedger: (dealId: string) => Promise<boolean>;
  verifyBalance: (dealId: string) => Promise<{ verified: boolean; variance: number }>;
  syncCounterparties: (dealId: string) => Promise<{ synced: number }>;
  executeWires: (dealId: string, force?: boolean) => Promise<{ executed: boolean; payments?: any[] }>;
}

export function useModernTreasuryLedger(): UseModernTreasuryLedgerReturn {
  const [ledger, setLedger] = useState<LedgerSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const callOrchestrator = useCallback(async (action: string, dealId: string, extra?: Record<string, any>) => {
    const { data, error } = await supabase.functions.invoke('modern-treasury-orchestrator', {
      body: { action, dealId, ...extra },
    });

    if (error) throw new Error(error.message);
    if (!data.success) throw new Error(data.error || 'Unknown error');
    
    return data;
  }, []);

  const fetchLedger = useCallback(async (dealId: string): Promise<LedgerSummary | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const data = await callOrchestrator('getLedger', dealId);
      
      const summary: LedgerSummary = {
        exists: data.exists,
        ledger_id: data.ledger_id,
        mt_ledger_id: data.mt_ledger_id,
        name: data.name,
        currency: data.currency,
        sources: data.sources || [],
        uses: data.uses || [],
        total_sources: data.total_sources || 0,
        total_uses: data.total_uses || 0,
        is_balanced: data.is_balanced || false,
        variance: data.variance || 0,
      };
      
      setLedger(summary);
      return summary;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [callOrchestrator]);

  const createLedger = useCallback(async (dealId: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const data = await callOrchestrator('createLedger', dealId);
      
      toast({
        title: 'Ledger Created',
        description: data.balanced 
          ? 'Sources and Uses are balanced ✓' 
          : `Warning: $${Math.abs(data.variance).toLocaleString()} variance detected`,
      });
      
      await fetchLedger(dealId);
      return true;
    } catch (err: any) {
      setError(err.message);
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [callOrchestrator, fetchLedger, toast]);

  const verifyBalance = useCallback(async (dealId: string): Promise<{ verified: boolean; variance: number }> => {
    setIsLoading(true);
    
    try {
      const data = await callOrchestrator('verifyBalance', dealId);
      
      if (data.verified) {
        toast({ title: 'Balance Verified', description: 'Sources = Uses ✓' });
      } else {
        toast({
          title: 'Balance Mismatch',
          description: `Variance: $${Math.abs(data.variance).toLocaleString()}`,
          variant: 'destructive',
        });
      }
      
      await fetchLedger(dealId);
      return { verified: data.verified, variance: data.variance };
    } catch (err: any) {
      return { verified: false, variance: 0 };
    } finally {
      setIsLoading(false);
    }
  }, [callOrchestrator, fetchLedger, toast]);

  const syncCounterparties = useCallback(async (dealId: string): Promise<{ synced: number }> => {
    setIsLoading(true);
    
    try {
      const data = await callOrchestrator('syncCounterparties', dealId);
      
      toast({
        title: 'Recipients Synced',
        description: `${data.synced} counterparties created in Modern Treasury`,
      });
      
      return { synced: data.synced };
    } catch (err: any) {
      toast({ title: 'Sync Error', description: err.message, variant: 'destructive' });
      return { synced: 0 };
    } finally {
      setIsLoading(false);
    }
  }, [callOrchestrator, toast]);

  const executeWires = useCallback(async (dealId: string, force = false): Promise<{ executed: boolean; payments?: any[] }> => {
    setIsLoading(true);
    
    try {
      const data = await callOrchestrator('executeWires', dealId, { force });
      
      if (data.executed) {
        toast({
          title: 'Wires Executed',
          description: `${data.payment_count} payments totaling $${data.total_amount.toLocaleString()}`,
        });
      } else {
        toast({
          title: 'Execution Blocked',
          description: data.error || 'Pre-conditions not met',
          variant: 'destructive',
        });
      }
      
      return { executed: data.executed, payments: data.payments };
    } catch (err: any) {
      toast({ title: 'Execution Error', description: err.message, variant: 'destructive' });
      return { executed: false };
    } finally {
      setIsLoading(false);
    }
  }, [callOrchestrator, toast]);

  return {
    ledger,
    isLoading,
    error,
    fetchLedger,
    createLedger,
    verifyBalance,
    syncCounterparties,
    executeWires,
  };
}