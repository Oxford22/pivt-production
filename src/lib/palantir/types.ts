/**
 * Comprehensive TypeScript interfaces for M&A deal management entities
 * These interfaces match Palantir ontology object types for the transaction stack
 */

// ============ Core Deal Entity ============

/** Primary deal status values */
export type DealStatus = 
  | "pipeline" 
  | "loi_signed" 
  | "due_diligence" 
  | "definitive_agreement" 
  | "closing" 
  | "closed" 
  | "terminated";

/** Deal transaction types */
export type DealType = 
  | "acquisition" 
  | "merger" 
  | "divestiture" 
  | "joint_venture"
  | "carve_out"
  | "spin_off";

/** Confidentiality levels for deal information */
export type ConfidentialityLevel = 
  | "public" 
  | "restricted" 
  | "highly_confidential";

/** Core Deal Entity representing an M&A transaction */
export interface PalantirDeal {
  dealId: string;
  dealName: string;
  dealType: DealType;
  status: DealStatus;
  targetCompanyName: string;
  acquirerCompanyName: string;
  dealValue: number;
  currency: string;
  announcementDate?: string;
  expectedClosingDate?: string;
  actualClosingDate?: string;
  leadAdvisor?: string;
  confidentialityLevel: ConfidentialityLevel;
  createdAt: string;
  updatedAt: string;
  // Computed
  daysUntilClose?: number;
  totalEscrowHeld?: number;
  totalDisbursed?: number;
}

// ============ Party Entity ============

export type PartyType = 
  | "buyer" 
  | "seller" 
  | "target" 
  | "advisor" 
  | "lender" 
  | "escrow_agent"
  | "shareholder"
  | "optionholder"
  | "warrantholder";

export type EntityType = 
  | "corporation" 
  | "llc" 
  | "partnership" 
  | "individual" 
  | "trust"
  | "estate";

export type KYCStatus = 
  | "pending" 
  | "in_progress" 
  | "verified" 
  | "failed" 
  | "expired";

export type AMLStatus = 
  | "clear" 
  | "flagged" 
  | "under_review";

export interface BeneficialOwner {
  name: string;
  ownershipPercentage: number;
  nationality: string;
  pepStatus: boolean;
}

export interface PalantirParty {
  partyId: string;
  dealId: string;
  partyType: PartyType;
  entityName: string;
  entityType: EntityType;
  jurisdiction: string;
  primaryContactName: string;
  primaryContactEmail: string;
  kycStatus: KYCStatus;
  kycVerificationDate?: string;
  amlScreeningStatus: AMLStatus;
  beneficialOwners?: BeneficialOwner[];
}

// ============ Banking Credential Entity ============

export type BankAccountType = "checking" | "savings" | "money_market";
export type BankVerificationMethod = "micro_deposit" | "plaid" | "manual" | "voided_check";

export interface BankingCredential {
  credentialId: string;
  partyId: string;
  bankName: string;
  accountType: BankAccountType;
  routingNumber: string;
  accountNumber: string;
  swiftCode?: string;
  iban?: string;
  intermediaryBank?: {
    bankName: string;
    swiftCode: string;
    routingNumber?: string;
  };
  isVerified: boolean;
  verificationMethod?: BankVerificationMethod;
  lastVerifiedDate?: string;
  plaidAccessToken?: string;
  modernTreasuryCounterpartyId?: string;
}

// ============ Security Class Entity ============

export type SecurityType = 
  | "common" 
  | "preferred_series_a" 
  | "preferred_series_b" 
  | "preferred_series_c"
  | "preferred_series_d"
  | "option" 
  | "warrant" 
  | "convertible_note"
  | "safe";

export type ParticipationType = "non_participating" | "participating_capped" | "participating_uncapped";

export interface SecurityClass {
  classId: string;
  dealId: string;
  className: string;
  securityType: SecurityType;
  /** Seniority in waterfall (1 = most senior) */
  seniority: number;
  /** Liquidation preference multiplier (e.g., 1.0 = 1x) */
  liquidationPreference: number;
  participationType: ParticipationType;
  /** Cap on participation (e.g., 3.0 = 3x cap) */
  participationCap?: number;
  /** Conversion ratio to common */
  conversionRatio: number;
  /** Original issue price per share */
  originalIssuePrice: number;
  /** Total authorized shares */
  authorizedShares: number;
  /** Total issued shares */
  issuedShares: number;
  /** Anti-dilution protection type */
  antiDilutionType?: "broad_based" | "narrow_based" | "full_ratchet" | "none";
  // Computed
  effectiveLiquidationAmount?: number;
  isParticipating?: boolean;
}

