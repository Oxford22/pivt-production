/**
 * PIVT Native Ontology Types
 * Replaces Palantir/Foundry with a self-contained deal intelligence system
 */

// Base node type for all ontology entities
export interface OntologyNode {
  id: string;
  type: OntologyNodeType;
  label: string;
  properties: Record<string, any>;
  sourceDocumentId?: string;
  confidence?: number;
  createdAt: string;
  updatedAt: string;
}

export type OntologyNodeType = 
  | 'deal'
  | 'party'
  | 'recipient'
  | 'document'
  | 'discrepancy'
  | 'payment'
  | 'milestone'
  | 'covenant'
  | 'facility'
  | 'metric';

// Edge connecting two nodes
export interface OntologyEdge {
  id: string;
  source: string;
  target: string;
  type: OntologyEdgeType;
  label?: string;
  properties?: Record<string, any>;
}

export type OntologyEdgeType =
  | 'has_party'
  | 'has_recipient'
  | 'has_document'
  | 'has_discrepancy'
  | 'has_payment'
  | 'has_metric'
  | 'extracted_from'
  | 'related_to'
  | 'pays_to'
  | 'advised_by'
  | 'represented_by'
  | 'owns'
  | 'references';

// Deal node
export interface DealNode extends OntologyNode {
  type: 'deal';
  properties: {
    dealName: string;
    projectName?: string;
    dealType?: string;
    status?: 'draft' | 'active' | 'closed' | 'cancelled';
    targetName?: string;
    buyerName?: string;
    sponsorName?: string;
    purchasePrice?: number;
    currency?: string;
    closingDate?: string;
    signingDate?: string;
    sector?: string;
    geography?: string;
  };
}

// Party node (buyer, seller, advisor, counsel, etc.)
export interface PartyNode extends OntologyNode {
  type: 'party';
  properties: {
    name: string;
    role: PartyRole;
    entityType?: 'individual' | 'corporation' | 'fund' | 'trust' | 'partnership';
    jurisdiction?: string;
    contactName?: string;
    contactEmail?: string;
    contactPhone?: string;
  };
}

export type PartyRole = 
  | 'buyer'
  | 'seller'
  | 'target'
  | 'sponsor'
  | 'advisor'
  | 'buyer_counsel'
  | 'seller_counsel'
  | 'escrow_agent'
  | 'lender'
  | 'co_lender'
  | 'administrative_agent'
  | 'investor';

// Recipient node (payment recipient)
export interface RecipientNode extends OntologyNode {
  type: 'recipient';
  properties: {
    name: string;
    ownershipPercentage?: number;
    grossAmount?: number;
    netAmount?: number;
    holdbackAmount?: number;
    escrowAmount?: number;
    bankName?: string;
    accountNumber?: string;
    routingNumber?: string;
    swiftCode?: string;
    accountType?: string;
    kycStatus?: 'pending' | 'verified' | 'failed';
    taxId?: string;
  };
}

// Document node
export interface DocumentNode extends OntologyNode {
  type: 'document';
  properties: {
    fileName: string;
    fileType: string;
    fileSize?: number;
    documentType?: DocumentType;
    uploadedAt: string;
    processedAt?: string;
    extractionConfidence?: number;
    fieldsExtracted?: number;
    storageUrl?: string;
  };
}

export type DocumentType =
  | 'deal_memo'
  | 'ic_memo'
  | 'term_sheet'
  | 'loi'
  | 'spa'
  | 'apa'
  | 'credit_agreement'
  | 'cap_table'
  | 'payout_schedule'
  | 'wire_instructions'
  | 'closing_statement'
  | 'financial_model'
  | 'kyc_document'
  | 'unknown';

// Discrepancy node
export interface DiscrepancyNode extends OntologyNode {
  type: 'discrepancy';
  properties: {
    discrepancyType: DiscrepancyType;
    severity: 'critical' | 'high' | 'medium' | 'low';
    status: 'open' | 'resolved' | 'acknowledged' | 'false_positive';
    description: string;
    field: string;
    sourceValue: string;
    targetValue: string;
    sourceDocumentId: string;
    targetDocumentId: string;
    recommendation?: string;
    resolvedBy?: string;
    resolvedAt?: string;
    resolution?: string;
  };
}

export type DiscrepancyType =
  | 'amount_mismatch'
  | 'date_mismatch'
  | 'name_mismatch'
  | 'missing_data'
  | 'calculation_error'
  | 'compliance_flag'
  | 'valuation_variance';

// Payment node
export interface PaymentNode extends OntologyNode {
  type: 'payment';
  properties: {
    amount: number;
    currency: string;
    paymentType: 'closing' | 'earnout' | 'escrow_release' | 'holdback_release';
    status: 'pending' | 'scheduled' | 'completed' | 'failed';
    scheduledDate?: string;
    executedDate?: string;
    recipientId: string;
  };
}

// Milestone node (for earnouts, closing conditions)
export interface MilestoneNode extends OntologyNode {
  type: 'milestone';
  properties: {
    name: string;
    milestoneType: 'closing_condition' | 'earnout_trigger' | 'covenant';
    status: 'pending' | 'achieved' | 'missed' | 'waived';
    targetDate?: string;
    targetValue?: number;
    actualValue?: number;
    description?: string;
  };
}

