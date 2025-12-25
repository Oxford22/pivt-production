import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { WireVerificationResult, VerifiedParty, RiskFlag } from '@/lib/pe-law-firm/types';

export function useWireVerification(dealId?: string) {
  const [verifications, setVerifications] = useState<WireVerificationResult[]>([]);
  const [verifiedParties, setVerifiedParties] = useState<VerifiedParty[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const { toast } = useToast();

  const fetchVerifications = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await (supabase
        .from('wire_verification_results' as any)
        .select('*')
        .eq('deal_id', dealId) as any)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVerifications(data?.map((v: any) => ({
        id: v.id,
        dealId: v.deal_id,
        recipientId: v.recipient_id,
        verifiedPartyId: v.verified_party_id,
        submittedBankName: v.submitted_bank_name,
        submittedRoutingNumber: v.submitted_routing_number,
        submittedAccountLastFour: v.submitted_account_last_four,
        matchScore: Number(v.match_score),
        verificationStatus: v.verification_status as WireVerificationResult['verificationStatus'],
        riskFlags: (v.risk_flags as unknown) as RiskFlag[],
        verifiedBy: v.verified_by,
        verifiedAt: v.verified_at,
        createdAt: v.created_at,
      })) || []);
    } catch (error) {
      console.error('Error fetching verifications:', error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const fetchVerifiedParties = useCallback(async () => {
    try {
      const { data, error } = await (supabase
        .from('verified_parties' as any)
        .select('*') as any)
        .order('party_name');

      if (error) throw error;
      setVerifiedParties(data?.map((p: any) => ({
        id: p.id,
        partyName: p.party_name,
        partyType: p.party_type,
        bankName: p.bank_name,
        routingNumber: p.routing_number,
        accountNumberHash: p.account_number_hash,
        swiftBic: p.swift_bic,
        verificationSource: p.verification_source,
        verifiedAt: p.verified_at,
        riskScore: p.risk_score,
        metadata: (p.metadata as Record<string, unknown>) || {},
        createdAt: p.created_at,
      })) || []);
    } catch (error) {
      console.error('Error fetching verified parties:', error);
    }
  }, []);

  const verifyWireInstructions = async (recipientId: string, bankDetails: {
    bankName: string;
    routingNumber: string;
    accountNumber: string;
  }) => {
    if (!dealId) return null;
    setIsVerifying(true);

    try {
      // Call edge function for AI-powered verification
      const { data, error } = await supabase.functions.invoke('verify-wire-instructions', {
        body: {
          dealId,
          recipientId,
          bankDetails,
        },
      });

      if (error) throw error;

      toast({
        title: data.verificationStatus === 'verified' ? 'Wire Verified' : 'Verification Alert',
        description: data.message || 'Wire instructions verification complete',
        variant: data.verificationStatus === 'verified' ? 'default' : 'destructive',
      });

      fetchVerifications();
      return data;
    } catch (error) {
      console.error('Error verifying wire:', error);
      toast({ title: 'Error', description: 'Wire verification failed', variant: 'destructive' });
      return null;
    } finally {
      setIsVerifying(false);
    }
  };

  const addVerifiedParty = async (party: Partial<VerifiedParty>) => {
    try {
      const { error } = await (supabase.from('verified_parties' as any) as any).insert({
        party_name: party.partyName,
        party_type: party.partyType,
        bank_name: party.bankName,
        routing_number: party.routingNumber,
        swift_bic: party.swiftBic,
        verification_source: party.verificationSource,
        verified_at: new Date().toISOString(),
      });
      if (error) throw error;
      toast({ title: 'Success', description: 'Verified party added' });
      fetchVerifiedParties();
    } catch (error) {
      console.error('Error adding verified party:', error);
      toast({ title: 'Error', description: 'Failed to add verified party', variant: 'destructive' });
    }
  };

  const manualApprove = async (verificationId: string) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await (supabase.from('wire_verification_results' as any) as any).update({
        verification_status: 'verified',
        verified_by: userData.user?.id,
        verified_at: new Date().toISOString(),
      }).eq('id', verificationId);
      if (error) throw error;
      toast({ title: 'Success', description: 'Wire manually approved' });
      fetchVerifications();
    } catch (error) {
      console.error('Error approving:', error);
      toast({ title: 'Error', description: 'Failed to approve', variant: 'destructive' });
    }
  };

  useEffect(() => {
    fetchVerifications();
    fetchVerifiedParties();
  }, [fetchVerifications, fetchVerifiedParties]);

  const stats = {
    total: verifications.length,
    verified: verifications.filter(v => v.verificationStatus === 'verified').length,
    pending: verifications.filter(v => v.verificationStatus === 'pending').length,
    alerts: verifications.filter(v => ['mismatch', 'fraud_alert'].includes(v.verificationStatus)).length,
    highRisk: verifications.filter(v => v.riskFlags?.some(f => f.severity === 'critical' || f.severity === 'high')).length,
  };

  return {
    verifications,
    verifiedParties,
    isLoading,
    isVerifying,
    stats,
    verifyWireInstructions,
    addVerifiedParty,
    manualApprove,
    refresh: fetchVerifications,
  };
}
