import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { DocuSignEnvelope, DocuSignDocument, DocuSignRecipient, DocuSignEvent } from '@/lib/pe-law-firm/types';

export function useDocuSignEnvelopes(dealId?: string) {
  const [envelopes, setEnvelopes] = useState<DocuSignEnvelope[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  const fetchEnvelopes = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('docusign_envelopes')
        .select('*')
        .eq('deal_id', dealId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEnvelopes(data?.map(e => ({
        id: e.id,
        dealId: e.deal_id,
        envelopeId: e.envelope_id,
        status: e.status as DocuSignEnvelope['status'],
        subject: e.subject,
        message: e.message,
        documents: (e.documents as unknown) as DocuSignDocument[],
        recipients: (e.recipients as unknown) as DocuSignRecipient[],
        sentAt: e.sent_at,
        completedAt: e.completed_at,
        voidedAt: e.voided_at,
        webhookEvents: (e.webhook_events as unknown) as DocuSignEvent[],
        createdAt: e.created_at,
        updatedAt: e.updated_at,
      })) || []);
    } catch (error) {
      console.error('Error fetching envelopes:', error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const createEnvelope = async (config: {
    subject: string;
    message?: string;
    documentIds: string[];
    recipients: Array<{
      email: string;
      name: string;
      role: string;
      order?: number;
    }>;
  }) => {
    if (!dealId) return null;
    setIsCreating(true);
    try {
      const { data, error } = await supabase.functions.invoke('docusign-create-envelope', {
        body: { dealId, ...config },
      });

      if (error) throw error;

      toast({ title: 'Success', description: 'DocuSign envelope created' });
      fetchEnvelopes();
      return data;
    } catch (error) {
      console.error('Error creating envelope:', error);
      toast({ title: 'Error', description: 'Failed to create envelope', variant: 'destructive' });
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  const sendEnvelope = async (envelopeId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('docusign-send-envelope', {
        body: { envelopeId },
      });

      if (error) throw error;

      await supabase.from('docusign_envelopes').update({
        status: 'sent',
        sent_at: new Date().toISOString(),
      }).eq('envelope_id', envelopeId);

      toast({ title: 'Success', description: 'Envelope sent for signatures' });
      fetchEnvelopes();
      return data;
    } catch (error) {
      console.error('Error sending envelope:', error);
      toast({ title: 'Error', description: 'Failed to send envelope', variant: 'destructive' });
    }
  };

  const voidEnvelope = async (envelopeId: string, reason: string) => {
    try {
      const { error } = await supabase.functions.invoke('docusign-void-envelope', {
        body: { envelopeId, reason },
      });

      if (error) throw error;

      await supabase.from('docusign_envelopes').update({
        status: 'voided',
        voided_at: new Date().toISOString(),
      }).eq('envelope_id', envelopeId);

      toast({ title: 'Success', description: 'Envelope voided' });
      fetchEnvelopes();
    } catch (error) {
      console.error('Error voiding envelope:', error);
      toast({ title: 'Error', description: 'Failed to void envelope', variant: 'destructive' });
    }
  };

  const resendToRecipient = async (envelopeId: string, recipientEmail: string) => {
    try {
      const { error } = await supabase.functions.invoke('docusign-resend', {
        body: { envelopeId, recipientEmail },
      });

      if (error) throw error;
      toast({ title: 'Success', description: `Resent to ${recipientEmail}` });
    } catch (error) {
      console.error('Error resending:', error);
      toast({ title: 'Error', description: 'Failed to resend', variant: 'destructive' });
    }
  };

  const getEmbeddedSigningUrl = async (envelopeId: string, recipientEmail: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('docusign-embedded-signing', {
        body: { envelopeId, recipientEmail, returnUrl: window.location.href },
      });

      if (error) throw error;
      return data.signingUrl;
    } catch (error) {
      console.error('Error getting signing URL:', error);
      toast({ title: 'Error', description: 'Failed to get signing URL', variant: 'destructive' });
      return null;
    }
  };

  const downloadCompletedDocuments = async (envelopeId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('docusign-download', {
        body: { envelopeId },
      });

      if (error) throw error;
      
      // Trigger download
      if (data.downloadUrl) {
        window.open(data.downloadUrl, '_blank');
      }
      
      return data;
    } catch (error) {
      console.error('Error downloading:', error);
      toast({ title: 'Error', description: 'Failed to download documents', variant: 'destructive' });
    }
  };

  useEffect(() => {
    fetchEnvelopes();
  }, [fetchEnvelopes]);

  const stats = {
    total: envelopes.length,
    completed: envelopes.filter(e => e.status === 'completed').length,
    pending: envelopes.filter(e => ['created', 'sent', 'delivered'].includes(e.status)).length,
    declined: envelopes.filter(e => e.status === 'declined').length,
    voided: envelopes.filter(e => e.status === 'voided').length,
  };

  return {
    envelopes,
    isLoading,
    isCreating,
    stats,
    createEnvelope,
    sendEnvelope,
    voidEnvelope,
    resendToRecipient,
    getEmbeddedSigningUrl,
    downloadCompletedDocuments,
    refresh: fetchEnvelopes,
  };
}
