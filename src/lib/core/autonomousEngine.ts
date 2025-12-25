/**
 * PIVT Autonomous Workflow Engine
 * Self-executing workflows that monitor deal state and trigger actions
 */

import { DealPhase, DealEvent } from './dealStateMachine';
import { usePIVTStore, Recipient, Document } from './store';

export type WorkflowTrigger = 
  | 'phase_entered'
  | 'document_uploaded'
  | 'kyc_status_changed'
  | 'payment_status_changed'
  | 'threshold_reached'
  | 'time_based'
  | 'manual';

export type WorkflowAction =
  | 'send_notification'
  | 'send_email'
  | 'initiate_kyc'
  | 'verify_bank'
  | 'calculate_waterfall'
  | 'generate_funds_flow'
  | 'queue_payment'
  | 'execute_payment'
  | 'create_audit_entry'
  | 'transition_phase'
  | 'escalate_to_human';

export interface WorkflowRule {
  id: string;
  name: string;
  description: string;
  trigger: WorkflowTrigger;
  conditions: WorkflowCondition[];
  actions: WorkflowActionConfig[];
  enabled: boolean;
  priority: number;
  requiresApproval: boolean;
}

export interface WorkflowCondition {
  field: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'in';
  value: any;
}

export interface WorkflowActionConfig {
  type: WorkflowAction;
  params: Record<string, any>;
  onSuccess?: WorkflowAction;
  onFailure?: WorkflowAction;
}

export interface WorkflowExecution {
  id: string;
  ruleId: string;
  dealId: string;
  triggeredAt: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'awaiting_approval';
  actionsExecuted: ExecutedAction[];
  error?: string;
  completedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface ExecutedAction {
  type: WorkflowAction;
  status: 'success' | 'failed' | 'skipped';
  result?: any;
  error?: string;
  executedAt: string;
}

// Default workflow rules for M&A deals
export const DEFAULT_WORKFLOW_RULES: WorkflowRule[] = [
  {
    id: 'auto-kyc-initiation',
    name: 'Auto-Initiate KYC',
    description: 'Automatically initiate KYC for new recipients when data collection is complete',
    trigger: 'phase_entered',
    conditions: [
      { field: 'phase', operator: 'equals', value: 'kyc_verification' },
    ],
    actions: [
      { type: 'initiate_kyc', params: { batchSize: 50 } },
      { type: 'send_notification', params: { type: 'kyc_initiated' } },
    ],
    enabled: true,
    priority: 1,
    requiresApproval: false,
  },
  {
    id: 'kyc-completion-check',
    name: 'KYC Completion Check',
    description: 'Check if KYC threshold is met and advance to document review',
    trigger: 'kyc_status_changed',
    conditions: [
      { field: 'kyc_completion_rate', operator: 'greater_than', value: 80 },
    ],
    actions: [
      { type: 'transition_phase', params: { event: 'KYC_COMPLETED' } },
      { type: 'send_notification', params: { type: 'kyc_threshold_reached' } },
    ],
    enabled: true,
    priority: 2,
    requiresApproval: false,
  },
  {
    id: 'auto-waterfall-calculation',
    name: 'Auto-Calculate Waterfall',
    description: 'Automatically calculate waterfall when validation passes',
    trigger: 'phase_entered',
    conditions: [
      { field: 'phase', operator: 'equals', value: 'approval_workflow' },
    ],
    actions: [
      { type: 'calculate_waterfall', params: {} },
      { type: 'generate_funds_flow', params: {} },
    ],
    enabled: true,
    priority: 1,
    requiresApproval: false,
  },
  {
    id: 'payment-queue-ready',
    name: 'Queue Payments When Ready',
    description: 'Queue payments for execution when all approvals are granted',
    trigger: 'phase_entered',
    conditions: [
      { field: 'phase', operator: 'equals', value: 'settlement' },
    ],
    actions: [
      { type: 'queue_payment', params: { all: true } },
      { type: 'send_notification', params: { type: 'payments_queued' } },
    ],
    enabled: true,
    priority: 1,
    requiresApproval: true,
  },
  {
    id: 'payment-execution',
    name: 'Execute Queued Payments',
    description: 'Execute payments that have been approved',
    trigger: 'threshold_reached',
    conditions: [
      { field: 'queued_payments', operator: 'greater_than', value: 0 },
      { field: 'funds_received', operator: 'equals', value: true },
    ],
    actions: [
      { type: 'execute_payment', params: { batch: true } },
      { type: 'create_audit_entry', params: { action: 'PAYMENTS_EXECUTED' } },
    ],
    enabled: true,
    priority: 1,
    requiresApproval: true,
  },
  {
    id: 'document-validation',
    name: 'Auto-Validate Documents',
    description: 'Automatically validate uploaded documents',
    trigger: 'document_uploaded',
    conditions: [],
    actions: [
      { type: 'create_audit_entry', params: { action: 'DOCUMENT_UPLOADED' } },
    ],
    enabled: true,
    priority: 3,
    requiresApproval: false,
  },
  {
    id: 'escalation-critical-blocker',
    name: 'Escalate Critical Blockers',
    description: 'Escalate to human when critical blockers are detected',
    trigger: 'threshold_reached',
    conditions: [
      { field: 'critical_blockers', operator: 'greater_than', value: 0 },
    ],
    actions: [
      { type: 'escalate_to_human', params: { priority: 'high' } },
      { type: 'send_notification', params: { type: 'critical_blocker' } },
    ],
    enabled: true,
    priority: 0,
    requiresApproval: false,
  },
];

export class AutonomousEngine {
  private rules: WorkflowRule[] = [];
  private executions: Map<string, WorkflowExecution> = new Map();
  private isRunning: boolean = false;
  private intervalId: NodeJS.Timeout | null = null;

