import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { ClosingBinderItem, BinderSection, BinderDocumentStatus } from '@/lib/closing/types';

export const useClosingBinder = (dealId?: string) => {
  const [items, setItems] = useState<ClosingBinderItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchItems = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('closing_binder_items')
        .select('*')
        .eq('deal_id', dealId)
        .order('sort_order', { ascending: true });

      if (error) throw error;
      setItems((data || []).map(i => ({
        id: i.id,
        dealId: i.deal_id,
        documentId: i.document_id,
        sectionNumber: i.section_number,
        sectionName: i.section_name,
        documentTitle: i.document_title,
        documentStatus: i.document_status as BinderDocumentStatus,
        responsibleParty: i.responsible_party,
        dueDate: i.due_date,
        notes: i.notes,
        sortOrder: i.sort_order,
        createdAt: i.created_at,
      })));
    } catch (err) {
      console.error('Error fetching binder items:', err);
      toast({ title: 'Error', description: 'Failed to load closing binder', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const addItem = useCallback(async (item: Partial<ClosingBinderItem>) => {
    if (!dealId) return null;
    try {
      const maxOrder = Math.max(0, ...items.map(i => i.sortOrder || 0));
      const { data, error } = await supabase
        .from('closing_binder_items')
        .insert({
          deal_id: dealId,
          document_id: item.documentId,
          section_number: item.sectionNumber,
          section_name: item.sectionName,
          document_title: item.documentTitle,
          document_status: item.documentStatus || 'pending',
          responsible_party: item.responsibleParty,
          due_date: item.dueDate,
          notes: item.notes,
          sort_order: item.sortOrder ?? maxOrder + 1,
        })
        .select()
        .single();

      if (error) throw error;
      await fetchItems();
      toast({ title: 'Success', description: 'Binder item added' });
      return data;
    } catch (err) {
      console.error('Error adding binder item:', err);
      toast({ title: 'Error', description: 'Failed to add binder item', variant: 'destructive' });
      return null;
    }
  }, [dealId, items, fetchItems]);

  const updateItem = useCallback(async (id: string, updates: Partial<ClosingBinderItem>) => {
    try {
      const { error } = await supabase
        .from('closing_binder_items')
        .update({
          section_number: updates.sectionNumber,
          section_name: updates.sectionName,
          document_title: updates.documentTitle,
          document_status: updates.documentStatus,
          responsible_party: updates.responsibleParty,
          due_date: updates.dueDate,
          notes: updates.notes,
          sort_order: updates.sortOrder,
          document_id: updates.documentId,
        })
        .eq('id', id);

      if (error) throw error;
      await fetchItems();
    } catch (err) {
      console.error('Error updating binder item:', err);
      toast({ title: 'Error', description: 'Failed to update', variant: 'destructive' });
    }
  }, [fetchItems]);

  const deleteItem = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('closing_binder_items')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchItems();
      toast({ title: 'Success', description: 'Item removed' });
    } catch (err) {
      console.error('Error deleting binder item:', err);
      toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
    }
  }, [fetchItems]);

  const reorderItems = useCallback(async (orderedIds: string[]) => {
    try {
      for (let i = 0; i < orderedIds.length; i++) {
        await supabase
          .from('closing_binder_items')
          .update({ sort_order: i + 1 })
          .eq('id', orderedIds[i]);
      }
      await fetchItems();
    } catch (err) {
      console.error('Error reordering:', err);
    }
  }, [fetchItems]);

  // Group items by section
  const sections: BinderSection[] = items.reduce((acc, item) => {
    const sectionNum = item.sectionNumber || '0';
    let section = acc.find(s => s.sectionNumber === sectionNum);
    if (!section) {
      section = { sectionNumber: sectionNum, sectionName: item.sectionName, items: [] };
      acc.push(section);
    }
    section.items.push(item);
    return acc;
  }, [] as BinderSection[]).sort((a, b) => a.sectionNumber.localeCompare(b.sectionNumber));

  const stats = {
    total: items.length,
    executed: items.filter(i => i.documentStatus === 'executed').length,
    final: items.filter(i => i.documentStatus === 'final').length,
    pending: items.filter(i => i.documentStatus === 'pending').length,
    sections: sections.length,
  };

  const generateBinderPDF = useCallback(async () => {
    toast({ title: 'Generating', description: 'Creating closing binder PDF...' });
    // PDF generation would be handled by edge function
    return null;
  }, []);

  return {
    items,
    sections,
    isLoading,
    stats,
    fetchItems,
    addItem,
    updateItem,
    deleteItem,
    reorderItems,
    generateBinderPDF,
  };
};
