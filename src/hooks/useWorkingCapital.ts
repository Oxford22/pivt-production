import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { WorkingCapitalAdjustment, WorkingCapitalLineItem, WorkingCapitalStatus, CalculationMethodology } from '@/lib/closing/types';

export const useWorkingCapital = (dealId?: string) => {
  const [adjustment, setAdjustment] = useState<WorkingCapitalAdjustment | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchAdjustment = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('working_capital_adjustments')
        .select('*')
        .eq('deal_id', dealId)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setAdjustment({
          id: data.id,
          dealId: data.deal_id,
          targetWorkingCapital: data.target_working_capital ? Number(data.target_working_capital) : undefined,
          estimatedWorkingCapital: data.estimated_working_capital ? Number(data.estimated_working_capital) : undefined,
          actualWorkingCapital: data.actual_working_capital ? Number(data.actual_working_capital) : undefined,
          adjustmentAmount: data.adjustment_amount ? Number(data.adjustment_amount) : undefined,
          calculationMethodology: data.calculation_methodology as CalculationMethodology,
          measurementDate: data.measurement_date,
          disputeDeadline: data.dispute_deadline,
          status: data.status as WorkingCapitalStatus,
          lineItems: (data.line_items as unknown as WorkingCapitalLineItem[]) || [],
          accountantReviewDate: data.accountant_review_date,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        });
      }
    } catch (err) {
      console.error('Error fetching working capital:', err);
      toast({ title: 'Error', description: 'Failed to load working capital data', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const createOrUpdate = useCallback(async (data: Partial<WorkingCapitalAdjustment>) => {
    if (!dealId) return null;
    try {
      const payload = {
        deal_id: dealId,
        target_working_capital: data.targetWorkingCapital,
        estimated_working_capital: data.estimatedWorkingCapital,
        actual_working_capital: data.actualWorkingCapital,
        adjustment_amount: data.adjustmentAmount,
        calculation_methodology: data.calculationMethodology,
        measurement_date: data.measurementDate,
        dispute_deadline: data.disputeDeadline,
        status: data.status,
        line_items: JSON.parse(JSON.stringify(data.lineItems || [])),
        accountant_review_date: data.accountantReviewDate,
      };

      if (adjustment?.id) {
        const { error } = await supabase
          .from('working_capital_adjustments')
          .update(payload)
          .eq('id', adjustment.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('working_capital_adjustments')
          .insert(payload);
        if (error) throw error;
      }

      await fetchAdjustment();
      toast({ title: 'Success', description: 'Working capital updated' });
    } catch (err) {
      console.error('Error saving working capital:', err);
      toast({ title: 'Error', description: 'Failed to save', variant: 'destructive' });
    }
  }, [dealId, adjustment, fetchAdjustment]);

  const addLineItem = useCallback(async (item: WorkingCapitalLineItem) => {
    if (!adjustment) return;
    const newItems = [...adjustment.lineItems, item];
    await createOrUpdate({ lineItems: newItems });
  }, [adjustment, createOrUpdate]);

  const updateLineItem = useCallback(async (index: number, item: WorkingCapitalLineItem) => {
    if (!adjustment) return;
    const newItems = [...adjustment.lineItems];
    newItems[index] = item;
    await createOrUpdate({ lineItems: newItems });
  }, [adjustment, createOrUpdate]);

  const removeLineItem = useCallback(async (index: number) => {
    if (!adjustment) return;
    const newItems = adjustment.lineItems.filter((_, i) => i !== index);
    await createOrUpdate({ lineItems: newItems });
  }, [adjustment, createOrUpdate]);

  const calculateAdjustment = useCallback(() => {
    if (!adjustment) return 0;
    const target = adjustment.targetWorkingCapital || 0;
    const actual = adjustment.actualWorkingCapital || adjustment.estimatedWorkingCapital || 0;
    return actual - target;
  }, [adjustment]);

  const initiateDispute = useCallback(async (notes: string) => {
    await createOrUpdate({ status: 'disputed' });
    toast({ title: 'Dispute Initiated', description: 'Working capital dispute has been filed' });
  }, [createOrUpdate]);

  const finalizeAdjustment = useCallback(async () => {
    const adj = calculateAdjustment();
    await createOrUpdate({ status: 'final', adjustmentAmount: adj });
    toast({ title: 'Finalized', description: `Working capital adjustment finalized: $${adj.toLocaleString()}` });
  }, [calculateAdjustment, createOrUpdate]);

  return {
    adjustment,
    isLoading,
    fetchAdjustment,
    createOrUpdate,
    addLineItem,
    updateLineItem,
    removeLineItem,
    calculateAdjustment,
    initiateDispute,
    finalizeAdjustment,
  };
};
