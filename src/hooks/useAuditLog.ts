import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

interface AuditLogEntry {
  action_type: string;
  action_description: string;
  entity_type: string;
  entity_id: string;
  deal_id?: string;
  old_value?: any;
  new_value?: any;
  metadata?: any;
}

export function useAuditLog() {
  const { user } = useAuth();

  const logAction = async (entry: AuditLogEntry): Promise<boolean> => {
    if (!user?.id) {
      console.warn('[AuditLog] No user ID available for audit logging');
      return false;
    }

    try {
      const { error } = await supabase.functions.invoke('audit-logger', {
        body: {
          entry: {
            user_id: user.id,
            ...entry,
          },
        },
      });

      if (error) {
        console.error('[AuditLog] Error logging action:', error);
        return false;
      }

      return true;
    } catch (err) {
      console.error('[AuditLog] Error:', err);
      return false;
    }
  };

  const logBatch = async (entries: AuditLogEntry[]): Promise<boolean> => {
    if (!user?.id) {
      console.warn('[AuditLog] No user ID available for audit logging');
      return false;
    }

    try {
      const { error } = await supabase.functions.invoke('audit-logger', {
        body: {
          entries: entries.map(e => ({
            user_id: user.id,
            ...e,
          })),
        },
      });

      if (error) {
        console.error('[AuditLog] Error logging batch:', error);
        return false;
      }

      return true;
    } catch (err) {
      console.error('[AuditLog] Error:', err);
      return false;
    }
  };

  // Convenience methods for common actions
  const logPaymentInitiated = (paymentId: string, dealId: string, amount: number) =>
    logAction({
      action_type: 'payment_initiated',
      action_description: `Payment of $${amount.toLocaleString()} initiated`,
      entity_type: 'payment',
      entity_id: paymentId,
      deal_id: dealId,
      new_value: { amount, status: 'initiated' },
    });

  const logPaymentCompleted = (paymentId: string, dealId: string, amount: number) =>
    logAction({
      action_type: 'payment_completed',
      action_description: `Payment of $${amount.toLocaleString()} completed`,
      entity_type: 'payment',
      entity_id: paymentId,
      deal_id: dealId,
      new_value: { amount, status: 'completed' },
    });

  const logDealStatusChanged = (dealId: string, oldStatus: string, newStatus: string) =>
    logAction({
      action_type: 'deal_status_changed',
      action_description: `Deal status changed from ${oldStatus} to ${newStatus}`,
      entity_type: 'deal',
      entity_id: dealId,
      deal_id: dealId,
      old_value: { status: oldStatus },
      new_value: { status: newStatus },
    });

  const logKycStatusChanged = (partyId: string, dealId: string, oldStatus: string, newStatus: string) =>
    logAction({
      action_type: 'kyc_status_changed',
      action_description: `KYC status changed from ${oldStatus} to ${newStatus}`,
      entity_type: 'party',
      entity_id: partyId,
      deal_id: dealId,
      old_value: { kyc_status: oldStatus },
      new_value: { kyc_status: newStatus },
    });

  const logBlockerResolved = (blockerId: string, dealId: string, blockerType: string) =>
    logAction({
      action_type: 'blocker_resolved',
      action_description: `Blocker resolved: ${blockerType}`,
      entity_type: 'payment_blocker',
      entity_id: blockerId,
      deal_id: dealId,
      new_value: { resolved: true },
    });

  return {
    logAction,
    logBatch,
    logPaymentInitiated,
    logPaymentCompleted,
    logDealStatusChanged,
    logKycStatusChanged,
    logBlockerResolved,
  };
}
