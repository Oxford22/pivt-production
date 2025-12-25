import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { 
  DisbursementProvider, 
  PaymentRail, 
  PaymentResult, 
  PaymentStatus,
  RecipientPaymentInfo,
  selectOptimalProvider,
  getEstimatedArrival
} from '@/lib/disbursement';
import { toast } from 'sonner';

interface DisbursementState {
  isExecuting: boolean;
  currentRecipient: string | null;
  progress: number;
  results: PaymentResult[];
  error: string | null;
}

interface UseDisbursementOptions {
  dealId: string;
  onPaymentComplete?: (result: PaymentResult) => void;
  onBatchComplete?: (results: PaymentResult[]) => void;
}

export function useDisbursement({ dealId, onPaymentComplete, onBatchComplete }: UseDisbursementOptions) {
  const [state, setState] = useState<DisbursementState>({
    isExecuting: false,
    currentRecipient: null,
    progress: 0,
    results: [],
    error: null
  });

  const availableProviders: DisbursementProvider[] = ['mercury', 'stripe_treasury', 'wise'];

  const preparePayments = useCallback((recipients: RecipientPaymentInfo[]) => {
    return recipients.map(recipient => {
      const { provider, rail, reason } = selectOptimalProvider(recipient, availableProviders);
      return {
        recipientId: recipient.id,
        dealId,
        amount: recipient.amount,
        currency: recipient.currency || 'USD',
        provider,
        rail,
        recipientName: recipient.name,
        bankName: recipient.bankName,
        routingNumber: recipient.routingNumber,
        accountNumber: recipient.accountNumber,
        reason
      };
    });
  }, [dealId, availableProviders]);

  const executeDisbursement = useCallback(async (recipients: RecipientPaymentInfo[]) => {
    setState(prev => ({ 
      ...prev, 
      isExecuting: true, 
      progress: 0, 
      results: [], 
      error: null 
    }));

    const payments = preparePayments(recipients);
    const results: PaymentResult[] = [];

    try {
      // Call edge function for batch execution
      const { data, error } = await supabase.functions.invoke('execute-disbursement', {
        body: { dealId, payments }
      });

      if (error) throw error;

      if (data.results) {
        for (let i = 0; i < data.results.length; i++) {
          const result = data.results[i];
          const paymentResult: PaymentResult = {
            id: crypto.randomUUID(),
            recipientId: result.recipientId,
            paymentId: result.paymentId,
            provider: result.provider as DisbursementProvider,
            rail: result.rail as PaymentRail,
            amount: result.amount,
            currency: 'USD',
            status: (result.success ? 'initiated' : 'failed') as PaymentStatus,
            estimatedArrival: result.estimatedArrival,
            error: result.error,
            createdAt: new Date().toISOString()
          };

          results.push(paymentResult);
          
          setState(prev => ({
            ...prev,
            currentRecipient: result.recipientName,
            progress: Math.round(((i + 1) / data.results.length) * 100),
            results: [...prev.results, paymentResult]
          }));

          onPaymentComplete?.(paymentResult);
          
          // Small delay for UI feedback
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      setState(prev => ({
        ...prev,
        isExecuting: false,
        currentRecipient: null,
        progress: 100
      }));

      const successful = results.filter(r => r.status !== 'failed').length;
      if (successful === results.length) {
        toast.success(`Successfully initiated ${successful} payments`);
      } else {
        toast.warning(`${successful} of ${results.length} payments initiated`);
      }

      onBatchComplete?.(results);
      return results;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Disbursement failed';
      setState(prev => ({
        ...prev,
        isExecuting: false,
        error: errorMessage
      }));
      toast.error(errorMessage);
      throw error;
    }
  }, [dealId, preparePayments, onPaymentComplete, onBatchComplete]);

  const getPaymentStatus = useCallback(async (paymentId: string) => {
    // In production, this would poll the provider's API
    const { data } = await supabase
      .from('payments')
      .select('*')
      .eq('reference_number', paymentId)
      .single();
    
    return data;
  }, []);

  const cancelPayment = useCallback(async (paymentId: string) => {
    // In production, this would call the provider's cancellation API
    toast.info('Payment cancellation requested');
    return { success: true };
  }, []);

  return {
    ...state,
    executeDisbursement,
    preparePayments,
    getPaymentStatus,
    cancelPayment,
    availableProviders
  };
}