  constructor(customRules?: WorkflowRule[]) {
    this.rules = customRules || DEFAULT_WORKFLOW_RULES;
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    
    // Run every 5 seconds
    this.intervalId = setInterval(() => {
      this.evaluateRules();
    }, 5000);
    
    console.log('[AutonomousEngine] Started');
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('[AutonomousEngine] Stopped');
  }

  addRule(rule: WorkflowRule): void {
    this.rules.push(rule);
    this.rules.sort((a, b) => a.priority - b.priority);
  }

  removeRule(ruleId: string): void {
    this.rules = this.rules.filter(r => r.id !== ruleId);
  }

  enableRule(ruleId: string): void {
    const rule = this.rules.find(r => r.id === ruleId);
    if (rule) rule.enabled = true;
  }

  disableRule(ruleId: string): void {
    const rule = this.rules.find(r => r.id === ruleId);
    if (rule) rule.enabled = false;
  }

  // Trigger evaluation for a specific event
  async triggerEvent(
    trigger: WorkflowTrigger,
    dealId: string,
    context: Record<string, any> = {}
  ): Promise<WorkflowExecution[]> {
    const applicableRules = this.rules.filter(
      r => r.enabled && r.trigger === trigger
    );

    const executions: WorkflowExecution[] = [];

    for (const rule of applicableRules) {
      if (this.evaluateConditions(rule.conditions, dealId, context)) {
        const execution = await this.executeRule(rule, dealId, context);
        executions.push(execution);
      }
    }

    return executions;
  }

  private evaluateRules(): void {
    const store = usePIVTStore.getState();
    const deals = Object.values(store.deals);

    for (const deal of deals) {
      // Check time-based rules
      const timeBasedRules = this.rules.filter(
        r => r.enabled && r.trigger === 'time_based'
      );

      for (const rule of timeBasedRules) {
        if (this.evaluateConditions(rule.conditions, deal.id, { deal })) {
          this.executeRule(rule, deal.id, { deal });
        }
      }

      // Check threshold-based rules
      const thresholdRules = this.rules.filter(
        r => r.enabled && r.trigger === 'threshold_reached'
      );

      const recipients = store.getDealRecipients(deal.id);
      const context = this.buildDealContext(deal.id, recipients);

      for (const rule of thresholdRules) {
        if (this.evaluateConditions(rule.conditions, deal.id, context)) {
          this.executeRule(rule, deal.id, context);
        }
      }
    }
  }

