// Ontology Engine Types - Core intelligence layer for PIVT

// ============= Object Types =============

export type ObjectType = 
  | 'deal' 
  | 'party' 
  | 'recipient' 
  | 'bank_account' 
  | 'document' 
  | 'data_point' 
  | 'waterfall' 
  | 'waterfall_tier' 
  | 'escrow' 
  | 'discrepancy' 
  | 'calculation';

export type PartyRole = 
  | 'buyer' 
  | 'seller' 
  | 'target' 
  | 'buyer_counsel' 
  | 'seller_counsel' 
  | 'escrow_agent' 
  | 'advisor';

export type RecipientType = 
  | 'shareholder' 
  | 'optionholder' 
  | 'warrantholder' 
  | 'creditor' 
  | 'advisor';

export type PaymentStatus = 
  | 'pending' 
  | 'verified' 
  | 'approved' 
  | 'disbursed';

export type BankVerificationStatus = 
  | 'unverified' 
  | 'format_valid' 
  | 'bank_confirmed';

export type DocumentExtractionStatus = 
  | 'pending' 
  | 'processing' 
  | 'completed' 
  | 'failed';

export type DiscrepancySeverity = 'critical' | 'warning' | 'info';
export type DiscrepancyStatus = 'detected' | 'reviewing' | 'resolved' | 'ignored';
export type DiscrepancyType = 
  | 'NAME_MISMATCH' 
  | 'AMOUNT_VARIANCE' 
  | 'MISSING_DATA' 
  | 'INVALID_FORMAT'
  | 'DUPLICATE_ENTRY';

export type DistributionRule = 'pro_rata' | 'fixed' | 'formula';

// ============= Relationship Types =============

export type RelationshipType =
  | 'HAS_PARTY'
  | 'HAS_RECIPIENT'
  | 'HAS_DOCUMENT'
  | 'HAS_WATERFALL'
  | 'HAS_DISCREPANCY'
  | 'HAS_ESCROW'
  | 'PARTY_TO'
  | 'REPRESENTS'
  | 'RECEIVES_FROM'
  | 'HAS_BANK_ACCOUNT'
  | 'MENTIONED_IN'
  | 'RECEIVES_VIA'
  | 'AFFILIATED_WITH'
  | 'BELONGS_TO'
  | 'SOURCED_FROM'
  | 'CONTAINS'
  | 'CONFLICTS_WITH'
  | 'EXTRACTED_FROM'
  | 'REFERS_TO'
  | 'USED_IN'
  | 'HAS_TIER'
  | 'PART_OF'
  | 'DISTRIBUTES_TO'
  | 'FUNDED_BY'
  | 'CALCULATED_FROM'
  | 'HELD_FROM'
  | 'MANAGED_BY'
  | 'AFFECTS'
  | 'FOUND_BETWEEN'
  | 'RELATED_TO'
  | 'PRODUCES';

// ============= Object Interfaces =============

export interface BaseObject {
  id: string;
  type: ObjectType;
  createdAt: Date;
  updatedAt?: Date;
}

export interface DealObject extends BaseObject {
  type: 'deal';
  name: string;
  dealType?: string;
  purchasePrice: number;
  currency: string;
  signingDate?: Date;
  closingDate: Date;
  status: string;
  buyerName?: string;
  targetCompany?: string;
  escrowPercentage?: number;
  escrowPeriodMonths?: number;
  perSharePrice?: number;
}

