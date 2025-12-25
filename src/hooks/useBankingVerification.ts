import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ValidationResult {
  valid: boolean;
  error?: string;
  country?: string;
}

interface WireChange {
  field: string;
  old: string;
  new: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
}

interface WireChangeResult {
  hasChanges: boolean;
  changes: WireChange[];
}

interface WireInstruction {
  bank_name: string;
  routing_number: string;
  account_number: string;
  swift_code?: string;
  account_holder_name: string;
}

interface PlaidLinkResult {
  success: boolean;
  link_token: string;
  remediation_id: string;
  expires_at: string;
}

export function useBankingVerification() {
  const [isValidating, setIsValidating] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const validateABA = useCallback(async (routingNumber: string): Promise<ValidationResult> => {
    setIsValidating(true);
    try {
      const { data, error } = await supabase.functions.invoke('banking-verification', {
        body: { action: 'validate_aba', routing_number: routingNumber }
      });

      if (error) throw error;
      return data;
    } catch (err: any) {
      toast.error('Failed to validate routing number');
      return { valid: false, error: err.message };
    } finally {
      setIsValidating(false);
    }
  }, []);

  const validateSWIFT = useCallback(async (swiftCode: string): Promise<ValidationResult> => {
    setIsValidating(true);
    try {
      const { data, error } = await supabase.functions.invoke('banking-verification', {
        body: { action: 'validate_swift', swift_code: swiftCode }
      });

      if (error) throw error;
      return data;
    } catch (err: any) {
      toast.error('Failed to validate SWIFT code');
      return { valid: false, error: err.message };
    } finally {
      setIsValidating(false);
    }
  }, []);

  const validateIBAN = useCallback(async (iban: string): Promise<ValidationResult> => {
    setIsValidating(true);
    try {
      const { data, error } = await supabase.functions.invoke('banking-verification', {
        body: { action: 'validate_iban', iban }
      });

      if (error) throw error;
      return data;
    } catch (err: any) {
      toast.error('Failed to validate IBAN');
      return { valid: false, error: err.message };
    } finally {
      setIsValidating(false);
    }
  }, []);

  const detectWireChanges = useCallback(async (
    goldenRecord: WireInstruction,
    currentSubmission: WireInstruction
  ): Promise<WireChangeResult> => {
    try {
      const { data, error } = await supabase.functions.invoke('banking-verification', {
        body: { 
          action: 'detect_changes', 
          golden_record: goldenRecord,
          current_submission: currentSubmission
        }
      });

      if (error) throw error;
      
      if (data.hasChanges && data.changes.some((c: WireChange) => c.severity === 'critical')) {
        toast.warning('Critical wire instruction changes detected!', {
          description: 'Review changes carefully before proceeding'
        });
      }
      
      return data;
    } catch (err: any) {
      toast.error('Failed to detect wire changes');
      return { hasChanges: false, changes: [] };
    }
  }, []);

  const verifyBankAccount = useCallback(async (
    partyId: string,
    bankDetails: WireInstruction,
    verificationMethod: 'manual' | 'plaid' | 'micro_deposit' = 'manual'
  ) => {
    setIsVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke('banking-verification', {
        body: { 
          action: 'verify_bank_account',
          party_id: partyId,
          bank_details: bankDetails,
          verification_method: verificationMethod
        }
      });

      if (error) throw error;
      
      if (data.verified) {
        toast.success('Bank account verified successfully');
      } else {
        toast.error(data.error || 'Bank account verification failed');
      }
      
      return data;
    } catch (err: any) {
      toast.error('Failed to verify bank account');
      return { verified: false, error: err.message };
    } finally {
      setIsVerifying(false);
    }
  }, []);

  const initiatePlaidVerification = useCallback(async (
    partyId: string,
    recipientEmail: string
  ): Promise<PlaidLinkResult | null> => {
    setIsVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke('banking-verification', {
        body: { 
          action: 'initiate_plaid_verification',
          party_id: partyId,
          recipient_email: recipientEmail
        }
      });

      if (error) throw error;
      
      toast.success('Plaid verification link created', {
        description: 'Recipient will receive verification instructions'
      });
      
      return data;
    } catch (err: any) {
      toast.error('Failed to initiate Plaid verification');
      return null;
    } finally {
      setIsVerifying(false);
    }
  }, []);

  const completePlaidVerification = useCallback(async (
    remediationId: string,
    publicToken: string,
    accountId: string,
    accountData?: Record<string, any>
  ) => {
    setIsVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke('banking-verification', {
        body: { 
          action: 'complete_plaid_verification',
          remediation_id: remediationId,
          public_token: publicToken,
          account_id: accountId,
          account_data: accountData
        }
      });

      if (error) throw error;
      
      toast.success('Bank account verified via Plaid');
      return data;
    } catch (err: any) {
      toast.error('Failed to complete Plaid verification');
      return { success: false, error: err.message };
    } finally {
      setIsVerifying(false);
    }
  }, []);

  return {
    validateABA,
    validateSWIFT,
    validateIBAN,
    detectWireChanges,
    verifyBankAccount,
    initiatePlaidVerification,
    completePlaidVerification,
    isValidating,
    isVerifying
  };
}