  private buildDealContext(dealId: string, recipients: Recipient[]): Record<string, any> {
    const kycApproved = recipients.filter(r => r.kycStatus === 'approved').length;
    const kycCompletionRate = recipients.length > 0 
      ? (kycApproved / recipients.length) * 100 
      : 0;

    const queuedPayments = recipients.filter(r => r.paymentStatus === 'queued').length;
    const criticalBlockers = 0; // Would come from state machine

    return {
      kyc_completion_rate: kycCompletionRate,
      queued_payments: queuedPayments,
      critical_blockers: criticalBlockers,
      total_recipients: recipients.length,
      kyc_approved: kycApproved,
    };
  }

  private evaluateConditions(
    conditions: WorkflowCondition[],
    dealId: string,
    context: Record<string, any>
  ): boolean {
    for (const condition of conditions) {
      const value = context[condition.field];
      
      switch (condition.operator) {
        case 'equals':
          if (value !== condition.value) return false;
          break;
        case 'not_equals':
          if (value === condition.value) return false;
          break;
        case 'greater_than':
          if (value <= condition.value) return false;
          break;
        case 'less_than':
          if (value >= condition.value) return false;
          break;
        case 'contains':
          if (!String(value).includes(condition.value)) return false;
          break;
        case 'in':
          if (!Array.isArray(condition.value) || !condition.value.includes(value)) return false;
          break;
      }
    }
    return true;
  }

  private async executeRule(
    rule: WorkflowRule,
    dealId: string,
    context: Record<string, any>
  ): Promise<WorkflowExecution> {
    const execution: WorkflowExecution = {
      id: `exec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      ruleId: rule.id,
      dealId,
      triggeredAt: new Date().toISOString(),
      status: rule.requiresApproval ? 'awaiting_approval' : 'running',
      actionsExecuted: [],
    };

    this.executions.set(execution.id, execution);

    if (rule.requiresApproval) {
      // Queue for human approval
      usePIVTStore.getState().addNotification({
        type: 'warning',
        title: 'Workflow Awaiting Approval',
        message: `${rule.name} requires approval before execution`,
        dealId,
        actionUrl: `/deals/${dealId}/workflows`,
      });
      return execution;
    }

    // Execute actions
    for (const actionConfig of rule.actions) {
      const result = await this.executeAction(actionConfig, dealId, context);
      execution.actionsExecuted.push(result);

      if (result.status === 'failed' && actionConfig.onFailure) {
        const failureResult = await this.executeAction(
          { type: actionConfig.onFailure, params: {} },
          dealId,
          context
        );
        execution.actionsExecuted.push(failureResult);
      }
    }

    execution.status = execution.actionsExecuted.some(a => a.status === 'failed')
      ? 'failed'
      : 'completed';
    execution.completedAt = new Date().toISOString();

    return execution;
  }

  private async executeAction(
    config: WorkflowActionConfig,
    dealId: string,
    context: Record<string, any>
  ): Promise<ExecutedAction> {
    const result: ExecutedAction = {
      type: config.type,
      status: 'success',
      executedAt: new Date().toISOString(),
    };

    try {
      const store = usePIVTStore.getState();

      switch (config.type) {
        case 'send_notification':
          store.addNotification({
            type: 'info',
            title: config.params.title || 'Workflow Notification',
            message: config.params.message || `Action triggered: ${config.params.type}`,
            dealId,
          });
          break;

        case 'initiate_kyc':
          const recipients = store.getDealRecipients(dealId);
          const toInitiate = recipients
            .filter(r => r.kycStatus === 'not_started')
            .slice(0, config.params.batchSize || 50);
          
          for (const recipient of toInitiate) {
            store.updateRecipientKYC(recipient.id, 'pending');
          }
          result.result = { initiated: toInitiate.length };
          break;

        case 'transition_phase':
          const transitionResult = store.transitionDeal(dealId, config.params.event);
          if (!transitionResult.success) {
            result.status = 'failed';
            result.error = transitionResult.error;
          }
          break;

        case 'queue_payment':
          const paymentRecipients = store.getDealRecipients(dealId);
          const readyToPay = paymentRecipients.filter(
            r => r.kycStatus === 'approved' && r.bankVerified && r.paymentStatus === 'pending'
          );
          
          for (const recipient of readyToPay) {
            store.updateRecipientPayment(recipient.id, 'queued');
          }
          result.result = { queued: readyToPay.length };
          break;

        case 'execute_payment':
          const queuedRecipients = store.getDealRecipients(dealId)
            .filter(r => r.paymentStatus === 'queued');
          
          for (const recipient of queuedRecipients) {
            store.updateRecipientPayment(recipient.id, 'processing');
            // Simulate payment execution
            setTimeout(() => {
              const wireRef = `WIRE-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
              store.updateRecipientPayment(recipient.id, 'completed', wireRef);
            }, 1000);
          }
          result.result = { processing: queuedRecipients.length };
          break;

