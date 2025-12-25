import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { PostClosingObligation, ObligationStatus, ObligationCategory, ObligationPriority, RecurrencePattern } from '@/lib/closing/types';

export const usePostClosingObligations = (dealId?: string) => {
  const [obligations, setObligations] = useState<PostClosingObligation[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchObligations = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('post_closing_obligations')
        .select('*')
        .eq('deal_id', dealId)
        .order('due_date', { ascending: true });

      if (error) throw error;
      setObligations((data || []).map(o => ({
        id: o.id,
        dealId: o.deal_id,
        obligationName: o.obligation_name,
        obligorParty: o.obligor_party,
        obligeeParty: o.obligee_party,
        category: o.category as ObligationCategory,
        dueDate: o.due_date,
        reminderDays: o.reminder_days || [30, 7, 1],
        status: o.status as ObligationStatus,
        completedDate: o.completed_date,
        evidenceDocumentId: o.evidence_document_id,
        recurring: o.recurring,
        recurrencePattern: o.recurrence_pattern as RecurrencePattern,
        priority: o.priority as ObligationPriority,
        notes: o.notes,
        createdAt: o.created_at,
        updatedAt: o.updated_at,
      })));
    } catch (err) {
      console.error('Error fetching obligations:', err);
      toast({ title: 'Error', description: 'Failed to load post-closing obligations', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const addObligation = useCallback(async (obligation: Partial<PostClosingObligation>) => {
    if (!dealId) return null;
    try {
      const { data, error } = await supabase
        .from('post_closing_obligations')
        .insert({
          deal_id: dealId,
          obligation_name: obligation.obligationName,
          obligor_party: obligation.obligorParty,
          obligee_party: obligation.obligeeParty,
          category: obligation.category,
          due_date: obligation.dueDate,
          reminder_days: obligation.reminderDays || [30, 7, 1],
          status: obligation.status || 'pending',
          recurring: obligation.recurring || false,
          recurrence_pattern: obligation.recurrencePattern,
          priority: obligation.priority || 'normal',
          notes: obligation.notes,
        })
        .select()
        .single();

      if (error) throw error;
      await fetchObligations();
      toast({ title: 'Success', description: 'Obligation added' });
      return data;
    } catch (err) {
      console.error('Error adding obligation:', err);
      toast({ title: 'Error', description: 'Failed to add obligation', variant: 'destructive' });
      return null;
    }
  }, [dealId, fetchObligations]);

  const updateObligation = useCallback(async (id: string, updates: Partial<PostClosingObligation>) => {
    try {
      const { error } = await supabase
        .from('post_closing_obligations')
        .update({
          obligation_name: updates.obligationName,
          obligor_party: updates.obligorParty,
          obligee_party: updates.obligeeParty,
          category: updates.category,
          due_date: updates.dueDate,
          reminder_days: updates.reminderDays,
          status: updates.status,
          completed_date: updates.status === 'completed' ? new Date().toISOString() : updates.completedDate,
          evidence_document_id: updates.evidenceDocumentId,
          recurring: updates.recurring,
          recurrence_pattern: updates.recurrencePattern,
          priority: updates.priority,
          notes: updates.notes,
        })
        .eq('id', id);

      if (error) throw error;
      await fetchObligations();
      toast({ title: 'Success', description: 'Obligation updated' });
    } catch (err) {
      console.error('Error updating obligation:', err);
      toast({ title: 'Error', description: 'Failed to update obligation', variant: 'destructive' });
    }
  }, [fetchObligations]);

  const deleteObligation = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('post_closing_obligations')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchObligations();
      toast({ title: 'Success', description: 'Obligation deleted' });
    } catch (err) {
      console.error('Error deleting obligation:', err);
      toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
    }
  }, [fetchObligations]);

  const markComplete = useCallback(async (id: string, evidenceDocumentId?: string) => {
    await updateObligation(id, { status: 'completed', evidenceDocumentId });
  }, [updateObligation]);

  // Calculate overdue items
  const today = new Date();
  const overdueObligations = obligations.filter(o => {
    if (o.status === 'completed') return false;
    if (!o.dueDate) return false;
    return new Date(o.dueDate) < today;
  });

  // Update overdue status
  const checkOverdue = useCallback(async () => {
    for (const o of overdueObligations) {
      if (o.status !== 'overdue') {
        await updateObligation(o.id, { status: 'overdue' });
      }
    }
  }, [overdueObligations, updateObligation]);

  const stats = {
    total: obligations.length,
    pending: obligations.filter(o => o.status === 'pending').length,
    inProgress: obligations.filter(o => o.status === 'in_progress').length,
    completed: obligations.filter(o => o.status === 'completed').length,
    overdue: overdueObligations.length,
    critical: obligations.filter(o => o.priority === 'critical' && o.status !== 'completed').length,
    recurring: obligations.filter(o => o.recurring).length,
  };

  // Group by due date (upcoming)
  const upcoming = obligations
    .filter(o => o.status !== 'completed' && o.dueDate)
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
    .slice(0, 10);

  return {
    obligations,
    isLoading,
    stats,
    upcoming,
    overdueObligations,
    fetchObligations,
    addObligation,
    updateObligation,
    deleteObligation,
    markComplete,
    checkOverdue,
  };
};
