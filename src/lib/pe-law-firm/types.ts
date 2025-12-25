// PE & Law Firm Feature Types

// ============ Closing Checklist Types ============
export interface ChecklistTemplate {
  id: string;
  templateName: string;
  dealType: 'spa' | 'apa' | 'merger' | 'carve_out';
  items: ChecklistTemplateItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistTemplateItem {
  id: string;
  name: string;
  category: string;
  defaultResponsibleParty?: string;
  signatureRequired: boolean;
  priority: number;
  daysBeforeClose?: number;
}

export interface ChecklistItem {
  id: string;
  dealId: string;
  templateItemId?: string;
  itemName: string;
  category: string;
  responsibleParty?: string;
  dueDate?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked' | 'waived';
  priority: number;
  documentId?: string;
  signatureRequired: boolean;
  signatureStatus?: 'not_sent' | 'sent' | 'viewed' | 'signed' | 'declined';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============ Wire Verification Types ============
export interface VerifiedParty {
  id: string;
  partyName: string;
  partyType: string;
  bankName?: string;
  routingNumber?: string;
  accountNumberHash?: string;
  swiftBic?: string;
  verificationSource?: string;
  verifiedAt?: string;
  riskScore: number;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface WireVerificationResult {
  id: string;
  dealId: string;
  recipientId?: string;
  verifiedPartyId?: string;
  submittedBankName?: string;
  submittedRoutingNumber?: string;
  submittedAccountLastFour?: string;
  matchScore: number;
  verificationStatus: 'pending' | 'verified' | 'mismatch' | 'fraud_alert' | 'manual_review';
  riskFlags: RiskFlag[];
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface RiskFlag {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  source?: string;
}

// ============ Signature Matrix Types ============
export interface SignatureRequirement {
  id: string;
  dealId: string;
  documentId?: string;
  signerName: string;
  signerRole: string;
  signerEmail?: string;
  signatureOrder: number;
  status: 'not_sent' | 'sent' | 'viewed' | 'signed' | 'declined' | 'voided';
  sentAt?: string;
  viewedAt?: string;
  signedAt?: string;
  docusignEnvelopeId?: string;
  isBlocking: boolean;
  createdAt: string;
}

// ============ Portfolio & Entity Types ============
export interface PortfolioCompany {
  id: string;
  companyName: string;
  dealId?: string;
  acquisitionDate?: string;
  investmentAmount?: number;
  ownershipPercentage?: number;
  sector?: string;
  status: 'active' | 'exited' | 'written_off';
  exitDate?: string;
  exitValue?: number;
  irr?: number;
  moic?: number;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface EntityHierarchy {
  id: string;
  parentEntityId?: string;
  childEntityId: string;
  relationshipType: 'subsidiary' | 'affiliate' | 'jv' | 'portfolio_company';
  ownershipPercentage: number;
  effectiveDate?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface EntityNode {
  id: string;
  name: string;
  type: string;
  ownershipPercentage?: number;
  children: EntityNode[];
}

// ============ Cash Flow & LP Reporting Types ============
export interface CashFlowProjection {
  id: string;
  dealId: string;
  projectionDate: string;
  category: 'seller_note' | 'earnout' | 'escrow_release' | 'indemnity' | 'working_capital' | 'other';
  description?: string;
  amount: number;
  probability: number;
  sourceType?: string;
  sourceId?: string;
  lpReportable: boolean;
  createdAt: string;
}

export interface CashFlowForecast {
  period: string;
  inflows: CashFlowProjection[];
  outflows: CashFlowProjection[];
  netCashFlow: number;
  cumulativeCashFlow: number;
}

// ============ ESG Types ============
export interface ESGScore {
  id: string;
  dealId?: string;
  portfolioCompanyId?: string;
  environmentalScore?: number;
  socialScore?: number;
  governanceScore?: number;
  overallScore?: number;
  assessmentDate?: string;
  assessor?: string;
  methodology?: string;
  keyFindings: ESGFinding[];
  improvementAreas: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ESGFinding {
  category: 'environmental' | 'social' | 'governance';
  finding: string;
  impact: 'positive' | 'neutral' | 'negative';
  priority: 'low' | 'medium' | 'high';
}

// ============ Accounting Integration Types ============
export interface AccountingSyncStatus {
  id: string;
  dealId?: string;
  provider: 'quickbooks' | 'xero' | 'netsuite' | 'sage';
  syncType: 'payments' | 'journal_entries' | 'vendors' | 'full';
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  recordsSynced: number;
  lastSyncAt?: string;
  errorMessage?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

// ============ DocuSign Types ============
export interface DocuSignEnvelope {
  id: string;
  dealId: string;
  envelopeId: string;
  status: 'created' | 'sent' | 'delivered' | 'signed' | 'completed' | 'declined' | 'voided';
  subject?: string;
  message?: string;
  documents: DocuSignDocument[];
  recipients: DocuSignRecipient[];
  sentAt?: string;
  completedAt?: string;
  voidedAt?: string;
  webhookEvents: DocuSignEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface DocuSignDocument {
  documentId: string;
  name: string;
  fileType: string;
  order: number;
}

export interface DocuSignRecipient {
  recipientId: string;
  email: string;
  name: string;
  role: string;
  order: number;
  status: string;
}

export interface DocuSignEvent {
  eventType: string;
  timestamp: string;
  data: Record<string, unknown>;
}

// ============ Document Version Types ============
export interface DocumentVersion {
  id: string;
  dealId: string;
  fileName: string;
  version: number;
  parentDocumentId?: string;
  diffSummary?: string;
  uploadedAt: string;
  uploadedBy: string;
}