// ============ Security Holding Entity (Cap Table) ============

export type VestingStatus = "unvested" | "partially_vested" | "fully_vested" | "accelerated";

export interface VestingSchedule {
  vestingStartDate: string;
  cliffMonths: number;
  totalVestingMonths: number;
  vestingPercentagePerMonth: number;
  accelerationTrigger?: "single_trigger" | "double_trigger";
}

export interface SecurityHolding {
  holdingId: string;
  dealId: string;
  partyId: string;
  classId: string;
  /** Total shares held */
  shareCount: number;
  /** Shares currently vested */
  vestedShares: number;
  vestingStatus: VestingStatus;
  vestingSchedule?: VestingSchedule;
  /** Grant date for options/warrants */
  grantDate?: string;
  /** Exercise/strike price */
  exercisePrice?: number;
  /** Expiration date for options */
  expirationDate?: string;
  /** Certificate number */
  certificateNumber?: string;
  /** Data source (Carta, Pulley, manual) */
  dataSource: "carta" | "pulley" | "shareworks" | "manual";
  lastSyncedAt?: string;
  // Computed
  proRataShare?: number;
  fullyDilutedPercentage?: number;
  grossProceeds?: number;
}

// ============ Waterfall Tier Entity ============

export type TierCategory = 
  | "transaction_expenses"
  | "debt_payoff"
  | "preferred_liquidation"
  | "preferred_participation"
  | "common_distribution"
  | "escrow_holdback"
  | "earnout_reserve"
  | "tax_withholding";

export type DistributionMethod = "pro_rata" | "fixed_amount" | "formula" | "pari_passu";

export interface WaterfallTier {
  tierId: string;
  dealId: string;
  tierName: string;
  tierCategory: TierCategory;
  /** Priority in waterfall (1 = first) */
  priority: number;
  /** Distribution method for this tier */
  distributionMethod: DistributionMethod;
  /** Calculation formula (e.g., "shareCount * perSharePrice") */
  calculationFormula: string;
  /** Total amount allocated to this tier */
  tierAmount: number;
  /** Amount already distributed */
  distributedAmount: number;
  /** Applicable security classes */
  applicableClassIds: string[];
  /** Recipients in this tier */
  recipientPartyIds: string[];
  // Computed
  amountRemaining?: number;
  percentDistributed?: number;
}

// ============ Payment Allocation Entity ============

export type AllocationStatus = 
  | "calculated"
  | "pending_approval"
  | "approved"
  | "disbursed"
  | "on_hold"
  | "failed";

export interface PaymentAllocation {
  allocationId: string;
  dealId: string;
  partyId: string;
  tierId: string;
  holdingId?: string;
  /** Gross proceeds before any deductions */
  grossProceeds: number;
  /** Federal tax withholding */
  federalWithholding: number;
  /** State tax withholding */
  stateWithholding: number;
  /** Other withholdings (FICA, etc.) */
  otherWithholdings: number;
  /** Escrow holdback amount */
  escrowHoldback: number;
  /** Other deductions (expenses, fees) */
  otherDeductions: number;
  /** Net amount to be paid */
  netAmount: number;
  currency: string;
  status: AllocationStatus;
  paymentMethod: "wire" | "ach" | "check";
  bankingCredentialId?: string;
  /** Modern Treasury payment order ID */
  modernTreasuryPaymentOrderId?: string;
  scheduledDate?: string;
  executedDate?: string;
  // Computed
  totalDeductions?: number;
  effectiveTaxRate?: number;
}

// ============ Escrow Account Entity ============

export type EscrowType = 
  | "indemnification"
  | "working_capital_adjustment"
  | "earnout"
  | "tax_holdback"
  | "litigation_reserve"
  | "general_holdback"
  | "rep_warranty";

export type EscrowReleaseType = "scheduled" | "milestone" | "claim_resolution" | "expiration";

export interface EscrowReleaseSchedule {
  releaseDate: string;
  releaseType: EscrowReleaseType;
  releasePercentage: number;
  releaseAmount: number;
  conditions?: string[];
}

