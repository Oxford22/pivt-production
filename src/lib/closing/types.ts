/**
 * Last-Mile M&A Closing Types
 * Comprehensive interfaces for closing conditions, signatures, binders, working capital, earnouts, funds flow, and post-closing
 */

// ============ Closing Condition Types ============

export type ClosingConditionCategory = 'regulatory' | 'consent' | 'financing' | 'legal' | 'other';
export type ClosingConditionStatus = 'pending' | 'in_progress' | 'satisfied' | 'waived' | 'failed';
export type ConditionPriority = 1 | 2 | 3; // 1=critical, 2=important, 3=minor

export interface ClosingCondition {
  id: string;
  dealId: string;
  conditionName: string;
  category: ClosingConditionCategory;
  responsibleParty?: string;
  responsibleEmail?: string;
  status: ClosingConditionStatus;
  dueDate?: string;
  satisfiedDate?: string;
  priority: ConditionPriority;
  notes?: string;
  evidenceDocumentId?: string;
  aiConfidence?: number;
  createdAt: string;
  updatedAt: string;
}

// ============ Signature Requirement Types ============

export type DocumentType = 'spa' | 'escrow_agreement' | 'joinder' | 'consent' | 'officer_cert' | 'other';
export type SignerRole = 'buyer' | 'seller' | 'director' | 'officer' | 'witness' | 'notary';
export type SignatureStatus = 'pending' | 'sent' | 'viewed' | 'signed' | 'declined';

export interface SignatureRequirement {
  id: string;
  dealId: string;
  documentName: string;
  documentType?: DocumentType;
  signerName: string;
  signerEmail?: string;
  signerRole?: SignerRole;
  signatureStatus: SignatureStatus;
  docusignEnvelopeId?: string;
  sentAt?: string;
  signedAt?: string;
  dueDate?: string;
  isBlocking: boolean;
  createdAt: string;
}

// ============ Closing Binder Types ============

export type BinderDocumentStatus = 'pending' | 'draft' | 'final' | 'executed';

export interface ClosingBinderItem {
  id: string;
  dealId: string;
  documentId?: string;
  sectionNumber?: string;
  sectionName: string;
  documentTitle: string;
  documentStatus: BinderDocumentStatus;
  responsibleParty?: string;
  dueDate?: string;
  notes?: string;
  sortOrder?: number;
  createdAt: string;
}

export interface BinderSection {
  sectionNumber: string;
  sectionName: string;
  items: ClosingBinderItem[];
}

// ============ Working Capital Types ============

export type WorkingCapitalStatus = 'pending' | 'preliminary' | 'disputed' | 'final';
export type CalculationMethodology = 'average' | 'point_in_time' | 'custom';

export interface WorkingCapitalLineItem {
  category: string;
  target: number;
  actual: number;
  variance: number;
}

export interface WorkingCapitalAdjustment {
  id: string;
  dealId: string;
  targetWorkingCapital?: number;
  estimatedWorkingCapital?: number;
  actualWorkingCapital?: number;
  adjustmentAmount?: number;
  calculationMethodology?: CalculationMethodology;
  measurementDate?: string;
  disputeDeadline?: string;
  status: WorkingCapitalStatus;
  lineItems: WorkingCapitalLineItem[];
  accountantReviewDate?: string;
  createdAt: string;
  updatedAt: string;
}

// ============ Earnout Milestone Types ============

export type EarnoutMetricType = 'revenue' | 'ebitda' | 'arr' | 'customer_count' | 'product';
export type EarnoutStatus = 'active' | 'achieved' | 'missed' | 'disputed' | 'paid';

export interface EarnoutMilestone {
  id: string;
  dealId: string;
  milestoneName: string;
  metricType: EarnoutMetricType;
  targetValue: number;
  currentValue: number;
  payoutAmount: number;
  measurementStartDate?: string;
  measurementEndDate?: string;
  paymentDueDate?: string;
  status: EarnoutStatus;
  progressPercentage: number;
  isAtRisk: boolean;
  riskFactors?: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============ Funds Flow Types ============

export type PaymentMethod = 'wire' | 'ach' | 'check' | 'escrow';
export type FundsFlowCategory = 'consideration' | 'escrow' | 'expense' | 'adjustment' | 'payoff';
export type FundsFlowStatus = 'pending' | 'initiated' | 'completed';

export interface FundsFlowItem {
  id: string;
  dealId: string;
  flowOrder: number;
  description: string;
  sourceAccount?: string;
  destinationAccount?: string;
  amount: number;
  wireReference?: string;
  paymentMethod: PaymentMethod;
  category?: FundsFlowCategory;
  status: FundsFlowStatus;
  notes?: string;
  createdAt: string;
}

// ============ Post-Closing Obligation Types ============

export type ObligationCategory = 'notice' | 'filing' | 'payment' | 'delivery' | 'covenant';
export type ObligationStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';
export type ObligationPriority = 'critical' | 'high' | 'normal' | 'low';
export type RecurrencePattern = 'monthly' | 'quarterly' | 'annually';

export interface PostClosingObligation {
  id: string;
  dealId: string;
  obligationName: string;
  obligorParty: string;
  obligeeParty?: string;
  category: ObligationCategory;
  dueDate?: string;
  reminderDays: number[];
  status: ObligationStatus;
  completedDate?: string;
  evidenceDocumentId?: string;
  recurring: boolean;
  recurrencePattern?: RecurrencePattern;
  priority: ObligationPriority;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============ Closing Readiness Types ============

export interface ClosingReadinessScore {
  overallScore: number;
  conditionsScore: number;
  signaturesScore: number;
  documentsScore: number;
  workingCapitalScore: number;
  complianceScore: number;
  blockers: string[];
  warnings: string[];
  recommendations: string[];
}

// ============ AI Extraction Types ============

export interface ExtractedClosingCondition {
  conditionName: string;
  category: ClosingConditionCategory;
  responsibleParty?: string;
  dueDate?: string;
  priority: ConditionPriority;
  aiConfidence: number;
}

export interface ExtractedSignatureRequirement {
  documentName: string;
  documentType: DocumentType;
  signerName: string;
  signerRole: SignerRole;
  isBlocking: boolean;
  aiConfidence: number;
}

export interface ExtractedPostClosingObligation {
  obligationName: string;
  obligorParty: string;
  category: ObligationCategory;
  dueDate?: string;
  recurring: boolean;
  priority: ObligationPriority;
  aiConfidence: number;
}
