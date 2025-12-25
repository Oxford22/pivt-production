/**
 * Sample Deal Data for Ontology
 * 
 * This provides realistic demo data that populates the ontology store
 * when no real data exists. Used for:
 * - Demo/testing purposes
 * - Initial app load before document extraction
 * - Showcasing ontology capabilities
 */

import { v4 as uuidv4 } from 'uuid';
import {
  OntologyNode,
  OntologyEdge,
  DealNode,
  PartyNode,
  DocumentNode,
  MetricNode,
  MoneyNode,
  DiscrepancyNode,
  PERating,
} from './deal-ontology-store';

// =============================================================================
// SAMPLE DEAL: CloudMatrix Acquisition
// =============================================================================

const DEAL_ID = 'deal-cloudmatrix-001';
const NOW = new Date().toISOString();

// Helper to create IDs
const id = (prefix: string) => `${prefix}-${uuidv4().slice(0, 8)}`;

// =============================================================================
// DEAL NODE
// =============================================================================

const dealNode: DealNode = {
  id: DEAL_ID,
  type: 'deal',
  name: 'CloudMatrix Acquisition',
  purchasePrice: 125_000_000,
  currency: 'USD',
  status: 'diligence',
  peScore: 78,
  dealType: 'M&A Acquisition',
  expectedCloseDate: '2025-02-15',
  buyerName: 'Summit Partners Fund IV',
  sellerName: 'CloudMatrix Holdings LLC',
  targetName: 'CloudMatrix Inc.',
  createdAt: NOW,
  updatedAt: NOW,
};

// =============================================================================
// PARTY NODES
// =============================================================================

