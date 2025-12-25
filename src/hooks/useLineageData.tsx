import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { LineageNode, LineageEdge, DealLineageData, VerificationStatus } from '@/components/lineage/types';

interface DealData {
  id: string;
  name: string;
  total_consideration: number;
  escrow_percentage: number | null;
  status: string;
  closing_date: string;
  buyer_name: string | null;
  target_company: string | null;
}

interface RecipientData {
  id: string;
  full_name: string;
  email: string;
  shares: number | null;
  gross_amount: number | null;
  net_amount: number | null;
  percentage: number | null;
  kyc_status: string;
  bank_name: string | null;
  account_number: string | null;
  routing_number: string | null;
  recipient_type: string | null;
  waterfall_tier_id: string | null;
}

interface WaterfallTierData {
  id: string;
  tier_number: number;
  tier_name: string;
  tier_type: string;
  total_amount: number;
  description: string | null;
}

interface DocumentData {
  id: string;
  file_name: string;
  category: string | null;
  extraction_status: string | null;
  extraction_confidence: number | null;
  file_type: string;
}

interface DiscrepancyData {
  id: string;
  recipient_id: string | null;
  type: string;
  severity: string;
  status: string;
  description: string;
  field: string;
  source_a_value: string;
  source_b_value: string;
}

interface PartyData {
  id: string;
  name: string;
  role: string;
  contact_email: string | null;
}

interface CalculationData {
  id: string;
  calculation_type: string;
  formula: string;
  result: number;
  inputs: any;
}

interface DataPointData {
  id: string;
  field_name: string;
  field_value: string;
  field_type: string;
  document_id: string | null;
  extraction_confidence: number | null;
  is_verified: boolean | null;
}

export type ObjectType = 'deal' | 'party' | 'recipient' | 'bank_account' | 'document' | 
  'waterfall_tier' | 'discrepancy' | 'calculation' | 'source' | 'payment';

