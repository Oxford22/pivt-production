import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface PIISubmission {
  recipient_id: string;
  tax_id: string;
  email: string;
  passport_number?: string;
  bank_account_full?: string;
  date_of_birth?: string;
  address_full?: string;
}

interface PIIData {
  tax_id: string | null;
  passport_number: string | null;
  bank_account_full: string | null;
  date_of_birth: string | null;
  address_full: string | null;
}

interface RetrieveResult {
  success: boolean;
  recipient_id: string;
  data: PIIData;
  masked: boolean;
  access_level: 'full' | 'masked';
}

/**
 * Secure PII Hook
 * 
 * Handles encrypted PII submission and retrieval through secure edge functions.
 * All PII is encrypted at rest using pgcrypto with blind indexing for searchability.
 * Access is logged for compliance audit trails.
 */
export function useSecurePII() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRetrieving, setIsRetrieving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  /**
   * Submit PII securely
   * Data is encrypted server-side and stored with blind indexes
   */
  const submitPII = useCallback(async (data: PIISubmission): Promise<boolean> => {
    setIsSubmitting(true);
    setError(null);

    try {
      const { data: result, error: invokeError } = await supabase.functions.invoke('submit-kyc-pii', {
        body: data
      });

      if (invokeError) {
        throw new Error(invokeError.message);
      }

      if (!result.success) {
        if (result.code === 'DUPLICATE_TAX_ID') {
          toast({
            title: 'Duplicate Tax ID',
            description: 'This tax ID is already registered with another account.',
            variant: 'destructive'
          });
          setError('Duplicate tax ID detected');
          return false;
        }
        throw new Error(result.error || 'Failed to submit PII');
      }

      toast({
        title: 'PII Securely Stored',
        description: 'Your sensitive information has been encrypted and stored securely.',
      });

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to submit PII';
      setError(message);
      toast({
        title: 'Submission Failed',
        description: message,
        variant: 'destructive'
      });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [toast]);

  /**
   * Retrieve PII with access logging
   * Returns masked data by default, unmasked only for compliance roles
   */
  const retrievePII = useCallback(async (
    recipientId: string,
    accessReason: string,
    options?: { fields?: string[]; masked?: boolean }
  ): Promise<RetrieveResult | null> => {
    setIsRetrieving(true);
    setError(null);

    try {
      const { data: result, error: invokeError } = await supabase.functions.invoke('retrieve-kyc-pii', {
        body: {
          recipient_id: recipientId,
          access_reason: accessReason,
          fields: options?.fields,
          masked: options?.masked ?? true
        }
      });

      if (invokeError) {
        throw new Error(invokeError.message);
      }

      if (!result.success) {
        throw new Error(result.error || 'Failed to retrieve PII');
      }

      return result as RetrieveResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to retrieve PII';
      setError(message);
      console.error('[useSecurePII] Retrieve error:', message);
      return null;
    } finally {
      setIsRetrieving(false);
    }
  }, []);

  /**
   * Check if a tax ID already exists (for duplicate detection)
   */
  const checkDuplicateTaxId = useCallback(async (taxId: string, excludeRecipientId?: string): Promise<boolean> => {
    // This would use the blind index for lookup
    // Implemented server-side in submit-kyc-pii
    return false; // Client can't check directly due to write-only RLS
  }, []);

  return {
    submitPII,
    retrievePII,
    checkDuplicateTaxId,
    isSubmitting,
    isRetrieving,
    error
  };
}
