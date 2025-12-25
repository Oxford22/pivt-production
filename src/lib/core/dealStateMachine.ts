/**
 * PIVT Deal State Machine
 * Manages the complete lifecycle of a deal from creation to settlement
 */

export type DealPhase = 
  | 'draft'
  | 'data_collection'
  | 'validation'
  | 'kyc_verification'
  | 'document_review'
  | 'approval_workflow'
  | 'pre_closing'
  | 'closing'
  | 'settlement'
  | 'post_closing'
  | 'completed'
  | 'terminated';

export type DealEvent =
  | 'SUBMIT_DRAFT'
  | 'DATA_UPLOADED'
  | 'VALIDATION_PASSED'
  | 'VALIDATION_FAILED'
  | 'KYC_INITIATED'
  | 'KYC_COMPLETED'
  | 'KYC_FAILED'
  | 'DOCUMENTS_READY'
  | 'APPROVAL_REQUESTED'
  | 'APPROVAL_GRANTED'
  | 'APPROVAL_DENIED'
  | 'PRE_CLOSING_COMPLETE'
  | 'CLOSING_INITIATED'
  | 'FUNDS_RECEIVED'
  | 'SETTLEMENT_STARTED'
  | 'SETTLEMENT_COMPLETE'
  | 'POST_CLOSING_COMPLETE'
  | 'TERMINATE';

export interface DealStateContext {
  dealId: string;
  currentPhase: DealPhase;
  previousPhase: DealPhase | null;
  enteredAt: string;
  metadata: Record<string, any>;
  blockers: DealBlocker[];
  completedMilestones: string[];
  pendingActions: PendingAction[];
}

export interface DealBlocker {
  id: string;
  type: 'kyc' | 'document' | 'approval' | 'compliance' | 'payment' | 'data';
  severity: 'critical' | 'warning' | 'info';
  description: string;
  recipientId?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface PendingAction {
  id: string;
  type: string;
  description: string;
  assignedTo?: string;
  dueDate?: string;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'in_progress' | 'completed';
}

// State transition map
const STATE_TRANSITIONS: Record<DealPhase, Partial<Record<DealEvent, DealPhase>>> = {
  draft: {
    SUBMIT_DRAFT: 'data_collection',
    TERMINATE: 'terminated',
  },
  data_collection: {
    DATA_UPLOADED: 'validation',
    TERMINATE: 'terminated',
  },
  validation: {
    VALIDATION_PASSED: 'kyc_verification',
    VALIDATION_FAILED: 'data_collection',
    TERMINATE: 'terminated',
  },
  kyc_verification: {
    KYC_COMPLETED: 'document_review',
    KYC_FAILED: 'kyc_verification', // Stay in phase, handle failures
    TERMINATE: 'terminated',
  },
  document_review: {
    DOCUMENTS_READY: 'approval_workflow',
    TERMINATE: 'terminated',
  },
  approval_workflow: {
    APPROVAL_GRANTED: 'pre_closing',
    APPROVAL_DENIED: 'document_review',
    TERMINATE: 'terminated',
  },
  pre_closing: {
    PRE_CLOSING_COMPLETE: 'closing',
    TERMINATE: 'terminated',
  },
  closing: {
    FUNDS_RECEIVED: 'settlement',
    TERMINATE: 'terminated',
  },
  settlement: {
    SETTLEMENT_COMPLETE: 'post_closing',
    TERMINATE: 'terminated',
  },
  post_closing: {
    POST_CLOSING_COMPLETE: 'completed',
    TERMINATE: 'terminated',
  },
  completed: {},
  terminated: {},
};

// Phase requirements for progression
export const PHASE_REQUIREMENTS: Record<DealPhase, string[]> = {
  draft: [],
  data_collection: ['cap_table_uploaded', 'deal_terms_set'],
  validation: ['data_validated', 'no_critical_discrepancies'],
  kyc_verification: ['all_recipients_kyc_initiated'],
  document_review: ['kyc_80_percent_complete', 'documents_uploaded'],
  approval_workflow: ['all_documents_signed', 'compliance_cleared'],
  pre_closing: ['all_approvals_granted', 'funds_flow_approved'],
  closing: ['pre_closing_checklist_complete', 'source_funds_verified'],
  settlement: ['closing_funds_received', 'wire_instructions_verified'],
  post_closing: ['all_payments_disbursed', 'escrow_funded'],
  completed: ['audit_trail_complete', 'closing_binder_generated'],
  terminated: [],
};

export class DealStateMachine {
  private context: DealStateContext;
  private listeners: Set<(context: DealStateContext) => void> = new Set();

  constructor(dealId: string, initialPhase: DealPhase = 'draft') {
    this.context = {
      dealId,
      currentPhase: initialPhase,
      previousPhase: null,
      enteredAt: new Date().toISOString(),
      metadata: {},
      blockers: [],
      completedMilestones: [],
      pendingActions: [],
    };
  }

  getContext(): DealStateContext {
    return { ...this.context };
  }

  getCurrentPhase(): DealPhase {
    return this.context.currentPhase;
  }

  canTransition(event: DealEvent): boolean {
    const transitions = STATE_TRANSITIONS[this.context.currentPhase];
    return event in transitions;
  }

