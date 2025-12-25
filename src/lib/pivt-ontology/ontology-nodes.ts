/**
 * PIVT Ontology Node Type Definitions
 * Comprehensive interfaces for Deal, Amount, and Action nodes
 * Including properties, functions, actions, and automations
 */

// =============================================================================
// BASE TYPES
// =============================================================================

/** Status types used across ontology nodes */
export type NodeStatus = 'draft' | 'pending' | 'active' | 'blocked' | 'completed' | 'cancelled';

/** Severity levels for issues and blockers */
export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

/** Currency codes */
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'CHF' | 'JPY' | 'CNY';

/** Base interface for all ontology node properties */
export interface BaseNodeProperties {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  version: number;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

/** Base interface for ontology functions */
export interface OntologyFunction<TParams = unknown, TReturn = unknown> {
  name: string;
  description: string;
  parameters?: TParams;
  returnType?: string;
  async: boolean;
  requiresAuth: boolean;
  auditLogged: boolean;
}

/** Base interface for ontology actions */
export interface OntologyAction {
  name: string;
  description: string;
  status: 'available' | 'pending' | 'blocked' | 'completed' | 'disabled';
  blockedReason?: string;
  dependencies?: string[];
  requiredPermissions?: string[];
  estimatedDuration?: string;
}

/** Base interface for ontology automations */
export interface OntologyAutomation {
  name: string;
  description: string;
  trigger: AutomationTrigger;
  enabled: boolean;
  lastRun?: string;
  nextRun?: string;
  runCount: number;
  failureCount: number;
  conditions?: AutomationCondition[];
}

export type AutomationTrigger = 
  | { type: 'schedule'; cron: string }
  | { type: 'event'; eventName: string }
  | { type: 'condition'; expression: string }
  | { type: 'webhook'; endpoint: string };

export interface AutomationCondition {
  field: string;
  operator: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains' | 'in';
  value: unknown;
}

// =============================================================================
// DEAL NODE
// =============================================================================

/** Deal status progression */
export type DealStatus = 
  | 'draft'           // Initial creation
  | 'diligence'       // Due diligence phase
  | 'negotiation'     // Terms negotiation
  | 'documentation'   // Legal docs preparation
  | 'signing'         // Awaiting signatures
  | 'pending_close'   // All conditions met, awaiting close
  | 'closed'          // Successfully closed
  | 'terminated'      // Deal terminated
  | 'cancelled';      // Deal cancelled

/** Deal type classification */
export type DealType = 
  | 'ma_acquisition'
  | 'ma_merger'
  | 'ma_divestiture'
  | 'spac'
  | 'fund_liquidation'
  | 'secondary'
  | 'earnout'
  | 'recapitalization'
  | 'lbo'
  | 'growth_equity'
  | 'venture'
  | 'credit_facility'
  | 'refinancing';

/** Deal node properties */
export interface DealProperties extends BaseNodeProperties {
  // Core identification
  name: string;
  projectName?: string;
  dealType: DealType;
  status: DealStatus;
  
  // Parties
  targetName?: string;
  targetId?: string;
  buyerName?: string;
  buyerId?: string;
  sellerName?: string;
  sellerId?: string;
  sponsorName?: string;
  sponsorId?: string;
  
  // Financial terms
  totalConsideration: number;
  cashConsideration?: number;
  stockConsideration?: number;
  earnoutPotential?: number;
  escrowAmount?: number;
  holdbackAmount?: number;
  currency: CurrencyCode;
  
  // Valuation
  enterpriseValue?: number;
  equityValue?: number;
  evEbitdaMultiple?: number;
  evRevenueMultiple?: number;
  
  // Timeline
  expectedCloseDate?: string;
  actualCloseDate?: string;
  signingDate?: string;
  effectiveDate?: string;
  outsideDate?: string;
  
  // Classification
  sector?: string;
  subSector?: string;
  geography?: string;
  jurisdiction?: string;
  
  // Progress tracking
  completionPercentage: number;
  activeBlockers: number;
  pendingActions: number;
  
  // Linked counts
  partyCount: number;
  recipientCount: number;
  documentCount: number;
  paymentCount: number;
}

/** Deal function definitions */
export interface DealFunctions {
  /** Calculate overall deal progress based on milestones and tasks */
  calculateProgress: OntologyFunction<void, { percentage: number; phase: string; nextMilestone: string }>;
  
