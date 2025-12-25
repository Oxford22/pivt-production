import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { ChecklistItem, ChecklistTemplate } from '@/lib/pe-law-firm/types';

export function useClosingChecklist(dealId?: string) {
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [templates, setTemplates] = useState<ChecklistTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fetchItems = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await (supabase
        .from('closing_checklist_items' as any)
        .select('*')
        .eq('deal_id', dealId) as any)
        .order('priority', { ascending: true });

      if (error) throw error;
      setItems(data?.map(item => ({
        id: item.id,
        dealId: item.deal_id,
        templateItemId: item.template_item_id,
        itemName: item.item_name,
        category: item.category,
        responsibleParty: item.responsible_party,
        dueDate: item.due_date,
        status: item.status as ChecklistItem['status'],
        priority: item.priority,
        documentId: item.document_id,
        signatureRequired: item.signature_required,
        signatureStatus: item.signature_status as ChecklistItem['signatureStatus'],
        notes: item.notes,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
      })) || []);
    } catch (error) {
      console.error('Error fetching checklist items:', error);
      toast({ title: 'Error', description: 'Failed to load checklist items', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [dealId, toast]);

  const fetchTemplates = useCallback(async () => {
    try {
      const { data, error } = await (supabase
        .from('closing_checklist_templates' as any) as any)
        .select('*');

      if (error) throw error;
      setTemplates(data?.map(t => ({
        id: t.id,
        templateName: t.template_name,
        dealType: t.deal_type as ChecklistTemplate['dealType'],
        items: (t.items as unknown) as ChecklistTemplate['items'],
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      })) || []);
    } catch (error) {
      console.error('Error fetching templates:', error);
    }
  }, []);

  const addItem = async (item: Partial<ChecklistItem>) => {
    if (!dealId) return;
    try {
      const { error } = await (supabase.from('closing_checklist_items' as any) as any).insert({
        deal_id: dealId,
        item_name: item.itemName,
        category: item.category,
        responsible_party: item.responsibleParty,
        due_date: item.dueDate,
        priority: item.priority || 1,
        signature_required: item.signatureRequired || false,
      });
      if (error) throw error;
      toast({ title: 'Success', description: 'Checklist item added' });
      fetchItems();
    } catch (error) {
      console.error('Error adding item:', error);
      toast({ title: 'Error', description: 'Failed to add item', variant: 'destructive' });
    }
  };

  const updateItem = async (id: string, updates: Partial<ChecklistItem>) => {
    try {
      const { error } = await (supabase.from('closing_checklist_items' as any) as any).update({
        item_name: updates.itemName,
        category: updates.category,
        responsible_party: updates.responsibleParty,
        due_date: updates.dueDate,
        status: updates.status,
        priority: updates.priority,
        signature_status: updates.signatureStatus,
        notes: updates.notes,
      }).eq('id', id);
      if (error) throw error;
      fetchItems();
    } catch (error) {
      console.error('Error updating item:', error);
      toast({ title: 'Error', description: 'Failed to update item', variant: 'destructive' });
    }
  };

  const deleteItem = async (id: string) => {
    try {
      const { error } = await (supabase.from('closing_checklist_items' as any) as any).delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Item removed' });
      fetchItems();
    } catch (error) {
      console.error('Error deleting item:', error);
      toast({ title: 'Error', description: 'Failed to delete item', variant: 'destructive' });
    }
  };

  const applyTemplate = async (templateId: string, closingDate: Date) => {
    const template = templates.find(t => t.id === templateId);
    if (!template || !dealId) return;

    try {
      const itemsToInsert = template.items.map(item => ({
        deal_id: dealId,
        template_item_id: item.id,
        item_name: item.name,
        category: item.category,
        responsible_party: item.defaultResponsibleParty,
        priority: item.priority,
        signature_required: item.signatureRequired,
        due_date: item.daysBeforeClose 
          ? new Date(closingDate.getTime() - item.daysBeforeClose * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          : null,
      }));

      const { error } = await (supabase.from('closing_checklist_items' as any) as any).insert(itemsToInsert);
      if (error) throw error;
      toast({ title: 'Success', description: `Applied template with ${itemsToInsert.length} items` });
      fetchItems();
    } catch (error) {
      console.error('Error applying template:', error);
      toast({ title: 'Error', description: 'Failed to apply template', variant: 'destructive' });
    }
  };

  useEffect(() => {
    fetchItems();
    fetchTemplates();
  }, [fetchItems, fetchTemplates]);

  const stats = {
    total: items.length,
    completed: items.filter(i => i.status === 'completed').length,
    pending: items.filter(i => i.status === 'pending').length,
    blocked: items.filter(i => i.status === 'blocked').length,
    signaturesRequired: items.filter(i => i.signatureRequired).length,
    signaturesPending: items.filter(i => i.signatureRequired && i.signatureStatus !== 'signed').length,
  };

  return {
    items,
    templates,
    isLoading,
    stats,
    addItem,
    updateItem,
    deleteItem,
    applyTemplate,
    refresh: fetchItems,
  };
}
