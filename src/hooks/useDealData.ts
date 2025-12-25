import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useDeal, UnifiedDeal } from '@/contexts/DealContext';
import { 
  getDemoRecipientsByDealId, 
  getDealStats,
  type DemoRecipient 
} from '@/data/realMnADemoData';

export interface DealRecipient {
  id: string;
  name: string;
  email: string;
  role: string;
  shares: number;
  shareClass: string;
  ownershipPercent: number;
  grossAmount: number;
  netAmount: number;
  taxWithholding: number;
  escrowHoldback: number;
  bankVerified: boolean;
  kycStatus: string;
  taxFormType: string;
  countryCode: string;
  conflicts: any[];
  blockers: any[];
}

export interface DealDocument {
  id: string;
  fileName: string;
  fileType: string;
  category: string;
  uploadedAt: string;
  extractedData?: any;
}

export interface DealDiscrepancy {
  id: string;
  field: string;
  description: string;
  severity: string;
  status: string;
  sourceALabel: string;
  sourceAValue: string;
  sourceBLabel: string;
  sourceBValue: string;
}

export interface DealStats {
  totalRecipients: number;
  verifiedKyc: number;
  pendingKyc: number;
  blockedKyc: number;
  totalGrossAmount: number;
  totalNetAmount: number;
  totalEscrow: number;
  totalTaxWithholding: number;
  documentsUploaded: number;
  discrepanciesFound: number;
  criticalBlockers: number;
  readyToPayPercent: number;
}