export interface EscrowAccount {
  accountId: string;
  dealId: string;
  escrowType: EscrowType;
  escrowAgentPartyId: string;
  /** Initial funded amount */
  initialBalance: number;
  /** Current balance */
  currentBalance: number;
  currency: string;
  /** Release schedule */
  releaseSchedule: EscrowReleaseSchedule[];
  /** Final expiration date */
  expirationDate: string;
  /** Bank account details */
  bankName?: string;
  accountNumber?: string;
  /** Modern Treasury ledger account ID */
  modernTreasuryLedgerAccountId?: string;
  // Computed
  totalReleased?: number;
  totalClaims?: number;
  availableForRelease?: number;
  daysUntilNextRelease?: number;
  daysUntilExpiration?: number;
}

// ============ Escrow Transaction Entity ============

export type EscrowTransactionType = 
  | "initial_funding"
  | "scheduled_release"
  | "claim_payout"
  | "interest_credit"
  | "fee_debit"
  | "final_release";

export interface EscrowTransaction {
  transactionId: string;
  accountId: string;
  transactionType: EscrowTransactionType;
  amount: number;
  balanceAfter: number;
  transactionDate: string;
  description: string;
  relatedClaimId?: string;
  relatedPartyId?: string;
  bai2TransactionCode?: string;
}

// ============ Indemnification Claim Entity ============

export type ClaimStatus = 
  | "submitted"
  | "under_review"
  | "disputed"
  | "approved"
  | "paid"
  | "rejected"
  | "withdrawn";

export type ClaimCategory = 
  | "breach_of_rep"
  | "breach_of_warranty"
  | "breach_of_covenant"
  | "tax_indemnity"
  | "third_party_claim"
  | "other";

export interface IndemnificationClaim {
  claimId: string;
  dealId: string;
  accountId: string;
  claimingPartyId: string;
  claimCategory: ClaimCategory;
  claimAmount: number;
  approvedAmount?: number;
  claimDescription: string;
  submissionDate: string;
  resolutionDate?: string;
  status: ClaimStatus;
  supportingDocuments: string[];
  // For tracking basket/cap utilization
  basketType: "deductible" | "tipping" | "none";
  basketAmount?: number;
  capType: "overall" | "category_specific";
  capAmount?: number;
  // Computed
  basketUtilization?: number;
  capUtilization?: number;
}

// ============ Tax Form Entity ============

export type TaxFormType = 
  | "W-9"
  | "W-8BEN"
  | "W-8BEN-E"
  | "W-8ECI"
  | "W-8EXP"
  | "W-8IMY"
  | "1099-B"
  | "1099-DIV"
  | "1042-S";

export type TaxFormStatus = "pending" | "received" | "validated" | "expired" | "rejected";

export interface TaxForm {
  formId: string;
  partyId: string;
  formType: TaxFormType;
  status: TaxFormStatus;
  receivedDate?: string;
  validatedDate?: string;
  expirationDate?: string;
  documentPath?: string;
  taxIdentificationNumber?: string;
  isForeignPerson: boolean;
  claimedTreatyBenefits?: boolean;
  treatyCountry?: string;
  // Computed
  isExpired?: boolean;
  daysUntilExpiration?: number;
  isValid?: boolean;
}

// ============ Withholding Determination Entity ============

export type WithholdingType = 
  | "federal_income"
  | "state_income"
  | "backup_withholding"
  | "fatca"
  | "fica"
  | "treaty_rate";

export interface WithholdingDetermination {
  determinationId: string;
  allocationId: string;
  partyId: string;
  withholdingType: WithholdingType;
  /** Standard rate before treaty benefits */
  standardRate: number;
  /** Treaty reduced rate (if applicable) */
  treatyRate?: number;
  /** Effective rate applied */
  effectiveRate: number;
  /** Calculated withholding amount */
  calculatedAmount: number;
  /** Tax form used for determination */
  taxFormId?: string;
  /** State jurisdiction (for state withholding) */
  stateJurisdiction?: string;
  determinationDate: string;
  notes?: string;
}

// ============ Compliance Status Entity (Aggregated) ============

export type ComplianceCategory = "kyc" | "kyb" | "aml" | "sanctions" | "pep" | "adverse_media";

