import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { EarnoutMilestone, EarnoutStatus, EarnoutMetricType } from '@/lib/closing/types';

export const useEarnoutMilestones = (dealId?: string) => {
  const [milestones, setMilestones] = useState<EarnoutMilestone[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchMilestones = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('earnout_milestones')
        .select('*')
        .eq('deal_id', dealId)
        .order('measurement_end_date', { ascending: true });

      if (error) throw error;
      setMilestones((data || []).map(m => ({
        id: m.id,
        dealId: m.deal_id,
        milestoneName: m.milestone_name,
        metricType: m.metric_type as EarnoutMetricType,
        targetValue: Number(m.target_value),
        currentValue: Number(m.current_value),
        payoutAmount: Number(m.payout_amount),
        measurementStartDate: m.measurement_start_date,
        measurementEndDate: m.measurement_end_date,
        paymentDueDate: m.payment_due_date,
        status: m.status as EarnoutStatus,
        progressPercentage: Number(m.progress_percentage),
        isAtRisk: m.is_at_risk,
        riskFactors: m.risk_factors || [],
        notes: m.notes,
        createdAt: m.created_at,
        updatedAt: m.updated_at,
      })));
    } catch (err) {
      console.error('Error fetching milestones:', err);
      toast({ title: 'Error', description: 'Failed to load earnout milestones', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const addMilestone = useCallback(async (milestone: Partial<EarnoutMilestone>) => {
    if (!dealId) return null;
    try {
      const { data, error } = await supabase
        .from('earnout_milestones')
        .insert({
          deal_id: dealId,
          milestone_name: milestone.milestoneName,
          metric_type: milestone.metricType,
          target_value: milestone.targetValue,
          current_value: milestone.currentValue || 0,
          payout_amount: milestone.payoutAmount,
          measurement_start_date: milestone.measurementStartDate,
          measurement_end_date: milestone.measurementEndDate,
          payment_due_date: milestone.paymentDueDate,
          status: milestone.status || 'active',
          progress_percentage: 0,
          is_at_risk: false,
          notes: milestone.notes,
        })
        .select()
        .single();

      if (error) throw error;
      await fetchMilestones();
      toast({ title: 'Success', description: 'Earnout milestone added' });
      return data;
    } catch (err) {
      console.error('Error adding milestone:', err);
      toast({ title: 'Error', description: 'Failed to add milestone', variant: 'destructive' });
      return null;
    }
  }, [dealId, fetchMilestones]);

  const updateMilestone = useCallback(async (id: string, updates: Partial<EarnoutMilestone>) => {
    try {
      // Calculate progress if current value updated
      let progress = updates.progressPercentage;
      if (updates.currentValue !== undefined && updates.targetValue !== undefined) {
        progress = Math.min(100, (updates.currentValue / updates.targetValue) * 100);
      }

      const { error } = await supabase
        .from('earnout_milestones')
        .update({
          milestone_name: updates.milestoneName,
          metric_type: updates.metricType,
          target_value: updates.targetValue,
          current_value: updates.currentValue,
          payout_amount: updates.payoutAmount,
          measurement_start_date: updates.measurementStartDate,
          measurement_end_date: updates.measurementEndDate,
          payment_due_date: updates.paymentDueDate,
          status: updates.status,
          progress_percentage: progress,
          is_at_risk: updates.isAtRisk,
          risk_factors: updates.riskFactors,
          notes: updates.notes,
        })
        .eq('id', id);

      if (error) throw error;
      await fetchMilestones();
      toast({ title: 'Success', description: 'Milestone updated' });
    } catch (err) {
      console.error('Error updating milestone:', err);
      toast({ title: 'Error', description: 'Failed to update milestone', variant: 'destructive' });
    }
  }, [fetchMilestones]);

  const deleteMilestone = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('earnout_milestones')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchMilestones();
      toast({ title: 'Success', description: 'Milestone deleted' });
    } catch (err) {
      console.error('Error deleting milestone:', err);
      toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
    }
  }, [fetchMilestones]);

  const assessRisk = useCallback(async (id: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('palantir-aip-agent', {
        body: { action: 'assess_earnout_risk', milestoneId: id, dealId }
      });
      if (error) throw error;
      if (data?.assessment) {
        await updateMilestone(id, {
          isAtRisk: data.assessment.isAtRisk,
          riskFactors: data.assessment.riskFactors,
        });
      }
      return data?.assessment;
    } catch (err) {
      console.error('Error assessing risk:', err);
      toast({ title: 'Error', description: 'Failed to assess risk', variant: 'destructive' });
      return null;
    }
  }, [dealId, updateMilestone]);

  const stats = {
    total: milestones.length,
    active: milestones.filter(m => m.status === 'active').length,
    achieved: milestones.filter(m => m.status === 'achieved').length,
    missed: milestones.filter(m => m.status === 'missed').length,
    atRisk: milestones.filter(m => m.isAtRisk).length,
    totalPayout: milestones.reduce((sum, m) => sum + m.payoutAmount, 0),
    earnedPayout: milestones.filter(m => m.status === 'achieved' || m.status === 'paid').reduce((sum, m) => sum + m.payoutAmount, 0),
  };

  return {
    milestones,
    isLoading,
    stats,
    fetchMilestones,
    addMilestone,
    updateMilestone,
    deleteMilestone,
    assessRisk,
  };
};
