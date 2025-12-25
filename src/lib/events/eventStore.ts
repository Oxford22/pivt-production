/**
 * PIVT Event Store Service - Stubbed implementation
 * Event-sourced deal lifecycle with immutable event logging
 */

export type DealEventType =
  | 'DEAL_CREATED'
  | 'DEAL_UPDATED'
  | 'DOCUMENT_UPLOADED'
  | 'DOCUMENT_PARSED'
  | 'DOCUMENT_VALIDATED'
  | 'DOCUMENT_REJECTED'
  | 'RECIPIENT_ADDED'
  | 'RECIPIENT_UPDATED'
  | 'RECIPIENT_REMOVED'
  | 'KYC_INITIATED'
  | 'KYC_COMPLETED'
  | 'KYC_FAILED'
  | 'KYC_EXPIRED'
  | 'BANK_DETAILS_SUBMITTED'
  | 'BANK_DETAILS_VERIFIED'
  | 'BANK_DETAILS_FLAGGED'
  | 'BANK_DETAILS_REJECTED'
  | 'DISCREPANCY_DETECTED'
  | 'DISCREPANCY_RESOLVED'
  | 'DISCREPANCY_DISMISSED'
  | 'APPROVAL_REQUESTED'
  | 'APPROVAL_GRANTED'
  | 'APPROVAL_DENIED'
  | 'DISBURSEMENT_INITIATED'
  | 'DISBURSEMENT_PENDING'
  | 'DISBURSEMENT_COMPLETED'
  | 'DISBURSEMENT_FAILED'
  | 'DISBURSEMENT_REVERSED'
  | 'PHASE_ADVANCED'
  | 'PHASE_REVERTED'
  | 'DEAL_CLOSED'
  | 'DEAL_CANCELLED'
  | 'DEAL_TERMINATED';

export interface DealEvent {
  id: string;
  dealId: string;
  eventType: DealEventType;
  eventData: Record<string, any>;
  createdBy: string | null;
  createdAt: string;
  sequenceNumber: number;
  aggregateVersion: number;
}

export interface DealCurrentState {
  dealId: string;
  currentPhase: DealPhase;
  phaseEnteredAt: string;
  totalDealValue: number | null;
  recipientsCount: number;
  verifiedRecipientsCount: number;
  pendingVerifications: number;
  blockedDisbursements: number;
  documentsUploaded: number;
  documentsValidated: number;
  discrepanciesOpen: number;
  discrepanciesResolved: number;
  approvalsReceived: number;
  approvalsRequired: number;
  disbursementsCompleted: number;
  disbursementsTotal: number;
  lastEventId: string | null;
  lastEventType: string | null;
  aggregateVersion: number;
  computedAt: string;
  partiesConfigured: boolean;
  dealValueSet: boolean;
  requiredDocumentsUploaded: boolean;
  allDocumentsParsed: boolean;
  discrepanciesResolvedFlag: boolean;
  recipientListFinalized: boolean;
  allRecipientsVerified: boolean;
  allBankDetailsValidated: boolean;
  allApprovalsReceived: boolean;
  signerThresholdMet: boolean;
  allDisbursementsInitiated: boolean;
  allDisbursementsConfirmed: boolean;
  fundsReconciled: boolean;
}

export type DealPhase =
  | 'SETUP'
  | 'DOCUMENT_INGESTION'
  | 'VALIDATION'
  | 'KYC_VERIFICATION'
  | 'APPROVAL'
  | 'EXECUTION'
  | 'SETTLEMENT'
  | 'COMPLETE'
  | 'CANCELLED';

// Stubbed Event Store Service
class EventStoreService {
  async applyEvent(
    dealId: string,
    eventType: DealEventType,
    eventData: Record<string, any>,
    userId?: string
  ): Promise<{ success: boolean; eventId?: string; error?: string }> {
    return { success: true, eventId: `event-${Date.now()}` };
  }

  async validateTransition(
    dealId: string,
    targetPhase: DealPhase
  ): Promise<{ valid: boolean; reason?: string }> {
    return { valid: true };
  }

  async getCurrentState(dealId: string): Promise<DealCurrentState | null> {
    return {
      dealId,
      currentPhase: 'SETUP',
      phaseEnteredAt: new Date().toISOString(),
      totalDealValue: null,
      recipientsCount: 0,
      verifiedRecipientsCount: 0,
      pendingVerifications: 0,
      blockedDisbursements: 0,
      documentsUploaded: 0,
      documentsValidated: 0,
      discrepanciesOpen: 0,
      discrepanciesResolved: 0,
      approvalsReceived: 0,
      approvalsRequired: 0,
      disbursementsCompleted: 0,
      disbursementsTotal: 0,
      lastEventId: null,
      lastEventType: null,
      aggregateVersion: 0,
      computedAt: new Date().toISOString(),
      partiesConfigured: false,
      dealValueSet: false,
      requiredDocumentsUploaded: false,
      allDocumentsParsed: false,
      discrepanciesResolvedFlag: false,
      recipientListFinalized: false,
      allRecipientsVerified: false,
      allBankDetailsValidated: false,
      allApprovalsReceived: false,
      signerThresholdMet: false,
      allDisbursementsInitiated: false,
      allDisbursementsConfirmed: false,
      fundsReconciled: false,
    };
  }

  async getEvents(
    dealId: string,
    options?: {
      fromSequence?: number;
      toSequence?: number;
      eventTypes?: DealEventType[];
      limit?: number;
    }
  ): Promise<DealEvent[]> {
    return [];
  }

  subscribeToEvents(dealId: string, callback: (event: DealEvent) => void): () => void {
    return () => {};
  }

  subscribeToState(dealId: string, callback: (state: DealCurrentState) => void): () => void {
    return () => {};
  }

  async createSnapshot(dealId: string): Promise<string> {
    return `snapshot-${Date.now()}`;
  }

  async rebuildState(dealId: string): Promise<void> {
    console.log('Rebuilding state for deal:', dealId);
  }
}

export const eventStore = new EventStoreService();
export default eventStore;
