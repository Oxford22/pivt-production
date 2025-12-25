import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { RolloverEquity, VestingMilestone } from '@/lib/palantir/consideration-types';

export function useRolloverEquity(dealId?: string) {
  const [equityPositions, setEquityPositions] = useState<RolloverEquity[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchEquity = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('rollover_equity')
        .select(`
          *,
          party:parties(name)
        `)
        .eq('deal_id', dealId)
        .order('ownership_percentage', { ascending: false });

      if (error) throw error;

      const mapped: RolloverEquity[] = (data || []).map(e => {
        const lockupEnd = e.lockup_end_date ? new Date(e.lockup_end_date) : null;
        const daysUntilLockup = lockupEnd ? Math.ceil((lockupEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : undefined;

        return {
          id: e.id,
          dealId: e.deal_id || '',
          partyId: e.party_id || undefined,
          partyName: (e.party as any)?.name || undefined,
          securityClass: e.security_class,
          shareCount: e.share_count,
          ownershipPercentage: Number(e.ownership_percentage || 0),
          rolloverValue: Number(e.rollover_value || 0),
          originalCostBasis: e.original_cost_basis ? Number(e.original_cost_basis) : undefined,
          vestingSchedule: e.vesting_schedule as unknown as VestingMilestone[] | undefined,
          vestingCliffMonths: e.vesting_cliff_months || undefined,
          accelerationTerms: e.acceleration_terms as RolloverEquity['accelerationTerms'],
          boardSeatRights: e.board_seat_rights ?? false,
          antiDilutionProtection: e.anti_dilution_protection as RolloverEquity['antiDilutionProtection'],
          tagAlongRights: e.tag_along_rights ?? false,
          dragAlongObligations: e.drag_along_obligations ?? false,
          lockupPeriodMonths: e.lockup_period_months || undefined,
          lockupEndDate: e.lockup_end_date || undefined,
          transferRestrictions: e.transfer_restrictions || undefined,
          status: e.status as RolloverEquity['status'],
          daysUntilLockupExpires: daysUntilLockup && daysUntilLockup > 0 ? daysUntilLockup : undefined,
        };
      });

      setEquityPositions(mapped);
    } catch (err) {
      console.error('Error fetching rollover equity:', err);
      toast.error('Failed to load rollover equity');
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const createEquityPosition = useCallback(async (equity: Omit<RolloverEquity, 'id'>) => {
    try {
      const { error } = await supabase.from('rollover_equity').insert({
        deal_id: equity.dealId,
        party_id: equity.partyId,
        security_class: equity.securityClass,
        share_count: equity.shareCount,
        ownership_percentage: equity.ownershipPercentage,
        rollover_value: equity.rolloverValue,
        original_cost_basis: equity.originalCostBasis,
        vesting_schedule: equity.vestingSchedule as any,
        vesting_cliff_months: equity.vestingCliffMonths,
        acceleration_terms: equity.accelerationTerms,
        board_seat_rights: equity.boardSeatRights,
        anti_dilution_protection: equity.antiDilutionProtection,
        tag_along_rights: equity.tagAlongRights,
        drag_along_obligations: equity.dragAlongObligations,
        lockup_period_months: equity.lockupPeriodMonths,
        lockup_end_date: equity.lockupEndDate,
        transfer_restrictions: equity.transferRestrictions,
        status: equity.status,
      });

      if (error) throw error;
      toast.success('Rollover equity position created');
      await fetchEquity();
    } catch (err) {
      console.error('Error creating rollover equity:', err);
      toast.error('Failed to create rollover equity');
    }
  }, [fetchEquity]);

  const updateEquityStatus = useCallback(async (id: string, status: RolloverEquity['status']) => {
    try {
      const { error } = await supabase
        .from('rollover_equity')
        .update({ status })
        .eq('id', id);

      if (error) throw error;
      toast.success('Equity status updated');
      await fetchEquity();
    } catch (err) {
      console.error('Error updating equity:', err);
      toast.error('Failed to update equity status');
    }
  }, [fetchEquity]);

  const calculateVestedPercentage = useCallback((equity: RolloverEquity): number => {
    if (!equity.vestingSchedule || equity.vestingSchedule.length === 0) {
      return 100; // Fully vested if no schedule
    }

    const now = new Date();
    let vestedPct = 0;

    for (const milestone of equity.vestingSchedule) {
      if (new Date(milestone.date) <= now) {
        vestedPct = Math.max(vestedPct, milestone.percentage);
      }
    }

    return vestedPct;
  }, []);

  const getTotalRolloverValue = useCallback(() => {
    return equityPositions.reduce((sum, e) => sum + e.rolloverValue, 0);
  }, [equityPositions]);

  return {
    equityPositions,
    isLoading,
    fetchEquity,
    createEquityPosition,
    updateEquityStatus,
    calculateVestedPercentage,
    getTotalRolloverValue,
  };
}