interface UseDealDataReturn {
  recipients: DealRecipient[];
  documents: DealDocument[];
  discrepancies: DealDiscrepancy[];
  stats: DealStats | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

// Convert demo recipient to unified format
const convertDemoRecipient = (r: DemoRecipient): DealRecipient => ({
  id: r.id,
  name: r.name,
  email: r.email,
  role: r.role,
  shares: r.shares,
  shareClass: r.shareClass,
  ownershipPercent: r.ownershipPercent,
  grossAmount: r.grossAmount,
  netAmount: r.netAmount,
  taxWithholding: r.taxWithholding,
  escrowHoldback: r.escrowHoldback,
  bankVerified: r.bankVerified,
  kycStatus: r.kycStatus,
  taxFormType: r.taxFormType,
  countryCode: r.countryCode,
  conflicts: r.conflicts,
  blockers: r.blockers,
});

// Convert database recipient to unified format
const convertDbRecipient = (r: any): DealRecipient => ({
  id: r.id,
  name: r.name || 'Unknown',
  email: r.email || '',
  role: r.recipient_type || 'shareholder',
  shares: r.shares_owned || 0,
  shareClass: r.share_class || 'Common',
  ownershipPercent: r.ownership_percentage || 0,
  grossAmount: r.gross_amount || 0,
  netAmount: r.net_amount || 0,
  taxWithholding: r.tax_withholding || 0,
  escrowHoldback: r.escrow_holdback || 0,
  bankVerified: r.bank_verified || false,
  kycStatus: r.kyc_status || 'pending',
  taxFormType: r.tax_form_type || 'none',
  countryCode: r.country_code || 'US',
  conflicts: [],
  blockers: [],
});

export function useDealData(deal?: UnifiedDeal | null): UseDealDataReturn {
  const { selectedDeal } = useDeal();
  const activeDeal = deal ?? selectedDeal;
  
  const [recipients, setRecipients] = useState<DealRecipient[]>([]);
  const [documents, setDocuments] = useState<DealDocument[]>([]);
  const [discrepancies, setDiscrepancies] = useState<DealDiscrepancy[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchDemoData = () => {
    if (!activeDeal) return;
    
    // Strip 'db-' prefix if present for demo lookup
    const demoId = activeDeal.id.replace('db-', '');
    const demoRecipients = getDemoRecipientsByDealId(demoId);
    setRecipients(demoRecipients.map(convertDemoRecipient));
    setDocuments([]);
    setDiscrepancies([]);
    setIsLoading(false);
  };

  const fetchRealData = async () => {
    if (!activeDeal?.dbId) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      // Fetch recipients
      const { data: recipientData, error: recipientError } = await supabase
        .from('recipients')
        .select('*')
        .eq('deal_id', activeDeal.dbId);
      
      if (recipientError) throw recipientError;
      setRecipients((recipientData || []).map(convertDbRecipient));

      // Fetch documents
      const { data: docData, error: docError } = await supabase
        .from('deal_documents')
        .select('*')
        .eq('deal_id', activeDeal.dbId);
      
      if (docError) throw docError;
      setDocuments((docData || []).map(d => ({
        id: d.id,
        fileName: d.file_name,
        fileType: d.file_type,
        category: d.category || 'other',
        uploadedAt: d.uploaded_at,
        extractedData: d.extracted_data,
      })));

      // Fetch discrepancies
      const { data: discData, error: discError } = await supabase
        .from('deal_discrepancies')
        .select('*')
        .eq('deal_id', activeDeal.dbId);
      
      if (discError) throw discError;
      setDiscrepancies((discData || []).map(d => ({
        id: d.id,
        field: d.field,
        description: d.description,
        severity: d.severity,
        status: d.status,
        sourceALabel: d.source_a_label,
        sourceAValue: d.source_a_value,
        sourceBLabel: d.source_b_label,
        sourceBValue: d.source_b_value,
      })));

    } catch (err) {
      console.error('Error fetching deal data:', err);
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  };

  const refetch = async () => {
    if (activeDeal?.isDemo) {
      fetchDemoData();
    } else {
      await fetchRealData();
    }
  };

  useEffect(() => {
    if (!activeDeal) {
      setRecipients([]);
      setDocuments([]);
      setDiscrepancies([]);
      setIsLoading(false);
      return;
    }

    if (activeDeal.isDemo) {
      fetchDemoData();
    } else {
      fetchRealData();
    }
  }, [activeDeal?.id]);

  // Calculate stats
  const stats = useMemo((): DealStats | null => {
    if (!activeDeal) return null;

    // For demo deals, use the getDealStats helper
    if (activeDeal.isDemo) {
      const demoId = activeDeal.id.replace('db-', '');
      const demoStats = getDealStats(demoId);
      if (demoStats) {
        return {
          totalRecipients: demoStats.totalRecipients,
          verifiedKyc: demoStats.byKycStatus.verified,
          pendingKyc: demoStats.byKycStatus.pending + demoStats.byKycStatus.incomplete,
          blockedKyc: demoStats.byKycStatus.blocked,
          totalGrossAmount: demoStats.totalGrossAmount,
          totalNetAmount: demoStats.totalNetAmount,
          totalEscrow: demoStats.totalEscrow,
          totalTaxWithholding: demoStats.totalTax,
          documentsUploaded: activeDeal.documentsUploaded,
          discrepanciesFound: activeDeal.discrepanciesFound,
          criticalBlockers: activeDeal.criticalBlockers,
          readyToPayPercent: activeDeal.readyToPayPercent,
        };
      }
    }

    // Calculate from fetched data for real deals
    const verifiedKyc = recipients.filter(r => r.kycStatus === 'verified').length;
    const pendingKyc = recipients.filter(r => r.kycStatus === 'pending' || r.kycStatus === 'incomplete').length;
    const blockedKyc = recipients.filter(r => r.kycStatus === 'blocked').length;
    const totalGrossAmount = recipients.reduce((sum, r) => sum + r.grossAmount, 0);
    const totalNetAmount = recipients.reduce((sum, r) => sum + r.netAmount, 0);
    const totalEscrow = recipients.reduce((sum, r) => sum + r.escrowHoldback, 0);
    const totalTaxWithholding = recipients.reduce((sum, r) => sum + r.taxWithholding, 0);
    const criticalBlockers = recipients.filter(r => r.blockers.some(b => b.severity === 'critical')).length;
    const readyToPay = recipients.filter(r => r.kycStatus === 'verified' && r.bankVerified && r.blockers.length === 0).length;

    return {
      totalRecipients: recipients.length,
      verifiedKyc,
      pendingKyc,
      blockedKyc,
      totalGrossAmount,
      totalNetAmount,
      totalEscrow,
      totalTaxWithholding,
      documentsUploaded: documents.length,
      discrepanciesFound: discrepancies.length,
      criticalBlockers,
      readyToPayPercent: recipients.length > 0 ? Math.round((readyToPay / recipients.length) * 100) : 0,
    };
  }, [activeDeal, recipients, documents, discrepancies]);

  return {
    recipients,
    documents,
    discrepancies,
    stats,
    isLoading,
    error,
    refetch,
  };
}
