import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { FundsFlowItem, FundsFlowStatus, FundsFlowCategory, PaymentMethod } from '@/lib/closing/types';

export const useFundsFlow = (dealId?: string) => {
  const [items, setItems] = useState<FundsFlowItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [generatedMemo, setGeneratedMemo] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('funds_flow_items')
        .select('*')
        .eq('deal_id', dealId)
        .order('flow_order', { ascending: true });

      if (error) throw error;
      setItems((data || []).map(i => ({
        id: i.id,
        dealId: i.deal_id,
        flowOrder: i.flow_order,
        description: i.description,
        sourceAccount: i.source_account,
        destinationAccount: i.destination_account,
        amount: Number(i.amount),
        wireReference: i.wire_reference,
        paymentMethod: i.payment_method as PaymentMethod,
        category: i.category as FundsFlowCategory,
        status: i.status as FundsFlowStatus,
        notes: i.notes,
        createdAt: i.created_at,
      })));
    } catch (err) {
      console.error('Error fetching funds flow:', err);
      toast({ title: 'Error', description: 'Failed to load funds flow', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const addItem = useCallback(async (item: Partial<FundsFlowItem>) => {
    if (!dealId) return null;
    try {
      const maxOrder = Math.max(0, ...items.map(i => i.flowOrder));
      const { data, error } = await supabase
        .from('funds_flow_items')
        .insert({
          deal_id: dealId,
          flow_order: item.flowOrder ?? maxOrder + 1,
          description: item.description,
          source_account: item.sourceAccount,
          destination_account: item.destinationAccount,
          amount: item.amount,
          wire_reference: item.wireReference,
          payment_method: item.paymentMethod || 'wire',
          category: item.category,
          status: item.status || 'pending',
          notes: item.notes,
        })
        .select()
        .single();

      if (error) throw error;
      await fetchItems();
      toast({ title: 'Success', description: 'Funds flow item added' });
      return data;
    } catch (err) {
      console.error('Error adding funds flow item:', err);
      toast({ title: 'Error', description: 'Failed to add item', variant: 'destructive' });
      return null;
    }
  }, [dealId, items, fetchItems]);

  const updateItem = useCallback(async (id: string, updates: Partial<FundsFlowItem>) => {
    try {
      const { error } = await supabase
        .from('funds_flow_items')
        .update({
          flow_order: updates.flowOrder,
          description: updates.description,
          source_account: updates.sourceAccount,
          destination_account: updates.destinationAccount,
          amount: updates.amount,
          wire_reference: updates.wireReference,
          payment_method: updates.paymentMethod,
          category: updates.category,
          status: updates.status,
          notes: updates.notes,
        })
        .eq('id', id);

      if (error) throw error;
      await fetchItems();
    } catch (err) {
      console.error('Error updating funds flow item:', err);
      toast({ title: 'Error', description: 'Failed to update', variant: 'destructive' });
    }
  }, [fetchItems]);

  const deleteItem = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('funds_flow_items')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchItems();
      toast({ title: 'Success', description: 'Item removed' });
    } catch (err) {
      console.error('Error deleting funds flow item:', err);
      toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
    }
  }, [fetchItems]);

  const reorderItems = useCallback(async (orderedIds: string[]) => {
    try {
      for (let i = 0; i < orderedIds.length; i++) {
        await supabase
          .from('funds_flow_items')
          .update({ flow_order: i + 1 })
          .eq('id', orderedIds[i]);
      }
      await fetchItems();
    } catch (err) {
      console.error('Error reordering:', err);
    }
  }, [fetchItems]);

  const generateMemo = useCallback(async () => {
    if (!dealId) return null;
    try {
      const { data, error } = await supabase.functions.invoke('palantir-aip-agent', {
        body: { action: 'generate_funds_flow_memo', dealId, items }
      });
      if (error) throw error;
      setGeneratedMemo(data?.memo || null);
      toast({ title: 'Success', description: 'Funds flow memo generated' });
      return data?.memo;
    } catch (err) {
      console.error('Error generating memo:', err);
      toast({ title: 'Error', description: 'Failed to generate memo', variant: 'destructive' });
      return null;
    }
  }, [dealId, items]);

  const stats = {
    total: items.length,
    totalAmount: items.reduce((sum, i) => sum + i.amount, 0),
    pending: items.filter(i => i.status === 'pending').length,
    completed: items.filter(i => i.status === 'completed').length,
    byCategory: items.reduce((acc, i) => {
      const cat = i.category || 'other';
      acc[cat] = (acc[cat] || 0) + i.amount;
      return acc;
    }, {} as Record<string, number>),
  };

  return {
    items,
    isLoading,
    stats,
    generatedMemo,
    fetchItems,
    addItem,
    updateItem,
    deleteItem,
    reorderItems,
    generateMemo,
  };
};