  getAvailableEvents(): DealEvent[] {
    const transitions = STATE_TRANSITIONS[this.context.currentPhase];
    return Object.keys(transitions) as DealEvent[];
  }

  transition(event: DealEvent): { success: boolean; newPhase?: DealPhase; error?: string } {
    const transitions = STATE_TRANSITIONS[this.context.currentPhase];
    const nextPhase = transitions[event];

    if (!nextPhase) {
      return {
        success: false,
        error: `Invalid transition: ${event} from ${this.context.currentPhase}`,
      };
    }

    // Check for blockers
    const criticalBlockers = this.context.blockers.filter(
      b => b.severity === 'critical' && !b.resolvedAt
    );
    if (criticalBlockers.length > 0 && event !== 'TERMINATE') {
      return {
        success: false,
        error: `Cannot transition: ${criticalBlockers.length} critical blockers exist`,
      };
    }

    // Perform transition
    this.context = {
      ...this.context,
      previousPhase: this.context.currentPhase,
      currentPhase: nextPhase,
      enteredAt: new Date().toISOString(),
      completedMilestones: [
        ...this.context.completedMilestones,
        `${this.context.currentPhase}_completed`,
      ],
    };

    // Notify listeners
    this.notifyListeners();

    return { success: true, newPhase: nextPhase };
  }

  addBlocker(blocker: Omit<DealBlocker, 'id' | 'createdAt'>): string {
    const id = `blocker-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.context.blockers.push({
      ...blocker,
      id,
      createdAt: new Date().toISOString(),
    });
    this.notifyListeners();
    return id;
  }

  resolveBlocker(blockerId: string): boolean {
    const blocker = this.context.blockers.find(b => b.id === blockerId);
    if (blocker && !blocker.resolvedAt) {
      blocker.resolvedAt = new Date().toISOString();
      this.notifyListeners();
      return true;
    }
    return false;
  }

  getActiveBlockers(): DealBlocker[] {
    return this.context.blockers.filter(b => !b.resolvedAt);
  }

  addPendingAction(action: Omit<PendingAction, 'id' | 'status'>): string {
    const id = `action-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.context.pendingActions.push({
      ...action,
      id,
      status: 'pending',
    });
    this.notifyListeners();
    return id;
  }

  updateActionStatus(actionId: string, status: PendingAction['status']): boolean {
    const action = this.context.pendingActions.find(a => a.id === actionId);
    if (action) {
      action.status = status;
      this.notifyListeners();
      return true;
    }
    return false;
  }

  setMetadata(key: string, value: any): void {
    this.context.metadata[key] = value;
    this.notifyListeners();
  }

  subscribe(listener: (context: DealStateContext) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.getContext()));
  }

  // Serialize for persistence
  toJSON(): string {
    return JSON.stringify(this.context);
  }

  // Restore from persistence
  static fromJSON(json: string): DealStateMachine {
    const context = JSON.parse(json) as DealStateContext;
    const machine = new DealStateMachine(context.dealId, context.currentPhase);
    machine.context = context;
    return machine;
  }
}

// Phase display information
export const PHASE_INFO: Record<DealPhase, { label: string; description: string; icon: string }> = {
  draft: {
    label: 'Draft',
    description: 'Deal is being set up',
    icon: 'FileEdit',
  },
  data_collection: {
    label: 'Data Collection',
    description: 'Gathering cap table and deal documents',
    icon: 'Upload',
  },
  validation: {
    label: 'Validation',
    description: 'Validating data integrity and resolving discrepancies',
    icon: 'CheckCircle',
  },
  kyc_verification: {
    label: 'KYC Verification',
    description: 'Verifying recipient identities and bank accounts',
    icon: 'Shield',
  },
  document_review: {
    label: 'Document Review',
    description: 'Reviewing and signing closing documents',
    icon: 'FileCheck',
  },
  approval_workflow: {
    label: 'Approval Workflow',
    description: 'Obtaining required approvals',
    icon: 'UserCheck',
  },
  pre_closing: {
    label: 'Pre-Closing',
    description: 'Final preparations before closing',
    icon: 'Clock',
  },
  closing: {
    label: 'Closing',
    description: 'Executing the closing process',
    icon: 'Zap',
  },
  settlement: {
    label: 'Settlement',
    description: 'Disbursing funds to recipients',
    icon: 'DollarSign',
  },
  post_closing: {
    label: 'Post-Closing',
    description: 'Completing post-closing obligations',
    icon: 'Archive',
  },
  completed: {
    label: 'Completed',
    description: 'Deal successfully closed',
    icon: 'CheckCircle2',
  },
  terminated: {
    label: 'Terminated',
    description: 'Deal was terminated',
    icon: 'XCircle',
  },
};

// Calculate phase progress percentage
export function calculatePhaseProgress(phase: DealPhase): number {
  const phases: DealPhase[] = [
    'draft', 'data_collection', 'validation', 'kyc_verification',
    'document_review', 'approval_workflow', 'pre_closing', 'closing',
    'settlement', 'post_closing', 'completed'
  ];
  const index = phases.indexOf(phase);
  if (index === -1) return 0;
  return Math.round((index / (phases.length - 1)) * 100);
}
