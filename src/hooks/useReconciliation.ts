import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  processBAI2File,
  confirmMatch,
  rejectMatch,
  manualMatch,
  getReconciliationSummary,
  type ReconciliationResult,
  type ReconciliationMatch,
  type ReconciliationException,
} from '@/lib/reconciliation/reconciliation-engine';
import {
  parseBAI2,
  validateBAI2,
  getFileSummary,
  getAllTransactions,
  type BAI2File,
} from '@/lib/reconciliation/bai2-parser';

interface ReconciliationSummary {
  totalPayments: number;
  reconciled: number;
  pending: number;
  totalAmount: number;
  reconciledAmount: number;
}

export function useReconciliation(dealId?: string) {
  const { toast } = useToast();
  
  const [parsedFile, setParsedFile] = useState<BAI2File | null>(null);
  const [reconciliationResult, setReconciliationResult] = useState<ReconciliationResult | null>(null);
  const [matches, setMatches] = useState<ReconciliationMatch[]>([]);
  const [exceptions, setExceptions] = useState<ReconciliationException[]>([]);
  const [summary, setSummary] = useState<ReconciliationSummary | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const validateFile = useCallback((fileContent: string) => {
    const validation = validateBAI2(fileContent);
    
    if (!validation.valid) {
      toast({
        title: 'Invalid BAI2 File',
        description: validation.errors.join(', '),
        variant: 'destructive',
      });
    }
    
    return validation;
  }, [toast]);

  const parseFile = useCallback((fileContent: string) => {
    try {
      const parsed = parseBAI2(fileContent);
      setParsedFile(parsed);
      
      const fileSummary = getFileSummary(parsed);
      toast({
        title: 'File Parsed',
        description: `Found ${fileSummary.transactionCount} transactions`,
      });
      
      return { parsed, summary: fileSummary };
    } catch (error) {
      console.error('Failed to parse BAI2 file:', error);
      toast({
        title: 'Parse Error',
        description: 'Failed to parse BAI2 file',
        variant: 'destructive',
      });
      throw error;
    }
  }, [toast]);

  const getTransactions = useCallback(() => {
    if (!parsedFile) {
      return [];
    }
    return getAllTransactions(parsedFile);
  }, [parsedFile]);

  const processFile = useCallback(async (fileContent: string, targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) {
      toast({
        title: 'Error',
        description: 'No deal ID provided for reconciliation',
        variant: 'destructive',
      });
      return null;
    }
    
    setIsProcessing(true);
    try {
      // First validate
      const validation = validateBAI2(fileContent);
      if (!validation.valid) {
        toast({
          title: 'Invalid BAI2 File',
          description: validation.errors.join(', '),
          variant: 'destructive',
        });
        return null;
      }
      
      // Parse and store
      const parsed = parseBAI2(fileContent);
      setParsedFile(parsed);
      
      // Process reconciliation
      const result = await processBAI2File(fileContent, id);
      setReconciliationResult(result);
      setMatches(result.matches);
      setExceptions(result.exceptions);
      
      toast({
        title: 'Reconciliation Complete',
        description: `Matched ${result.matchedCount} of ${result.totalTransactions} transactions`,
      });
      
      return result;
    } catch (error) {
      console.error('Failed to process BAI2 file:', error);
      toast({
        title: 'Processing Error',
        description: 'Failed to process BAI2 file',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [dealId, toast]);

  const confirmMatchAction = useCallback(async (
    transactionId: string,
    paymentId: string,
    confidence: number
  ) => {
    setIsLoading(true);
    try {
      await confirmMatch(transactionId, paymentId, confidence);
      
      // Update local state
      setMatches(prev => prev.map(m => 
        m.transactionId === transactionId 
          ? { ...m } 
          : m
      ));
      setExceptions(prev => prev.filter(e => e.transactionId !== transactionId));
      
      toast({
        title: 'Match Confirmed',
        description: 'Transaction matched and payment updated',
      });
    } catch (error) {
      console.error('Failed to confirm match:', error);
      toast({
        title: 'Error',
        description: 'Failed to confirm match',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const rejectMatchAction = useCallback(async (transactionId: string) => {
    setIsLoading(true);
    try {
      await rejectMatch(transactionId);
      
      // Move from matches to exceptions
      const rejectedMatch = matches.find(m => m.transactionId === transactionId);
      if (rejectedMatch) {
        setMatches(prev => prev.filter(m => m.transactionId !== transactionId));
        setExceptions(prev => [...prev, {
          transactionId,
          bankAmount: rejectedMatch.bankAmount,
          reason: 'Match rejected by user',
          suggestedAction: 'Manual review required',
        }]);
      }
      
      toast({
        title: 'Match Rejected',
        description: 'Transaction marked for manual review',
      });
    } catch (error) {
      console.error('Failed to reject match:', error);
      toast({
        title: 'Error',
        description: 'Failed to reject match',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [matches, toast]);

  const manualMatchAction = useCallback(async (
    transactionId: string,
    paymentId: string,
    notes?: string
  ) => {
    setIsLoading(true);
    try {
      await manualMatch(transactionId, paymentId, notes);
      
      // Find matching exception to get amount
      const exception = exceptions.find(e => e.transactionId === transactionId);
      
      // Update local state
      setExceptions(prev => prev.filter(e => e.transactionId !== transactionId));
      if (exception) {
        setMatches(prev => [...prev, {
          transactionId,
          paymentId,
          matchType: 'manual' as const,
          confidence: 1,
          bankAmount: exception.bankAmount,
          paymentAmount: exception.bankAmount, // Assume same for manual match
          variance: 0,
        }]);
      }
      
      toast({
        title: 'Manual Match Created',
        description: 'Transaction manually matched to payment',
      });
    } catch (error) {
      console.error('Failed to create manual match:', error);
      toast({
        title: 'Error',
        description: 'Failed to create manual match',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [exceptions, toast]);

  const fetchSummary = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) {
      console.warn('No dealId provided for fetching summary');
      return null;
    }
    
    setIsLoading(true);
    try {
      const data = await getReconciliationSummary(id);
      setSummary(data);
      return data;
    } catch (error) {
      console.error('Failed to fetch reconciliation summary:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch reconciliation summary',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [dealId, toast]);

  const reset = useCallback(() => {
    setParsedFile(null);
    setReconciliationResult(null);
    setMatches([]);
    setExceptions([]);
  }, []);

  return {
    // State
    parsedFile,
    reconciliationResult,
    matches,
    exceptions,
    summary,
    isProcessing,
    isLoading,
    
    // Functions
    validateFile,
    parseFile,
    getTransactions,
    processFile,
    confirmMatch: confirmMatchAction,
    rejectMatch: rejectMatchAction,
    manualMatch: manualMatchAction,
    fetchSummary,
    reset,
  };
}
