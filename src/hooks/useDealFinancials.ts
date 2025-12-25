import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useEffect, useMemo } from "react";

export type MetricType = 
  | 'ebitda' 
  | 'adjusted_ebitda' 
  | 'revenue' 
  | 'gross_profit'
  | 'enterprise_value' 
  | 'purchase_price' 
  | 'net_working_capital'
  | 'target_nwc' 
  | 'debt' 
  | 'cash'
  | 'total_debt'
  | 'escrow_amount';

export interface DealFinancial {
  id: string;
  deal_id: string;
  metric_type: MetricType | string;
  value: number;
  currency: string;
  period?: string | null;
  period_type?: string | null;
  period_label?: string | null;
  source_document_id?: string | null;
  source_page?: number | null;
  source_excerpt?: string | null;
  extraction_method?: string;
  confidence_score?: number | null;
  is_verified?: boolean;
  is_canonical?: boolean;
  verified_by?: string | null;
  verified_at?: string | null;
  updated_by?: string | null;
  deleted_at?: string | null;
  created_at: string;
  updated_at?: string;
  has_open_discrepancy?: boolean;
  // Joined data
  source_document?: {
    file_name: string;
    trust_priority: number;
  } | null;
}

export interface DealMultiple {
  id: string;
  deal_id: string;
  multiple_type: string;
  value: number;
  numerator_metric_id?: string | null;
  denominator_metric_id?: string | null;
  is_implied?: boolean;
  is_canonical?: boolean;
  created_at: string;
}

export interface MetricDiscrepancy {
  id: string;
  deal_id: string;
  metric_type: string;
  primary_value: number;
  primary_source_id: string | null;
  primary_metric_id: string | null;
  conflicting_value: number;
  conflicting_source_id: string | null;
  conflicting_metric_id: string | null;
  variance_amount: number | null;
  variance_percent: number | null;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'resolved' | 'ignored' | 'in_review' | 'escalated';
  likely_explanation: string | null;
  resolution_note: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  // Joined data
  primary_source?: DealFinancial;
  conflicting_source?: DealFinancial;
}

export interface DealFinancialsSummary {
  enterpriseValue: number | null;
  purchasePrice: number | null;
  adjustedEbitda: number | null;
  revenue: number | null;
  netWorkingCapital: number | null;
  targetNwc: number | null;
  escrowAmount: number | null;
  totalDebt: number | null;
  cash: number | null;
  evEbitdaMultiple: number | null;
  evRevenueMultiple: number | null;
  nwcVariance: number | null;
  totalMetrics: number;
  verifiedMetrics: number;
  avgConfidence: number;
  hasDiscrepancies: boolean;
  openDiscrepancies: number;
  criticalDiscrepancies: number;
}