export const useLineageData = (dealId?: string) => {
  const [deal, setDeal] = useState<DealData | null>(null);
  const [recipients, setRecipients] = useState<RecipientData[]>([]);
  const [tiers, setTiers] = useState<WaterfallTierData[]>([]);
  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [discrepancies, setDiscrepancies] = useState<DiscrepancyData[]>([]);
  const [parties, setParties] = useState<PartyData[]>([]);
  const [calculations, setCalculations] = useState<CalculationData[]>([]);
  const [dataPoints, setDataPoints] = useState<DataPointData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const isFetchingRef = useRef(false);

  const cancelLoading = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setLoading(false);
    setLoadingProgress(0);
    isFetchingRef.current = false;
  };

  useEffect(() => {
    // Cancel previous fetch if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Create new abort controller
    abortControllerRef.current = new AbortController();
    
    const fetchData = async () => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      
      setLoading(true);
      setError(null);
      setLoadingProgress(5);

      let targetDealId = dealId;

      if (!targetDealId) {
        setLoadingProgress(10);
        const { data: deals } = await supabase
          .from('deals')
          .select('id')
          .limit(1)
          .maybeSingle();
        
        if (!deals) {
          setLoading(false);
          setLoadingProgress(100);
          isFetchingRef.current = false;
          return;
        }
        
        targetDealId = deals.id;
      }
      
      try {
        setLoadingProgress(15);
        
        // Fetch all data in parallel including data_points
        const [
          dealResult, 
          recipientsResult, 
          tiersResult, 
          docsResult, 
          discrepanciesResult,
          partiesResult,
          calculationsResult,
          dataPointsResult
        ] = await Promise.all([
          supabase.from('deals').select('*').eq('id', targetDealId).maybeSingle(),
          supabase.from('recipients').select('*').eq('deal_id', targetDealId),
          supabase.from('waterfall_tiers').select('*').eq('deal_id', targetDealId).order('tier_number'),
          supabase.from('deal_documents').select('*').eq('deal_id', targetDealId),
          supabase.from('deal_discrepancies').select('*').eq('deal_id', targetDealId),
          supabase.from('parties').select('*').eq('deal_id', targetDealId),
          supabase.from('calculations').select('*').eq('deal_id', targetDealId),
          supabase.from('data_points').select('*').eq('deal_id', targetDealId)
        ]);

        setLoadingProgress(60);

        if (dealResult.error) throw dealResult.error;
        if (recipientsResult.error) throw recipientsResult.error;
        if (tiersResult.error) throw tiersResult.error;
        if (docsResult.error) throw docsResult.error;
        if (discrepanciesResult.error) throw discrepanciesResult.error;
        if (partiesResult.error) throw partiesResult.error;
        if (calculationsResult.error) throw calculationsResult.error;
        if (dataPointsResult.error) throw dataPointsResult.error;

        setLoadingProgress(80);

        setDeal(dealResult.data);
        setRecipients(recipientsResult.data || []);
        setTiers(tiersResult.data || []);
        setDocuments(docsResult.data || []);
        setDiscrepancies(discrepanciesResult.data || []);
        setParties(partiesResult.data || []);
        setCalculations(calculationsResult.data || []);
        setDataPoints(dataPointsResult.data || []);
        
        setLoadingProgress(100);
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.error('Error fetching lineage data:', err);
          setError(err.message);
        }
      } finally {
        setLoading(false);
        isFetchingRef.current = false;
      }
    };

    fetchData();
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [dealId]);

  // Transform data into lineage format with all object types
  const lineageData = useMemo((): DealLineageData | null => {
    if (!deal) return null;

    const purchasePrice = deal.total_consideration;
    const escrowPercentage = deal.escrow_percentage || 10;
    const escrowAmount = purchasePrice * (escrowPercentage / 100);

    const getDocumentStatus = (doc: DocumentData): VerificationStatus => {
      if (doc.extraction_status === 'completed') return 'verified';
      if (doc.extraction_status === 'failed') return 'discrepancy';
      return 'pending';
    };

    const getRecipientStatus = (recipient: RecipientData): VerificationStatus => {
      const hasDiscrepancy = discrepancies.some(
        d => d.recipient_id === recipient.id && d.status === 'pending'
      );
      if (hasDiscrepancy) return 'discrepancy';
      if (recipient.kyc_status === 'approved' && recipient.bank_name) return 'verified';
      if (recipient.kyc_status === 'rejected') return 'discrepancy';
      return 'pending';
    };

    const nodes: LineageNode[] = [];
    const edges: LineageEdge[] = [];

    // === DEAL NODE ===
    nodes.push({
      id: `deal-${deal.id}`,
      type: 'deal',
      position: { x: 0, y: 0 },
      data: {
        label: deal.name,
        type: 'deal',
        status: 'verified',
        objectType: 'deal',
        amount: purchasePrice,
        description: `${deal.target_company || 'Target'} • ${deal.status}`,
        closingDate: deal.closing_date,
        buyerName: deal.buyer_name,
      }
    });

    // === PARTY NODES ===
    parties.forEach((party, index) => {
      const nodeId = `party-${party.id}`;
      nodes.push({
        id: nodeId,
        type: 'party',
        position: { x: 0, y: 0 },
        data: {
          label: party.name,
          type: 'party',
          status: 'verified',
          objectType: 'party',
          role: party.role,
          email: party.contact_email,
        }
      });
      edges.push({ 
        id: `e-deal-party-${party.id}`, 
        source: `deal-${deal.id}`, 
        target: nodeId, 
        animated: false,
        label: party.role 
      });
    });

    // === DOCUMENT NODES ===
    documents.forEach((doc) => {
      const nodeId = `doc-${doc.id}`;
      nodes.push({
        id: nodeId,
        type: 'document',
        position: { x: 0, y: 0 },
        data: {
          label: doc.file_name,
          type: 'source',
          status: getDocumentStatus(doc),
          objectType: 'document',
          sourceType: 'document',
          category: doc.category,
          confidence: doc.extraction_confidence || 0,
        }
      });
      edges.push({ 
        id: `e-deal-doc-${doc.id}`, 
        source: `deal-${deal.id}`, 
        target: nodeId, 
        animated: false 
      });
    });

    // === WATERFALL TIER NODES ===
    tiers.forEach((tier) => {
      const nodeId = `tier-${tier.id}`;
      nodes.push({
        id: nodeId,
        type: 'tier',
        position: { x: 0, y: 0 },
        data: {
          label: tier.tier_name,
          type: 'tier',
          status: 'verified',
          objectType: 'waterfall_tier',
          amount: tier.total_amount,
          tierNumber: tier.tier_number,
          tierCategory: tier.description || tier.tier_type
        }
      });
      edges.push({ 
        id: `e-deal-tier-${tier.id}`, 
        source: `deal-${deal.id}`, 
        target: nodeId, 
        animated: false 
      });
    });

    // If no tiers, create default escrow/distribution tiers
    if (tiers.length === 0) {
      nodes.push({
        id: 'tier-escrow',
        type: 'tier',
        position: { x: 0, y: 0 },
        data: {
          label: 'Escrow Holdback',
          type: 'tier',
          status: 'pending',
          objectType: 'waterfall_tier',
          amount: escrowAmount,
          tierNumber: 1,
          tierCategory: `${escrowPercentage}% indemnification holdback`
        }
      });
      edges.push({ id: 'e-deal-escrow', source: `deal-${deal.id}`, target: 'tier-escrow', animated: false });

      nodes.push({
        id: 'tier-distribution',
        type: 'tier',
        position: { x: 0, y: 0 },
        data: {
          label: 'Equity Distribution',
          type: 'tier',
          status: 'pending',
          objectType: 'waterfall_tier',
          amount: purchasePrice - escrowAmount,
          tierNumber: 2,
          tierCategory: 'Shareholder proceeds'
        }
      });
      edges.push({ id: 'e-deal-dist', source: `deal-${deal.id}`, target: 'tier-distribution', animated: false });
    }

    // === RECIPIENT NODES ===
    const sortedRecipients = [...recipients].sort((a, b) => 
      (b.net_amount || b.gross_amount || 0) - (a.net_amount || a.gross_amount || 0)
    );

    sortedRecipients.forEach((recipient) => {
      const nodeId = `recipient-${recipient.id}`;
      const amount = recipient.net_amount || recipient.gross_amount || 0;
      const maskAccount = recipient.account_number 
        ? `****${recipient.account_number.slice(-4)}` 
        : 'Pending';

      nodes.push({
        id: nodeId,
        type: 'recipient',
        position: { x: 0, y: 0 },
        data: {
          label: recipient.full_name,
          type: 'recipient',
          status: getRecipientStatus(recipient),
          objectType: 'recipient',
          amount,
          recipientName: recipient.full_name,
          bankInfo: recipient.bank_name ? `${recipient.bank_name} ${maskAccount}` : 'Pending',
          shares: recipient.shares || 0,
          ownershipPercentage: recipient.percentage ? recipient.percentage / 100 : 0,
          kycStatus: recipient.kyc_status,
          email: recipient.email,
        }
      });

      // Connect to tier if assigned
      if (recipient.waterfall_tier_id) {
        edges.push({ 
          id: `e-tier-recipient-${recipient.id}`, 
          source: `tier-${recipient.waterfall_tier_id}`, 
          target: nodeId, 
          animated: false 
        });
      } else if (tiers.length === 0) {
        edges.push({ 
          id: `e-dist-recipient-${recipient.id}`, 
          source: 'tier-distribution', 
          target: nodeId, 
          animated: false 
        });
      } else {
        // Connect to last tier
        const lastTier = tiers[tiers.length - 1];
        edges.push({ 
          id: `e-tier-recipient-${recipient.id}`, 
          source: `tier-${lastTier.id}`, 
          target: nodeId, 
          animated: false 
        });
      }

      // Add bank account node if exists
      if (recipient.bank_name) {
        const bankNodeId = `bank-${recipient.id}`;
        nodes.push({
          id: bankNodeId,
          type: 'bank',
          position: { x: 0, y: 0 },
          data: {
            label: recipient.bank_name,
            type: 'bank',
            status: recipient.account_number ? 'verified' : 'pending',
            objectType: 'bank_account',
            accountNumber: maskAccount,
            routingNumber: recipient.routing_number ? `****${recipient.routing_number.slice(-4)}` : null,
          }
        });
        edges.push({ 
          id: `e-recipient-bank-${recipient.id}`, 
          source: nodeId, 
          target: bankNodeId, 
          animated: false 
        });
      }
    });

    // === DISCREPANCY NODES ===
    discrepancies.forEach((disc) => {
      const nodeId = `discrepancy-${disc.id}`;
      const severityStatus: VerificationStatus = disc.severity === 'critical' ? 'discrepancy' : 
                                                   disc.severity === 'warning' ? 'pending' : 'verified';
      nodes.push({
        id: nodeId,
        type: 'discrepancy',
        position: { x: 0, y: 0 },
        data: {
          label: disc.description.substring(0, 30) + (disc.description.length > 30 ? '...' : ''),
          type: 'discrepancy',
          status: severityStatus,
          objectType: 'discrepancy',
          severity: disc.severity,
          discrepancyType: disc.type,
          field: disc.field,
          sourceAValue: disc.source_a_value,
          sourceBValue: disc.source_b_value,
          discrepancyStatus: disc.status,
        }
      });

      // Connect to recipient if linked
      if (disc.recipient_id) {
        edges.push({ 
          id: `e-recipient-disc-${disc.id}`, 
          source: `recipient-${disc.recipient_id}`, 
          target: nodeId, 
          animated: true,
          style: { stroke: '#ef4444' }
        });
      } else {
        edges.push({ 
          id: `e-deal-disc-${disc.id}`, 
          source: `deal-${deal.id}`, 
          target: nodeId, 
          animated: true,
          style: { stroke: '#ef4444' }
        });
      }
    });

    // === CALCULATION NODES ===
    calculations.forEach((calc) => {
      const nodeId = `calc-${calc.id}`;
      nodes.push({
        id: nodeId,
        type: 'calculation',
        position: { x: 0, y: 0 },
        data: {
          label: calc.calculation_type,
          type: 'calculation',
          status: 'verified',
          objectType: 'calculation',
          amount: calc.result,
          formula: calc.formula,
          inputs: calc.inputs,
        }
      });
      edges.push({ 
        id: `e-deal-calc-${calc.id}`, 
        source: `deal-${deal.id}`, 
        target: nodeId, 
        animated: false 
      });
    });

    // === KEY DATA POINT NODES (extracted fields) ===
    const keyFields = ['purchase_price', 'escrow_percentage', 'closing_date', 'per_share_price', 'total_shares'];
    const keyDataPoints = dataPoints.filter(dp => keyFields.includes(dp.field_name));
    
    keyDataPoints.forEach((dp) => {
      const nodeId = `datapoint-${dp.id}`;
      nodes.push({
        id: nodeId,
        type: 'source',
        position: { x: 0, y: 0 },
        data: {
          label: dp.field_name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          type: 'source',
          status: dp.is_verified ? 'verified' : 'pending',
          objectType: 'data_point',
          sourceType: 'document',
          description: dp.field_value,
          confidence: dp.extraction_confidence || 0,
        }
      });
      
      // Connect to source document if exists
      if (dp.document_id) {
        edges.push({ 
          id: `e-doc-datapoint-${dp.id}`, 
          source: `doc-${dp.document_id}`, 
          target: nodeId, 
          animated: false 
        });
      } else {
        edges.push({ 
          id: `e-deal-datapoint-${dp.id}`, 
          source: `deal-${deal.id}`, 
          target: nodeId, 
          animated: false 
        });
      }
    });

    return {
      dealName: deal.name,
      purchasePrice,
      escrowPercentage,
      escrowAmount,
      totalRecipients: recipients.length,
      nodes,
      edges
    };
  }, [deal, recipients, tiers, documents, discrepancies, parties, calculations, dataPoints]);

  const refresh = () => {
    setDeal(null);
    setRecipients([]);
    setTiers([]);
    setDocuments([]);
    setDiscrepancies([]);
    setParties([]);
    setCalculations([]);
    setDataPoints([]);
    setLoading(true);
    setLoadingProgress(0);
    setError(null);
    isFetchingRef.current = false;
  };

  return {
    lineageData,
    deal,
    recipients,
    tiers,
    documents,
    discrepancies,
    parties,
    calculations,
    dataPoints,
    loading,
    loadingProgress,
    error,
    cancelLoading,
    refresh
  };
};
