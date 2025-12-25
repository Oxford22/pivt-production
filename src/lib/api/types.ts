/**
 * PIVT API Types
 * The API is the product. These types define the contract.
 */

// ============================================================================
// CORE ENTITIES
// ============================================================================

export interface Deal {
  id: string;
  name: string;
  code_name?: string;
  total_consideration: number;
  currency: 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';
  target_close: string; // ISO date
  actual_close?: string;
  status: DealStatus;
  deal_type: DealType;
  created_at: string;
  updated_at: string;
  metadata?: Record<string, any>;
}

export type DealStatus = 
  | 'draft'
  | 'active'
  | 'pending_approval'
  | 'ready_to_close'
  | 'closed'
  | 'cancelled';

export type DealType =
  | 'ma_acquisition'
  | 'ma_merger'
  | 'ma_divestiture'
  | 'pe_buyout'
  | 'pe_growth'
  | 'pe_recap'
  | 'vc_exit'
  | 'private_credit'
  | 'spac_merger';

export interface Party {
  id: string;
  deal_id: string;
  name: string;
  type: PartyType;
  role: PartyRole;
  email?: string;
  phone?: string;
  address?: Address;
  tax_id?: string;
  kyc_status: KYCStatus;
  trust_score: number;
  ownership_pct?: number;
  created_at: string;
  updated_at: string;
}

export type PartyType = 
  | 'individual'
  | 'corporation'
  | 'llc'
  | 'partnership'
  | 'trust'
  | 'estate'
  | 'fund';

export type PartyRole =
  | 'buyer'
  | 'seller'
  | 'target'
  | 'shareholder'
  | 'optionholder'
  | 'warrantholder'
  | 'lender'
  | 'escrow_agent'
  | 'legal_counsel'
  | 'financial_advisor';

export type KYCStatus =
  | 'pending'
  | 'in_progress'
  | 'verified'
  | 'failed'
  | 'expired';

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postal_code: string;
  country: string;
}

export interface Document {
  id: string;
  deal_id: string;
  name: string;
  type: DocumentType;
  classification_confidence: number;
  status: DocumentStatus;
  file_url: string;
  file_size: number;
  mime_type: string;
  extracted_data?: Record<string, any>;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
}

export type DocumentType =
  | 'cap_table'
  | 'spa'
  | 'loi'
  | 'term_sheet'
  | 'closing_statement'
  | 'waterfall'
  | 'cim'
  | 'financial_model'
  | 'qoe_report'
  | 'kyc_document'
  | 'wire_instructions'
  | 'w9'
  | 'w8ben'
  | 'other';

export type DocumentStatus =
  | 'uploading'
  | 'processing'
  | 'classified'
  | 'extracted'
  | 'verified'
  | 'superseded'
  | 'error';

export interface Payment {
  id: string;
  deal_id: string;
  recipient_id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  payment_method: PaymentMethod;
  bank_account?: BankAccount;
  wire_reference?: string;
  initiated_at?: string;
  confirmed_at?: string;
  proof_hash?: string;
  created_at: string;
  updated_at: string;
}

export type PaymentStatus =
  | 'pending'
  | 'staged'
  | 'ready'
  | 'initiated'
  | 'processing'
  | 'confirmed'
  | 'failed'
  | 'cancelled';

export type PaymentMethod =
  | 'wire'
  | 'ach'
  | 'rtp'
  | 'check'
  | 'escrow_release';

export interface BankAccount {
  bank_name: string;
  account_name: string;
  account_number_last4: string;
  routing_number: string;
  swift_code?: string;
  iban?: string;
  verified: boolean;
}

export interface Blocker {
  id: string;
  deal_id: string;
  type: BlockerType;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  related_party_id?: string;
  related_document_id?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'dismissed';
  resolution?: string;
  created_at: string;
  resolved_at?: string;
}