export interface PartyObject extends BaseObject {
  type: 'party';
  dealId: string;
  name: string;
  role: PartyRole;
  contactEmail?: string;
  contactPhone?: string;
  address?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface RecipientObject extends BaseObject {
  type: 'recipient';
  dealId: string;
  legalName: string;
  displayName?: string;
  nameVariations: string[];
  recipientType?: RecipientType;
  taxId?: string;
  email: string;
  address?: string;
  totalShares?: number;
  shareClass?: string;
  ownershipPercentage?: number;
  grossProceeds?: number;
  deductions?: number[];
  netProceeds?: number;
  paymentStatus: PaymentStatus;
  verificationScore: number;
  kycStatus: string;
  bankValidated: boolean;
  affiliatedRecipientIds: string[];
}

export interface BankAccountObject extends BaseObject {
  type: 'bank_account';
  recipientId: string;
  bankName?: string;
  routingNumber?: string;
  accountNumber?: string;
  accountType?: string;
  swiftCode?: string;
  intermediaryBank?: Record<string, unknown>;
  verificationStatus: BankVerificationStatus;
  lastVerifiedDate?: Date;
}

export interface DocumentObject extends BaseObject {
  type: 'document';
  dealId: string;
  filename: string;
  documentType?: string;
  uploadDate: Date;
  pageCount?: number;
  extractionStatus: DocumentExtractionStatus;
  confidenceScore?: number;
  extractedFieldsCount: number;
  sourceHash?: string;
  filePath: string;
  fileSize: number;
  category?: string;
}

export interface DataPointObject extends BaseObject {
  type: 'data_point';
  dealId: string;
  documentId?: string;
  fieldName: string;
  fieldValue: string;
  fieldType: string;
  pageNumber?: number;
  locationInDocument?: { x: number; y: number; width: number; height: number };
  extractionConfidence?: number;
  isVerified: boolean;
  verifiedBy?: string;
  verifiedAt?: Date;
  refersToType?: string;
  refersToId?: string;
}

export interface WaterfallObject extends BaseObject {
  type: 'waterfall';
  dealId: string;
  totalAmount: number;
  tierCount: number;
  calculationStatus: string;
}

export interface WaterfallTierObject extends BaseObject {
  type: 'waterfall_tier';
  dealId: string;
  tierNumber: number;
  tierName: string;
  tierType: string;
  priority: number;
  tierAmount: number;
  amountRemaining: number;
  distributionRule: DistributionRule;
  description?: string;
}

export interface EscrowObject extends BaseObject {
  type: 'escrow';
  dealId: string;
  escrowAmount: number;
  escrowPercentage: number;
  escrowAgent?: string;
  releaseSchedule?: { date: Date; amount: number; condition?: string }[];
  releaseConditions?: string[];
}

export interface DiscrepancyObject extends BaseObject {
  type: 'discrepancy';
  dealId: string;
  discrepancyType: DiscrepancyType;
  severity: DiscrepancySeverity;
  status: DiscrepancyStatus;
  description: string;
  suggestedAction?: string;
  riskAmount?: number;
  detectedAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
  resolutionNotes?: string;
  field: string;
  sourceALabel: string;
  sourceAValue: string;
  sourceBLabel: string;
  sourceBValue: string;
  variance?: number;
  recipientId?: string;
}

export interface CalculationObject extends BaseObject {
  type: 'calculation';
  dealId: string;
  calculationType: string;
  formula: string;
  result: number;
  inputs: { dataPointId: string; value: unknown }[];
  outputDataPointId?: string;
  waterfallTierId?: string;
  createdBy?: string;
}

// Union type for all objects
export type OntologyObject =
  | DealObject
  | PartyObject
  | RecipientObject
  | BankAccountObject
  | DocumentObject
  | DataPointObject
  | WaterfallObject
  | WaterfallTierObject
  | EscrowObject
  | DiscrepancyObject
  | CalculationObject;

// ============= Relationship Interface =============

export interface OntologyRelationship {
  id: string;
  fromType: ObjectType;
  fromId: string;
  toType: ObjectType;
  toId: string;
  relationshipType: RelationshipType;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

// ============= Graph State =============

export interface OntologyObjects {
  deals: Record<string, DealObject>;
  parties: Record<string, PartyObject>;
  recipients: Record<string, RecipientObject>;
  bank_accounts: Record<string, BankAccountObject>;
  documents: Record<string, DocumentObject>;
  data_points: Record<string, DataPointObject>;
  waterfalls: Record<string, WaterfallObject>;
  waterfall_tiers: Record<string, WaterfallTierObject>;
  escrows: Record<string, EscrowObject>;
  discrepancies: Record<string, DiscrepancyObject>;
  calculations: Record<string, CalculationObject>;
}

export interface OntologyIndexes {
  byType: Record<ObjectType, string[]>;
  byRelationship: Record<string, { outgoing: OntologyRelationship[]; incoming: OntologyRelationship[] }>;
}

export interface OntologyState {
  objects: OntologyObjects;
  relationships: OntologyRelationship[];
  indexes: OntologyIndexes;
  isLoading: boolean;
  error: string | null;
  dealId: string | null;
}

// ============= Graph Results =============

export interface ObjectGraph {
  nodes: OntologyObject[];
  edges: OntologyRelationship[];
}

export interface ImpactResult {
  affected: OntologyObject[];
  calculations: CalculationObject[];
  totalRiskAmount: number;
}

export interface PathResult {
  path: string[];
  relationships: OntologyRelationship[];
}
