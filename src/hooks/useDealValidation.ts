import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
  entity_type?: string;
  entity_id?: string;
}

interface ValidationResult {
  is_valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
  summary: {
    cap_table_valid: boolean;
    payments_valid: boolean;
    documents_valid: boolean;
    total_ownership: number;
    total_payments: number;
    total_proceeds: number;
  };
}

export function useDealValidation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ValidationResult | null>(null);

  const validateDeal = async (
    dealId: string,
    validationType?: 'cap_table' | 'payments' | 'documents' | 'all'
  ): Promise<ValidationResult | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('validate-deal-data', {
        body: {
          deal_id: dealId,
          validation_type: validationType || 'all',
        },
      });

      if (fnError) throw fnError;

      setResult(data);

      // Show summary
      if (data.is_valid) {
        toast.success('Deal validation passed');
      } else {
        toast.error(`Validation failed: ${data.errors.length} error(s) found`);
      }

      if (data.warnings.length > 0) {
        toast.warning(`${data.warnings.length} warning(s) found`);
      }

      return data;
    } catch (err: any) {
      const message = err.message || 'Failed to validate deal';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const validateCapTable = (dealId: string) => validateDeal(dealId, 'cap_table');
  const validatePayments = (dealId: string) => validateDeal(dealId, 'payments');
  const validateDocuments = (dealId: string) => validateDeal(dealId, 'documents');

  return {
    validateDeal,
    validateCapTable,
    validatePayments,
    validateDocuments,
    loading,
    error,
    result,
    isValid: result?.is_valid ?? false,
    errors: result?.errors ?? [],
    warnings: result?.warnings ?? [],
  };
}
