import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ExecutionBlocker {
  id: string;
  name: string;
  category: string;
  reason: string;
  priority: number;
  canOverride: boolean;
}

export interface WireExecutionGateResult {
  canExecute: boolean;
  blockers: ExecutionBlocker[];
  isLoading: boolean;
  criticalBlockers: number;
  warningBlockers: number;
  refreshGate: () => Promise<void>;
  overrideBlocker: (blockerId: string, reason: string) => Promise<boolean>;
}

/**
 * Hook that implements the "Governor" logic for wire execution.
 * Checks all critical conditions before enabling the "Execute Wires" button.
 */
export function useWireExecutionGate(dealId?: string): WireExecutionGateResult {
  const [canExecute, setCanExecute] = useState(false);
  const [blockers, setBlockers] = useState<ExecutionBlocker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const checkGate = useCallback(async () => {
    if (!dealId) {
      setCanExecute(false);
      setBlockers([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const newBlockers: ExecutionBlocker[] = [];

    try {
      // 1. Check unsatisfied closing conditions (priority 1 = critical)
      const { data: conditions } = await supabase
        .from('closing_conditions')
        .select('*')
        .eq('deal_id', dealId)
        .neq('status', 'satisfied')
        .neq('status', 'waived');

      for (const condition of conditions || []) {
        newBlockers.push({
          id: `condition-${condition.id}`,
          name: condition.condition_name,
          category: condition.category,
          reason: `Closing condition "${condition.condition_name}" is not satisfied`,
          priority: condition.priority || 3,
          canOverride: condition.priority !== 1, // Can't override priority 1 (critical)
        });
      }

      // 2. Check for blocked/quarantined recipients
      const { data: quarantined } = await supabase
        .from('quarantined_payments')
        .select('*, recipients(name)')
        .eq('deal_id', dealId)
        .eq('status', 'quarantined');

      for (const qp of quarantined || []) {
        newBlockers.push({
          id: `quarantine-${qp.id}`,
          name: `Quarantined: ${(qp.recipients as any)?.name || 'Unknown'}`,
          category: 'compliance',
          reason: qp.reason,
          priority: 1,
          canOverride: false, // Compliance blocks can't be overridden
        });
      }

      // 3. Check recipients with missing KYC
      const { data: incompleteRecipients } = await supabase
        .from('recipients')
        .select('id, kyc_status')
        .eq('deal_id', dealId)
        .or('kyc_status.is.null,kyc_status.eq.pending,kyc_status.eq.incomplete');

      for (const recipient of (incompleteRecipients || []) as { id: string; kyc_status: string | null }[]) {
        newBlockers.push({
          id: `kyc-${recipient.id}`,
          name: `KYC Incomplete`,
          category: 'compliance',
          reason: `A recipient has incomplete KYC verification`,
          priority: 2,
          canOverride: true,
        });
      }

      // 4. Check Modern Treasury ledger balance
      const { data: ledger } = await supabase
        .from('mt_ledgers')
        .select('*')
        .eq('deal_id', dealId)
        .single();

      if (!ledger) {
        newBlockers.push({
          id: 'ledger-missing',
          name: 'Ledger Not Created',
          category: 'financial',
          reason: 'Modern Treasury ledger has not been created for this deal',
          priority: 1,
          canOverride: false,
        });
      } else {
        // Check if ledger is balanced
        const { data: accounts } = await supabase
          .from('mt_ledger_accounts')
          .select('*')
          .eq('ledger_id', ledger.id);

        if (accounts) {
          const sources = accounts
            .filter(a => a.account_type === 'source')
            .reduce((sum, a) => sum + parseFloat((a.metadata as any)?.amount || 0), 0);
          const uses = accounts
            .filter(a => a.account_type === 'use')
            .reduce((sum, a) => sum + parseFloat((a.metadata as any)?.amount || 0), 0);

          if (Math.abs(sources - uses) > 0.01) {
            newBlockers.push({
              id: 'ledger-unbalanced',
              name: 'Ledger Unbalanced',
              category: 'financial',
              reason: `Sources ($${sources.toLocaleString()}) do not equal Uses ($${uses.toLocaleString()})`,
              priority: 1,
              canOverride: false,
            });
          }
        }
      }

      // 5. Check for pending OFAC screenings
      const { data: pendingScreens } = await supabase
        .from('ofac_screening_results')
        .select('*')
        .eq('deal_id', dealId)
        .eq('review_status', 'pending');

      if (pendingScreens && pendingScreens.length > 0) {
        newBlockers.push({
          id: 'ofac-pending',
          name: 'OFAC Reviews Pending',
          category: 'compliance',
          reason: `${pendingScreens.length} OFAC screening result(s) require review`,
          priority: 1,
          canOverride: false,
        });
      }

      // Sort blockers by priority
      newBlockers.sort((a, b) => a.priority - b.priority);

      setBlockers(newBlockers);
      setCanExecute(newBlockers.filter(b => !b.canOverride || b.priority === 1).length === 0);

    } catch (error) {
      console.error('Error checking wire execution gate:', error);
      toast({
        title: "Error checking execution conditions",
        description: "Could not verify all pre-conditions",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [dealId, toast]);

  const overrideBlocker = useCallback(async (blockerId: string, reason: string): Promise<boolean> => {
    const blocker = blockers.find(b => b.id === blockerId);
    if (!blocker || !blocker.canOverride) {
      toast({
        title: "Cannot override",
        description: "This blocker cannot be manually overridden",
        variant: "destructive",
      });
      return false;
    }

    try {
      // Log the override
      await supabase.from('audit_log').insert({
        deal_id: dealId,
        user_id: dealId!, // Will be replaced by actual user
        action_type: 'execution_blocker_override',
        action_description: `Overrode blocker: ${blocker.name}`,
        entity_type: 'wire_execution',
        metadata: { blockerId, reason, blockerName: blocker.name },
      });

      // Remove blocker from local state
      setBlockers(prev => prev.filter(b => b.id !== blockerId));

      toast({
        title: "Blocker overridden",
        description: "Override logged in audit trail",
      });

      return true;
    } catch (error) {
      console.error('Error overriding blocker:', error);
      return false;
    }
  }, [blockers, dealId, toast]);

  useEffect(() => {
    checkGate();
  }, [checkGate]);

  const criticalBlockers = blockers.filter(b => b.priority === 1).length;
  const warningBlockers = blockers.filter(b => b.priority > 1).length;

  return {
    canExecute,
    blockers,
    isLoading,
    criticalBlockers,
    warningBlockers,
    refreshGate: checkGate,
    overrideBlocker,
  };
}
