import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { DealConsiderationSummary, ConsiderationPayment } from '@/lib/palantir/consideration-types';

export function useDealConsideration(dealId?: string) {
  const [summary, setSummary] = useState<DealConsiderationSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchConsideration = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      // Fetch deal basics
      const { data: deal } = await supabase
        .from('deals')
        .select('total_consideration, escrow_percentage')
        .eq('id', dealId)
        .single();

      // Fetch seller notes
      const { data: notes } = await supabase
        .from('seller_notes')
        .select('principal_amount, current_outstanding_principal')
        .eq('deal_id', dealId)
        .eq('status', 'active');

      // Fetch rollover equity
      const { data: equity } = await supabase
        .from('rollover_equity')
        .select('rollover_value')
        .eq('deal_id', dealId)
        .neq('status', 'liquidated');

      // Fetch earnouts
      const { data: earnouts } = await supabase
        .from('earnout_milestones')
        .select('payout_amount')
        .eq('deal_id', dealId);

      // Fetch upcoming payments
      const { data: notePayments } = await supabase
        .from('seller_note_payments')
        .select('id, scheduled_date, total_payment')
        .eq('status', 'scheduled')
        .gte('scheduled_date', new Date().toISOString().split('T')[0])
        .order('scheduled_date')
        .limit(10);

      const totalConsideration = Number(deal?.total_consideration || 0);
      const escrowPct = Number(deal?.escrow_percentage || 0);
      const escrowHoldback = totalConsideration * (escrowPct / 100);
      
      const sellerNotesTotal = (notes || []).reduce((sum, n) => sum + Number(n.principal_amount || 0), 0);
      const rolloverTotal = (equity || []).reduce((sum, e) => sum + Number(e.rollover_value || 0), 0);
      const earnoutTotal = (earnouts || []).reduce((sum, e) => sum + Number(e.payout_amount || 0), 0);
      
      const cashAtClose = totalConsideration - sellerNotesTotal - rolloverTotal - earnoutTotal;
      const netCash = cashAtClose - escrowHoldback;

      const upcomingPayments: ConsiderationPayment[] = (notePayments || []).map(p => ({
        id: p.id,
        type: 'seller_note' as const,
        description: 'Seller Note Payment',
        amount: Number(p.total_payment),
        scheduledDate: p.scheduled_date,
        status: 'scheduled',
      }));

      setSummary({
        dealId,
        cashAtClose,
        escrowHoldback,
        netCash,
        sellerNotesTotal,
        rolloverEquityTotal: rolloverTotal,
        earnoutTotal,
        totalConsideration,
        cashPercentage: totalConsideration > 0 ? (cashAtClose / totalConsideration) * 100 : 0,
        notesPercentage: totalConsideration > 0 ? (sellerNotesTotal / totalConsideration) * 100 : 0,
        equityPercentage: totalConsideration > 0 ? (rolloverTotal / totalConsideration) * 100 : 0,
        earnoutPercentage: totalConsideration > 0 ? (earnoutTotal / totalConsideration) * 100 : 0,
        upcomingPayments,
      });
    } catch (err) {
      console.error('Error fetching consideration:', err);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    fetchConsideration();
  }, [fetchConsideration]);

  return {
    summary,
    isLoading,
    refresh: fetchConsideration,
  };
}
