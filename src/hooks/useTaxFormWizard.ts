import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface W9Data {
  tin: string;
  name: string;
  entity_type: 'individual' | 'corporation' | 'llc' | 'trust' | 'partnership';
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
  exempt_payee_code?: string;
  exemption_from_fatca?: string;
}

interface W8BENData {
  name: string;
  country_of_citizenship: string;
  permanent_address: {
    street: string;
    city: string;
    country: string;
    postal_code: string;
  };
  mailing_address?: {
    street: string;
    city: string;
    country: string;
    postal_code: string;
  };
  tin_type: 'SSN' | 'ITIN' | 'FTIN';
  tin: string;
  foreign_tin?: string;
  date_of_birth: string;
  treaty_claim?: {
    country: string;
    article: string;
    rate: number;
    type_of_income: string;
  };
}

interface ValidationResult {
  valid: boolean;
  errors: string[];
}

interface SignatureResult {
  success: boolean;
  signature_id?: string;
  form_hash?: string;
  signed_at?: string;
  error?: string;
}

export const useTaxFormWizard = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateW9 = useCallback(async (data: W9Data): Promise<ValidationResult> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data: result, error: fnError } = await supabase.functions.invoke('tax-form-wizard', {
        body: {
          action: 'validate_w9',
          data
        }
      });

      if (fnError) throw fnError;
      return result as ValidationResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Validation failed';
      setError(message);
      return { valid: false, errors: [message] };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const determineW8Status = useCallback(async (answers: Record<string, unknown>) => {
    setIsLoading(true);
    setError(null);

    try {
      const { data: result, error: fnError } = await supabase.functions.invoke('tax-form-wizard', {
        body: {
          action: 'determine_status',
          data: { answers }
        }
      });

      if (fnError) throw fnError;
      return result.result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Status determination failed';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signTaxForm = useCallback(async (
    recipientId: string,
    formType: 'W-9' | 'W-8BEN' | 'W-8BEN-E',
    formData: W9Data | W8BENData | Record<string, unknown>
  ): Promise<SignatureResult> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data: result, error: fnError } = await supabase.functions.invoke('tax-form-wizard', {
        body: {
          action: 'sign_form',
          data: {
            recipient_id: recipientId,
            form_type: formType,
            form_data: formData,
            consent_checked: true
          }
        }
      });

      if (fnError) throw fnError;

      toast.success(`${formType} signed successfully`);
      return {
        success: true,
        signature_id: result.signature_id,
        form_hash: result.form_hash,
        signed_at: result.signed_at
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Signing failed';
      setError(message);
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const storeUBO = useCallback(async (
    entityRecipientId: string,
    uboData: {
      name: string;
      email: string;
      ownership_percentage: number;
    }
  ) => {
    setIsLoading(true);
    setError(null);

    try {
      const { data: result, error: fnError } = await supabase.functions.invoke('tax-form-wizard', {
        body: {
          action: 'store_ubo',
          data: {
            entity_recipient_id: entityRecipientId,
            ubo_data: uboData
          }
        }
      });

      if (fnError) throw fnError;

      toast.success('UBO verification invite sent');
      return {
        success: true,
        ubo_id: result.ubo_id,
        verification_link: result.verification_link
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to store UBO';
      setError(message);
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    validateW9,
    determineW8Status,
    signTaxForm,
    storeUBO
  };
};
