import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ScreeningResult {
  id: string;
  deal_id: string;
  party_id?: string;
  recipient_id?: string;
  screen_type: string;
  screened_name: string;
  screened_at: string;
  match_found: boolean;
  match_score?: number;
  matched_list?: string;
  matched_entity?: string;
  matched_program?: string;
  review_status: string;
  review_notes?: string;
  reviewed_by?: string;
  reviewed_at?: string;
}

interface ScreeningSummary {
  total: number;
  blocked: number;
  pending: number;
  cleared: number;
}

export function useOFACScreening(dealId?: string) {
  const [loading, setLoading] = useState(false);
  const [screenings, setScreenings] = useState<ScreeningResult[]>([]);
  const [summary, setSummary] = useState<ScreeningSummary | null>(null);
  const { toast } = useToast();

  const screenIndividual = async (name: string, options?: {
    partyId?: string;
    recipientId?: string;
    address?: string;
  }) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('continuous-ofac-screening', {
        body: { 
          action: 'screen_individual', 
          dealId,
          name,
          partyId: options?.partyId,
          recipientId: options?.recipientId,
          address: options?.address
        }
      });

      if (error) throw error;

      if (data.blocked) {
        toast({
          title: 'OFAC Match Found',
          description: `${name} matches a sanctioned entity`,
          variant: 'destructive'
        });
      } else if (data.requiresReview) {
        toast({
          title: 'Review Required',
          description: `Potential match found for ${name}`,
          variant: 'default'
        });
      }

      await fetchScreeningStatus();
      return data;
    } catch (error) {
      toast({
        title: 'Screening Failed',
        description: error instanceof Error ? error.message : 'Failed to perform screening',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const screenDeal = async () => {
    if (!dealId) return null;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('continuous-ofac-screening', {
        body: { action: 'screen_deal', dealId }
      });

      if (error) throw error;

      toast({
        title: 'Deal Screening Complete',
        description: `Screened ${data.totalScreened} entities. ${data.blocked} blocked, ${data.requiresReview} need review.`
      });

      await fetchScreeningStatus();
      return data;
    } catch (error) {
      toast({
        title: 'Screening Failed',
        description: error instanceof Error ? error.message : 'Failed to screen deal',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const preDisbursementCheck = async (recipientId: string) => {
    if (!dealId) return null;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('continuous-ofac-screening', {
        body: { action: 'pre_disbursement_check', dealId, recipientId }
      });

      if (error) throw error;

      if (data.blocked) {
        toast({
          title: 'Payment Blocked',
          description: 'Recipient matches OFAC sanctions list',
          variant: 'destructive'
        });
      }

      return data;
    } catch (error) {
      toast({
        title: 'Check Failed',
        description: error instanceof Error ? error.message : 'Failed to perform pre-disbursement check',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const reviewMatch = async (screeningId: string, decision: 'cleared' | 'blocked', notes?: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('continuous-ofac-screening', {
        body: { 
          action: 'review_match', 
          screeningId, 
          decision,
          reviewNotes: notes
        }
      });

      if (error) throw error;

      toast({
        title: 'Review Submitted',
        description: `Entity has been ${decision}`
      });

      await fetchScreeningStatus();
      return data;
    } catch (error) {
      toast({
        title: 'Review Failed',
        description: error instanceof Error ? error.message : 'Failed to submit review',
        variant: 'destructive'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const fetchScreeningStatus = async () => {
    if (!dealId) return;

    try {
      const { data, error } = await supabase.functions.invoke('continuous-ofac-screening', {
        body: { action: 'get_screening_status', dealId }
      });

      if (error) throw error;

      setScreenings(data.screenings || []);
      setSummary(data.summary);
    } catch (error) {
      console.error('Error fetching screening status:', error);
    }
  };

  useEffect(() => {
    if (dealId) {
      fetchScreeningStatus();
    }
  }, [dealId]);

  return {
    loading,
    screenings,
    summary,
    screenIndividual,
    screenDeal,
    preDisbursementCheck,
    reviewMatch,
    fetchScreeningStatus
  };
}
