import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format, addMonths, startOfMonth } from 'date-fns';
import type { CashFlowProjection, CashFlowForecast } from '@/lib/pe-law-firm/types';

export function useCashFlowForecast(dealId?: string, months: number = 12) {
  const [projections, setProjections] = useState<CashFlowProjection[]>([]);
  const [forecast, setForecast] = useState<CashFlowForecast[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const fetchProjections = useCallback(async () => {
    setIsLoading(true);
    try {
      let query = supabase.from('cash_flow_projections').select('*');
      if (dealId) {
        query = query.eq('deal_id', dealId);
      }
      const { data, error } = await query.order('projection_date', { ascending: true });

      if (error) throw error;
      const mapped = data?.map(p => ({
        id: p.id,
        dealId: p.deal_id,
        projectionDate: p.projection_date,
        category: p.category as CashFlowProjection['category'],
        description: p.description,
        amount: Number(p.amount),
        probability: Number(p.probability),
        sourceType: p.source_type,
        sourceId: p.source_id,
        lpReportable: p.lp_reportable,
        createdAt: p.created_at,
      })) || [];
      setProjections(mapped);
      buildForecast(mapped);
    } catch (error) {
      console.error('Error fetching projections:', error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const buildForecast = (data: CashFlowProjection[]) => {
    const today = startOfMonth(new Date());
    const periods: CashFlowForecast[] = [];
    let cumulative = 0;

    for (let i = 0; i < months; i++) {
      const periodStart = addMonths(today, i);
      const periodKey = format(periodStart, 'yyyy-MM');

      const periodProjections = data.filter(p => 
        format(new Date(p.projectionDate), 'yyyy-MM') === periodKey
      );

      const inflows = periodProjections.filter(p => p.amount > 0);
      const outflows = periodProjections.filter(p => p.amount < 0);
      const net = periodProjections.reduce((sum, p) => sum + p.amount * (p.probability / 100), 0);
      cumulative += net;

      periods.push({
        period: periodKey,
        inflows,
        outflows,
        netCashFlow: net,
        cumulativeCashFlow: cumulative,
      });
    }

    setForecast(periods);
  };

  const generateFromDeal = async () => {
    if (!dealId) return;
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-cash-flow-forecast', {
        body: { dealId, months },
      });

      if (error) throw error;
      toast({ title: 'Success', description: `Generated ${data.projectionsCreated} projections` });
      fetchProjections();
    } catch (error) {
      console.error('Error generating forecast:', error);
      toast({ title: 'Error', description: 'Failed to generate forecast', variant: 'destructive' });
    } finally {
      setIsGenerating(false);
    }
  };

  const addProjection = async (projection: Partial<CashFlowProjection>) => {
    if (!dealId) return;
    try {
      const { error } = await supabase.from('cash_flow_projections').insert({
        deal_id: dealId,
        projection_date: projection.projectionDate,
        category: projection.category,
        description: projection.description,
        amount: projection.amount,
        probability: projection.probability || 100,
        source_type: projection.sourceType,
        source_id: projection.sourceId,
        lp_reportable: projection.lpReportable ?? true,
      });
      if (error) throw error;
      toast({ title: 'Success', description: 'Projection added' });
      fetchProjections();
    } catch (error) {
      console.error('Error adding projection:', error);
      toast({ title: 'Error', description: 'Failed to add projection', variant: 'destructive' });
    }
  };

  const updateProjection = async (id: string, updates: Partial<CashFlowProjection>) => {
    try {
      const { error } = await supabase.from('cash_flow_projections').update({
        projection_date: updates.projectionDate,
        category: updates.category,
        description: updates.description,
        amount: updates.amount,
        probability: updates.probability,
        lp_reportable: updates.lpReportable,
      }).eq('id', id);
      if (error) throw error;
      fetchProjections();
    } catch (error) {
      console.error('Error updating projection:', error);
      toast({ title: 'Error', description: 'Failed to update projection', variant: 'destructive' });
    }
  };

  const deleteProjection = async (id: string) => {
    try {
      const { error } = await supabase.from('cash_flow_projections').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Projection removed' });
      fetchProjections();
    } catch (error) {
      console.error('Error deleting:', error);
      toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
    }
  };

  useEffect(() => {
    fetchProjections();
  }, [fetchProjections]);

  const lpReportable = projections.filter(p => p.lpReportable);
  const stats = {
    totalProjections: projections.length,
    totalInflows: projections.filter(p => p.amount > 0).reduce((sum, p) => sum + p.amount, 0),
    totalOutflows: Math.abs(projections.filter(p => p.amount < 0).reduce((sum, p) => sum + p.amount, 0)),
    probabilityWeightedNet: projections.reduce((sum, p) => sum + p.amount * (p.probability / 100), 0),
    lpReportableCount: lpReportable.length,
    lpReportableAmount: lpReportable.reduce((sum, p) => sum + p.amount * (p.probability / 100), 0),
  };

  return {
    projections,
    forecast,
    isLoading,
    isGenerating,
    stats,
    generateFromDeal,
    addProjection,
    updateProjection,
    deleteProjection,
    refresh: fetchProjections,
  };
}
