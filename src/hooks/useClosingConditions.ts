import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { ClosingCondition, ClosingConditionStatus, ClosingConditionCategory, ConditionPriority } from '@/lib/closing/types';

export const useClosingConditions = (dealId?: string) => {
  const [conditions, setConditions] = useState<ClosingCondition[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchConditions = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('closing_conditions')
        .select('*')
        .eq('deal_id', dealId)
        .order('priority', { ascending: true });

      if (error) throw error;
      setConditions((data || []).map(c => ({
        id: c.id,
        dealId: c.deal_id,
        conditionName: c.condition_name,
        category: c.category as ClosingConditionCategory,
        responsibleParty: c.responsible_party,
        responsibleEmail: c.responsible_email,
        status: c.status as ClosingConditionStatus,
        dueDate: c.due_date,
        satisfiedDate: c.satisfied_date,
        priority: c.priority as ConditionPriority,
        notes: c.notes,
        evidenceDocumentId: c.evidence_document_id,
        aiConfidence: c.ai_confidence ? Number(c.ai_confidence) : undefined,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      })));
    } catch (err) {
      console.error('Error fetching conditions:', err);
      toast({ title: 'Error', description: 'Failed to load closing conditions', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const addCondition = useCallback(async (condition: Partial<ClosingCondition>) => {
    if (!dealId) return null;
    try {
      const { data, error } = await supabase
        .from('closing_conditions')
        .insert({
          deal_id: dealId,
          condition_name: condition.conditionName,
          category: condition.category,
          responsible_party: condition.responsibleParty,
          responsible_email: condition.responsibleEmail,
          status: condition.status || 'pending',
          due_date: condition.dueDate,
          priority: condition.priority || 2,
          notes: condition.notes,
          ai_confidence: condition.aiConfidence,
        })
        .select()
        .single();

      if (error) throw error;
      await fetchConditions();
      toast({ title: 'Success', description: 'Condition added' });
      return data;
    } catch (err) {
      console.error('Error adding condition:', err);
      toast({ title: 'Error', description: 'Failed to add condition', variant: 'destructive' });
      return null;
    }
  }, [dealId, fetchConditions]);

  const updateCondition = useCallback(async (id: string, updates: Partial<ClosingCondition>) => {
    try {
      const { error } = await supabase
        .from('closing_conditions')
        .update({
          condition_name: updates.conditionName,
          category: updates.category,
          responsible_party: updates.responsibleParty,
          responsible_email: updates.responsibleEmail,
          status: updates.status,
          due_date: updates.dueDate,
          satisfied_date: updates.status === 'satisfied' ? new Date().toISOString() : null,
          priority: updates.priority,
          notes: updates.notes,
          evidence_document_id: updates.evidenceDocumentId,
        })
        .eq('id', id);

      if (error) throw error;
      await fetchConditions();
      toast({ title: 'Success', description: 'Condition updated' });
    } catch (err) {
      console.error('Error updating condition:', err);
      toast({ title: 'Error', description: 'Failed to update condition', variant: 'destructive' });
    }
  }, [fetchConditions]);

  const deleteCondition = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('closing_conditions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchConditions();
      toast({ title: 'Success', description: 'Condition deleted' });
    } catch (err) {
      console.error('Error deleting condition:', err);
      toast({ title: 'Error', description: 'Failed to delete condition', variant: 'destructive' });
    }
  }, [fetchConditions]);

  const extractConditionsFromDocument = useCallback(async (documentContent: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('palantir-aip-agent', {
        body: { action: 'extract_closing_conditions', documentContent, dealId }
      });
      if (error) throw error;
      return data?.conditions || [];
    } catch (err) {
      console.error('Error extracting conditions:', err);
      toast({ title: 'Error', description: 'Failed to extract conditions with AI', variant: 'destructive' });
      return [];
    }
  }, [dealId]);

  const stats = {
    total: conditions.length,
    satisfied: conditions.filter(c => c.status === 'satisfied').length,
    pending: conditions.filter(c => c.status === 'pending').length,
    failed: conditions.filter(c => c.status === 'failed').length,
    critical: conditions.filter(c => c.priority === 1 && c.status !== 'satisfied').length,
  };

  return {
    conditions,
    isLoading,
    stats,
    fetchConditions,
    addCondition,
    updateCondition,
    deleteCondition,
    extractConditionsFromDocument,
  };
};