export type BlockerType =
  | 'kyc_incomplete'
  | 'document_missing'
  | 'signature_required'
  | 'approval_pending'
  | 'discrepancy_detected'
  | 'wire_instructions_missing'
  | 'tax_form_missing'
  | 'bank_verification_pending';

export interface Proof {
  id: string;
  entity_type: 'deal' | 'payment' | 'document' | 'party';
  entity_id: string;
  proof_hash: string;
  merkle_root?: string;
  block_number?: number;
  timestamp: string;
  verification_url: string;
  data_snapshot: Record<string, any>;
}

// ============================================================================
// API REQUEST/RESPONSE TYPES
// ============================================================================

// Deals
export interface CreateDealRequest {
  name: string;
  code_name?: string;
  total_consideration: number;
  currency?: 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';
  target_close: string;
  deal_type: DealType;
  metadata?: Record<string, any>;
}

export interface UpdateDealRequest {
  name?: string;
  code_name?: string;
  total_consideration?: number;
  target_close?: string;
  status?: DealStatus;
  metadata?: Record<string, any>;
}

export interface ListDealsRequest {
  status?: DealStatus;
  deal_type?: DealType;
  created_after?: string;
  created_before?: string;
  limit?: number;
  offset?: number;
}

export interface ListDealsResponse {
  data: Deal[];
  total: number;
  has_more: boolean;
}

// Documents
export interface UploadDocumentRequest {
  deal_id: string;
  name?: string;
  type?: DocumentType;
  file: Buffer | Blob | string; // Buffer, Blob, or base64
}

export interface ClassifyDocumentResponse {
  document_id: string;
  type: DocumentType;
  confidence: number;
  extracted_fields: number;
}

// Parties
export interface CreatePartyRequest {
  deal_id: string;
  name: string;
  type: PartyType;
  role: PartyRole;
  email?: string;
  phone?: string;
  address?: Address;
  tax_id?: string;
  ownership_pct?: number;
}

export interface VerifyPartyRequest {
  party_id: string;
  verification_type: 'standard' | 'enhanced' | 'accredited';
}

export interface VerifyPartyResponse {
  party_id: string;
  kyc_status: KYCStatus;
  trust_score: number;
  verification_id: string;
  checks_completed: string[];
  checks_pending: string[];
}

// Payments
export interface StagePaymentRequest {
  deal_id: string;
  recipient_id: string;
  amount: number;
  currency?: string;
  payment_method?: PaymentMethod;
  bank_account_id?: string;
}

export interface ExecutePaymentsRequest {
  deal_id: string;
  payment_ids?: string[]; // If not provided, execute all ready payments
  require_confirmation?: boolean;
}

export interface ExecutePaymentsResponse {
  deal_id: string;
  executed: PaymentExecution[];
  failed: PaymentFailure[];
  total_amount: number;
}

export interface PaymentExecution {
  payment_id: string;
  recipient_name: string;
  amount: number;
  wire_reference: string;
  initiated_at: string;
}

export interface PaymentFailure {
  payment_id: string;
  recipient_name: string;
  amount: number;
  error_code: string;
  error_message: string;
}

// Blockers
export interface ListBlockersRequest {
  deal_id: string;
  status?: 'open' | 'in_progress' | 'resolved' | 'dismissed';
  severity?: 'critical' | 'high' | 'medium' | 'low';
}

export interface ResolveBlockerRequest {
  blocker_id: string;
  resolution: string;
  resolved_by?: string;
}

// Proofs
export interface GenerateProofRequest {
  entity_type: 'deal' | 'payment' | 'document' | 'party';
  entity_id: string;
  include_related?: boolean;
}

export interface VerifyProofRequest {
  proof_hash: string;
}

export interface VerifyProofResponse {
  valid: boolean;
  entity_type: string;
  entity_id: string;
  timestamp: string;
  merkle_verified: boolean;
  data_integrity: boolean;
}

// ============================================================================
// WEBHOOK TYPES
// ============================================================================

