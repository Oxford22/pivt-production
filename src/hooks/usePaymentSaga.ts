import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

type PaymentWorkflowState =
  | 'pending'
  | 'ofac_screening'
  | 'ofac_cleared'
  | 'tax_withholding'
  | 'tax_calculated'
  | 'wire_initiated'
  | 'wire_pending'
  | 'wire_confirmed'
  | 'ledger_updated'
  | 'completed'
  | 'failed'
  | 'compensation_needed'
  | 'compensated';

interface PaymentWorkflow {
  id: string;
  dealId: string;
  recipientId: string;
  paymentId?: string;
  state: PaymentWorkflowState;
  stateHistory: Array<{ state: string; timestamp: string; error?: string }>;
  grossAmount: number;
  netAmount?: number;
  withholdingAmount?: number;
  wireReference?: string;
  lastError?: string;
  retryCount: number;
  compensationNeeded: boolean;
  startedAt: string;
  completedAt?: string;
}

interface WorkflowStep {
  id: string;
  stepName: string;
  stepOrder: number;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  errorMessage?: string;
}

interface UsePaymentSagaReturn {
  // State
  isLoading: boolean;
  currentWorkflow: PaymentWorkflow | null;
  workflowSteps: WorkflowStep[];
  
  // Actions
  startPaymentWorkflow: (params: {
    dealId: string;
    recipientId: string;
    paymentId?: string;
    grossAmount: number;
    idempotencyKey?: string;
  }) => Promise<string | null>;
  
  resumeWorkflow: (workflowId: string) => Promise<boolean>;
  getWorkflowStatus: (workflowId: string) => Promise<void>;
  listWorkflows: (dealId: string) => Promise<PaymentWorkflow[]>;
}

export function usePaymentSaga(): UsePaymentSagaReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [currentWorkflow, setCurrentWorkflow] = useState<PaymentWorkflow | null>(null);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);

  /**
   * Start a new payment workflow
   */
  const startPaymentWorkflow = useCallback(async (params: {
    dealId: string;
    recipientId: string;
    paymentId?: string;
    grossAmount: number;
    idempotencyKey?: string;
  }): Promise<string | null> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('payment-saga', {
        body: {
          action: 'start',
          ...params,
        },
      });

      if (error) throw error;

      if (data.workflowId) {
        toast({
          title: 'Payment Workflow Started',
          description: `Processing $${params.grossAmount.toLocaleString()} payment`,
        });

        // Fetch full status
        await getWorkflowStatus(data.workflowId);
        return data.workflowId;
      }

      return null;
    } catch (err) {
      console.error('Start workflow error:', err);
      toast({
        title: 'Failed to Start Payment',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Resume a paused/failed workflow
   */
  const resumeWorkflow = useCallback(async (workflowId: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('payment-saga', {
        body: {
          action: 'resume',
          workflowId,
        },
      });

      if (error) throw error;

      if (data.success) {
        toast({
          title: 'Workflow Resumed',
          description: `Payment processing continued`,
        });
        await getWorkflowStatus(workflowId);
        return true;
      }

      return false;
    } catch (err) {
      console.error('Resume workflow error:', err);
      toast({
        title: 'Failed to Resume',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Get workflow status with steps
   */
  const getWorkflowStatus = useCallback(async (workflowId: string): Promise<void> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('payment-saga', {
        body: {
          action: 'status',
          workflowId,
        },
      });

      if (error) throw error;

      // Transform to camelCase
      const workflow: PaymentWorkflow = {
        id: data.id,
        dealId: data.deal_id,
        recipientId: data.recipient_id,
        paymentId: data.payment_id,
        state: data.state,
        stateHistory: data.state_history || [],
        grossAmount: Number(data.gross_amount),
        netAmount: data.net_amount ? Number(data.net_amount) : undefined,
        withholdingAmount: data.withholding_amount ? Number(data.withholding_amount) : undefined,
        wireReference: data.wire_reference,
        lastError: data.last_error,
        retryCount: data.retry_count,
        compensationNeeded: data.compensation_needed,
        startedAt: data.started_at,
        completedAt: data.completed_at,
      };

      const steps: WorkflowStep[] = (data.steps || []).map((s: Record<string, unknown>) => ({
        id: s.id as string,
        stepName: s.step_name as string,
        stepOrder: s.step_order as number,
        status: s.status as WorkflowStep['status'],
        startedAt: s.started_at as string,
        completedAt: s.completed_at as string | undefined,
        durationMs: s.duration_ms as number | undefined,
        errorMessage: s.error_message as string | undefined,
      }));

      setCurrentWorkflow(workflow);
      setWorkflowSteps(steps.sort((a, b) => a.stepOrder - b.stepOrder));
    } catch (err) {
      console.error('Get status error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * List all workflows for a deal
   */
  const listWorkflows = useCallback(async (dealId: string): Promise<PaymentWorkflow[]> => {
    try {
      const { data, error } = await supabase
        .from('payment_workflows')
        .select('*')
        .eq('deal_id', dealId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (data || []).map(d => ({
        id: d.id,
        dealId: d.deal_id,
        recipientId: d.recipient_id,
        paymentId: d.payment_id,
        state: d.state as PaymentWorkflowState,
        stateHistory: (d.state_history as Array<{ state: string; timestamp: string }>) || [],
        grossAmount: Number(d.gross_amount),
        netAmount: d.net_amount ? Number(d.net_amount) : undefined,
        withholdingAmount: d.withholding_amount ? Number(d.withholding_amount) : undefined,
        wireReference: d.wire_reference,
        lastError: d.last_error,
        retryCount: d.retry_count,
        compensationNeeded: d.compensation_needed,
        startedAt: d.started_at,
        completedAt: d.completed_at,
      }));
    } catch (err) {
      console.error('List workflows error:', err);
      return [];
    }
  }, []);

  return {
    isLoading,
    currentWorkflow,
    workflowSteps,
    startPaymentWorkflow,
    resumeWorkflow,
    getWorkflowStatus,
    listWorkflows,
  };
}
