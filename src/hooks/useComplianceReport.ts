import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ComplianceReportSummary {
  total_recipients: number;
  compliant: number;
  non_compliant: number;
  pending: number;
  compliance_rate: number;
}

interface ComplianceCertificate {
  certificate_id: string;
  issued_at: string;
  valid_until: string;
  issuer: string;
  attestation: string;
}

interface RecipientComplianceDetail {
  id: string;
  name: string;
  email: string;
  amount: number;
  kyc_status: string;
  tax_form_status: string;
  bank_status: string;
  ofac_status: string;
  overall_status: string;
  issues: string[];
}

interface AuditTrailEntry {
  timestamp: string;
  action: string;
  user: string;
  details: string;
}

interface ComplianceReport {
  deal_id: string;
  deal_name: string;
  generated_at: string;
  generated_by: string;
  summary: ComplianceReportSummary;
  kyc_summary: {
    verified: number;
    pending: number;
    failed: number;
    expired: number;
  };
  tax_summary: {
    w9_count: number;
    w8ben_count: number;
    w8bene_count: number;
    missing: number;
    expired: number;
  };
  bank_summary: {
    verified: number;
    unverified: number;
    plaid_verified: number;
    manual_verified: number;
  };
  ofac_summary: {
    clear: number;
    potential_matches: number;
    confirmed_matches: number;
    pending_review: number;
  };
  recipients: RecipientComplianceDetail[];
  audit_trail: AuditTrailEntry[];
  certificate: ComplianceCertificate;
}

export function useComplianceReport() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ComplianceReport | null>(null);

  const generateReport = useCallback(async (dealId: string): Promise<ComplianceReport | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-report', {
        body: {
          action: 'generate',
          dealId,
        },
      });

      if (fnError) throw fnError;
      setReport(data as ComplianceReport);
      toast.success('Compliance report generated');
      return data as ComplianceReport;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate report';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getCertificate = useCallback(async (dealId: string): Promise<ComplianceCertificate | null> => {
    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-report', {
        body: {
          action: 'get_certificate',
          dealId,
        },
      });

      if (fnError) throw fnError;
      return data as ComplianceCertificate;
    } catch (err) {
      console.error('Failed to get certificate:', err);
      return null;
    }
  }, []);

  const getSummary = useCallback(async (dealId: string) => {
    try {
      const { data, error: fnError } = await supabase.functions.invoke('compliance-report', {
        body: {
          action: 'get_summary',
          dealId,
        },
      });

      if (fnError) throw fnError;
      return data;
    } catch (err) {
      console.error('Failed to get summary:', err);
      return null;
    }
  }, []);

  return {
    isLoading,
    error,
    report,
    generateReport,
    getCertificate,
    getSummary,
  };
}
