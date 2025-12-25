// Deal Execution Engine - Simulates the full deal lifecycle for trial/demo mode

export interface DealState {
  id: string;
  name: string;
  status: DealStatus;
  phase: DealPhase;
  totalConsideration: number;
  escrowPercentage: number;
  escrowAmount: number;
  closingDate: string;
  createdAt: string;
  updatedAt: string;
  completedSteps: string[];
  currentStep: string;
  recipients: RecipientState[];
  fundsFlow: FundsFlowState;
  validationResults: ValidationResult[];
  auditLog: AuditLogEntry[];
}

export type DealStatus = 'draft' | 'ingesting' | 'validating' | 'ready' | 'executing' | 'completed' | 'failed';
export type DealPhase = 'setup' | 'data_ingestion' | 'validation' | 'kyc_verification' | 'approval' | 'execution' | 'settlement' | 'complete';

export interface RecipientState {
  id: string;
  name: string;
  type: string;
  grossAmount: number;
  escrowHoldback: number;
  taxWithholding: number;
  netAmount: number;
  kycStatus: 'not_started' | 'pending' | 'verified' | 'failed';
  bankVerified: boolean;
  paymentStatus: 'pending' | 'queued' | 'processing' | 'completed' | 'failed';
  paymentReference?: string;
}

export interface FundsFlowState {
  totalGross: number;
  totalEscrow: number;
  totalTax: number;
  totalNet: number;
  sourceFunds: SourceFund[];
  disbursements: Disbursement[];
  balanceCheck: boolean;
}

export interface SourceFund {
  id: string;
  source: string;
  amount: number;
  status: 'pending' | 'received' | 'verified';
  receivedAt?: string;
}

export interface Disbursement {
  id: string;
  recipientId: string;
  recipientName: string;
  amount: number;
  status: 'pending' | 'approved' | 'processing' | 'completed' | 'failed';
  wireReference?: string;
  processedAt?: string;
}

export interface ValidationResult {
  id: string;
  type: 'error' | 'warning' | 'info';
  category: 'data' | 'kyc' | 'bank' | 'compliance' | 'calculation';
  message: string;
  field?: string;
  recipientId?: string;
  resolved: boolean;
  resolvedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  actor: string;
  details: string;
  metadata?: Record<string, any>;
}

// Execution steps for the deal lifecycle
export const EXECUTION_STEPS = [
  { id: 'data_upload', name: 'Data Upload', phase: 'data_ingestion' as DealPhase },
  { id: 'data_parsing', name: 'Data Parsing', phase: 'data_ingestion' as DealPhase },
  { id: 'data_validation', name: 'Data Validation', phase: 'validation' as DealPhase },
  { id: 'discrepancy_resolution', name: 'Discrepancy Resolution', phase: 'validation' as DealPhase },
  { id: 'kyc_initiation', name: 'KYC Initiation', phase: 'kyc_verification' as DealPhase },
  { id: 'kyc_verification', name: 'KYC Verification', phase: 'kyc_verification' as DealPhase },
  { id: 'bank_verification', name: 'Bank Verification', phase: 'kyc_verification' as DealPhase },
  { id: 'funds_flow_calculation', name: 'Funds Flow Calculation', phase: 'approval' as DealPhase },
  { id: 'waterfall_calculation', name: 'Waterfall Calculation', phase: 'approval' as DealPhase },
  { id: 'approval_workflow', name: 'Approval Workflow', phase: 'approval' as DealPhase },
  { id: 'source_funds_verification', name: 'Source Funds Verification', phase: 'execution' as DealPhase },
  { id: 'payment_queue', name: 'Payment Queue', phase: 'execution' as DealPhase },
  { id: 'wire_execution', name: 'Wire Execution', phase: 'execution' as DealPhase },
  { id: 'settlement_confirmation', name: 'Settlement Confirmation', phase: 'settlement' as DealPhase },
  { id: 'audit_finalization', name: 'Audit Finalization', phase: 'complete' as DealPhase },
];