const partyNodes: PartyNode[] = [
  {
    id: id('party'),
    type: 'party',
    name: 'Summit Partners Fund IV',
    role: 'buyer',
    entityType: 'fund',
    jurisdiction: 'Delaware',
    contactName: 'Michael Chen',
    contactEmail: 'mchen@summitpartners.com',
    kycStatus: 'verified',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('party'),
    type: 'party',
    name: 'CloudMatrix Holdings LLC',
    role: 'seller',
    entityType: 'llc',
    jurisdiction: 'Delaware',
    contactName: 'Sarah Johnson',
    contactEmail: 'sjohnson@cloudmatrix.com',
    kycStatus: 'verified',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('party'),
    type: 'party',
    name: 'CloudMatrix Inc.',
    role: 'target',
    entityType: 'corporation',
    jurisdiction: 'Delaware',
    contactName: 'David Park',
    contactEmail: 'dpark@cloudmatrix.com',
    kycStatus: 'verified',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('party'),
    type: 'party',
    name: 'Kirkland & Ellis LLP',
    role: 'counsel',
    entityType: 'partnership',
    jurisdiction: 'Illinois',
    contactName: 'Jennifer Williams',
    contactEmail: 'jwilliams@kirkland.com',
    kycStatus: 'verified',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('party'),
    type: 'party',
    name: 'JPMorgan Chase',
    role: 'escrow_agent',
    entityType: 'corporation',
    jurisdiction: 'New York',
    contactName: 'Robert Martinez',
    contactEmail: 'rmartinez@jpmorgan.com',
    kycStatus: 'verified',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('party'),
    type: 'party',
    name: 'Goldman Sachs',
    role: 'lender',
    entityType: 'corporation',
    jurisdiction: 'New York',
    contactName: 'Amanda Lee',
    contactEmail: 'alee@gs.com',
    kycStatus: 'pending',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('party'),
    type: 'party',
    name: 'John Smith',
    role: 'shareholder',
    entityType: 'individual',
    jurisdiction: 'California',
    contactEmail: 'jsmith@gmail.com',
    kycStatus: 'verified',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('party'),
    type: 'party',
    name: 'Emily Chen',
    role: 'shareholder',
    entityType: 'individual',
    jurisdiction: 'California',
    contactEmail: 'echen@gmail.com',
    kycStatus: 'pending',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

// =============================================================================
// DOCUMENT NODES
// =============================================================================

const documentNodes: DocumentNode[] = [
  {
    id: id('doc'),
    type: 'document',
    name: 'Stock Purchase Agreement',
    documentType: 'spa',
    status: 'extracted',
    uploadedAt: NOW,
    extractedAt: NOW,
    confidence: 0.94,
    fieldCount: 47,
    sourceDocId: 'spa-v3-final.pdf',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('doc'),
    type: 'document',
    name: 'Confidential Information Memorandum',
    documentType: 'cim',
    status: 'extracted',
    uploadedAt: NOW,
    extractedAt: NOW,
    confidence: 0.91,
    fieldCount: 82,
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('doc'),
    type: 'document',
    name: 'Cap Table',
    documentType: 'cap_table',
    status: 'extracted',
    uploadedAt: NOW,
    extractedAt: NOW,
    confidence: 0.97,
    fieldCount: 156,
    sourceDocId: 'cap-table-dec-2024.xlsx',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('doc'),
    type: 'document',
    name: 'Financial Model',
    documentType: 'financial_model',
    status: 'extracted',
    uploadedAt: NOW,
    extractedAt: NOW,
    confidence: 0.89,
    fieldCount: 234,
    sourceDocId: 'cloudmatrix-model-v2.xlsx',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('doc'),
    type: 'document',
    name: 'Due Diligence Report',
    documentType: 'dd_report',
    status: 'processing',
    uploadedAt: NOW,
    confidence: 0,
    fieldCount: 0,
    sourceDocId: 'dd-report-draft.pdf',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

// =============================================================================
// METRIC NODES
// =============================================================================

const getPERating = (value: number, thresholds: { elite: number; strong: number; acceptable: number; weak: number }): PERating => {
  if (value >= thresholds.elite) return 'elite';
  if (value >= thresholds.strong) return 'strong';
  if (value >= thresholds.acceptable) return 'acceptable';
  if (value >= thresholds.weak) return 'weak';
  return 'danger';
};

const metricNodes: MetricNode[] = [
  {
    id: id('metric'),
    type: 'metric',
    name: 'Revenue (TTM)',
    category: 'financial',
    value: 45_200_000,
    unit: 'USD',
    peRating: getPERating(45_200_000, { elite: 100_000_000, strong: 50_000_000, acceptable: 25_000_000, weak: 10_000_000 }),
    confidence: 0.95,
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    sourceDocName: 'CIM',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('metric'),
    type: 'metric',
    name: 'EBITDA (TTM)',
    category: 'financial',
    value: 8_100_000,
    unit: 'USD',
    peRating: getPERating(8_100_000, { elite: 20_000_000, strong: 10_000_000, acceptable: 5_000_000, weak: 2_000_000 }),
    confidence: 0.93,
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    sourceDocName: 'CIM',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('metric'),
    type: 'metric',
    name: 'EBITDA Margin',
    category: 'financial',
    value: 0.179,
    unit: 'percent',
    peRating: getPERating(0.179, { elite: 0.25, strong: 0.18, acceptable: 0.12, weak: 0.08 }),
    confidence: 0.93,
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    sourceDocName: 'CIM',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('metric'),
    type: 'metric',
    name: 'Revenue Growth YoY',
    category: 'growth',
    value: 0.22,
    unit: 'percent',
    peRating: getPERating(0.22, { elite: 0.30, strong: 0.20, acceptable: 0.10, weak: 0.05 }),
    confidence: 0.91,
    sourceDocId: 'cloudmatrix-model-v2.xlsx',
    sourceDocName: 'Financial Model',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('metric'),
    type: 'metric',
    name: 'Net Revenue Retention',
    category: 'saas',
    value: 1.15,
    unit: 'multiple',
    peRating: getPERating(1.15, { elite: 1.30, strong: 1.15, acceptable: 1.00, weak: 0.90 }),
    confidence: 0.88,
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    sourceDocName: 'CIM',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('metric'),
    type: 'metric',
    name: 'Gross Margin',
    category: 'financial',
    value: 0.72,
    unit: 'percent',
    peRating: getPERating(0.72, { elite: 0.80, strong: 0.70, acceptable: 0.60, weak: 0.50 }),
    confidence: 0.94,
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    sourceDocName: 'CIM',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('metric'),
    type: 'metric',
    name: 'Customer Count',
    category: 'operational',
    value: 847,
    unit: 'count',
    peRating: getPERating(847, { elite: 1000, strong: 500, acceptable: 200, weak: 50 }),
    confidence: 0.96,
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    sourceDocName: 'CIM',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('metric'),
    type: 'metric',
    name: 'Employee Count',
    category: 'operational',
    value: 156,
    unit: 'count',
    peRating: 'acceptable' as PERating,
    confidence: 0.98,
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    sourceDocName: 'CIM',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('metric'),
    type: 'metric',
    name: 'EV/Revenue Multiple',
    category: 'valuation',
    value: 2.77,
    unit: 'multiple',
    peRating: getPERating(2.77, { elite: 5.0, strong: 3.0, acceptable: 2.0, weak: 1.0 }),
    confidence: 0.92,
    sourceDocId: 'spa-v3-final.pdf',
    sourceDocName: 'SPA',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('metric'),
    type: 'metric',
    name: 'EV/EBITDA Multiple',
    category: 'valuation',
    value: 15.4,
    unit: 'multiple',
    peRating: getPERating(15.4, { elite: 20, strong: 15, acceptable: 10, weak: 6 }),
    confidence: 0.92,
    sourceDocId: 'spa-v3-final.pdf',
    sourceDocName: 'SPA',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

// =============================================================================
// MONEY NODES
// =============================================================================

const moneyNodes: MoneyNode[] = [
  {
    id: id('money'),
    type: 'money',
    label: 'Purchase Price',
    value: 125_000_000,
    currency: 'USD',
    category: 'consideration',
    status: 'confirmed',
    sourceDocId: 'spa-v3-final.pdf',
    sourceDocName: 'SPA',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('money'),
    type: 'money',
    label: 'Indemnity Escrow',
    value: 5_000_000,
    currency: 'USD',
    category: 'escrow',
    status: 'confirmed',
    sourceDocId: 'spa-v3-final.pdf',
    sourceDocName: 'SPA',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('money'),
    type: 'money',
    label: 'Working Capital Adjustment',
    value: 2_500_000,
    currency: 'USD',
    category: 'adjustment',
    status: 'pending',
    sourceDocId: 'spa-v3-final.pdf',
    sourceDocName: 'SPA',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('money'),
    type: 'money',
    label: 'Earnout (Year 1)',
    value: 10_000_000,
    currency: 'USD',
    category: 'earnout',
    status: 'contingent',
    sourceDocId: 'spa-v3-final.pdf',
    sourceDocName: 'SPA',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('money'),
    type: 'money',
    label: 'Transaction Fees',
    value: 3_200_000,
    currency: 'USD',
    category: 'fees',
    status: 'confirmed',
    sourceDocId: 'spa-v3-final.pdf',
    sourceDocName: 'SPA',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('money'),
    type: 'money',
    label: 'John Smith Payout',
    value: 18_750_000,
    currency: 'USD',
    category: 'shareholder_payment',
    status: 'pending',
    recipientId: partyNodes.find(p => p.name === 'John Smith')?.id,
    sourceDocId: 'cap-table-dec-2024.xlsx',
    sourceDocName: 'Cap Table',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('money'),
    type: 'money',
    label: 'Emily Chen Payout',
    value: 12_500_000,
    currency: 'USD',
    category: 'shareholder_payment',
    status: 'blocked',
    recipientId: partyNodes.find(p => p.name === 'Emily Chen')?.id,
    sourceDocId: 'cap-table-dec-2024.xlsx',
    sourceDocName: 'Cap Table',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

// =============================================================================
// DISCREPANCY NODES
// =============================================================================

const discrepancyNodes: DiscrepancyNode[] = [
  {
    id: id('discrepancy'),
    type: 'discrepancy',
    field: 'Purchase Price',
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    sourceDocName: 'CIM',
    sourceValue: 120_000_000,
    targetDocId: 'spa-v3-final.pdf',
    targetDocName: 'SPA',
    targetValue: 125_000_000,
    variance: 0.042,
    severity: 'high',
    status: 'unresolved',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('discrepancy'),
    type: 'discrepancy',
    field: 'EBITDA',
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    sourceDocName: 'CIM',
    sourceValue: 8_100_000,
    targetDocId: 'cloudmatrix-model-v2.xlsx',
    targetDocName: 'Financial Model',
    targetValue: 8_350_000,
    variance: 0.031,
    severity: 'medium',
    status: 'unresolved',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: id('discrepancy'),
    type: 'discrepancy',
    field: 'Employee Count',
    sourceDocId: 'cloudmatrix-cim-2024.pdf',
    sourceDocName: 'CIM',
    sourceValue: 156,
    targetDocId: 'dd-report-draft.pdf',
    targetDocName: 'DD Report',
    targetValue: 162,
    variance: 0.038,
    severity: 'low',
    status: 'resolved',
    resolution: 'CIM figure is correct as of Q3; DD report includes Q4 hires',
    resolvedBy: 'Michael Chen',
    resolvedAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
  },
];

// =============================================================================
// EDGES (Relationships)
// =============================================================================

const createEdges = (): OntologyEdge[] => {
  const edges: OntologyEdge[] = [];
  
  // Deal -> Parties
  partyNodes.forEach(party => {
    edges.push({
      id: id('edge'),
      source: DEAL_ID,
      target: party.id,
      type: 'has_party',
      label: party.role,
    });
  });
  
  // Deal -> Documents
  documentNodes.forEach(doc => {
    edges.push({
      id: id('edge'),
      source: DEAL_ID,
      target: doc.id,
      type: 'has_document',
      label: doc.documentType,
    });
  });
  
  // Deal -> Metrics
  metricNodes.forEach(metric => {
    edges.push({
      id: id('edge'),
      source: DEAL_ID,
      target: metric.id,
      type: 'has_metric',
      label: metric.category,
    });
  });
  
  // Deal -> Money
  moneyNodes.forEach(money => {
    edges.push({
      id: id('edge'),
      source: DEAL_ID,
      target: money.id,
      type: 'pays_to',
      label: money.category,
    });
  });
  
  // Deal -> Discrepancies
  discrepancyNodes.forEach(discrepancy => {
    edges.push({
      id: id('edge'),
      source: DEAL_ID,
      target: discrepancy.id,
      type: 'conflicts_with',
      label: discrepancy.severity,
    });
  });
  
  // Money -> Recipient (for shareholder payments)
  moneyNodes.forEach(money => {
    if (money.recipientId) {
      edges.push({
        id: id('edge'),
        source: money.id,
        target: money.recipientId,
        type: 'pays_to',
        label: 'recipient',
      });
    }
  });
  
  return edges;
};

// =============================================================================
// EXPORT SAMPLE DATA
// =============================================================================

export const SAMPLE_DEAL_DATA = {
  dealId: DEAL_ID,
  dealName: dealNode.name,
  nodes: [
    dealNode,
    ...partyNodes,
    ...documentNodes,
    ...metricNodes,
    ...moneyNodes,
    ...discrepancyNodes,
  ] as OntologyNode[],
  edges: createEdges(),
};

/**
 * Initialize the ontology store with sample data
 */
export function initializeSampleData(store: {
  setDealOntology: (dealId: string, dealName: string, nodes: OntologyNode[], edges: OntologyEdge[]) => void;
}) {
  store.setDealOntology(
    SAMPLE_DEAL_DATA.dealId,
    SAMPLE_DEAL_DATA.dealName,
    SAMPLE_DEAL_DATA.nodes,
    SAMPLE_DEAL_DATA.edges
  );
}

/**
 * Check if ontology store is empty
 */
export function isOntologyEmpty(nodes: OntologyNode[]): boolean {
  return nodes.length === 0;
}

export default SAMPLE_DEAL_DATA;
