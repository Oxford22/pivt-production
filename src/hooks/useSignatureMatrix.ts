import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { SignatureRequirement } from '@/lib/pe-law-firm/types';

export function useSignatureMatrix(dealId?: string) {
  const [requirements, setRequirements] = useState<SignatureRequirement[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const { toast } = useToast();

  const fetchRequirements = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await (supabase
        .from('signature_requirements' as any)
        .select('*')
        .eq('deal_id', dealId) as any)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setRequirements(data?.map((r: any) => ({
        id: r.id,
        dealId: r.deal_id,
        documentId: r.document_name, // Map document_name to documentId
        signerName: r.signer_name,
        signerRole: r.signer_role,
        signerEmail: r.signer_email,
        signatureOrder: 1, // Default since column doesn't exist
        status: (r.signature_status || 'not_sent') as SignatureRequirement['status'],
        sentAt: r.sent_at,
        viewedAt: null, // Not in schema
        signedAt: r.signed_at,
        docusignEnvelopeId: r.docusign_envelope_id,
        isBlocking: r.is_blocking,
        createdAt: r.created_at,
      })) || []);
    } catch (error) {
      console.error('Error fetching signature requirements:', error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const addRequirement = async (req: Partial<SignatureRequirement>) => {
    if (!dealId) return;
    try {
      const { error } = await (supabase.from('signature_requirements' as any) as any).insert({
        deal_id: dealId,
        document_name: req.documentId || 'Unnamed Document',
        signer_name: req.signerName,
        signer_role: req.signerRole,
        signer_email: req.signerEmail,
        is_blocking: req.isBlocking || false,
      });
      if (error) throw error;
      toast({ title: 'Success', description: 'Signature requirement added' });
      fetchRequirements();
    } catch (error) {
      console.error('Error adding requirement:', error);
      toast({ title: 'Error', description: 'Failed to add requirement', variant: 'destructive' });
    }
  };

  const sendForSignature = async (requirementIds: string[]) => {
    if (!dealId) return;
    setIsSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('docusign-send', {
        body: { dealId, requirementIds },
      });

      if (error) throw error;
      toast({ title: 'Success', description: `Sent ${requirementIds.length} documents for signature` });
      fetchRequirements();
      return data;
    } catch (error) {
      console.error('Error sending for signature:', error);
      toast({ title: 'Error', description: 'Failed to send for signature', variant: 'destructive' });
    } finally {
      setIsSending(false);
    }
  };

  const updateStatus = async (id: string, status: SignatureRequirement['status']) => {
    try {
      const updates: Record<string, unknown> = { signature_status: status };
      if (status === 'sent') updates.sent_at = new Date().toISOString();
      if (status === 'signed') updates.signed_at = new Date().toISOString();

      const { error } = await (supabase.from('signature_requirements' as any) as any).update(updates).eq('id', id);
      if (error) throw error;
      fetchRequirements();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const deleteRequirement = async (id: string) => {
    try {
      const { error } = await (supabase.from('signature_requirements' as any) as any).delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'Requirement removed' });
      fetchRequirements();
    } catch (error) {
      console.error('Error deleting:', error);
      toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
    }
  };

  useEffect(() => {
    fetchRequirements();
  }, [fetchRequirements]);

  // Group by document for matrix view
  const byDocument = requirements.reduce((acc, req) => {
    const docId = req.documentId || 'general';
    if (!acc[docId]) acc[docId] = [];
    acc[docId].push(req);
    return acc;
  }, {} as Record<string, SignatureRequirement[]>);

  // Group by signer
  const bySigner = requirements.reduce((acc, req) => {
    if (!acc[req.signerRole]) acc[req.signerRole] = [];
    acc[req.signerRole].push(req);
    return acc;
  }, {} as Record<string, SignatureRequirement[]>);

  const stats = {
    total: requirements.length,
    signed: requirements.filter(r => r.status === 'signed').length,
    pending: requirements.filter(r => ['not_sent', 'sent', 'viewed'].includes(r.status)).length,
    blocking: requirements.filter(r => r.isBlocking && r.status !== 'signed').length,
    declined: requirements.filter(r => r.status === 'declined').length,
  };

  return {
    requirements,
    byDocument,
    bySigner,
    isLoading,
    isSending,
    stats,
    addRequirement,
    sendForSignature,
    updateStatus,
    deleteRequirement,
    refresh: fetchRequirements,
  };
}