export function createInitialDealState(
  name: string,
  totalConsideration: number,
  escrowPercentage: number,
  closingDate: string
): DealState {
  const id = `deal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const escrowAmount = totalConsideration * (escrowPercentage / 100);
  
  return {
    id,
    name,
    status: 'draft',
    phase: 'setup',
    totalConsideration,
    escrowPercentage,
    escrowAmount,
    closingDate,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedSteps: [],
    currentStep: 'data_upload',
    recipients: [],
    fundsFlow: {
      totalGross: 0,
      totalEscrow: 0,
      totalTax: 0,
      totalNet: 0,
      sourceFunds: [],
      disbursements: [],
      balanceCheck: false,
    },
    validationResults: [],
    auditLog: [{
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: 'DEAL_CREATED',
      actor: 'system',
      details: `Deal "${name}" created with total consideration of $${totalConsideration.toLocaleString()}`,
    }],
  };
}

export function addRecipientsToDeal(
  deal: DealState,
  recipients: Array<{
    name: string;
    type: string;
    grossAmount: number;
    escrowHoldback: number;
    taxWithholding: number;
    netAmount: number;
  }>
): DealState {
  const newRecipients: RecipientState[] = recipients.map((r, idx) => ({
    id: `recipient-${Date.now()}-${idx}`,
    name: r.name,
    type: r.type,
    grossAmount: r.grossAmount,
    escrowHoldback: r.escrowHoldback,
    taxWithholding: r.taxWithholding,
    netAmount: r.netAmount,
    kycStatus: 'not_started',
    bankVerified: false,
    paymentStatus: 'pending',
  }));

  const totalGross = newRecipients.reduce((sum, r) => sum + r.grossAmount, 0);
  const totalEscrow = newRecipients.reduce((sum, r) => sum + r.escrowHoldback, 0);
  const totalTax = newRecipients.reduce((sum, r) => sum + r.taxWithholding, 0);
  const totalNet = newRecipients.reduce((sum, r) => sum + r.netAmount, 0);

  const disbursements: Disbursement[] = newRecipients.map(r => ({
    id: `disb-${r.id}`,
    recipientId: r.id,
    recipientName: r.name,
    amount: r.netAmount,
    status: 'pending',
  }));

  return {
    ...deal,
    status: 'ingesting',
    phase: 'data_ingestion',
    recipients: newRecipients,
    fundsFlow: {
      ...deal.fundsFlow,
      totalGross,
      totalEscrow,
      totalTax,
      totalNet,
      disbursements,
      balanceCheck: Math.abs(totalGross - totalEscrow - totalTax - totalNet) < 0.01,
    },
    updatedAt: new Date().toISOString(),
    auditLog: [
      ...deal.auditLog,
      {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: 'RECIPIENTS_ADDED',
        actor: 'system',
        details: `${newRecipients.length} recipients added with total gross amount of $${totalGross.toLocaleString()}`,
        metadata: { recipientCount: newRecipients.length, totalGross },
      },
    ],
  };
}

export function runValidation(deal: DealState): DealState {
  const validationResults: ValidationResult[] = [];
  
  // Check for balance
  if (!deal.fundsFlow.balanceCheck) {
    validationResults.push({
      id: `val-${Date.now()}-1`,
      type: 'error',
      category: 'calculation',
      message: 'Funds flow does not balance. Total gross must equal escrow + tax + net.',
      resolved: false,
    });
  }

  // Check for missing KYC
  const missingKyc = deal.recipients.filter(r => r.kycStatus === 'not_started');
  if (missingKyc.length > 0) {
    validationResults.push({
      id: `val-${Date.now()}-2`,
      type: 'warning',
      category: 'kyc',
      message: `${missingKyc.length} recipients have not started KYC verification.`,
      resolved: false,
    });
  }

  // Check for unverified banks
  const unverifiedBanks = deal.recipients.filter(r => !r.bankVerified);
  if (unverifiedBanks.length > 0) {
    validationResults.push({
      id: `val-${Date.now()}-3`,
      type: 'warning',
      category: 'bank',
      message: `${unverifiedBanks.length} recipients have unverified bank accounts.`,
      resolved: false,
    });
  }

  // Check total consideration matches
  if (Math.abs(deal.fundsFlow.totalGross - deal.totalConsideration) > 0.01) {
    validationResults.push({
      id: `val-${Date.now()}-4`,
      type: 'error',
      category: 'calculation',
      message: `Total gross ($${deal.fundsFlow.totalGross.toLocaleString()}) does not match deal consideration ($${deal.totalConsideration.toLocaleString()}).`,
      resolved: false,
    });
  }

  const hasErrors = validationResults.some(v => v.type === 'error' && !v.resolved);

  return {
    ...deal,
    status: hasErrors ? 'validating' : 'ready',
    phase: 'validation',
    currentStep: 'data_validation',
    completedSteps: [...deal.completedSteps, 'data_upload', 'data_parsing'],
    validationResults,
    updatedAt: new Date().toISOString(),
    auditLog: [
      ...deal.auditLog,
      {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: 'VALIDATION_RUN',
        actor: 'system',
        details: `Validation completed with ${validationResults.filter(v => v.type === 'error').length} errors and ${validationResults.filter(v => v.type === 'warning').length} warnings`,
        metadata: { results: validationResults },
      },
    ],
  };
}

export function simulateKYCVerification(deal: DealState): DealState {
  // Simulate KYC verification - in production this would call actual KYC APIs
  const updatedRecipients = deal.recipients.map(r => ({
    ...r,
    kycStatus: Math.random() > 0.1 ? 'verified' : 'pending' as RecipientState['kycStatus'],
    bankVerified: Math.random() > 0.15,
  }));

  const allVerified = updatedRecipients.every(r => r.kycStatus === 'verified' && r.bankVerified);

  return {
    ...deal,
    status: allVerified ? 'ready' : 'validating',
    phase: 'kyc_verification',
    currentStep: 'kyc_verification',
    completedSteps: [...deal.completedSteps, 'data_validation', 'discrepancy_resolution', 'kyc_initiation'],
    recipients: updatedRecipients,
    updatedAt: new Date().toISOString(),
    auditLog: [
      ...deal.auditLog,
      {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: 'KYC_VERIFICATION',
        actor: 'system',
        details: `KYC verification completed. ${updatedRecipients.filter(r => r.kycStatus === 'verified').length}/${updatedRecipients.length} recipients verified.`,
      },
    ],
  };
}

export function executePayments(deal: DealState): DealState {
  // Simulate payment execution
  const updatedDisbursements = deal.fundsFlow.disbursements.map(d => ({
    ...d,
    status: 'completed' as Disbursement['status'],
    wireReference: `WIRE-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
    processedAt: new Date().toISOString(),
  }));

  const updatedRecipients = deal.recipients.map(r => ({
    ...r,
    paymentStatus: 'completed' as RecipientState['paymentStatus'],
    paymentReference: updatedDisbursements.find(d => d.recipientId === r.id)?.wireReference,
  }));

  return {
    ...deal,
    status: 'completed',
    phase: 'complete',
    currentStep: 'audit_finalization',
    completedSteps: EXECUTION_STEPS.map(s => s.id),
    recipients: updatedRecipients,
    fundsFlow: {
      ...deal.fundsFlow,
      disbursements: updatedDisbursements,
    },
    updatedAt: new Date().toISOString(),
    auditLog: [
      ...deal.auditLog,
      {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: 'PAYMENTS_EXECUTED',
        actor: 'system',
        details: `All ${updatedDisbursements.length} payments executed successfully. Total disbursed: $${deal.fundsFlow.totalNet.toLocaleString()}`,
        metadata: { disbursements: updatedDisbursements },
      },
      {
        id: `log-${Date.now() + 1}`,
        timestamp: new Date().toISOString(),
        action: 'DEAL_COMPLETED',
        actor: 'system',
        details: `Deal "${deal.name}" completed successfully.`,
      },
    ],
  };
}

export function getPhaseProgress(deal: DealState): { phase: DealPhase; progress: number; stepsCompleted: number; totalSteps: number } {
  const phaseSteps = EXECUTION_STEPS.filter(s => s.phase === deal.phase);
  const completedPhaseSteps = phaseSteps.filter(s => deal.completedSteps.includes(s.id));
  
  return {
    phase: deal.phase,
    progress: phaseSteps.length > 0 ? (completedPhaseSteps.length / phaseSteps.length) * 100 : 0,
    stepsCompleted: completedPhaseSteps.length,
    totalSteps: phaseSteps.length,
  };
}

export function getOverallProgress(deal: DealState): number {
  return (deal.completedSteps.length / EXECUTION_STEPS.length) * 100;
}
