// ============ Seller Note Types ============
export type InterestType = 'simple' | 'compound' | 'zero';
export type PaymentFrequency = 'monthly' | 'quarterly' | 'semi_annually' | 'annually' | 'bullet';
export type SellerNoteStatus = 'active' | 'paid_off' | 'defaulted' | 'restructured';

export interface SellerNote {
  id: string;
  dealId: string;
  noteName: string;
  principalAmount: number;
  interestRate: number;
  interestType: InterestType;
  termMonths: number;
  paymentFrequency: PaymentFrequency;
  startDate: string;
  maturityDate: string;
  collateral?: string;
  subordinationTerms?: string;
  prepaymentAllowed: boolean;
  prepaymentPenaltyPercentage?: number;
  currentOutstandingPrincipal: number;
  currentAccruedInterest: number;
  payeePartyId?: string;
  payorPartyId?: string;
  status: SellerNoteStatus;
  // Computed
  totalPaymentsRemaining?: number;
  nextPaymentDate?: string;
  nextPaymentAmount?: number;
  totalInterestPaid?: number;
  totalInterestRemaining?: number;
}

export interface SellerNotePayment {
  id: string;
  sellerNoteId: string;
  paymentNumber: number;
  scheduledDate: string;
  principalAmount: number;
  interestAmount: number;
  totalPayment: number;
  actualPaymentDate?: string;
  actualAmountPaid?: number;
  status: 'scheduled' | 'paid' | 'partial' | 'missed' | 'waived';
  wireReference?: string;
  notes?: string;
}

// ============ Rollover Equity Types ============
export type AccelerationTerms = 'single_trigger' | 'double_trigger' | 'none';
export type AntiDilutionProtection = 'broad_based' | 'narrow_based' | 'full_ratchet' | 'none';
export type RolloverEquityStatus = 'active' | 'vested' | 'liquidated' | 'transferred';

export interface VestingMilestone {
  date: string;
  percentage: number;
  description?: string;
}

export interface RolloverEquity {
  id: string;
  dealId: string;
  partyId?: string;
  partyName?: string;
  securityClass: string;
  shareCount: number;
  ownershipPercentage: number;
  rolloverValue: number;
  originalCostBasis?: number;
  vestingSchedule?: VestingMilestone[];
  vestingCliffMonths?: number;
  accelerationTerms?: AccelerationTerms;
  boardSeatRights: boolean;
  antiDilutionProtection?: AntiDilutionProtection;
  tagAlongRights: boolean;
  dragAlongObligations: boolean;
  lockupPeriodMonths?: number;
  lockupEndDate?: string;
  transferRestrictions?: string;
  status: RolloverEquityStatus;
  // Computed
  currentEstimatedValue?: number;
  daysUntilLockupExpires?: number;
  vestedPercentage?: number;
}

// ============ Indemnification Claim Types ============
export type IndemnityClaimType = 
  | 'breach_of_rep'
  | 'breach_of_warranty' 
  | 'breach_of_covenant'
  | 'tax_indemnity'
  | 'third_party_claim'
  | 'environmental'
  | 'ip_infringement'
  | 'employment'
  | 'other';

export type BasketType = 'deductible' | 'tipping' | 'first_dollar';
export type CapType = 'overall' | 'category' | 'mini_basket';
export type ClaimStatus = 'submitted' | 'under_review' | 'disputed' | 'approved' | 'rejected' | 'paid' | 'withdrawn';

export interface IndemnificationClaim {
  id: string;
  dealId: string;
  escrowAccountId?: string;
  claimType: IndemnityClaimType;
  claimCategory?: string;
  claimingPartyId?: string;
  claimingPartyName?: string;
  indemnifyingPartyId?: string;
  indemnifyingPartyName?: string;
  claimAmount: number;
  approvedAmount?: number;
  claimDescription: string;
  submissionDate: string;
  responseDeadline?: string;
  resolutionDate?: string;
  status: ClaimStatus;
  basketType: BasketType;
  basketThreshold?: number;
  capType: CapType;
  capAmount?: number;
  survivalPeriodMonths?: number;
  survivalExpiration?: string;
  supportingDocuments: string[];
  disputeNotes?: string;
  arbitrationRequired: boolean;
  // Computed
  basketUtilizationPercentage?: number;
  capUtilizationPercentage?: number;
  daysUntilSurvivalExpires?: number;
  isWithinSurvival?: boolean;
}

// ============ Deal Consideration Summary ============
export interface DealConsiderationSummary {
  dealId: string;
  cashAtClose: number;
  escrowHoldback: number;
  netCash: number;
  sellerNotesTotal: number;
  rolloverEquityTotal: number;
  earnoutTotal: number;
  totalConsideration: number;
  // Breakdown percentages
  cashPercentage: number;
  notesPercentage: number;
  equityPercentage: number;
  earnoutPercentage: number;
  // Timeline
  upcomingPayments: ConsiderationPayment[];
}

export interface ConsiderationPayment {
  id: string;
  type: 'seller_note' | 'earnout' | 'escrow_release' | 'indemnity';
  description: string;
  amount: number;
  scheduledDate: string;
  status: string;
}
