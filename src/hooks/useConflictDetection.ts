import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface Conflict {
  id: string;
  deal_id: string;
  conflict_type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  entity_a_type: string;
  entity_a_id: string;
  entity_b_type: string;
  entity_b_id: string;
  description: string;
  evidence: Record<string, unknown>;
  status: string;
  created_at: string;
}

interface ConflictSummary {
  total: number;
  by_type: {
    shared_bank_account: number;
    email_domain_match: number;
    cross_deal_recipient: number;
    related_party: number;
  };
  by_severity: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  conflicts: Conflict[];
}

export function useConflictDetection(dealId?: string) {
  const [isScanning, setIsScanning] = useState(false);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [summary, setSummary] = useState<ConflictSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runScan = useCallback(async () => {
    if (!dealId) {
      setError('No deal ID provided');
      return null;
    }

    setIsScanning(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('conflict-detection', {
        body: { action: 'detect', dealId },
      });

      if (fnError) throw fnError;

      setSummary(data as ConflictSummary);
      setConflicts(data.conflicts || []);
      return data as ConflictSummary;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to run conflict scan';
      setError(message);
      return null;
    } finally {
      setIsScanning(false);
    }
  }, [dealId]);

  const fetchConflicts = useCallback(async (status?: string) => {
    if (!dealId) return;

    try {
      let query = supabase
        .from('detected_conflicts')
        .select('*')
        .eq('deal_id', dealId)
        .order('created_at', { ascending: false });

      if (status) {
        query = query.eq('status', status);
      }

      const { data, error: queryError } = await query;

      if (queryError) throw queryError;

      setConflicts((data || []) as Conflict[]);
      return data as Conflict[];
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch conflicts';
      setError(message);
      return null;
    }
  }, [dealId]);

  const updateConflictStatus = useCallback(async (conflictId: string, status: 'resolved' | 'dismissed') => {
    try {
      const { error: updateError } = await supabase
        .from('detected_conflicts')
        .update({ 
          status, 
          resolved_at: new Date().toISOString(),
        })
        .eq('id', conflictId);

      if (updateError) throw updateError;

      setConflicts(prev => prev.filter(c => c.id !== conflictId));
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update conflict';
      setError(message);
      return false;
    }
  }, []);

  const hasBlockingConflicts = conflicts.some(c => 
    c.status === 'open' && (c.severity === 'critical' || c.severity === 'high')
  );

  const criticalCount = conflicts.filter(c => c.status === 'open' && c.severity === 'critical').length;
  const highCount = conflicts.filter(c => c.status === 'open' && c.severity === 'high').length;

  return {
    isScanning,
    conflicts,
    summary,
    error,
    runScan,
    fetchConflicts,
    updateConflictStatus,
    hasBlockingConflicts,
    criticalCount,
    highCount,
  };
}

export default useConflictDetection;