export interface ComplianceCheck {
  category: ComplianceCategory;
  status: "passed" | "failed" | "pending" | "review_required";
  provider: "alloy" | "persona" | "middesk" | "comply_advantage" | "manual";
  checkedAt: string;
  expiresAt?: string;
  riskScore?: number;
  findings?: string[];
}

export interface ComplianceStatus {
  statusId: string;
  partyId: string;
  dealId: string;
  overallStatus: "compliant" | "non_compliant" | "pending" | "review_required";
  checks: ComplianceCheck[];
  lastUpdated: string;
  /** Whether this blocks deal closing */
  isCloseBlocking: boolean;
  blockingReasons?: string[];
  // Computed
  expiringChecks?: ComplianceCheck[];
  failedChecks?: ComplianceCheck[];
}

// ============ Existing Entities (Updated) ============

export interface PalantirEscrowCondition {
  conditionId: string;
  dealId: string;
  escrowAmount: number;
  currency: string;
  conditionType: EscrowType;
  triggerDescription: string;
  releaseConditions: string[];
  releaseDate?: string;
  expirationDate: string;
  status: "pending" | "partially_released" | "fully_released" | "forfeited";
  escrowAgentId: string;
  releasedAmount: number;
  remainingAmount: number;
}

export type EarnoutMetric = 
  | "revenue" 
  | "ebitda" 
  | "gross_profit"
  | "customer_count" 
  | "arr"
  | "product_milestone" 
  | "other";

export type EarnoutStatus = 
  | "active" 
  | "achieved" 
  | "missed" 
  | "disputed"
  | "partially_achieved";

export interface PaymentMilestone {
  milestoneId: string;
  description: string;
  targetDate: string;
  amount: number;
  status: "pending" | "due" | "paid" | "disputed";
}

export interface PalantirEarnout {
  earnoutId: string;
  dealId: string;
  earnoutName: string;
  targetMetric: EarnoutMetric;
  targetValue: number;
  measurementPeriodStart: string;
  measurementPeriodEnd: string;
  maxPayout: number;
  currentProgress?: number;
  payoutFormula: string;
  status: EarnoutStatus;
  paymentSchedule: PaymentMilestone[];
  // Computed
  progressPercentage?: number;
  isAtRisk?: boolean;
  daysUntilMeasurementEnd?: number;
}

export type PaymentTriggerType = 
  | "closing" 
  | "milestone" 
  | "earnout" 
  | "escrow_release" 
  | "adjustment"
  | "working_capital";

export type PaymentTriggerStatus = 
  | "pending" 
  | "triggered" 
  | "approved" 
  | "executing"
  | "executed" 
  | "failed"
  | "cancelled";

export type PaymentMethod = "wire" | "ach" | "escrow_release" | "check";

export interface PalantirPaymentTrigger {
  triggerId: string;
  dealId: string;
  triggerType: PaymentTriggerType;
  triggerCondition: string;
  paymentAmount: number;
  currency: string;
  sourcePartyId: string;
  destinationPartyId: string;
  scheduledDate?: string;
  executedDate?: string;
  status: PaymentTriggerStatus;
  approvalRequirements: string[];
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  modernTreasuryPaymentOrderId?: string;
}

export type ComplianceCheckType = 
  | "hsr_filing" 
  | "cfius_review" 
  | "antitrust" 
  | "sanctions_screening" 
  | "kyc" 
  | "aml" 
  | "regulatory_approval"
  | "sec_filing";

export type ComplianceCheckStatus = 
  | "not_started" 
  | "filed" 
  | "under_review" 
  | "approved" 
  | "rejected" 
  | "withdrawn";

export interface PalantirComplianceCheck {
  checkId: string;
  dealId: string;
  partyId?: string;
  checkType: ComplianceCheckType;
  jurisdiction: string;
  filingDate?: string;
  status: ComplianceCheckStatus;
  reviewingAuthority: string;
  deadlineDate?: string;
  notes: string;
  documents: string[];
}

// ============ Type Guards ============

export function isPalantirDeal(obj: unknown): obj is PalantirDeal {
  return (
    typeof obj === "object" &&
    obj !== null &&
    "dealId" in obj &&
    "dealName" in obj &&
    "status" in obj
  );
}

export function isPalantirParty(obj: unknown): obj is PalantirParty {
  return (
    typeof obj === "object" &&
    obj !== null &&
    "partyId" in obj &&
    "entityName" in obj &&
    "partyType" in obj
  );
}