  /** Get deal summary with key metrics */
  getDealSummary: OntologyFunction<void, DealSummary>;
  
  /** Calculate total amounts by category */
  calculateTotals: OntologyFunction<void, DealTotals>;
  
  /** Validate all deal data for completeness */
  validateDealData: OntologyFunction<void, ValidationResult>;
  
  /** Generate closing checklist */
  generateClosingChecklist: OntologyFunction<void, ClosingChecklistItem[]>;
  
  /** Calculate days to close */
  calculateDaysToClose: OntologyFunction<void, { days: number; businessDays: number; isOverdue: boolean }>;
  
  /** Get all blockers affecting this deal */
  getBlockers: OntologyFunction<void, BlockerInfo[]>;
  
  /** Run compliance checks */
  runComplianceChecks: OntologyFunction<void, ComplianceResult>;
  
  /** Generate deal report */
  generateReport: OntologyFunction<{ format: 'pdf' | 'excel' | 'json' }, { url: string; generatedAt: string }>;
}

/** Deal action definitions */
export interface DealActions {
  /** Execute the deal close */
  executeClose: OntologyAction;
  
  /** Generate closing statement */
  generateClosingStatement: OntologyAction;
  
  /** Send deal summary to stakeholders */
  sendDealSummary: OntologyAction;
  
  /** Request additional documents */
  requestDocuments: OntologyAction;
  
  /** Escalate blockers */
  escalateBlockers: OntologyAction;
  
  /** Archive deal */
  archiveDeal: OntologyAction;
  
  /** Clone deal as template */
  cloneAsTemplate: OntologyAction;
}

/** Deal automation definitions */
export interface DealAutomations {
  /** Auto-update progress when milestones complete */
  autoUpdateProgress: OntologyAutomation;
  
  /** Send daily status report */
  dailyStatusReport: OntologyAutomation;
  
  /** Alert on approaching deadlines */
  deadlineAlerts: OntologyAutomation;
  
  /** Auto-escalate stale blockers */
  autoEscalateBlockers: OntologyAutomation;
  
  /** Sync with external systems */
  externalSync: OntologyAutomation;
}

/** Complete Deal node interface */
export interface DealNode {
  type: 'deal';
  properties: DealProperties;
  functions: DealFunctions;
  actions: DealActions;
  automations: DealAutomations;
  linkedNodes: {
    parties: string[];
    recipients: string[];
    documents: string[];
    amounts: string[];
    actions: string[];
    milestones: string[];
  };
}

// =============================================================================
// AMOUNT NODE
// =============================================================================

/** Amount type classification */
export type AmountType = 
  | 'consideration'      // Total deal consideration
  | 'cash_at_close'      // Cash paid at closing
  | 'stock'              // Stock consideration
  | 'earnout'            // Contingent earnout
  | 'escrow'             // Escrow amount
  | 'indemnity_escrow'   // Indemnification escrow
  | 'adjustment_escrow'  // Working capital adjustment escrow
  | 'holdback'           // Holdback amount
  | 'rollover_equity'    // Rollover equity
  | 'debt_payoff'        // Debt to be paid off
  | 'transaction_expense'// Transaction expenses
  | 'tax_withholding'    // Tax withholding
  | 'net_proceeds'       // Net proceeds to recipient
  | 'working_capital_adj'// Working capital adjustment
  | 'purchase_price_adj' // Purchase price adjustment
  | 'disbursement';      // Payment disbursement

/** Amount status */
export type AmountStatus = 
  | 'draft'              // Not yet finalized
  | 'calculated'         // Calculated but not verified
  | 'verified'           // Verified and approved
  | 'ready'              // Ready for disbursement
  | 'blocked'            // Blocked by issue
  | 'scheduled'          // Scheduled for payment
  | 'in_transit'         // Payment in progress
  | 'completed'          // Successfully disbursed
  | 'failed'             // Payment failed
  | 'reversed';          // Payment reversed

/** Amount node properties */
export interface AmountProperties extends BaseNodeProperties {
  // Core amount data
  value: number;
  currency: CurrencyCode;
  amountType: AmountType;
  status: AmountStatus;
  
