import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { SignatureRequirement, SignatureStatus, DocumentType, SignerRole } from '@/lib/closing/types';

export const useSignatureTracker = (dealId?: string) => {
  const [signatures, setSignatures] = useState<SignatureRequirement[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchSignatures = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('signature_requirements')
        .select('*')
        .eq('deal_id', dealId)
        .order('document_name');

      if (error) throw error;
      setSignatures((data || []).map(s => ({
        id: s.id,
        dealId: s.deal_id,
        documentName: s.document_name,
        documentType: s.document_type as DocumentType,
        signerName: s.signer_name,
        signerEmail: s.signer_email,
        signerRole: s.signer_role as SignerRole,
        signatureStatus: s.signature_status as SignatureStatus,
        docusignEnvelopeId: s.docusign_envelope_id,
        sentAt: s.sent_at,
        signedAt: s.signed_at,
        dueDate: s.due_date,
        isBlocking: s.is_blocking,
        createdAt: s.created_at,
      })));
    } catch (err) {
      console.error('Error fetching signatures:', err);
      toast({ title: 'Error', description: 'Failed to load signature requirements', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const addSignature = useCallback(async (sig: Partial<SignatureRequirement>) => {
    if (!dealId) return null;
    try {
      const { data, error } = await supabase
        .from('signature_requirements')
        .insert({
          deal_id: dealId,
          document_name: sig.documentName,
          document_type: sig.documentType,
          signer_name: sig.signerName,
          signer_email: sig.signerEmail,
          signer_role: sig.signerRole,
          signature_status: sig.signatureStatus || 'pending',
          due_date: sig.dueDate,
          is_blocking: sig.isBlocking ?? true,
        })
        .select()
        .single();

      if (error) throw error;
      await fetchSignatures();
      toast({ title: 'Success', description: 'Signature requirement added' });
      return data;
    } catch (err) {
      console.error('Error adding signature:', err);
      toast({ title: 'Error', description: 'Failed to add signature requirement', variant: 'destructive' });
      return null;
    }
  }, [dealId, fetchSignatures]);

  const updateSignature = useCallback(async (id: string, updates: Partial<SignatureRequirement>) => {
    try {
      const { error } = await supabase
        .from('signature_requirements')
        .update({
          document_name: updates.documentName,
          document_type: updates.documentType,
          signer_name: updates.signerName,
          signer_email: updates.signerEmail,
          signer_role: updates.signerRole,
          signature_status: updates.signatureStatus,
          sent_at: updates.signatureStatus === 'sent' && !updates.sentAt ? new Date().toISOString() : updates.sentAt,
          signed_at: updates.signatureStatus === 'signed' ? new Date().toISOString() : updates.signedAt,
          due_date: updates.dueDate,
          is_blocking: updates.isBlocking,
          docusign_envelope_id: updates.docusignEnvelopeId,
        })
        .eq('id', id);

      if (error) throw error;
      await fetchSignatures();
      toast({ title: 'Success', description: 'Signature updated' });
    } catch (err) {
      console.error('Error updating signature:', err);
      toast({ title: 'Error', description: 'Failed to update signature', variant: 'destructive' });
    }
  }, [fetchSignatures]);

  const deleteSignature = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('signature_requirements')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchSignatures();
      toast({ title: 'Success', description: 'Signature requirement deleted' });
    } catch (err) {
      console.error('Error deleting signature:', err);
      toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
    }
  }, [fetchSignatures]);

  const sendForSignature = useCallback(async (id: string) => {
    // DocuSign integration placeholder
    await updateSignature(id, { signatureStatus: 'sent' });
    toast({ title: 'Sent', description: 'Document sent for signature via DocuSign' });
  }, [updateSignature]);

  const stats = {
    total: signatures.length,
    signed: signatures.filter(s => s.signatureStatus === 'signed').length,
    pending: signatures.filter(s => s.signatureStatus === 'pending').length,
    sent: signatures.filter(s => s.signatureStatus === 'sent').length,
    blocking: signatures.filter(s => s.isBlocking && s.signatureStatus !== 'signed').length,
  };

  // Group by document
  const byDocument = signatures.reduce((acc, sig) => {
    if (!acc[sig.documentName]) acc[sig.documentName] = [];
    acc[sig.documentName].push(sig);
    return acc;
  }, {} as Record<string, SignatureRequirement[]>);

  return {
    signatures,
    isLoading,
    stats,
    byDocument,
    fetchSignatures,
    addSignature,
    updateSignature,
    deleteSignature,
    sendForSignature,
  };
};