export function useDealFinancials(dealId: string | undefined) {
  const queryClient = useQueryClient();

  // Fetch financial metrics
  const { data: financials, isLoading: financialsLoading, refetch } = useQuery({
    queryKey: ['deal-financials', dealId],
    queryFn: async () => {
      if (!dealId) return [];
      const { data, error } = await supabase
        .from('deal_financials')
        .select(`
          *,
          source_document:deal_documents(file_name, trust_priority)
        `)
        .eq('deal_id', dealId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as DealFinancial[];
    },
    enabled: !!dealId,
  });

  // Fetch multiples
  const { data: multiples, isLoading: multiplesLoading } = useQuery({
    queryKey: ['deal-multiples', dealId],
    queryFn: async () => {
      if (!dealId) return [];
      const { data, error } = await supabase
        .from('deal_multiples')
        .select('*')
        .eq('deal_id', dealId);
      
      if (error) throw error;
      return data as DealMultiple[];
    },
    enabled: !!dealId,
  });

  // Fetch discrepancies
  const { data: discrepancies, isLoading: discrepanciesLoading } = useQuery({
    queryKey: ['metric-discrepancies', dealId],
    queryFn: async () => {
      if (!dealId) return [];
      const { data, error } = await supabase
        .from('metric_discrepancies')
        .select(`*`)
        .eq('deal_id', dealId)
        .neq('status', 'resolved');
      
      if (error) throw error;
      return data as MetricDiscrepancy[];
    },
    enabled: !!dealId,
  });

  // Real-time subscription for deal_financials changes
  useEffect(() => {
    if (!dealId) return;

    const channel = supabase
      .channel(`deal-financials-${dealId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'deal_financials',
          filter: `deal_id=eq.${dealId}`,
        },
        () => {
          // Invalidate and refetch on any change
          queryClient.invalidateQueries({ queryKey: ['deal-financials', dealId] });
          queryClient.invalidateQueries({ queryKey: ['deal-multiples', dealId] });
          queryClient.invalidateQueries({ queryKey: ['metric-discrepancies', dealId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [dealId, queryClient]);

  // Get best metric by type (highest trust priority source)
  const getBestMetric = (metricType: MetricType | string, period?: string): DealFinancial | undefined => {
    if (!financials) return undefined;
    
    // First check for canonical metric
    const canonical = financials.find(
      f => f.metric_type === metricType && f.is_canonical && (!period || f.period === period || f.period_type === period)
    );
    if (canonical) return canonical;

    // Fall back to best by trust priority
    return financials
      .filter(f => f.metric_type === metricType && (!period || f.period === period || f.period_type === period))
      .sort((a, b) => {
        // Verified first
        if (a.is_verified && !b.is_verified) return -1;
        if (!a.is_verified && b.is_verified) return 1;
        // Then by trust priority (lower is better)
        const aPriority = a.source_document?.trust_priority ?? 9;
        const bPriority = b.source_document?.trust_priority ?? 9;
        if (aPriority !== bPriority) return aPriority - bPriority;
        // Then by confidence score
        return (b.confidence_score ?? 0) - (a.confidence_score ?? 0);
      })[0];
  };

  // Computed summary using useMemo
  const summary = useMemo<DealFinancialsSummary | null>(() => {
    if (!financials) return null;

    const ev = getBestMetric('enterprise_value')?.value ?? null;
    const pp = getBestMetric('purchase_price')?.value ?? null;
    const adjEbitda = getBestMetric('adjusted_ebitda')?.value ?? getBestMetric('ebitda')?.value ?? null;
    const rev = getBestMetric('revenue')?.value ?? null;
    const nwc = getBestMetric('net_working_capital')?.value ?? null;
    const targetNwc = getBestMetric('target_nwc')?.value ?? null;
    const escrow = getBestMetric('escrow_amount')?.value ?? null;
    const debt = getBestMetric('total_debt')?.value ?? getBestMetric('debt')?.value ?? null;
    const cash = getBestMetric('cash')?.value ?? null;

    // Computed multiples
    const evValue = ev ?? pp;
    const evEbitdaMultiple = evValue && adjEbitda && adjEbitda !== 0 ? evValue / adjEbitda : null;
    const evRevenueMultiple = evValue && rev && rev !== 0 ? evValue / rev : null;

    // NWC variance
    const nwcVariance = nwc !== null && targetNwc !== null ? nwc - targetNwc : null;

    // Quality indicators
    const openDiscs = discrepancies?.filter(d => d.status === 'open') ?? [];
    const criticalDiscs = openDiscs.filter(d => d.severity === 'critical');

    return {
      enterpriseValue: ev,
      purchasePrice: pp,
      adjustedEbitda: adjEbitda,
      revenue: rev,
      netWorkingCapital: nwc,
      targetNwc,
      escrowAmount: escrow,
      totalDebt: debt,
      cash,
      evEbitdaMultiple,
      evRevenueMultiple,
      nwcVariance,
      totalMetrics: financials.length,
      verifiedMetrics: financials.filter(m => m.is_verified).length,
      avgConfidence: financials.length > 0
        ? financials.reduce((sum, m) => sum + (m.confidence_score ?? 0), 0) / financials.length
        : 0,
      hasDiscrepancies: openDiscs.length > 0,
      openDiscrepancies: openDiscs.length,
      criticalDiscrepancies: criticalDiscs.length,
    };
  }, [financials, discrepancies]);

  // Calculate implied multiple
  const getImpliedMultiple = (multipleType: 'ev_ebitda' | 'ev_revenue'): number | null => {
    const ev = getBestMetric('enterprise_value') || getBestMetric('purchase_price');
    if (!ev) return null;

    if (multipleType === 'ev_ebitda') {
      const ebitda = getBestMetric('adjusted_ebitda', 'LTM') || getBestMetric('ebitda', 'LTM') || getBestMetric('adjusted_ebitda') || getBestMetric('ebitda');
      if (!ebitda || ebitda.value === 0) return null;
      return ev.value / ebitda.value;
    }

    if (multipleType === 'ev_revenue') {
      const revenue = getBestMetric('revenue', 'LTM') || getBestMetric('revenue');
      if (!revenue || revenue.value === 0) return null;
      return ev.value / revenue.value;
    }

    return null;
  };

  // Verify a metric
  const verifyMetric = useMutation({
    mutationFn: async (metricId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('deal_financials')
        .update({
          is_verified: true,
          verified_by: user.id,
          verified_at: new Date().toISOString(),
        })
        .eq('id', metricId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deal-financials', dealId] });
      toast.success('Metric verified');
    },
    onError: (error) => {
      toast.error(`Failed to verify: ${error.message}`);
    },
  });

  // Add manual metric
  const addMetric = useMutation({
    mutationFn: async (metric: {
      metric_type: MetricType;
      value: number;
      currency?: string;
      period?: string;
      period_type?: string;
      period_label?: string;
    }) => {
      if (!dealId) throw new Error('No deal ID');
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('deal_financials')
        .insert({
          deal_id: dealId,
          metric_type: metric.metric_type,
          value: metric.value,
          currency: metric.currency || 'USD',
          period: metric.period,
          period_type: metric.period_type,
          period_label: metric.period_label,
          extraction_method: 'manual_entry',
          confidence_score: 1.0,
          is_verified: true,
          verified_by: user.id,
          verified_at: new Date().toISOString(),
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deal-financials', dealId] });
      toast.success('Metric added');
    },
    onError: (error) => {
      toast.error(`Failed to add metric: ${error.message}`);
    },
  });

  // Resolve discrepancy
  const resolveDiscrepancy = useMutation({
    mutationFn: async ({ discrepancyId, resolution, useValue }: {
      discrepancyId: string;
      resolution: 'resolved' | 'ignored';
      useValue?: 'primary' | 'conflicting';
      note?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('metric_discrepancies')
        .update({
          status: resolution,
          resolved_by: user.id,
          resolved_at: new Date().toISOString(),
          resolution_note: useValue ? `Selected ${useValue} value` : 'Ignored',
        })
        .eq('id', discrepancyId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['metric-discrepancies', dealId] });
      toast.success('Discrepancy resolved');
    },
    onError: (error) => {
      toast.error(`Failed to resolve: ${error.message}`);
    },
  });

  // Get extraction coverage stats
  const getExtractionCoverage = () => {
    const keyMetrics: MetricType[] = [
      'purchase_price', 'enterprise_value', 'adjusted_ebitda', 
      'revenue', 'net_working_capital', 'debt', 'cash', 
      'gross_profit', 'target_nwc', 'escrow_amount'
    ];

    const extracted = keyMetrics.filter(m => getBestMetric(m));
    return {
      total: keyMetrics.length,
      extracted: extracted.length,
      missing: keyMetrics.filter(m => !getBestMetric(m)),
      coverage: keyMetrics.map(m => ({
        metric: m,
        extracted: !!getBestMetric(m),
        verified: getBestMetric(m)?.is_verified || false,
        confidence: getBestMetric(m)?.confidence_score || 0,
      })),
    };
  };

  return {
    financials: financials || [],
    multiples: multiples || [],
    discrepancies: discrepancies || [],
    summary,
    isLoading: financialsLoading || multiplesLoading || discrepanciesLoading,
    refetch,
    getBestMetric,
    getImpliedMultiple,
    getExtractionCoverage,
    verifyMetric,
    addMetric,
    resolveDiscrepancy,
  };
}