  // Descriptive
  label: string;
  description?: string;
  category?: string;
  
  // Linked entities
  dealId: string;
  recipientId?: string;
  recipientName?: string;
  sourceId?: string;
  sourceName?: string;
  
  // Calculation details
  grossAmount?: number;
  deductions?: AmountDeduction[];
  netAmount?: number;
  
  // Tax information
  taxWithholdingRate?: number;
  taxWithholdingAmount?: number;
  taxJurisdiction?: string;
  taxFormRequired?: string;
  taxFormReceived?: boolean;
  
  // Payment details
  paymentMethod?: 'wire' | 'ach' | 'check' | 'stock_transfer' | 'escrow_release';
  bankAccountId?: string;
  wireInstructionsId?: string;
  scheduledDate?: string;
  executedDate?: string;
  confirmationNumber?: string;
  
  // Conditions
  releaseConditions?: ReleaseCondition[];
  allConditionsMet?: boolean;
  
  // Blocking info
  blockedBy?: string[];
  blockedReason?: string;
  blockedSince?: string;
  
  // Audit trail
  calculatedBy?: string;
  calculatedAt?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
}

/** Deduction from gross amount */
export interface AmountDeduction {
  type: 'tax' | 'fee' | 'escrow' | 'holdback' | 'adjustment' | 'other';
  label: string;
  amount: number;
  percentage?: number;
  reference?: string;
}

/** Release condition for escrow/holdback */
export interface ReleaseCondition {
  id: string;
  description: string;
  type: 'time' | 'milestone' | 'approval' | 'document' | 'verification';
  status: 'pending' | 'met' | 'waived' | 'failed';
  targetDate?: string;
  metAt?: string;
  metBy?: string;
}

/** Amount function definitions */
export interface AmountFunctions {
  /** Calculate net amount after deductions */
  calculateNet: OntologyFunction<void, { gross: number; deductions: number; net: number; breakdown: AmountDeduction[] }>;
  
  /** Calculate tax withholding */
  calculateTax: OntologyFunction<{ jurisdiction?: string }, { rate: number; amount: number; formRequired: string }>;
  
  /** Convert to different currency */
  convertCurrency: OntologyFunction<{ targetCurrency: CurrencyCode; date?: string }, { amount: number; rate: number; rateDate: string }>;
  
  /** Validate bank account for payment */
  validateBankAccount: OntologyFunction<void, { valid: boolean; issues: string[]; lastVerified: string }>;
  
  /** Check all release conditions */
  checkReleaseConditions: OntologyFunction<void, { allMet: boolean; conditions: ReleaseCondition[] }>;
  
  /** Calculate pro-rata share */
  calculateProRata: OntologyFunction<{ totalPool: number; ownershipPercentage: number }, { share: number; percentage: number }>;
  
  /** Get payment timeline */
  getPaymentTimeline: OntologyFunction<void, PaymentTimelineEvent[]>;
  
  /** Estimate wire arrival */
  estimateWireArrival: OntologyFunction<void, { estimatedDate: string; businessDays: number; cutoffTime: string }>;
}

/** Amount action definitions */
export interface AmountActions {
  /** Initiate disbursement */
  disburse: OntologyAction;
  
  /** Hold payment */
  hold: OntologyAction;
  
  /** Release held payment */
  release: OntologyAction;
  
  /** Request approval */
  requestApproval: OntologyAction;
  
  /** Verify amount calculation */
  verify: OntologyAction;
  
  /** Retry failed payment */
  retry: OntologyAction;
  
  /** Cancel payment */
  cancel: OntologyAction;
  
  /** Split into multiple payments */
  split: OntologyAction;
  
  /** Merge with another amount */
  merge: OntologyAction;
  
  /** Request tax form */
  requestTaxForm: OntologyAction;
}

/** Amount automation definitions */
export interface AmountAutomations {
  /** Auto-calculate when inputs change */
  autoCalculate: OntologyAutomation;
  
  /** Auto-verify bank accounts */
  autoVerifyBank: OntologyAutomation;
  
  /** Alert on blocked amounts */
  blockedAmountAlert: OntologyAutomation;
  
  /** Auto-release when conditions met */
  autoRelease: OntologyAutomation;
  