// Covenant node (for credit deals)
export interface CovenantNode extends OntologyNode {
  type: 'covenant';
  properties: {
    name: string;
    covenantType: 'financial' | 'reporting' | 'operational';
    metric?: string;
    threshold?: number;
    frequency?: 'monthly' | 'quarterly' | 'annually';
    status: 'compliant' | 'breach' | 'waived';
  };
}

// Facility node (for credit deals)
export interface FacilityNode extends OntologyNode {
  type: 'facility';
  properties: {
    name: string;
    facilityType: 'term_loan' | 'revolver' | 'delayed_draw' | 'unitranche';
    commitmentAmount: number;
    drawnAmount?: number;
    availableAmount?: number;
    interestRate?: string;
    maturityDate?: string;
    currency: string;
  };
}

// Metric node (for financial metrics)
export interface MetricNode extends OntologyNode {
  type: 'metric';
  properties: {
    metricType: MetricType;
    metricSubtype?: string;
    value: number;
    valueLow?: number;
    valueHigh?: number;
    currency: string;
    periodType?: 'LTM' | 'TTM' | 'FY' | 'CY' | 'QTD' | 'YTD' | 'STUB' | 'PRO_FORMA' | 'PROJECTED';
    periodLabel?: string;
    periodEndDate?: string;
    tableName?: string;
    excerpt?: string;
    isAdjusted?: boolean;
    adjustmentType?: 'pro_forma' | 'normalized' | 'run_rate';
    notes?: string;
  };
}

export type MetricType =
  // Income Statement
  | 'revenue'
  | 'gross_revenue'
  | 'net_revenue'
  | 'recurring_revenue'
  | 'arr'
  | 'mrr'
  | 'cogs'
  | 'gross_profit'
  | 'gross_margin'
  | 'operating_expenses'
  | 'ebitda'
  | 'adjusted_ebitda'
  | 'pro_forma_ebitda'
  | 'run_rate_ebitda'
  | 'ebitda_margin'
  | 'ebit'
  | 'depreciation'
  | 'amortization'
  | 'da'
  | 'interest_expense'
  | 'net_income'
  | 'owner_compensation'
  | 'normalized_owner_comp'
  // Balance Sheet
  | 'total_assets'
  | 'current_assets'
  | 'cash'
  | 'accounts_receivable'
  | 'inventory'
  | 'prepaid_expenses'
  | 'fixed_assets'
  | 'total_liabilities'
  | 'current_liabilities'
  | 'accounts_payable'
  | 'accrued_expenses'
  | 'deferred_revenue'
  | 'total_debt'
  | 'senior_debt'
  | 'subordinated_debt'
  | 'shareholders_equity'
  // Working Capital
  | 'net_working_capital'
  | 'target_nwc'
  | 'nwc_peg'
  | 'nwc_collar_low'
  | 'nwc_collar_high'
  | 'closing_nwc'
  | 'nwc_adjustment'
  // Transaction
  | 'purchase_price'
  | 'enterprise_value'
  | 'equity_value'
  | 'cash_consideration'
  | 'stock_consideration'
  | 'earnout_potential'
  | 'earnout_expected'
  | 'escrow_amount'
  | 'indemnity_escrow'
  | 'adjustment_escrow'
  | 'holdback_amount'
  | 'transaction_expenses'
  | 'seller_transaction_expenses'
  | 'debt_payoff'
  | 'closing_cash'
  // Valuation
  | 'ev_ebitda'
  | 'ev_revenue'
  | 'ev_gross_profit'
  | 'price_earnings'
  | 'ev_arr'
  // QoE
  | 'qoe_adjustment_total'
  | 'qoe_addback_nonrecurring'
  | 'qoe_addback_owner'
  | 'qoe_addback_proforma'
  | 'qoe_reduction'
  // Operational
  | 'employee_count'
  | 'customer_count'
  | 'revenue_per_employee'
  | 'customer_concentration'
  | 'churn_rate'
  | 'nrr'
  | 'cac'
  | 'ltv'
  | 'ltv_cac_ratio';

// Complete ontology graph
export interface OntologyGraph {
  id: string;
  dealId: string;
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  metadata: {
    createdAt: string;
    updatedAt: string;
    version: number;
    documentsProcessed: number;
    totalNodes: number;
    totalEdges: number;
    discrepancyCount: number;
  };
}

// Extraction result from document processing
export interface ExtractionResult {
  documentId: string;
  documentName: string;
  documentType: DocumentType;
  confidence: number;
  fieldsExtracted: number;
  extractedData: {
    dealMetadata?: Partial<DealNode['properties']>;
    financials?: {
      purchasePrice?: number;
      enterpriseValue?: number;
      revenue?: number;
      ebitda?: number;
      netDebt?: number;
    };
    parties?: Array<Partial<PartyNode['properties']>>;
    recipients?: Array<Partial<RecipientNode['properties']>>;
    waterfall?: Array<{
      tier: string;
      amount: number;
      items?: Array<{ name: string; amount: number }>;
    }>;
    milestones?: Array<Partial<MilestoneNode['properties']>>;
    covenants?: Array<Partial<CovenantNode['properties']>>;
    facilities?: Array<Partial<FacilityNode['properties']>>;
  };
  rawExtraction?: Record<string, any>;
}

// Discrepancy detection result
export interface DiscrepancyResult {
  discrepancies: Array<{
    type: DiscrepancyType;
    severity: 'critical' | 'high' | 'medium' | 'low';
    field: string;
    sourceDocument: string;
    targetDocument: string;
    sourceValue: any;
    targetValue: any;
    description: string;
    recommendation: string;
  }>;
  summary: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}
