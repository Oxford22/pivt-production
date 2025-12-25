import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  createWireRequest,
  submitApproval,
  getWireStatus,
  listWireRequests,
  getApprovals,
  cancelWireRequest,
  validateBeneficiary,
  getFXQuote,
  isJPMorganConfigured,
  type WireRequest,
  type WireResponse,
  type Approval,
  type WireStatus,
  type FXQuote,
} from '@/lib/integrations/jpmorgan';

export function useJPMorganPayments(dealId?: string) {
  const { toast } = useToast();
  
  const [wireRequests, setWireRequests] = useState<WireResponse[]>([]);
  const [selectedWire, setSelectedWire] = useState<WireResponse | null>(null);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [wireStatus, setWireStatus] = useState<WireResponse | null>(null);
  const [fxQuote, setFxQuote] = useState<FXQuote | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const checkConfiguration = useCallback(async () => {
    try {
      const configured = await isJPMorganConfigured();
      setIsConfigured(configured);
      return configured;
    } catch (error) {
      console.error('Failed to check JPMorgan configuration:', error);
      setIsConfigured(false);
      return false;
    }
  }, []);

  const fetchWireRequests = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) {
      console.warn('No dealId provided for fetching wire requests');
      return [];
    }
    
    setIsLoading(true);
    try {
      const data = await listWireRequests(id);
      setWireRequests(data);
      return data;
    } catch (error) {
      console.error('Failed to fetch wire requests:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch wire requests',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [dealId, toast]);

  const createWire = useCallback(async (params: WireRequest) => {
    setIsSubmitting(true);
    try {
      const wire = await createWireRequest(params);
      setWireRequests(prev => [...prev, wire]);
      
      toast({
        title: 'Wire Created',
        description: `Wire request for ${params.beneficiaryName} submitted`,
      });
      
      return wire;
    } catch (error) {
      console.error('Failed to create wire:', error);
      toast({
        title: 'Error',
        description: 'Failed to create wire request',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [toast]);

  const submitWireApproval = useCallback(async (
    wireId: string,
    approvalType: 'maker' | 'checker',
    approved: boolean,
    notes?: string
  ) => {
    setIsSubmitting(true);
    try {
      const approval = await submitApproval(wireId, approvalType, approved, notes);
      setApprovals(prev => [...prev, approval]);
      
      toast({
        title: approved ? 'Approved' : 'Rejected',
        description: `Wire ${approved ? 'approved' : 'rejected'} by ${approvalType}`,
      });
      
      return approval;
    } catch (error) {
      console.error('Failed to submit approval:', error);
      toast({
        title: 'Error',
        description: 'Failed to submit approval',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [toast]);

  const fetchWireStatus = useCallback(async (wireId: string) => {
    setIsLoading(true);
    try {
      const status = await getWireStatus(wireId);
      setWireStatus(status);
      return status;
    } catch (error) {
      console.error('Failed to fetch wire status:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch wire status',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const fetchApprovals = useCallback(async (wireId: string) => {
    setIsLoading(true);
    try {
      const data = await getApprovals(wireId);
      setApprovals(data);
      return data;
    } catch (error) {
      console.error('Failed to fetch approvals:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch approvals',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const cancelWire = useCallback(async (wireId: string) => {
    setIsSubmitting(true);
    try {
      await cancelWireRequest(wireId);
      setWireRequests(prev => 
        prev.map(w => w.id === wireId ? { ...w, status: 'cancelled' as WireStatus } : w)
      );
      
      toast({
        title: 'Wire Cancelled',
        description: 'Wire request has been cancelled',
      });
    } catch (error) {
      console.error('Failed to cancel wire:', error);
      toast({
        title: 'Error',
        description: 'Failed to cancel wire request',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [toast]);

  const validateBeneficiaryDetails = useCallback(async (
    accountNumber: string,
    routingNumber: string,
    wireType: 'domestic' | 'international'
  ) => {
    try {
      const result = await validateBeneficiary(accountNumber, routingNumber, wireType);
      return result;
    } catch (error) {
      console.error('Failed to validate beneficiary:', error);
      toast({
        title: 'Validation Error',
        description: 'Failed to validate beneficiary details',
        variant: 'destructive',
      });
      throw error;
    }
  }, [toast]);

  const fetchFXQuote = useCallback(async (
    fromCurrency: string,
    toCurrency: string,
    amount: number
  ) => {
    setIsLoading(true);
    try {
      const quote = await getFXQuote(fromCurrency, toCurrency, amount);
      setFxQuote(quote);
      return quote;
    } catch (error) {
      console.error('Failed to fetch FX quote:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch FX quote',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const selectWire = useCallback((wire: WireResponse | null) => {
    setSelectedWire(wire);
  }, []);

  return {
    // State
    wireRequests,
    selectedWire,
    approvals,
    wireStatus,
    fxQuote,
    isConfigured,
    isLoading,
    isSubmitting,
    
    // Functions
    checkConfiguration,
    fetchWireRequests,
    createWire,
    submitWireApproval,
    fetchWireStatus,
    fetchApprovals,
    cancelWire,
    validateBeneficiaryDetails,
    fetchFXQuote,
    selectWire,
  };
}
