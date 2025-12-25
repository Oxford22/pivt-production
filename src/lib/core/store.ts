/**
 * PIVT Global Store
 * Centralized state management with persistence and real-time sync
 */

import { create } from 'zustand';
import { persist, subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { DealStateMachine, DealPhase, DealStateContext } from './dealStateMachine';

// ============ Types ============

export interface Recipient {
  id: string;
  dealId: string;
  name: string;
  email: string;
  type: 'founder' | 'investor' | 'employee' | 'advisor' | 'entity';
  shareClass: string;
  shares: number;
  ownershipPercent: number;
  grossAmount: number;
  escrowHoldback: number;
  taxWithholding: number;
  netAmount: number;
  kycStatus: 'not_started' | 'pending' | 'in_review' | 'approved' | 'rejected';
  bankVerified: boolean;
  bankAccountId?: string;
  paymentStatus: 'pending' | 'queued' | 'processing' | 'completed' | 'failed';
  wireReference?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  id: string;
  dealId: string;
  name: string;
  type: 'cap_table' | 'funds_flow' | 'spa' | 'closing_statement' | 'tax_form' | 'kyc' | 'other';
  status: 'uploaded' | 'processing' | 'extracted' | 'validated' | 'error';
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  extractedData?: Record<string, any>;
  validationErrors?: string[];
  uploadedBy: string;
  uploadedAt: string;
}

export interface FundsFlowItem {
  id: string;
  dealId: string;
  recipientId: string;
  recipientName: string;
  lineType: 'gross_proceeds' | 'escrow' | 'tax' | 'adjustment' | 'net_proceeds';
  amount: number;
  description: string;
  status: 'draft' | 'approved' | 'disbursed';
  wireInstructions?: WireInstructions;
}

export interface WireInstructions {
  bankName: string;
  accountNumber: string;
  routingNumber: string;
  accountType: 'checking' | 'savings';
  beneficiaryName: string;
  swiftCode?: string;
  iban?: string;
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  dealId?: string;
  recipientId?: string;
  actionUrl?: string;
  read: boolean;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  dealId: string;
  action: string;
  actor: string;
  actorType: 'user' | 'system' | 'automation';
  entityType: string;
  entityId: string;
  previousValue?: any;
  newValue?: any;
  metadata?: Record<string, any>;
  timestamp: string;
  ipAddress?: string;
}

export interface Deal {
  id: string;
  name: string;
  codeName: string;
  status: DealPhase;
  dealType: 'acquisition' | 'merger' | 'carveout' | 'take_private';
  buyerName: string;
  targetCompany: string;
  totalConsideration: number;
  perSharePrice: number;
  escrowPercentage: number;
  escrowPeriodMonths: number;
  closingDate: string;
  createdAt: string;
  updatedAt: string;
  stateMachine?: DealStateContext;
}

// ============ Store State ============

interface PIVTState {
  // Current user
  currentUser: {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'deal_lead' | 'analyst' | 'viewer';
    organizationId: string;
  } | null;

  // Deals
  deals: Record<string, Deal>;
  selectedDealId: string | null;
  dealStateMachines: Record<string, DealStateMachine>;

  // Recipients
  recipients: Record<string, Recipient>;
  recipientsByDeal: Record<string, string[]>;

  // Documents
  documents: Record<string, Document>;
  documentsByDeal: Record<string, string[]>;

  // Funds Flow
  fundsFlowItems: Record<string, FundsFlowItem>;
  fundsFlowByDeal: Record<string, string[]>;

  // Notifications
  notifications: Notification[];
  unreadCount: number;

  // Audit Log
  auditLog: AuditEntry[];

  // UI State
  sidebarCollapsed: boolean;
  activeView: string;
  isLoading: boolean;
  error: string | null;

  // Sync State
  lastSyncAt: string | null;
  pendingChanges: number;
  isOnline: boolean;
}

interface PIVTActions {
  // User
  setCurrentUser: (user: PIVTState['currentUser']) => void;
  logout: () => void;

  // Deals
  setDeals: (deals: Deal[]) => void;
  addDeal: (deal: Deal) => void;
  updateDeal: (dealId: string, updates: Partial<Deal>) => void;
  deleteDeal: (dealId: string) => void;
  selectDeal: (dealId: string | null) => void;
  transitionDeal: (dealId: string, event: string) => { success: boolean; error?: string };

  // Recipients
  setRecipients: (dealId: string, recipients: Recipient[]) => void;
  addRecipient: (recipient: Recipient) => void;
  updateRecipient: (recipientId: string, updates: Partial<Recipient>) => void;
  deleteRecipient: (recipientId: string) => void;
  updateRecipientKYC: (recipientId: string, status: Recipient['kycStatus']) => void;
  updateRecipientPayment: (recipientId: string, status: Recipient['paymentStatus'], wireRef?: string) => void;

  // Documents
  setDocuments: (dealId: string, documents: Document[]) => void;
  addDocument: (document: Document) => void;
  updateDocument: (documentId: string, updates: Partial<Document>) => void;
  deleteDocument: (documentId: string) => void;

  // Funds Flow
  setFundsFlow: (dealId: string, items: FundsFlowItem[]) => void;
  addFundsFlowItem: (item: FundsFlowItem) => void;
  updateFundsFlowItem: (itemId: string, updates: Partial<FundsFlowItem>) => void;
  approveFundsFlow: (dealId: string) => void;

  // Notifications
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  // Audit
  logAuditEntry: (entry: Omit<AuditEntry, 'id' | 'timestamp'>) => void;

  // UI
  toggleSidebar: () => void;
  setActiveView: (view: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // Sync
  setSyncStatus: (lastSyncAt: string, pendingChanges: number) => void;
  setOnlineStatus: (isOnline: boolean) => void;

  // Computed
  getSelectedDeal: () => Deal | null;
  getDealRecipients: (dealId: string) => Recipient[];
  getDealDocuments: (dealId: string) => Document[];
  getDealFundsFlow: (dealId: string) => FundsFlowItem[];
  getDealProgress: (dealId: string) => number;
  getDealBlockers: (dealId: string) => any[];
}

// ============ Store Implementation ============

export const usePIVTStore = create<PIVTState & PIVTActions>()(
  subscribeWithSelector(
    persist(
      immer((set, get) => ({
        // Initial State
        currentUser: null,
        deals: {},
        selectedDealId: null,
        dealStateMachines: {},
        recipients: {},
        recipientsByDeal: {},
        documents: {},
        documentsByDeal: {},
        fundsFlowItems: {},
        fundsFlowByDeal: {},
        notifications: [],
        unreadCount: 0,
        auditLog: [],
        sidebarCollapsed: false,
        activeView: 'dashboard',
        isLoading: false,
        error: null,
        lastSyncAt: null,
        pendingChanges: 0,
        isOnline: true,

        // User Actions
        setCurrentUser: (user) => set((state) => { state.currentUser = user; }),
        logout: () => set((state) => {
          state.currentUser = null;
          state.selectedDealId = null;
        }),

        // Deal Actions
        setDeals: (deals) => set((state) => {
          deals.forEach(deal => {
            state.deals[deal.id] = deal;
            if (!state.dealStateMachines[deal.id]) {
              state.dealStateMachines[deal.id] = new DealStateMachine(deal.id, deal.status);
            }
          });
        }),

        addDeal: (deal) => set((state) => {
          state.deals[deal.id] = deal;
          state.dealStateMachines[deal.id] = new DealStateMachine(deal.id, deal.status);
          state.recipientsByDeal[deal.id] = [];
          state.documentsByDeal[deal.id] = [];
          state.fundsFlowByDeal[deal.id] = [];
        }),

        updateDeal: (dealId, updates) => set((state) => {
          if (state.deals[dealId]) {
            Object.assign(state.deals[dealId], updates, { updatedAt: new Date().toISOString() });
          }
        }),

        deleteDeal: (dealId) => set((state) => {
          delete state.deals[dealId];
          delete state.dealStateMachines[dealId];
          delete state.recipientsByDeal[dealId];
          delete state.documentsByDeal[dealId];
          delete state.fundsFlowByDeal[dealId];
          if (state.selectedDealId === dealId) {
            state.selectedDealId = null;
          }
        }),

        selectDeal: (dealId) => set((state) => { state.selectedDealId = dealId; }),

        transitionDeal: (dealId, event) => {
          const state = get();
          const machine = state.dealStateMachines[dealId];
          if (!machine) return { success: false, error: 'Deal not found' };
          
          const result = machine.transition(event as any);
          if (result.success && result.newPhase) {
            set((s) => {
              s.deals[dealId].status = result.newPhase!;
              s.deals[dealId].updatedAt = new Date().toISOString();
            });
          }
          return result;
        },

        // Recipient Actions
        setRecipients: (dealId, recipients) => set((state) => {
          const ids: string[] = [];
          recipients.forEach(r => {
            state.recipients[r.id] = r;
            ids.push(r.id);
          });
          state.recipientsByDeal[dealId] = ids;
        }),

        addRecipient: (recipient) => set((state) => {
          state.recipients[recipient.id] = recipient;
          if (!state.recipientsByDeal[recipient.dealId]) {
            state.recipientsByDeal[recipient.dealId] = [];
          }
          state.recipientsByDeal[recipient.dealId].push(recipient.id);
        }),

        updateRecipient: (recipientId, updates) => set((state) => {
          if (state.recipients[recipientId]) {
            Object.assign(state.recipients[recipientId], updates, { updatedAt: new Date().toISOString() });
          }
        }),

        deleteRecipient: (recipientId) => set((state) => {
          const recipient = state.recipients[recipientId];
          if (recipient) {
            const dealRecipients = state.recipientsByDeal[recipient.dealId];
            if (dealRecipients) {
              state.recipientsByDeal[recipient.dealId] = dealRecipients.filter(id => id !== recipientId);
            }
            delete state.recipients[recipientId];
          }
        }),

        updateRecipientKYC: (recipientId, status) => set((state) => {
          if (state.recipients[recipientId]) {
            state.recipients[recipientId].kycStatus = status;
            state.recipients[recipientId].updatedAt = new Date().toISOString();
          }
        }),

        updateRecipientPayment: (recipientId, status, wireRef) => set((state) => {
          if (state.recipients[recipientId]) {
            state.recipients[recipientId].paymentStatus = status;
            if (wireRef) state.recipients[recipientId].wireReference = wireRef;
            state.recipients[recipientId].updatedAt = new Date().toISOString();
          }
        }),

        // Document Actions
        setDocuments: (dealId, documents) => set((state) => {
          const ids: string[] = [];
          documents.forEach(d => {
            state.documents[d.id] = d;
            ids.push(d.id);
          });
          state.documentsByDeal[dealId] = ids;
        }),

        addDocument: (document) => set((state) => {
          state.documents[document.id] = document;
          if (!state.documentsByDeal[document.dealId]) {
            state.documentsByDeal[document.dealId] = [];
          }
          state.documentsByDeal[document.dealId].push(document.id);
        }),

        updateDocument: (documentId, updates) => set((state) => {
          if (state.documents[documentId]) {
            Object.assign(state.documents[documentId], updates);
          }
        }),

        deleteDocument: (documentId) => set((state) => {
          const doc = state.documents[documentId];
          if (doc) {
            const dealDocs = state.documentsByDeal[doc.dealId];
            if (dealDocs) {
              state.documentsByDeal[doc.dealId] = dealDocs.filter(id => id !== documentId);
            }
            delete state.documents[documentId];
          }
        }),

        // Funds Flow Actions
        setFundsFlow: (dealId, items) => set((state) => {
          const ids: string[] = [];
          items.forEach(item => {
            state.fundsFlowItems[item.id] = item;
            ids.push(item.id);
          });
          state.fundsFlowByDeal[dealId] = ids;
        }),

        addFundsFlowItem: (item) => set((state) => {
          state.fundsFlowItems[item.id] = item;
          if (!state.fundsFlowByDeal[item.dealId]) {
            state.fundsFlowByDeal[item.dealId] = [];
          }
          state.fundsFlowByDeal[item.dealId].push(item.id);
        }),

        updateFundsFlowItem: (itemId, updates) => set((state) => {
          if (state.fundsFlowItems[itemId]) {
            Object.assign(state.fundsFlowItems[itemId], updates);
          }
        }),

        approveFundsFlow: (dealId) => set((state) => {
          const itemIds = state.fundsFlowByDeal[dealId] || [];
          itemIds.forEach(id => {
            if (state.fundsFlowItems[id]) {
              state.fundsFlowItems[id].status = 'approved';
            }
          });
        }),

        // Notification Actions
        addNotification: (notification) => set((state) => {
          const newNotification: Notification = {
            ...notification,
            id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            read: false,
            createdAt: new Date().toISOString(),
          };
          state.notifications.unshift(newNotification);
          state.unreadCount += 1;
          // Keep only last 100 notifications
          if (state.notifications.length > 100) {
            state.notifications = state.notifications.slice(0, 100);
          }
        }),

        markNotificationRead: (notificationId) => set((state) => {
          const notification = state.notifications.find(n => n.id === notificationId);
          if (notification && !notification.read) {
            notification.read = true;
            state.unreadCount = Math.max(0, state.unreadCount - 1);
          }
        }),

        markAllNotificationsRead: () => set((state) => {
          state.notifications.forEach(n => { n.read = true; });
          state.unreadCount = 0;
        }),

        clearNotifications: () => set((state) => {
          state.notifications = [];
          state.unreadCount = 0;
        }),

        // Audit Actions
        logAuditEntry: (entry) => set((state) => {
          const newEntry: AuditEntry = {
            ...entry,
            id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            timestamp: new Date().toISOString(),
          };
          state.auditLog.unshift(newEntry);
          // Keep only last 1000 entries in memory
          if (state.auditLog.length > 1000) {
            state.auditLog = state.auditLog.slice(0, 1000);
          }
        }),

        // UI Actions
        toggleSidebar: () => set((state) => { state.sidebarCollapsed = !state.sidebarCollapsed; }),
        setActiveView: (view) => set((state) => { state.activeView = view; }),
        setLoading: (loading) => set((state) => { state.isLoading = loading; }),
        setError: (error) => set((state) => { state.error = error; }),

        // Sync Actions
        setSyncStatus: (lastSyncAt, pendingChanges) => set((state) => {
          state.lastSyncAt = lastSyncAt;
          state.pendingChanges = pendingChanges;
        }),
        setOnlineStatus: (isOnline) => set((state) => { state.isOnline = isOnline; }),

        // Computed Getters
        getSelectedDeal: () => {
          const state = get();
          return state.selectedDealId ? state.deals[state.selectedDealId] : null;
        },

        getDealRecipients: (dealId) => {
          const state = get();
          const ids = state.recipientsByDeal[dealId] || [];
          return ids.map(id => state.recipients[id]).filter(Boolean);
        },

        getDealDocuments: (dealId) => {
          const state = get();
          const ids = state.documentsByDeal[dealId] || [];
          return ids.map(id => state.documents[id]).filter(Boolean);
        },

        getDealFundsFlow: (dealId) => {
          const state = get();
          const ids = state.fundsFlowByDeal[dealId] || [];
          return ids.map(id => state.fundsFlowItems[id]).filter(Boolean);
        },

        getDealProgress: (dealId) => {
          const state = get();
          const deal = state.deals[dealId];
          if (!deal) return 0;
          
          const phases: DealPhase[] = [
            'draft', 'data_collection', 'validation', 'kyc_verification',
            'document_review', 'approval_workflow', 'pre_closing', 'closing',
            'settlement', 'post_closing', 'completed'
          ];
          const index = phases.indexOf(deal.status);
          return index === -1 ? 0 : Math.round((index / (phases.length - 1)) * 100);
        },

        getDealBlockers: (dealId) => {
          const state = get();
          const machine = state.dealStateMachines[dealId];
          return machine ? machine.getActiveBlockers() : [];
        },
      })),
      {
        name: 'pivt-store',
        partialize: (state) => ({
          selectedDealId: state.selectedDealId,
          sidebarCollapsed: state.sidebarCollapsed,
          activeView: state.activeView,
        }),
      }
    )
  )
);

// Selectors for common use cases
export const useSelectedDeal = () => usePIVTStore((state) => 
  state.selectedDealId ? state.deals[state.selectedDealId] : null
);

export const useNotifications = () => usePIVTStore((state) => ({
  notifications: state.notifications,
  unreadCount: state.unreadCount,
}));

export const useDealProgress = (dealId: string) => usePIVTStore((state) => 
  state.getDealProgress(dealId)
);
