import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { IndemnificationClaim } from '@/lib/palantir/consideration-types';

export function useIndemnificationClaims(dealId?: string) {
  const [claims, setClaims] = useState<IndemnificationClaim[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchClaims = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('indemnification_claims')
        .select(`
          *,
          claiming_party:parties!indemnification_claims_claiming_party_id_fkey(name),
          indemnifying_party:parties!indemnification_claims_indemnifying_party_id_fkey(name)
        `)
        .eq('deal_id', dealId)
        .order('submission_date', { ascending: false });

      if (error) throw error;

      const mapped: IndemnificationClaim[] = (data || []).map(c => {
        const survivalExp = c.survival_expiration ? new Date(c.survival_expiration) : null;
        const daysUntilExpires = survivalExp ? Math.ceil((survivalExp.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : undefined;

        return {
          id: c.id,
          dealId: c.deal_id || '',
          escrowAccountId: c.escrow_account_id || undefined,
          claimType: c.claim_type as IndemnificationClaim['claimType'],
          claimCategory: c.claim_category || undefined,
          claimingPartyId: c.claiming_party_id || undefined,
          claimingPartyName: (c.claiming_party as any)?.name || undefined,
          indemnifyingPartyId: c.indemnifying_party_id || undefined,
          indemnifyingPartyName: (c.indemnifying_party as any)?.name || undefined,
          claimAmount: Number(c.claim_amount),
          approvedAmount: c.approved_amount ? Number(c.approved_amount) : undefined,
          claimDescription: c.claim_description,
          submissionDate: c.submission_date,
          responseDeadline: c.response_deadline || undefined,
          resolutionDate: c.resolution_date || undefined,
          status: c.status as IndemnificationClaim['status'],
          basketType: c.basket_type as IndemnificationClaim['basketType'],
          basketThreshold: c.basket_threshold ? Number(c.basket_threshold) : undefined,
          capType: c.cap_type as IndemnificationClaim['capType'],
          capAmount: c.cap_amount ? Number(c.cap_amount) : undefined,
          survivalPeriodMonths: c.survival_period_months || undefined,
          survivalExpiration: c.survival_expiration || undefined,
          supportingDocuments: c.supporting_documents || [],
          disputeNotes: c.dispute_notes || undefined,
          arbitrationRequired: c.arbitration_required ?? false,
          daysUntilSurvivalExpires: daysUntilExpires && daysUntilExpires > 0 ? daysUntilExpires : undefined,
          isWithinSurvival: daysUntilExpires ? daysUntilExpires > 0 : true,
        };
      });

      setClaims(mapped);
    } catch (err) {
      console.error('Error fetching claims:', err);
      toast.error('Failed to load indemnification claims');
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const submitClaim = useCallback(async (claim: Omit<IndemnificationClaim, 'id'>) => {
    try {
      const { error } = await supabase.from('indemnification_claims').insert({
        deal_id: claim.dealId,
        escrow_account_id: claim.escrowAccountId,
        claim_type: claim.claimType,
        claim_category: claim.claimCategory,
        claiming_party_id: claim.claimingPartyId,
        indemnifying_party_id: claim.indemnifyingPartyId,
        claim_amount: claim.claimAmount,
        claim_description: claim.claimDescription,
        submission_date: claim.submissionDate,
        response_deadline: claim.responseDeadline,
        basket_type: claim.basketType,
        basket_threshold: claim.basketThreshold,
        cap_type: claim.capType,
        cap_amount: claim.capAmount,
        survival_period_months: claim.survivalPeriodMonths,
        survival_expiration: claim.survivalExpiration,
        supporting_documents: claim.supportingDocuments,
        arbitration_required: claim.arbitrationRequired,
      });

      if (error) throw error;
      toast.success('Claim submitted');
      await fetchClaims();
    } catch (err) {
      console.error('Error submitting claim:', err);
      toast.error('Failed to submit claim');
    }
  }, [fetchClaims]);

  const updateClaimStatus = useCallback(async (id: string, status: IndemnificationClaim['status'], approvedAmount?: number, notes?: string) => {
    try {
      const updates: any = { status };
      if (approvedAmount !== undefined) updates.approved_amount = approvedAmount;
      if (notes) updates.dispute_notes = notes;
      if (status === 'approved' || status === 'rejected' || status === 'paid') {
        updates.resolution_date = new Date().toISOString().split('T')[0];
      }

      const { error } = await supabase
        .from('indemnification_claims')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      toast.success('Claim status updated');
      await fetchClaims();
    } catch (err) {
      console.error('Error updating claim:', err);
      toast.error('Failed to update claim');
    }
  }, [fetchClaims]);

  const calculateBasketUtilization = useCallback((basketThreshold: number) => {
    const totalApproved = claims
      .filter(c => c.status === 'approved' || c.status === 'paid')
      .reduce((sum, c) => sum + (c.approvedAmount || 0), 0);
    return basketThreshold > 0 ? (totalApproved / basketThreshold) * 100 : 0;
  }, [claims]);

  const calculateCapUtilization = useCallback((capAmount: number) => {
    const totalPaid = claims
      .filter(c => c.status === 'paid')
      .reduce((sum, c) => sum + (c.approvedAmount || 0), 0);
    return capAmount > 0 ? (totalPaid / capAmount) * 100 : 0;
  }, [claims]);

  const getTotalExposure = useCallback(() => {
    return claims
      .filter(c => c.status !== 'rejected' && c.status !== 'withdrawn')
      .reduce((sum, c) => sum + c.claimAmount, 0);
  }, [claims]);

  return {
    claims,
    isLoading,
    fetchClaims,
    submitClaim,
    updateClaimStatus,
    calculateBasketUtilization,
    calculateCapUtilization,
    getTotalExposure,
  };
}