        case 'create_audit_entry':
          store.logAuditEntry({
            dealId,
            action: config.params.action,
            actor: 'system',
            actorType: 'automation',
            entityType: 'deal',
            entityId: dealId,
            metadata: { workflowAction: config.type, ...context },
          });
          break;

        case 'escalate_to_human':
          store.addNotification({
            type: 'error',
            title: 'Human Intervention Required',
            message: `Deal ${dealId} requires immediate attention`,
            dealId,
            actionUrl: `/deals/${dealId}`,
          });
          break;

        case 'calculate_waterfall':
        case 'generate_funds_flow':
        case 'verify_bank':
        case 'send_email':
          // These would integrate with external services
          result.result = { status: 'simulated' };
          break;

        default:
          result.status = 'skipped';
          result.error = `Unknown action type: ${config.type}`;
      }
    } catch (error: any) {
      result.status = 'failed';
      result.error = error.message;
    }

    return result;
  }

  // Approve a pending workflow execution
  async approveExecution(executionId: string, approvedBy: string): Promise<boolean> {
    const execution = this.executions.get(executionId);
    if (!execution || execution.status !== 'awaiting_approval') {
      return false;
    }

    execution.approvedBy = approvedBy;
    execution.approvedAt = new Date().toISOString();
    execution.status = 'running';

    const rule = this.rules.find(r => r.id === execution.ruleId);
    if (!rule) return false;

    // Execute the actions now that it's approved
    for (const actionConfig of rule.actions) {
      const result = await this.executeAction(actionConfig, execution.dealId, {});
      execution.actionsExecuted.push(result);
    }

    execution.status = execution.actionsExecuted.some(a => a.status === 'failed')
      ? 'failed'
      : 'completed';
    execution.completedAt = new Date().toISOString();

    return true;
  }

  // Reject a pending workflow execution
  rejectExecution(executionId: string): boolean {
    const execution = this.executions.get(executionId);
    if (!execution || execution.status !== 'awaiting_approval') {
      return false;
    }

    execution.status = 'failed';
    execution.error = 'Rejected by user';
    execution.completedAt = new Date().toISOString();
    return true;
  }

  getExecutions(dealId?: string): WorkflowExecution[] {
    const all = Array.from(this.executions.values());
    return dealId ? all.filter(e => e.dealId === dealId) : all;
  }

  getPendingApprovals(dealId?: string): WorkflowExecution[] {
    return this.getExecutions(dealId).filter(e => e.status === 'awaiting_approval');
  }
}

// Singleton instance
let engineInstance: AutonomousEngine | null = null;

export function getAutonomousEngine(): AutonomousEngine {
  if (!engineInstance) {
    engineInstance = new AutonomousEngine();
  }
  return engineInstance;
}

export function startAutonomousEngine(): void {
  getAutonomousEngine().start();
}

export function stopAutonomousEngine(): void {
  getAutonomousEngine().stop();
}
