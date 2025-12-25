/**
 * PIVT Demo Store
 * State management for the live demo experience
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ============ Types ============

export interface DemoDocument {
  id: string;
  filename: string;
  type: 'cap_table' | 'payout_schedule' | 'spa' | 'wire_instructions' | 'w9' | 'loi' | 'ic_memo' | 'other';
  uploadedAt: Date;
  processingStatus: 'pending' | 'processing' | 'completed' | 'failed';
  extractionConfidence: number;
  extractedData?: ExtractedData;
}

export interface ExtractedData {
  fields: ExtractedField[];
  recipients: ExtractedRecipient[];
  amounts: ExtractedAmount[];
  processingTimeMs: number;
}

export interface ExtractedField {
  fieldName: string;
  value: string | number;
  confidence: number;
  sourceLocation: string;
  needsReview: boolean;
}

export interface ExtractedRecipient {
  id: string;
  name: string;
  entityType: 'individual' | 'corporation' | 'trust' | 'llc' | 'partnership';
  role?: string;
  ownershipPercentage?: number;
  shareCount?: number;
  grossAmount?: number;
  netAmount?: number;
  confidence: number;
}

export interface ExtractedAmount {
  description: string;
  value: number;
  currency: string;
  confidence: number;
}

export interface DemoDiscrepancy {
  id: string;
  type: 'name_mismatch' | 'amount_variance' | 'amount_mismatch' | 'date_mismatch' | 'missing_recipient' | 'bank_mismatch' | 'missing_document' | 'compliance_flag';
  severity: 'critical' | 'high' | 'medium' | 'low';
  source1: {
    documentName: string;
    documentType: string;
    field: string;
    value: string | number;
    location: string;
  };
  source2: {
    documentName: string;
    documentType: string;
    field: string;
    value: string | number | null;
    location: string;
  };
  impactDescription: string;
  potentialConsequence: string;
  suggestedResolution: string;
  isResolved: boolean;
  resolution?: {
    resolvedValue?: string | number;
    resolvedBy: string;
    resolvedAt: Date;
    justification: string;
    approvedBy?: string;
  };
}

export interface DemoRecipient {
  id: string;
  legalName: string;
  entityType: 'individual' | 'corporation' | 'trust' | 'llc' | 'partnership' | 'escrow';
  role?: string;
  ownershipPercentage: number;
  shareCount: number;
  grossPayment: number;
  escrowHoldback: number;
  taxWithholding: number;
  netPayment: number;
  verificationStatus: {
    identity: 'pending' | 'verified' | 'failed';
    bank: 'pending' | 'verified' | 'flagged';
    sanctions: 'pending' | 'clear' | 'flagged';
    documents: 'pending' | 'partial' | 'complete';
  };
  bankAccount?: {
    bankName: string;
    accountHolder: string;
    routingNumber: string;
    accountNumber: string;
  };
}

export interface DemoAuditEvent {
  id: string;
  timestamp: Date;
  actor: string;
  action: string;
  category: 'document' | 'recipient' | 'discrepancy' | 'verification' | 'system';
  details: string;
  entityId?: string;
  entityType?: string;
  hash: string;
}

export interface DemoDeal {
  id: string;
  name: string;
  type: 'stock_purchase' | 'merger' | 'asset_sale';
  description: string;
  purchasePrice: number;
  escrowAmount: number;
  phase: string;
  status: 'on_track' | 'needs_attention' | 'blocked';
  buyer: { name: string; counsel: string };
  seller: { name: string; counsel: string };
}

export interface Resolution {
  discrepancyId: string;
  resolvedValue: string | number;
  justification: string;
}

// ============ Demo State ============

interface DemoState {
  // Session
  sessionId: string;
  startedAt: Date | null;
  currentStep: number;
  totalSteps: number;
  
  // Demo data
  deal: DemoDeal | null;
  documents: DemoDocument[];
  discrepancies: DemoDiscrepancy[];
  recipients: DemoRecipient[];
  auditEvents: DemoAuditEvent[];
  
  // Metrics
  elapsedTimeSeconds: number;
  actionsCompleted: number;
  
  // Timer
  timerInterval: NodeJS.Timeout | null;
  
  // Actions
  startDemo: () => void;
  resetDemo: () => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (step: number) => void;
  
  // Data actions
  setDeal: (deal: DemoDeal) => void;
  addDocument: (doc: DemoDocument) => void;
  updateDocumentStatus: (docId: string, status: DemoDocument['processingStatus'], extractedData?: ExtractedData) => void;
  setDiscrepancies: (discrepancies: DemoDiscrepancy[]) => void;
  resolveDiscrepancy: (id: string, resolution: Omit<Resolution, 'discrepancyId'>) => void;
  setRecipients: (recipients: DemoRecipient[]) => void;
  addAuditEvent: (event: Omit<DemoAuditEvent, 'id' | 'timestamp' | 'hash'>) => void;
  
  // Timer actions
  startTimer: () => void;
  stopTimer: () => void;
  
  // Computed
  getResolvedCount: () => number;
  getUnresolvedCount: () => number;
  getVerifiedRecipientCount: () => number;
}

// ============ Store Implementation ============

const generateId = () => Math.random().toString(36).substr(2, 9);
const generateHash = () => Math.random().toString(36).substr(2, 16) + Math.random().toString(36).substr(2, 16);

export const useDemoStore = create<DemoState>()(
  persist(
    (set, get) => ({
      // Initial state
      sessionId: generateId(),
      startedAt: null,
      currentStep: 1,
      totalSteps: 5,
      deal: null,
      documents: [],
      discrepancies: [],
      recipients: [],
      auditEvents: [],
      elapsedTimeSeconds: 0,
      actionsCompleted: 0,
      timerInterval: null,
      
      // Session actions
      startDemo: () => {
        const state = get();
        if (!state.startedAt) {
          set({
            sessionId: generateId(),
            startedAt: new Date(),
            currentStep: 1,
            elapsedTimeSeconds: 0,
            actionsCompleted: 0,
          });
          get().startTimer();
          get().addAuditEvent({
            actor: 'System',
            action: 'Demo session started',
            category: 'system',
            details: 'User initiated live demo experience',
          });
        }
      },
      
      resetDemo: () => {
        const state = get();
        if (state.timerInterval) {
          clearInterval(state.timerInterval);
        }
        set({
          sessionId: generateId(),
          startedAt: null,
          currentStep: 1,
          deal: null,
          documents: [],
          discrepancies: [],
          recipients: [],
          auditEvents: [],
          elapsedTimeSeconds: 0,
          actionsCompleted: 0,
          timerInterval: null,
        });
      },
      
      nextStep: () => {
        const state = get();
        if (state.currentStep < state.totalSteps) {
          set({ currentStep: state.currentStep + 1 });
          get().addAuditEvent({
            actor: 'User',
            action: `Advanced to step ${state.currentStep + 1}`,
            category: 'system',
            details: `Demo progress: Step ${state.currentStep + 1} of ${state.totalSteps}`,
          });
        }
      },
      
      prevStep: () => {
        const state = get();
        if (state.currentStep > 1) {
          set({ currentStep: state.currentStep - 1 });
        }
      },
      
      goToStep: (step: number) => {
        const state = get();
        if (step >= 1 && step <= state.totalSteps) {
          set({ currentStep: step });
        }
      },
      
      // Data actions
      setDeal: (deal) => set({ deal }),
      
      addDocument: (doc) => {
        set((state) => ({
          documents: [...state.documents, doc],
          actionsCompleted: state.actionsCompleted + 1,
        }));
        get().addAuditEvent({
          actor: 'User',
          action: `Uploaded document "${doc.filename}"`,
          category: 'document',
          details: `Document type: ${doc.type}`,
          entityId: doc.id,
          entityType: 'document',
        });
      },
      
      updateDocumentStatus: (docId, status, extractedData) => {
        set((state) => ({
          documents: state.documents.map((doc) =>
            doc.id === docId
              ? { ...doc, processingStatus: status, extractedData }
              : doc
          ),
        }));
        if (status === 'completed') {
          get().addAuditEvent({
            actor: 'System',
            action: 'Document processing completed',
            category: 'document',
            details: `Extraction confidence: ${extractedData?.fields?.[0]?.confidence || 0}%`,
            entityId: docId,
            entityType: 'document',
          });
        }
      },
      
      setDiscrepancies: (discrepancies) => {
        set({ discrepancies });
        get().addAuditEvent({
          actor: 'System',
          action: `Detected ${discrepancies.length} discrepancies`,
          category: 'discrepancy',
          details: `Critical: ${discrepancies.filter(d => d.severity === 'critical').length}, High: ${discrepancies.filter(d => d.severity === 'high').length}`,
        });
      },
      
      resolveDiscrepancy: (id, resolution) => {
        set((state) => ({
          discrepancies: state.discrepancies.map((d) =>
            d.id === id
              ? {
                  ...d,
                  isResolved: true,
                  resolution: {
                    ...resolution,
                    resolvedBy: 'Demo User',
                    resolvedAt: new Date(),
                  },
                }
              : d
          ),
          actionsCompleted: state.actionsCompleted + 1,
        }));
        const discrepancy = get().discrepancies.find((d) => d.id === id);
        get().addAuditEvent({
          actor: 'Demo User',
          action: `Resolved ${discrepancy?.type || 'discrepancy'}`,
          category: 'discrepancy',
          details: `Resolution: ${resolution.justification}`,
          entityId: id,
          entityType: 'discrepancy',
        });
      },
      
      setRecipients: (recipients) => set({ recipients }),
      
      addAuditEvent: (event) => {
        const newEvent: DemoAuditEvent = {
          ...event,
          id: generateId(),
          timestamp: new Date(),
          hash: generateHash(),
        };
        set((state) => ({
          auditEvents: [newEvent, ...state.auditEvents],
        }));
      },
      
      // Timer actions
      startTimer: () => {
        const interval = setInterval(() => {
          set((state) => ({
            elapsedTimeSeconds: state.elapsedTimeSeconds + 1,
          }));
        }, 1000);
        set({ timerInterval: interval });
      },
      
      stopTimer: () => {
        const state = get();
        if (state.timerInterval) {
          clearInterval(state.timerInterval);
          set({ timerInterval: null });
        }
      },
      
      // Computed
      getResolvedCount: () => {
        return get().discrepancies.filter((d) => d.isResolved).length;
      },
      
      getUnresolvedCount: () => {
        return get().discrepancies.filter((d) => !d.isResolved).length;
      },
      
      getVerifiedRecipientCount: () => {
        return get().recipients.filter(
          (r) =>
            r.verificationStatus.identity === 'verified' &&
            r.verificationStatus.bank === 'verified' &&
            r.verificationStatus.sanctions === 'clear'
        ).length;
      },
    }),
    {
      name: 'pivt-demo-storage',
      partialize: (state) => ({
        sessionId: state.sessionId,
        startedAt: state.startedAt,
        currentStep: state.currentStep,
        deal: state.deal,
        documents: state.documents,
        discrepancies: state.discrepancies,
        recipients: state.recipients,
        auditEvents: state.auditEvents,
        elapsedTimeSeconds: state.elapsedTimeSeconds,
        actionsCompleted: state.actionsCompleted,
      }),
    }
  )
);

// ============ Helpers ============

export function formatElapsedTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getSeverityColor(severity: DemoDiscrepancy['severity']): string {
  switch (severity) {
    case 'critical':
      return 'text-red-600 bg-red-50 border-red-200';
    case 'high':
      return 'text-orange-600 bg-orange-50 border-orange-200';
    case 'medium':
      return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    case 'low':
      return 'text-blue-600 bg-blue-50 border-blue-200';
    default:
      return 'text-gray-600 bg-gray-50 border-gray-200';
  }
}

export function getVerificationStatusColor(status: string): string {
  switch (status) {
    case 'verified':
    case 'clear':
    case 'complete':
      return 'text-green-600';
    case 'pending':
    case 'partial':
      return 'text-yellow-600';
    case 'failed':
    case 'flagged':
      return 'text-red-600';
    default:
      return 'text-gray-600';
  }
}