  /** Payment confirmation tracking */
  trackConfirmation: OntologyAutomation;
  
  /** Tax form reminder */
  taxFormReminder: OntologyAutomation;
}

/** Complete Amount node interface */
export interface AmountNode {
  type: 'amount';
  properties: AmountProperties;
  functions: AmountFunctions;
  actions: AmountActions;
  automations: AmountAutomations;
  linkedNodes: {
    deal: string;
    recipient?: string;
    source?: string;
    payments: string[];
    documents: string[];
    blockers: string[];
  };
}

// =============================================================================
// ACTION NODE
// =============================================================================

/** Action type classification */
export type ActionType = 
  | 'verification'       // Verify something (KYC, bank, etc.)
  | 'approval'           // Get approval
  | 'document'           // Document-related action
  | 'payment'            // Payment-related action
  | 'communication'      // Send notification/email
  | 'calculation'        // Calculate something
  | 'review'             // Review and sign-off
  | 'integration'        // External system integration
  | 'compliance'         // Compliance check
  | 'closing'            // Closing-related action
  | 'custom';            // Custom action

/** Action status */
export type ActionStatus = 
  | 'not_started'        // Not yet started
  | 'pending'            // Waiting to start
  | 'in_progress'        // Currently being worked on
  | 'blocked'            // Blocked by dependency or issue
  | 'awaiting_input'     // Waiting for external input
  | 'under_review'       // Under review
  | 'approved'           // Approved, ready to execute
  | 'executing'          // Currently executing
  | 'completed'          // Successfully completed
  | 'failed'             // Failed to complete
  | 'skipped'            // Skipped (not required)
  | 'cancelled';         // Cancelled

/** Action priority */
export type ActionPriority = 'critical' | 'high' | 'medium' | 'low';

/** Action node properties */
export interface ActionProperties extends BaseNodeProperties {
  // Core identification
  name: string;
  description: string;
  actionType: ActionType;
  status: ActionStatus;
  priority: ActionPriority;
  
  // Categorization
  category?: string;
  workstream?: string;
  phase?: string;
  
  // Assignment
  assignedTo?: string;
  assignedToName?: string;
  assignedToEmail?: string;
  assignedAt?: string;
  ownerId?: string;
  ownerName?: string;
  
  // Timeline
  dueDate?: string;
  startDate?: string;
  completedDate?: string;
  estimatedDuration?: number; // in minutes
  actualDuration?: number;    // in minutes
  
  // Dependencies
  dependsOn: string[];          // Action IDs this depends on
  blockedBy: string[];          // Blocker IDs blocking this
  enables: string[];            // Action IDs this enables when complete
  
  // Progress
  progressPercentage: number;
  checklistItems?: ChecklistItem[];
  
  // Blocking details
  isBlocked: boolean;
  blockedReason?: string;
  blockedSince?: string;
  blockerSeverity?: Severity;
  
  // Resolution
  resolutionSteps?: string[];
  suggestedResolution?: string;
  
  // Linked entities
  dealId: string;
  relatedObjectId?: string;
  relatedObjectType?: string;
  
  // Execution details
  executionMethod?: 'manual' | 'automated' | 'hybrid';
  automationId?: string;
  lastExecutionResult?: ExecutionResult;
  
  // Audit
  statusHistory: StatusHistoryEntry[];
  comments: ActionComment[];
}

/** Checklist item within an action */
export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  completedAt?: string;
  completedBy?: string;
  required: boolean;
  order: number;
}

/** Execution result */
export interface ExecutionResult {
  success: boolean;
  executedAt: string;
  executedBy?: string;
  duration: number;
  output?: unknown;
  error?: string;
  logs?: string[];
}

/** Status history entry */
export interface StatusHistoryEntry {
  status: ActionStatus;
  changedAt: string;
  changedBy?: string;
  reason?: string;
}

/** Action comment */
export interface ActionComment {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt?: string;
  mentions?: string[];
}

/** Action function definitions */
export interface ActionFunctions {
  /** Check if all dependencies are met */
  checkDependencies: OntologyFunction<void, { allMet: boolean; pending: string[]; blocked: string[] }>;
  
