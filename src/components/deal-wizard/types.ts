// Types for the Deal Creation Wizard

export type WizardStep = 'setup' | 'upload' | 'processing' | 'review' | 'approval';

export interface DealSetupData {
  dealName: string;
  transactionType: 'stock_purchase' | 'asset_purchase' | 'merger';
  purchasePrice: number;
  expectedCloseDate: string;
  escrowPercentage: number;
  buyerName: string;
  targetName: string;
}

export interface UploadedDocument {
  id: string;
  file: File;
  documentType: DocumentType;
  status: 'queued' | 'processing' | 'completed' | 'error';
  progress: number;
  extractionResult?: ExtractionResult;
  error?: string;
}

export type DocumentType = 
  | 'spa' 
  | 'payout_schedule' 
  | 'wire_instructions' 
  | 'cap_table' 
  | 'loi' 
  | 'term_sheet' 
  | 'closing_statement'
  | 'tax_schedule'
  | 'escrow_agreement'
  | 'indemnification'
  | 'side_letter'
  | 'other';

export interface ExtractionResult {
  documentType: DocumentType;
  confidence: number;
  fieldsExtracted: number;
  extractedData: {
    dealMetadata?: DealMetadata;
    recipients?: Recipient[];
    waterfallTiers?: WaterfallTier[];
    parties?: Party[];
    financials?: DealFinancials;
    timeline?: DealTimeline;
    conditions?: DealConditions;
  };
}

// Party types for deal participants
export type PartyRole = 
  | 'buyer' 
  | 'seller' 
  | 'target' 
  | 'buyer_counsel' 
  | 'seller_counsel' 
  | 'escrow_agent' 
  | 'paying_agent'
  | 'accountant'
  | 'advisor';

export interface Party {
  id: string;
  name: string;
  role: PartyRole;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  source: DocumentType;
}

// Financial breakdown
export interface DealFinancials {
  purchasePrice?: number;
  escrowAmount?: number;
  escrowPercentage?: number;
  escrowPeriodMonths?: number;
  escrowReleaseConditions?: string[];
  legalFees?: number;
  advisoryFees?: number;
  accountingFees?: number;
  transactionExpenses?: number;
  managementBonuses?: number;
  earnoutAmount?: number;
  earnoutMilestones?: EarnoutMilestone[];
  indemnificationCap?: number;
  indemnificationBasket?: number;
  indemnificationDeductible?: number;
  rwInsurancePremium?: number;
  taxWithholdings?: TaxWithholding;
  breakupFee?: number;
}

export interface EarnoutMilestone {
  description: string;
  targetAmount: number;
  payoutAmount: number;
  measurementDate?: string;
  achieved?: boolean;
}

export interface TaxWithholding {
  federalWithholding?: number;
  stateWithholding?: number;
  ficaWithholding?: number;
  totalWithholding?: number;
  perRecipientDetails?: RecipientTaxDetail[];
}

export interface RecipientTaxDetail {
  recipientName: string;
  federalWithholding?: number;
  stateWithholding?: number;
  ficaWithholding?: number;
  w9Status?: 'received' | 'pending' | 'missing';
  w8Status?: 'received' | 'pending' | 'missing' | 'n/a';
}

// Timeline for key dates
export interface DealTimeline {
  signingDate?: string;
  announcementDate?: string;
  dueDiligenceStart?: string;
  dueDiligenceEnd?: string;
  exclusivityStart?: string;
  exclusivityEnd?: string;
  regulatoryFilingDate?: string;
  shareholderApprovalDate?: string;
  expectedClosingDate?: string;
  actualClosingDate?: string;
  escrowReleaseDate?: string;
  earnoutMeasurementDates?: string[];
  firstClosingDate?: string;
  secondClosingDate?: string;
}

// Conditions and terms
export interface DealConditions {
  keyConditions?: string[];
  closingConditions?: string[];
  materialAdverseChangeClause?: string;
  nonCompetePeriodMonths?: number;
  nonSolicitPeriodMonths?: number;
  employeeRetentionTerms?: string;
  representationsAndWarranties?: string[];
  specialIndemnities?: string[];
  governingLaw?: string;
  disputeResolution?: string;
}

export interface DealMetadata {
  dealName?: string;
  buyerName?: string;
  targetCompany?: string;
  sellerName?: string;
  purchasePrice?: number;
  perSharePrice?: number;
  totalShares?: number;
  escrowPercentage?: number;
  escrowPeriodMonths?: number;
  closingDate?: string;
  signingDate?: string;
  parties?: string[];
  dealStructure?: string;
  // LOI-specific fields
  exclusivityPeriod?: number;
  dueDiligencePeriod?: number;
  breakupFee?: number;
  keyConditions?: string[];
  employeeRetention?: string;
  nonCompetePeriod?: number;
  // Financial details
  indemnificationCap?: number;
  indemnificationBasket?: number;
  rwInsurance?: boolean;
  earnoutAmount?: number;
  earnoutTerms?: string;
  // Fees and expenses
  legalFees?: number;
  advisoryFees?: number;
  transactionExpenses?: number;
}

export interface Recipient {
  id: string;
  name: string;
  type: 'individual' | 'institution' | 'entity';
  email?: string;
  shares?: number;
  ownershipPercentage?: number;
  grossAmount?: number;
  deductions?: number;
  netPayment?: number;
  bankName?: string;
  routingNumber?: string;
  accountNumber?: string;
  source: 'spa' | 'payout' | 'wire' | 'merged';
  status: 'verified' | 'warning' | 'error' | 'pending';
}

export interface WaterfallTier {
  tierNumber: number;
  category: string;
  items: Array<{
    recipient: string;
    description: string;
    amount: number;
  }>;
  totalAmount: number;
}

export interface Discrepancy {
  id: string;
  type: DiscrepancyType;
  severity: 'critical' | 'warning' | 'info';
  field: string;
  description: string;
  sourceALabel: string;
  sourceAValue: string;
  sourceBLabel: string;
  sourceBValue: string;
  variance?: number;
  varianceDescription?: string;
  recipientName?: string;
  status: 'pending' | 'resolved' | 'ignored';
  resolution?: string;
}

export type DiscrepancyType = 
  | 'payment_amount_mismatch'
  | 'name_mismatch'
  | 'missing_recipient'
  | 'share_count_mismatch'
  | 'purchase_price_mismatch'
  | 'per_share_price_error'
  | 'escrow_amount_mismatch'
  | 'duplicate_recipient'
  | 'invalid_bank_details';

export interface WizardState {
  currentStep: WizardStep;
  dealSetup: DealSetupData;
  documents: UploadedDocument[];
  extractions: ExtractionResult[];
  recipients: Recipient[];
  discrepancies: Discrepancy[];
  isProcessing: boolean;
}