export function isSecurityHolding(obj: unknown): obj is SecurityHolding {
  return (
    typeof obj === "object" &&
    obj !== null &&
    "holdingId" in obj &&
    "shareCount" in obj
  );
}

export function isPaymentAllocation(obj: unknown): obj is PaymentAllocation {
  return (
    typeof obj === "object" &&
    obj !== null &&
    "allocationId" in obj &&
    "grossProceeds" in obj
  );
}

// ============ Computed Property Functions ============

export function computeDaysUntilClose(deal: PalantirDeal): number | undefined {
  if (!deal.expectedClosingDate) return undefined;
  const closeDate = new Date(deal.expectedClosingDate);
  const today = new Date();
  const diffTime = closeDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function computeProRataShare(
  holding: SecurityHolding,
  totalShares: number
): number {
  if (totalShares === 0) return 0;
  return (holding.shareCount / totalShares) * 100;
}

export function computeFullyDilutedPercentage(
  holding: SecurityHolding,
  allHoldings: SecurityHolding[]
): number {
  const totalShares = allHoldings.reduce((sum, h) => sum + h.shareCount, 0);
  return computeProRataShare(holding, totalShares);
}

export function computeGrossProceeds(
  holding: SecurityHolding,
  perSharePrice: number
): number {
  return holding.vestedShares * perSharePrice;
}

export function computeTierAmountRemaining(tier: WaterfallTier): number {
  return tier.tierAmount - tier.distributedAmount;
}

export function computeTierPercentDistributed(tier: WaterfallTier): number {
  if (tier.tierAmount === 0) return 0;
  return (tier.distributedAmount / tier.tierAmount) * 100;
}

export function computeAllocationTotalDeductions(
  allocation: PaymentAllocation
): number {
  return (
    allocation.federalWithholding +
    allocation.stateWithholding +
    allocation.otherWithholdings +
    allocation.escrowHoldback +
    allocation.otherDeductions
  );
}

export function computeEffectiveTaxRate(
  allocation: PaymentAllocation
): number {
  if (allocation.grossProceeds === 0) return 0;
  const totalTax =
    allocation.federalWithholding +
    allocation.stateWithholding +
    allocation.otherWithholdings;
  return (totalTax / allocation.grossProceeds) * 100;
}

export function computeEscrowAvailableForRelease(
  account: EscrowAccount
): number {
  return account.currentBalance - (account.totalClaims || 0);
}

export function computeDaysUntilEscrowRelease(
  account: EscrowAccount
): number | undefined {
  const nextRelease = account.releaseSchedule
    .filter((r) => new Date(r.releaseDate) > new Date())
    .sort((a, b) => new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime())[0];
  
  if (!nextRelease) return undefined;
  const releaseDate = new Date(nextRelease.releaseDate);
  const today = new Date();
  return Math.ceil((releaseDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeBasketUtilization(
  claim: IndemnificationClaim,
  allClaims: IndemnificationClaim[]
): number {
  if (!claim.basketAmount || claim.basketAmount === 0) return 0;
  const totalClaimedInBasket = allClaims
    .filter((c) => c.basketType === claim.basketType && c.status !== "rejected")
    .reduce((sum, c) => sum + c.claimAmount, 0);
  return (totalClaimedInBasket / claim.basketAmount) * 100;
}

export function computeCapUtilization(
  claim: IndemnificationClaim,
  allClaims: IndemnificationClaim[]
): number {
  if (!claim.capAmount || claim.capAmount === 0) return 0;
  const totalApprovedUnderCap = allClaims
    .filter((c) => c.capType === claim.capType && c.status === "approved")
    .reduce((sum, c) => sum + (c.approvedAmount || 0), 0);
  return (totalApprovedUnderCap / claim.capAmount) * 100;
}

export function computeTaxFormValidity(form: TaxForm): boolean {
  if (form.status !== "validated") return false;
  if (!form.expirationDate) return true;
  return new Date(form.expirationDate) > new Date();
}

export function computeDaysUntilTaxFormExpiration(
  form: TaxForm
): number | undefined {
  if (!form.expirationDate) return undefined;
  const expDate = new Date(form.expirationDate);
  const today = new Date();
  return Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeEarnoutProgress(earnout: PalantirEarnout): number {
  if (earnout.targetValue === 0) return 0;
  return ((earnout.currentProgress || 0) / earnout.targetValue) * 100;
}

export function computeIsEarnoutAtRisk(earnout: PalantirEarnout): boolean {
  const progress = computeEarnoutProgress(earnout);
  const today = new Date();
  const end = new Date(earnout.measurementPeriodEnd);
  const start = new Date(earnout.measurementPeriodStart);
  const totalDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
  const elapsedDays = (today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
  const expectedProgress = (elapsedDays / totalDays) * 100;
  return progress < expectedProgress * 0.8; // Behind 20% of expected pace
}

// ============ Action Types for Workflow Automation ============

export type WorkflowAction =
  | "CreateDisbursement"
  | "ApprovePayment"
  | "ExecuteWire"
  | "ReconcileFunds"
  | "ReleaseEscrow"
  | "FileIndemnificationClaim"
  | "SubmitTaxForm"
  | "UpdateCompliance"
  | "SyncCapTable"
  | "CalculateWaterfall";

export interface WorkflowActionPayload {
  action: WorkflowAction;
  dealId: string;
  params: Record<string, unknown>;
  initiatedBy: string;
  initiatedAt: string;
  approvals?: { userId: string; approvedAt: string }[];
  status: "pending" | "approved" | "executing" | "completed" | "failed";
  result?: unknown;
  errorMessage?: string;
}

// ============ Constants ============

export const DEAL_STATUS_LABELS: Record<DealStatus, string> = {
  pipeline: "Pipeline",
  loi_signed: "LOI Signed",
  due_diligence: "Due Diligence",
  definitive_agreement: "Definitive Agreement",
  closing: "Closing",
  closed: "Closed",
  terminated: "Terminated",
};

export const DEAL_TYPE_LABELS: Record<DealType, string> = {
  acquisition: "Acquisition",
  merger: "Merger",
  divestiture: "Divestiture",
  joint_venture: "Joint Venture",
  carve_out: "Carve-Out",
  spin_off: "Spin-Off",
};

export const KYC_STATUS_LABELS: Record<KYCStatus, string> = {
  pending: "Pending",
  in_progress: "In Progress",
  verified: "Verified",
  failed: "Failed",
  expired: "Expired",
};

export const AML_STATUS_LABELS: Record<AMLStatus, string> = {
  clear: "Clear",
  flagged: "Flagged",
  under_review: "Under Review",
};

export const SECURITY_TYPE_LABELS: Record<SecurityType, string> = {
  common: "Common Stock",
  preferred_series_a: "Series A Preferred",
  preferred_series_b: "Series B Preferred",
  preferred_series_c: "Series C Preferred",
  preferred_series_d: "Series D Preferred",
  option: "Stock Option",
  warrant: "Warrant",
  convertible_note: "Convertible Note",
  safe: "SAFE",
};

export const TIER_CATEGORY_LABELS: Record<TierCategory, string> = {
  transaction_expenses: "Transaction Expenses",
  debt_payoff: "Debt Payoff",
  preferred_liquidation: "Preferred Liquidation",
  preferred_participation: "Preferred Participation",
  common_distribution: "Common Distribution",
  escrow_holdback: "Escrow Holdback",
  earnout_reserve: "Earnout Reserve",
  tax_withholding: "Tax Withholding",
};

export const ESCROW_TYPE_LABELS: Record<EscrowType, string> = {
  indemnification: "Indemnification",
  working_capital_adjustment: "Working Capital Adjustment",
  earnout: "Earnout",
  tax_holdback: "Tax Holdback",
  litigation_reserve: "Litigation Reserve",
  general_holdback: "General Holdback",
  rep_warranty: "Rep & Warranty",
};

export const TAX_FORM_LABELS: Record<TaxFormType, string> = {
  "W-9": "W-9 (US Person)",
  "W-8BEN": "W-8BEN (Foreign Individual)",
  "W-8BEN-E": "W-8BEN-E (Foreign Entity)",
  "W-8ECI": "W-8ECI (ECI)",
  "W-8EXP": "W-8EXP (Foreign Government)",
  "W-8IMY": "W-8IMY (Intermediary)",
  "1099-B": "1099-B (Broker)",
  "1099-DIV": "1099-DIV (Dividends)",
  "1042-S": "1042-S (Foreign Withholding)",
};