  /** Estimate completion time */
  estimateCompletion: OntologyFunction<void, { estimatedDate: string; confidence: number; factors: string[] }>;
  
  /** Get critical path impact */
  getCriticalPathImpact: OntologyFunction<void, { onCriticalPath: boolean; delayImpact: number; affectedActions: string[] }>;
  
  /** Calculate progress from checklist */
  calculateProgress: OntologyFunction<void, { percentage: number; completed: number; total: number }>;
  
  /** Get blocker details */
  getBlockerDetails: OntologyFunction<void, BlockerInfo[]>;
  
  /** Suggest resolution steps */
  suggestResolution: OntologyFunction<void, { steps: string[]; estimatedTime: number; confidence: number }>;
  
  /** Get action history */
  getHistory: OntologyFunction<void, StatusHistoryEntry[]>;
  
  /** Validate action can be executed */
  validateExecution: OntologyFunction<void, { canExecute: boolean; issues: string[]; warnings: string[] }>;
}

/** Action action definitions (meta!) */
export interface ActionActions {
  /** Start working on this action */
  start: OntologyAction;
  
  /** Mark as complete */
  complete: OntologyAction;
  
  /** Mark as blocked */
  markBlocked: OntologyAction;
  
  /** Resolve blocker */
  resolveBlocker: OntologyAction;
  
  /** Reassign to someone else */
  reassign: OntologyAction;
  
  /** Request help/escalate */
  escalate: OntologyAction;
  
  /** Skip this action */
  skip: OntologyAction;
  
  /** Cancel this action */
  cancel: OntologyAction;
  
  /** Add comment */
  addComment: OntologyAction;
  
  /** Set reminder */
  setReminder: OntologyAction;
  
  /** Execute automated action */
  execute: OntologyAction;
}

/** Action automation definitions */
export interface ActionAutomations {
  /** Auto-start when dependencies met */
  autoStart: OntologyAutomation;
  
  /** Auto-assign based on rules */
  autoAssign: OntologyAutomation;
  
  /** Due date reminder */
  dueDateReminder: OntologyAutomation;
  
  /** Overdue escalation */
  overdueEscalation: OntologyAutomation;
  
  /** Auto-complete when checklist done */
  autoComplete: OntologyAutomation;
  
  /** Blocker notification */
  blockerNotification: OntologyAutomation;
  
  /** Progress update notification */
  progressUpdate: OntologyAutomation;
}

/** Complete Action node interface */
export interface ActionNode {
  type: 'action';
  properties: ActionProperties;
  functions: ActionFunctions;
  actions: ActionActions;
  automations: ActionAutomations;
  linkedNodes: {
    deal: string;
    dependencies: string[];
    blockers: string[];
    enables: string[];
    relatedObject?: string;
    assignee?: string;
  };
}

// =============================================================================
// SUPPORTING TYPES
// =============================================================================

/** Deal summary returned by getDealSummary function */
export interface DealSummary {
  dealId: string;
  dealName: string;
  status: DealStatus;
  totalConsideration: number;
  currency: CurrencyCode;
  completionPercentage: number;
  daysToClose: number;
  activeBlockers: number;
  pendingActions: number;
  readyAmount: number;
  blockedAmount: number;
  partyCount: number;
  recipientCount: number;
  documentCount: number;
}

/** Deal totals returned by calculateTotals function */
export interface DealTotals {
  totalConsideration: number;
  cashAtClose: number;
  escrowAmount: number;
  holdbackAmount: number;
  earnoutPotential: number;
  transactionExpenses: number;
  debtPayoff: number;
  netToSellers: number;
  byRecipient: Array<{ recipientId: string; recipientName: string; amount: number }>;
}

/** Validation result */
export interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  completeness: number;
}

export interface ValidationIssue {
  field: string;
  message: string;
  severity: Severity;
  suggestion?: string;
}

/** Closing checklist item */
export interface ClosingChecklistItem {
  id: string;
  category: string;
  item: string;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked' | 'not_applicable';
  assignee?: string;
  dueDate?: string;
  notes?: string;
}

/** Blocker information */
export interface BlockerInfo {
  id: string;
  type: string;
  severity: Severity;
  description: string;
  blockedObjects: string[];
  blockedAmount?: number;
  createdAt: string;
  assignedTo?: string;
  suggestedResolution?: string;
  estimatedResolutionTime?: number;
}