export type WebhookEventType =
  // Deal Events
  | 'deal.created'
  | 'deal.updated'
  | 'deal.status_changed'
  | 'deal.closed'
  | 'deal.cancelled'
  // Document Events
  | 'document.uploaded'
  | 'document.classified'
  | 'document.extracted'
  | 'document.verified'
  | 'document.superseded'
  | 'document.error'
  // Party Events
  | 'party.created'
  | 'party.updated'
  | 'party.verification.started'
  | 'party.verification.passed'
  | 'party.verification.failed'
  | 'party.trust_score.changed'
  // Payment Events
  | 'payment.staged'
  | 'payment.ready'
  | 'payment.initiated'
  | 'payment.processing'
  | 'payment.confirmed'
  | 'payment.failed'
  // Blocker Events
  | 'blocker.created'
  | 'blocker.updated'
  | 'blocker.resolved'
  | 'blocker.escalated'
  // Anomaly Events
  | 'anomaly.detected'
  | 'anomaly.resolved'
  // Proof Events
  | 'proof.generated'
  | 'proof.verified';

export interface WebhookEvent<T = any> {
  id: string;
  type: WebhookEventType;
  created: string;
  data: T;
  deal_id?: string;
  idempotency_key: string;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: WebhookEventType[];
  secret: string;
  status: 'active' | 'disabled';
  created_at: string;
}

// ============================================================================
// INTELLIGENCE API TYPES (Jensen's Compute Model)
// ============================================================================

export interface ExtractCapTableRequest {
  document: Buffer | string; // Buffer or base64
  format?: 'detailed' | 'summary';
}

export interface ExtractCapTableResponse {
  shareholders: ShareholderEntry[];
  total_shares: number;
  share_classes: ShareClass[];
  options_outstanding: number;
  warrants_outstanding: number;
  fully_diluted_shares: number;
  confidence: number;
}

export interface ShareholderEntry {
  name: string;
  shares: number;
  share_class: string;
  ownership_pct: number;
  vested_shares?: number;
  unvested_shares?: number;
}

export interface ShareClass {
  name: string;
  shares_authorized: number;
  shares_issued: number;
  liquidation_preference?: number;
  participation?: boolean;
}

export interface ReconcileDocumentsRequest {
  document_ids: string[];
  fields_to_check?: string[];
}

export interface ReconcileDocumentsResponse {
  status: 'consistent' | 'discrepancies_found';
  discrepancies: Discrepancy[];
  confidence: number;
}

export interface Discrepancy {
  field: string;
  documents: {
    document_id: string;
    document_name: string;
    value: any;
  }[];
  severity: 'critical' | 'high' | 'medium' | 'low';
  suggested_resolution?: string;
}

export interface DetectAnomaliesRequest {
  deal_id: string;
  check_types?: ('payment' | 'party' | 'document' | 'timing')[];
}

export interface DetectAnomaliesResponse {
  anomalies: Anomaly[];
  risk_score: number;
  recommendation: string;
}

export interface Anomaly {
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  evidence: Record<string, any>;
  suggested_action: string;
}

export interface ScoreRiskRequest {
  entity_type: 'deal' | 'party' | 'payment';
  entity_id: string;
}

export interface ScoreRiskResponse {
  risk_score: number; // 0-100
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  factors: RiskFactor[];
  recommendation: string;
}

export interface RiskFactor {
  name: string;
  weight: number;
  score: number;
  description: string;
}

// ============================================================================
// ERROR TYPES
// ============================================================================

export interface APIError {
  code: string;
  message: string;
  details?: Record<string, any>;
  request_id: string;
}

export type ErrorCode =
  | 'invalid_request'
  | 'authentication_failed'
  | 'permission_denied'
  | 'resource_not_found'
  | 'resource_already_exists'
  | 'rate_limit_exceeded'
  | 'validation_error'
  | 'processing_error'
  | 'payment_failed'
  | 'kyc_failed'
  | 'document_processing_error'
  | 'internal_error';
