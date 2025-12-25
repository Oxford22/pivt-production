/**
 * PIVT Payment Orchestrator
 * End-to-end payment execution with multi-rail support
 */

import { supabase } from '@/integrations/supabase/client';
import { usePIVTStore, Recipient, FundsFlowItem, WireInstructions } from '../core/store';
import { getAutonomousEngine } from '../core/autonomousEngine';

export type PaymentRail = 'wire' | 'ach' | 'rtp' | 'check' | 'international_wire';
export type PaymentStatus = 'pending' | 'queued' | 'approved' | 'processing' | 'sent' | 'completed' | 'failed' | 'returned';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentRequest {
  id: string;
  dealId: string;
  recipientId: string;
  recipientName: string;
  amount: number;
  currency: string;
  rail: PaymentRail;
  wireInstructions: WireInstructions;
  status: PaymentStatus;
  approvalStatus: ApprovalStatus;
  approvers: PaymentApprover[];
  reference?: string;
  memo?: string;
  scheduledDate?: string;
  processedAt?: string;
  completedAt?: string;
  failureReason?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentApprover {
  userId: string;
  userName: string;
  role: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedAt?: string;
  comments?: string;
}

export interface PaymentBatch {
  id: string;
  dealId: string;
  name: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'processing' | 'completed' | 'partial' | 'failed';
  payments: string[]; // Payment IDs
  totalAmount: number;
  currency: string;
  approvalThreshold: number;
  currentApprovals: number;
  createdBy: string;
  createdAt: string;
  processedAt?: string;
  completedAt?: string;
}

export interface FundsFlowSummary {
  dealId: string;
  totalGross: number;
  totalEscrow: number;
  totalTax: number;
  totalFees: number;
  totalNet: number;
  currency: string;
  recipientCount: number;
  lineItems: FundsFlowLineItem[];
  balanced: boolean;
  discrepancy?: number;
}

export interface FundsFlowLineItem {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientType: string;
  grossAmount: number;
  escrowHoldback: number;
  taxWithholding: number;
  adjustments: Adjustment[];
  netAmount: number;
  paymentRail: PaymentRail;
  status: 'draft' | 'approved' | 'disbursed';
}

export interface Adjustment {
  type: 'expense_reimbursement' | 'working_capital' | 'earnout' | 'holdback' | 'other';
  description: string;
  amount: number;
}

export interface SourceFunds {
  id: string;
  dealId: string;
  source: string;
  expectedAmount: number;
  receivedAmount: number;
  status: 'pending' | 'partial' | 'received' | 'verified';
  receivedAt?: string;
  verifiedAt?: string;
  bankReference?: string;
}

export interface EscrowAccount {
  id: string;
  dealId: string;
  escrowAgent: string;
  accountNumber: string;
  totalAmount: number;
  fundedAmount: number;
  releasedAmount: number;
  status: 'pending' | 'funded' | 'partial_release' | 'fully_released';
  releaseSchedule: EscrowRelease[];
}

export interface EscrowRelease {
  id: string;
  amount: number;
  releaseDate: string;
  condition?: string;
  status: 'scheduled' | 'pending_approval' | 'released';
  releasedAt?: string;
}

// Approval thresholds based on amount
const APPROVAL_THRESHOLDS = [
  { maxAmount: 100000, requiredApprovers: 1 },
  { maxAmount: 1000000, requiredApprovers: 2 },
  { maxAmount: 10000000, requiredApprovers: 3 },
  { maxAmount: Infinity, requiredApprovers: 4 },
];

class PaymentOrchestrator {
  private payments: Map<string, PaymentRequest> = new Map();
  private batches: Map<string, PaymentBatch> = new Map();
  private sourceFunds: Map<string, SourceFunds> = new Map();

  // ============ Funds Flow Generation ============

  generateFundsFlow(dealId: string): FundsFlowSummary {
    const store = usePIVTStore.getState();
    const deal = store.deals[dealId];
    const recipients = store.getDealRecipients(dealId);

    if (!deal || recipients.length === 0) {
      return {
        dealId,
        totalGross: 0,
        totalEscrow: 0,
        totalTax: 0,
        totalFees: 0,
        totalNet: 0,
        currency: 'USD',
        recipientCount: 0,
        lineItems: [],
        balanced: true,
      };
    }

    const lineItems: FundsFlowLineItem[] = recipients.map(recipient => {
      const escrowHoldback = recipient.grossAmount * (deal.escrowPercentage / 100);
      const taxWithholding = this.calculateTaxWithholding(recipient);
      const netAmount = recipient.grossAmount - escrowHoldback - taxWithholding;

      return {
        id: `ff-${recipient.id}`,
        recipientId: recipient.id,
        recipientName: recipient.name,
        recipientType: recipient.type,
        grossAmount: recipient.grossAmount,
        escrowHoldback,
        taxWithholding,
        adjustments: [],
        netAmount,
        paymentRail: this.selectPaymentRail(netAmount, recipient),
        status: 'draft',
      };
    });

    const totalGross = lineItems.reduce((sum, item) => sum + item.grossAmount, 0);
    const totalEscrow = lineItems.reduce((sum, item) => sum + item.escrowHoldback, 0);
    const totalTax = lineItems.reduce((sum, item) => sum + item.taxWithholding, 0);
    const totalNet = lineItems.reduce((sum, item) => sum + item.netAmount, 0);
    const totalFees = 0; // Would calculate transaction fees

    const balanced = Math.abs(totalGross - totalEscrow - totalTax - totalFees - totalNet) < 0.01;

    return {
      dealId,
      totalGross,
      totalEscrow,
      totalTax,
      totalFees,
      totalNet,
      currency: 'USD',
      recipientCount: recipients.length,
      lineItems,
      balanced,
      discrepancy: balanced ? undefined : totalGross - totalEscrow - totalTax - totalFees - totalNet,
    };
  }

  private calculateTaxWithholding(recipient: Recipient): number {
    // Simplified tax calculation - would use actual tax rules
    if (recipient.type === 'entity') {
      return 0; // Entities typically handle their own taxes
    }
    
    // Assume 25% federal + state for individuals
    const taxRate = 0.25;
    return recipient.grossAmount * taxRate;
  }

  private selectPaymentRail(amount: number, recipient: Recipient): PaymentRail {
    // Select optimal payment rail based on amount and recipient
    if (amount > 1000000) {
      return 'wire';
    }
    if (recipient.type === 'entity') {
      return 'wire';
    }
    if (amount > 25000) {
      return 'wire';
    }
    return 'ach';
  }

  // ============ Payment Creation ============

  async createPayment(
    dealId: string,
    recipientId: string,
    amount: number,
    wireInstructions: WireInstructions
  ): Promise<{ success: boolean; payment?: PaymentRequest; error?: string }> {
    try {
      const store = usePIVTStore.getState();
      const recipient = store.recipients[recipientId];

      if (!recipient) {
        return { success: false, error: 'Recipient not found' };
      }

      if (!recipient.bankVerified) {
        return { success: false, error: 'Bank account not verified' };
      }

      if (recipient.kycStatus !== 'approved') {
        return { success: false, error: 'KYC not approved' };
      }

      const paymentId = `pmt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date().toISOString();

      const payment: PaymentRequest = {
        id: paymentId,
        dealId,
        recipientId,
        recipientName: recipient.name,
        amount,
        currency: 'USD',
        rail: this.selectPaymentRail(amount, recipient),
        wireInstructions,
        status: 'pending',
        approvalStatus: 'pending',
        approvers: [],
        createdAt: now,
        updatedAt: now,
      };

      // Determine required approvers
      const threshold = APPROVAL_THRESHOLDS.find(t => amount <= t.maxAmount);
      if (threshold && threshold.requiredApprovers > 0) {
        // Would populate with actual approvers from deal team
        payment.approvers = Array(threshold.requiredApprovers).fill(null).map((_, i) => ({
          userId: `approver-${i}`,
          userName: `Approver ${i + 1}`,
          role: i === 0 ? 'deal_lead' : 'finance',
          status: 'pending',
        }));
      }

      this.payments.set(paymentId, payment);

      // Persist to Supabase
      await supabase.from('jpmorgan_wire_requests').insert({
        payment_id: paymentId,
        deal_id: dealId,
        amount,
        currency: 'USD',
        status: 'pending',
        beneficiary_name: recipient.name,
        beneficiary_account: wireInstructions.accountNumber || '',
      });

      return { success: true, payment };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async createPaymentBatch(dealId: string, name?: string): Promise<{ success: boolean; batch?: PaymentBatch; error?: string }> {
    try {
      const store = usePIVTStore.getState();
      const recipients = store.getDealRecipients(dealId);
      const readyRecipients = recipients.filter(
        r => r.kycStatus === 'approved' && r.bankVerified && r.paymentStatus === 'pending'
      );

      if (readyRecipients.length === 0) {
        return { success: false, error: 'No recipients ready for payment' };
      }

      const batchId = `batch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const paymentIds: string[] = [];
      let totalAmount = 0;

      // Create individual payments
      for (const recipient of readyRecipients) {
        const wireInstructions: WireInstructions = {
          bankName: 'Bank',
          accountNumber: '****1234',
          routingNumber: '021000021',
          accountType: 'checking',
          beneficiaryName: recipient.name,
        };

        const result = await this.createPayment(dealId, recipient.id, recipient.netAmount, wireInstructions);
        if (result.success && result.payment) {
          paymentIds.push(result.payment.id);
          totalAmount += result.payment.amount;
        }
      }

      const batch: PaymentBatch = {
        id: batchId,
        dealId,
        name: name || `Batch ${new Date().toLocaleDateString()}`,
        status: 'pending_approval',
        payments: paymentIds,
        totalAmount,
        currency: 'USD',
        approvalThreshold: this.getApprovalThreshold(totalAmount),
        currentApprovals: 0,
        createdBy: 'system',
        createdAt: new Date().toISOString(),
      };

      this.batches.set(batchId, batch);

      // Notify for approval
      store.addNotification({
        type: 'warning',
        title: 'Payment Batch Awaiting Approval',
        message: `Batch of ${paymentIds.length} payments totaling $${totalAmount.toLocaleString()} requires approval`,
        dealId,
        actionUrl: `/deals/${dealId}/payments`,
      });

      return { success: true, batch };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  private getApprovalThreshold(amount: number): number {
    const threshold = APPROVAL_THRESHOLDS.find(t => amount <= t.maxAmount);
    return threshold?.requiredApprovers || 4;
  }

  // ============ Payment Approval ============

  async approvePayment(
    paymentId: string,
    approverId: string,
    approverName: string,
    comments?: string
  ): Promise<{ success: boolean; error?: string }> {
    const payment = this.payments.get(paymentId);
    if (!payment) {
      return { success: false, error: 'Payment not found' };
    }

    const approver = payment.approvers.find(a => a.userId === approverId || a.status === 'pending');
    if (!approver) {
      return { success: false, error: 'Not authorized to approve' };
    }

    approver.status = 'approved';
    approver.approvedAt = new Date().toISOString();
    approver.comments = comments;
    approver.userId = approverId;
    approver.userName = approverName;

    const approvedCount = payment.approvers.filter(a => a.status === 'approved').length;
    const requiredApprovals = payment.approvers.length;

    if (approvedCount >= requiredApprovals) {
      payment.approvalStatus = 'approved';
      payment.status = 'queued';
    }

    payment.updatedAt = new Date().toISOString();

    // Log audit entry
    usePIVTStore.getState().logAuditEntry({
      dealId: payment.dealId,
      action: 'PAYMENT_APPROVED',
      actor: approverId,
      actorType: 'user',
      entityType: 'payment',
      entityId: paymentId,
      metadata: { approverName, comments, approvedCount, requiredApprovals },
    });

    return { success: true };
  }

  async approveBatch(
    batchId: string,
    approverId: string,
    approverName: string
  ): Promise<{ success: boolean; error?: string }> {
    const batch = this.batches.get(batchId);
    if (!batch) {
      return { success: false, error: 'Batch not found' };
    }

    batch.currentApprovals++;

    if (batch.currentApprovals >= batch.approvalThreshold) {
      batch.status = 'approved';
      
      // Queue all payments in batch
      for (const paymentId of batch.payments) {
        const payment = this.payments.get(paymentId);
        if (payment) {
          payment.approvalStatus = 'approved';
          payment.status = 'queued';
        }
      }
    }

    return { success: true };
  }

  // ============ Payment Execution ============

  async executePayment(paymentId: string): Promise<{ success: boolean; reference?: string; error?: string }> {
    const payment = this.payments.get(paymentId);
    if (!payment) {
      return { success: false, error: 'Payment not found' };
    }

    if (payment.approvalStatus !== 'approved') {
      return { success: false, error: 'Payment not approved' };
    }

    const store = usePIVTStore.getState();

    try {
      payment.status = 'processing';
      payment.updatedAt = new Date().toISOString();
      store.updateRecipientPayment(payment.recipientId, 'processing');

      // Simulate payment execution (would integrate with JP Morgan, Modern Treasury, etc.)
      await new Promise(resolve => setTimeout(resolve, 1000));

      const reference = `WIRE-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
      
      payment.status = 'completed';
      payment.reference = reference;
      payment.completedAt = new Date().toISOString();
      payment.updatedAt = new Date().toISOString();

      store.updateRecipientPayment(payment.recipientId, 'completed', reference);

      // Log audit entry
      store.logAuditEntry({
        dealId: payment.dealId,
        action: 'PAYMENT_EXECUTED',
        actor: 'system',
        actorType: 'system',
        entityType: 'payment',
        entityId: paymentId,
        metadata: { reference, amount: payment.amount },
      });

      // Trigger autonomous workflows
      getAutonomousEngine().triggerEvent('payment_status_changed', payment.dealId, {
        paymentId,
        status: 'completed',
      });

      return { success: true, reference };
    } catch (error: any) {
      payment.status = 'failed';
      payment.failureReason = error.message;
      payment.updatedAt = new Date().toISOString();
      store.updateRecipientPayment(payment.recipientId, 'failed');

      return { success: false, error: error.message };
    }
  }

  async executeBatch(batchId: string): Promise<{ success: boolean; completed: number; failed: number }> {
    const batch = this.batches.get(batchId);
    if (!batch) {
      return { success: false, completed: 0, failed: 0 };
    }

    if (batch.status !== 'approved') {
      return { success: false, completed: 0, failed: 0 };
    }

    batch.status = 'processing';
    batch.processedAt = new Date().toISOString();

    let completed = 0;
    let failed = 0;

    for (const paymentId of batch.payments) {
      const result = await this.executePayment(paymentId);
      if (result.success) {
        completed++;
      } else {
        failed++;
      }
    }

    batch.status = failed === 0 ? 'completed' : failed === batch.payments.length ? 'failed' : 'partial';
    batch.completedAt = new Date().toISOString();

    return { success: true, completed, failed };
  }

  // ============ Source Funds Management ============

  async recordSourceFunds(
    dealId: string,
    source: string,
    expectedAmount: number
  ): Promise<{ success: boolean; sourceFundsId?: string }> {
    const id = `sf-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const funds: SourceFunds = {
      id,
      dealId,
      source,
      expectedAmount,
      receivedAmount: 0,
      status: 'pending',
    };

    this.sourceFunds.set(id, funds);

    return { success: true, sourceFundsId: id };
  }

  async confirmFundsReceived(
    sourceFundsId: string,
    receivedAmount: number,
    bankReference: string
  ): Promise<{ success: boolean }> {
    const funds = this.sourceFunds.get(sourceFundsId);
    if (!funds) {
      return { success: false };
    }

    funds.receivedAmount = receivedAmount;
    funds.bankReference = bankReference;
    funds.receivedAt = new Date().toISOString();
    funds.status = receivedAmount >= funds.expectedAmount ? 'received' : 'partial';

    const store = usePIVTStore.getState();
    store.addNotification({
      type: 'success',
      title: 'Funds Received',
      message: `$${receivedAmount.toLocaleString()} received from ${funds.source}`,
      dealId: funds.dealId,
    });

    // Trigger autonomous workflows
    getAutonomousEngine().triggerEvent('threshold_reached', funds.dealId, {
      funds_received: true,
      amount_received: receivedAmount,
    });

    return { success: true };
  }

  // ============ Escrow Management ============

  async createEscrowAccount(
    dealId: string,
    escrowAgent: string,
    totalAmount: number
  ): Promise<{ success: boolean; escrowId?: string }> {
    const id = `escrow-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Would integrate with escrow agent API
    
    return { success: true, escrowId: id };
  }

  // ============ Reporting ============

  getPaymentSummary(dealId: string): {
    total: number;
    pending: number;
    queued: number;
    processing: number;
    completed: number;
    failed: number;
    totalAmount: number;
    disbursedAmount: number;
  } {
    const payments = Array.from(this.payments.values()).filter(p => p.dealId === dealId);

    return {
      total: payments.length,
      pending: payments.filter(p => p.status === 'pending').length,
      queued: payments.filter(p => p.status === 'queued').length,
      processing: payments.filter(p => p.status === 'processing').length,
      completed: payments.filter(p => p.status === 'completed').length,
      failed: payments.filter(p => p.status === 'failed').length,
      totalAmount: payments.reduce((sum, p) => sum + p.amount, 0),
      disbursedAmount: payments.filter(p => p.status === 'completed').reduce((sum, p) => sum + p.amount, 0),
    };
  }

  getPayment(paymentId: string): PaymentRequest | null {
    return this.payments.get(paymentId) || null;
  }

  getBatch(batchId: string): PaymentBatch | null {
    return this.batches.get(batchId) || null;
  }

  getDealPayments(dealId: string): PaymentRequest[] {
    return Array.from(this.payments.values()).filter(p => p.dealId === dealId);
  }
}

// Singleton instance
export const paymentOrchestrator = new PaymentOrchestrator();