/** Compliance check result */
export interface ComplianceResult {
  passed: boolean;
  checks: Array<{
    name: string;
    passed: boolean;
    details: string;
    requirement?: string;
  }>;
  overallScore: number;
  requiredActions: string[];
}

/** Payment timeline event */
export interface PaymentTimelineEvent {
  date: string;
  event: string;
  status: 'completed' | 'current' | 'upcoming';
  details?: string;
}

// =============================================================================
// TYPE GUARDS
// =============================================================================

export function isDealNode(node: unknown): node is DealNode {
  return (node as DealNode)?.type === 'deal';
}

export function isAmountNode(node: unknown): node is AmountNode {
  return (node as AmountNode)?.type === 'amount';
}

export function isActionNode(node: unknown): node is ActionNode {
  return (node as ActionNode)?.type === 'action';
}

// =============================================================================
// FACTORY FUNCTIONS
// =============================================================================

/** Create a new Deal node with defaults */
export function createDealNode(props: Partial<DealProperties>): DealNode {
  const now = new Date().toISOString();
  return {
    type: 'deal',
    properties: {
      id: props.id || crypto.randomUUID(),
      name: props.name || 'New Deal',
      dealType: props.dealType || 'ma_acquisition',
      status: props.status || 'draft',
      totalConsideration: props.totalConsideration || 0,
      currency: props.currency || 'USD',
      completionPercentage: props.completionPercentage || 0,
      activeBlockers: props.activeBlockers || 0,
      pendingActions: props.pendingActions || 0,
      partyCount: props.partyCount || 0,
      recipientCount: props.recipientCount || 0,
      documentCount: props.documentCount || 0,
      paymentCount: props.paymentCount || 0,
      createdAt: props.createdAt || now,
      updatedAt: props.updatedAt || now,
      version: props.version || 1,
      ...props,
    },
    functions: {} as DealFunctions,
    actions: {} as DealActions,
    automations: {} as DealAutomations,
    linkedNodes: {
      parties: [],
      recipients: [],
      documents: [],
      amounts: [],
      actions: [],
      milestones: [],
    },
  };
}

/** Create a new Amount node with defaults */
export function createAmountNode(props: Partial<AmountProperties>): AmountNode {
  const now = new Date().toISOString();
  return {
    type: 'amount',
    properties: {
      id: props.id || crypto.randomUUID(),
      label: props.label || 'New Amount',
      value: props.value || 0,
      currency: props.currency || 'USD',
      amountType: props.amountType || 'consideration',
      status: props.status || 'draft',
      dealId: props.dealId || '',
      createdAt: props.createdAt || now,
      updatedAt: props.updatedAt || now,
      version: props.version || 1,
      ...props,
    },
    functions: {} as AmountFunctions,
    actions: {} as AmountActions,
    automations: {} as AmountAutomations,
    linkedNodes: {
      deal: props.dealId || '',
      payments: [],
      documents: [],
      blockers: [],
    },
  };
}

/** Create a new Action node with defaults */
export function createActionNode(props: Partial<ActionProperties>): ActionNode {
  const now = new Date().toISOString();
  return {
    type: 'action',
    properties: {
      id: props.id || crypto.randomUUID(),
      name: props.name || 'New Action',
      description: props.description || '',
      actionType: props.actionType || 'custom',
      status: props.status || 'not_started',
      priority: props.priority || 'medium',
      dealId: props.dealId || '',
      dependsOn: props.dependsOn || [],
      blockedBy: props.blockedBy || [],
      enables: props.enables || [],
      progressPercentage: props.progressPercentage || 0,
      isBlocked: props.isBlocked || false,
      statusHistory: props.statusHistory || [],
      comments: props.comments || [],
      createdAt: props.createdAt || now,
      updatedAt: props.updatedAt || now,
      version: props.version || 1,
      ...props,
    },
    functions: {} as ActionFunctions,
    actions: {} as ActionActions,
    automations: {} as ActionAutomations,
    linkedNodes: {
      deal: props.dealId || '',
      dependencies: props.dependsOn || [],
      blockers: props.blockedBy || [],
      enables: props.enables || [],
    },
  };
}
