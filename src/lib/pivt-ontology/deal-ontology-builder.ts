/**
 * Deal Ontology Builder
 * Constructs a deal-centric knowledge graph from extracted document data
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
  DiscrepancySeverity,
  DiscrepancyValue,
} from './deal-ontology-store';

// ============================================================================
// INPUT TYPES (from extraction)
// ============================================================================

export interface DealData {
  id: string;
  name: string;
  purchasePrice: number;
  currency: string;
  status: string;
  dealType: string;
  expectedCloseDate?: string;
  buyerName?: string;
  sellerName?: string;
  targetName?: string;
}

export interface ExtractedParty {
  name: string;
  role: string;
  entityType?: string;
  jurisdiction?: string;
  contactName?: string;
  contactEmail?: string;
}

export interface ExtractedDocument {
  id: string;
  name: string;
  docType: string;
  fileName: string;
  fileSize?: number;
  confidence: number;
  fieldsExtracted: number;
  pageCount?: number;
  extractedParties: ExtractedParty[];
  extractedMetrics: ExtractedMetric[];
}

export interface ExtractedMetric {
  name: string;
  displayName: string;
  value: number;
  unit: string;
  category: string;
  sourceDocId: string;
  sourceDocName: string;
  confidence: number;
}

export interface WaterfallRecipient {
  id?: string;
  name: string;
  amount: number;
  currency: string;
  tier: number;
  tierName: string;
  percentage?: number;
  status?: string;
  paymentMethod?: string;
  bankVerified?: boolean;
}

// ============================================================================
// PE THRESHOLDS
// ============================================================================

/**
 * PE Investment Thresholds
 * Based on institutional PE standards
 */
export const PE_THRESHOLDS: Record<string, { 
  elite: [number, number]; 
  strong: [number, number]; 
  acceptable: [number, number]; 
  weak: [number, number]; 
  danger: [number, number];
  lowerIsBetter?: boolean;
}> = {
  // Growth Metrics
  revenue_growth: { 
    elite: [25, Infinity], 
    strong: [15, 25], 
    acceptable: [10, 15], 
    weak: [5, 10], 
    danger: [-Infinity, 5] 
  },
  ebitda_growth: { 
    elite: [30, Infinity], 
    strong: [20, 30], 
    acceptable: [10, 20], 
    weak: [0, 10], 
    danger: [-Infinity, 0] 
  },
  
  // Profitability Metrics
  ebitda_margin: { 
    elite: [25, Infinity], 
    strong: [18, 25], 
    acceptable: [12, 18], 
    weak: [8, 12], 
    danger: [-Infinity, 8] 
  },
  gross_margin: { 
    elite: [60, Infinity], 
    strong: [45, 60], 
    acceptable: [30, 45], 
    weak: [20, 30], 
    danger: [-Infinity, 20] 
  },
  net_margin: { 
    elite: [15, Infinity], 
    strong: [10, 15], 
    acceptable: [5, 10], 
    weak: [2, 5], 
    danger: [-Infinity, 2] 
  },
  
  // Leverage Metrics (lower is better)
  debt_to_ebitda: { 
    elite: [0, 2], 
    strong: [2, 3], 
    acceptable: [3, 4.5], 
    weak: [4.5, 5.5], 
    danger: [5.5, Infinity],
    lowerIsBetter: true
  },
  debt_to_equity: { 
    elite: [0, 0.5], 
    strong: [0.5, 1], 
    acceptable: [1, 1.5], 
    weak: [1.5, 2.5], 
    danger: [2.5, Infinity],
    lowerIsBetter: true
  },
  
  // Liquidity Metrics
  interest_coverage: { 
    elite: [6, Infinity], 
    strong: [4, 6], 
    acceptable: [2.5, 4], 
    weak: [1.5, 2.5], 
    danger: [-Infinity, 1.5] 
  },
  current_ratio: { 
    elite: [2, Infinity], 
    strong: [1.5, 2], 
    acceptable: [1.2, 1.5], 
    weak: [1, 1.2], 
    danger: [-Infinity, 1] 
  },
  
  // Efficiency Metrics
  fcf_conversion: { 
    elite: [80, Infinity], 
    strong: [60, 80], 
    acceptable: [40, 60], 
    weak: [20, 40], 
    danger: [-Infinity, 20] 
  },
  revenue_per_employee: { 
    elite: [300000, Infinity], 
    strong: [200000, 300000], 
    acceptable: [150000, 200000], 
    weak: [100000, 150000], 
    danger: [-Infinity, 100000] 
  },
  
  // Risk Metrics (lower is better)
  customer_concentration: { 
    elite: [0, 10], 
    strong: [10, 15], 
    acceptable: [15, 25], 
    weak: [25, 35], 
    danger: [35, 100],
    lowerIsBetter: true
  },
  revenue_concentration: { 
    elite: [0, 15], 
    strong: [15, 25], 
    acceptable: [25, 35], 
    weak: [35, 50], 
    danger: [50, 100],
    lowerIsBetter: true
  },
  
  // Valuation Metrics
  ev_to_ebitda: { 
    elite: [0, 8], 
    strong: [8, 12], 
    acceptable: [12, 15], 
    weak: [15, 20], 
    danger: [20, Infinity],
    lowerIsBetter: true
  },
  ev_to_revenue: { 
    elite: [0, 2], 
    strong: [2, 4], 
    acceptable: [4, 6], 
    weak: [6, 10], 
    danger: [10, Infinity],
    lowerIsBetter: true
  },
};

/**
 * Calculate PE rating for a metric
 */
export function calculatePERating(metricName: string, value: number): PERating {
  const normalizedName = metricName.toLowerCase().replace(/\s+/g, '_');
  const threshold = PE_THRESHOLDS[normalizedName];
  
  if (!threshold) {
    // Default rating for unknown metrics
    return 'acceptable';
  }
  
  const ratings: PERating[] = ['elite', 'strong', 'acceptable', 'weak', 'danger'];
  
  for (const rating of ratings) {
    const [min, max] = threshold[rating];
    if (value >= min && value < max) {
      return rating;
    }
  }
  
  return 'acceptable';
}

/**
 * Get threshold description for a metric
 */
export function getThresholdDescription(metricName: string, rating: PERating): string {
  const normalizedName = metricName.toLowerCase().replace(/\s+/g, '_');
  const threshold = PE_THRESHOLDS[normalizedName];
  
  if (!threshold) return '';
  
  const [min, max] = threshold[rating];
  const lowerIsBetter = threshold.lowerIsBetter;
  
  if (min === -Infinity || min === 0) {
    return lowerIsBetter ? `< ${max}` : `< ${max}`;
  }
  if (max === Infinity) {
    return `> ${min}`;
  }
  return `${min} - ${max}`;
}

// ============================================================================
// NODE CREATORS
// ============================================================================

/**
 * Create a deal node
 */
export function createDealNode(deal: DealData, peScore: number = 0): DealNode {
  const now = new Date().toISOString();
  return {
    id: `deal-${deal.id}`,
    type: 'deal',
    name: deal.name,
    purchasePrice: deal.purchasePrice,
    currency: deal.currency || 'USD',
    status: deal.status as DealNode['status'] || 'draft',
    peScore,
    dealType: deal.dealType || 'acquisition',
    expectedCloseDate: deal.expectedCloseDate,
    buyerName: deal.buyerName,
    sellerName: deal.sellerName,
    targetName: deal.targetName,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Create a party node
 */
export function createPartyNode(party: ExtractedParty, sourceDocId?: string): PartyNode {
  const now = new Date().toISOString();
  return {
    id: `party-${uuidv4()}`,
    type: 'party',
    name: party.name,
    role: party.role as PartyNode['role'] || 'shareholder',
    entityType: (party.entityType as PartyNode['entityType']) || 'corporation',
    jurisdiction: party.jurisdiction,
    contactName: party.contactName,
    contactEmail: party.contactEmail,
    kycStatus: 'pending',
    sourceDocId,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Create a document node
 */
export function createDocumentNode(doc: ExtractedDocument): DocumentNode {
  const now = new Date().toISOString();
  return {
    id: `doc-${doc.id}`,
    type: 'document',
    name: doc.name,
    docType: doc.docType as DocumentNode['docType'] || 'other',
    fileName: doc.fileName,
    fileSize: doc.fileSize,
    confidence: doc.confidence,
    fieldsExtracted: doc.fieldsExtracted,
    status: 'extracted',
    extractedAt: now,
    pageCount: doc.pageCount,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Create a metric node
 */
export function createMetricNode(metric: ExtractedMetric): MetricNode {
  const now = new Date().toISOString();
  const peRating = calculatePERating(metric.name, metric.value);
  const peThreshold = getThresholdDescription(metric.name, peRating);
  
  return {
    id: `metric-${uuidv4()}`,
    type: 'metric',
    name: metric.name,
    displayName: metric.displayName || formatMetricName(metric.name),
    value: metric.value,
    unit: metric.unit || '%',
    peRating,
    peThreshold,
    sourceDocId: metric.sourceDocId,
    sourceDocName: metric.sourceDocName,
    category: metric.category as MetricNode['category'] || 'profitability',
    confidence: metric.confidence,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Create a money node
 */
export function createMoneyNode(recipient: WaterfallRecipient, index: number): MoneyNode {
  const now = new Date().toISOString();
  return {
    id: `money-${recipient.id || uuidv4()}`,
    type: 'money',
    recipientName: recipient.name,
    recipientId: recipient.id,
    amount: recipient.amount,
    currency: recipient.currency || 'USD',
    tier: recipient.tier || index + 1,
    tierName: recipient.tierName || `Tier ${index + 1}`,
    percentage: recipient.percentage,
    status: (recipient.status as MoneyNode['status']) || 'calculated',
    paymentMethod: recipient.paymentMethod as MoneyNode['paymentMethod'],
    bankVerified: recipient.bankVerified,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Create a discrepancy node
 */
export function createDiscrepancyNode(
  field: string,
  values: DiscrepancyValue[],
  severity: DiscrepancySeverity
): DiscrepancyNode {
  const now = new Date().toISOString();
  return {
    id: `discrepancy-${uuidv4()}`,
    type: 'discrepancy',
    field,
    displayField: formatMetricName(field),
    values,
    severity,
    resolved: false,
    createdAt: now,
    updatedAt: now,
  };
}

// ============================================================================
// DISCREPANCY DETECTION
// ============================================================================

interface Discrepancy {
  field: string;
  values: DiscrepancyValue[];
  severity: DiscrepancySeverity;
  sourceIds: string[];
}

/**
 * Calculate discrepancy severity based on variance
 */
function calculateSeverity(field: string, values: (number | string)[]): DiscrepancySeverity {
  // For numeric values, calculate variance
  const numericValues = values.filter(v => typeof v === 'number') as number[];
  
  if (numericValues.length < 2) {
    return 'low'; // String discrepancies are lower severity
  }
  
  const max = Math.max(...numericValues);
  const min = Math.min(...numericValues);
  const variance = max > 0 ? ((max - min) / max) * 100 : 0;
  
  // Critical fields get higher severity
  const criticalFields = ['purchase_price', 'total_consideration', 'enterprise_value'];
  const isCritical = criticalFields.some(cf => field.toLowerCase().includes(cf));
  
  if (variance > 10 || (isCritical && variance > 5)) return 'critical';
  if (variance > 5 || (isCritical && variance > 2)) return 'high';
  if (variance > 2) return 'medium';
  return 'low';
}

/**
 * Detect discrepancies across documents
 */
export function detectDiscrepancies(
  documents: ExtractedDocument[],
  metrics: ExtractedMetric[]
): Discrepancy[] {
  const discrepancies: Discrepancy[] = [];
  
  // Group metrics by field name
  const metricsByField: Record<string, ExtractedMetric[]> = {};
  
  metrics.forEach(metric => {
    const normalizedName = metric.name.toLowerCase().replace(/\s+/g, '_');
    if (!metricsByField[normalizedName]) {
      metricsByField[normalizedName] = [];
    }
    metricsByField[normalizedName].push(metric);
  });
  
  // Check for conflicting values
  Object.entries(metricsByField).forEach(([field, fieldMetrics]) => {
    if (fieldMetrics.length > 1) {
      const uniqueValues = [...new Set(fieldMetrics.map(m => m.value))];
      
      if (uniqueValues.length > 1) {
        const values: DiscrepancyValue[] = fieldMetrics.map(m => ({
          sourceDocId: m.sourceDocId,
          sourceDocName: m.sourceDocName,
          value: m.value,
          confidence: m.confidence,
        }));
        
        discrepancies.push({
          field,
          values,
          severity: calculateSeverity(field, uniqueValues),
          sourceIds: fieldMetrics.map(m => m.sourceDocId),
        });
      }
    }
  });
  
  return discrepancies;
}

// ============================================================================
// PE SCORE CALCULATION
// ============================================================================

/**
 * Rating weights for PE score calculation
 */
const RATING_SCORES: Record<PERating, number> = {
  elite: 100,
  strong: 80,
  acceptable: 60,
  weak: 40,
  danger: 20,
};

/**
 * Category weights for PE score
 */
const CATEGORY_WEIGHTS: Record<string, number> = {
  profitability: 0.25,
  growth: 0.20,
  leverage: 0.20,
  liquidity: 0.15,
  efficiency: 0.10,
  risk: 0.10,
};

/**
 * Calculate overall PE score from metrics
 */
export function calculateOverallPEScore(metrics: MetricNode[]): number {
  if (metrics.length === 0) return 0;
  
  // Group metrics by category
  const metricsByCategory: Record<string, MetricNode[]> = {};
  
  metrics.forEach(metric => {
    const category = metric.category || 'profitability';
    if (!metricsByCategory[category]) {
      metricsByCategory[category] = [];
    }
    metricsByCategory[category].push(metric);
  });
  
  // Calculate weighted score
  let totalWeight = 0;
  let weightedScore = 0;
  
  Object.entries(metricsByCategory).forEach(([category, categoryMetrics]) => {
    const weight = CATEGORY_WEIGHTS[category] || 0.1;
    const avgScore = categoryMetrics.reduce((sum, m) => sum + RATING_SCORES[m.peRating], 0) / categoryMetrics.length;
    
    weightedScore += avgScore * weight;
    totalWeight += weight;
  });
  
  // Normalize to 0-100
  const score = totalWeight > 0 ? Math.round(weightedScore / totalWeight) : 0;
  
  // Apply discrepancy penalty (if any unresolved discrepancies)
  return score;
}

// ============================================================================
// MAIN BUILDER FUNCTION
// ============================================================================

export interface BuildOntologyResult {
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  peScore: number;
  discrepancyCount: number;
}

/**
 * Build a complete deal ontology from extracted data
 */
export function buildDealOntology(
  dealData: DealData,
  documents: ExtractedDocument[],
  waterfall: WaterfallRecipient[],
  additionalMetrics: ExtractedMetric[] = []
): BuildOntologyResult {
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  
  // Collect all metrics from documents
  const allMetrics: ExtractedMetric[] = [
    ...additionalMetrics,
    ...documents.flatMap(doc => doc.extractedMetrics || []),
  ];
  
  // 1. Create deal node (center) - PE score calculated later
  const dealNode = createDealNode(dealData, 0);
  nodes.push(dealNode);
  
  // 2. Create document nodes
  const docNodeMap: Record<string, string> = {};
  documents.forEach(doc => {
    const docNode = createDocumentNode(doc);
    nodes.push(docNode);
    docNodeMap[doc.id] = docNode.id;
    edges.push({
      id: `edge-${uuidv4()}`,
      source: dealNode.id,
      target: docNode.id,
      type: 'has_document',
    });
  });
  
  // 3. Create party nodes from extracted parties (deduplicated)
  const partyNames = new Set<string>();
  documents.forEach(doc => {
    (doc.extractedParties || []).forEach(party => {
      if (!partyNames.has(party.name.toLowerCase())) {
        partyNames.add(party.name.toLowerCase());
        const partyNode = createPartyNode(party, doc.id);
        nodes.push(partyNode);
        edges.push({
          id: `edge-${uuidv4()}`,
          source: dealNode.id,
          target: partyNode.id,
          type: 'has_party',
        });
        // Link party to source document
        if (docNodeMap[doc.id]) {
          edges.push({
            id: `edge-${uuidv4()}`,
            source: partyNode.id,
            target: docNodeMap[doc.id],
            type: 'extracted_from',
          });
        }
      }
    });
  });
  
  // 4. Create metric nodes with PE ratings
  const metricNodes: MetricNode[] = [];
  allMetrics.forEach(metric => {
    const metricNode = createMetricNode(metric);
    metricNodes.push(metricNode);
    nodes.push(metricNode);
    edges.push({
      id: `edge-${uuidv4()}`,
      source: dealNode.id,
      target: metricNode.id,
      type: 'has_metric',
    });
    // Link metric to source document
    if (docNodeMap[metric.sourceDocId]) {
      edges.push({
        id: `edge-${uuidv4()}`,
        source: metricNode.id,
        target: docNodeMap[metric.sourceDocId],
        type: 'extracted_from',
      });
    }
  });
  
  // 5. Create money nodes from waterfall
  waterfall.forEach((recipient, index) => {
    const moneyNode = createMoneyNode(recipient, index);
    nodes.push(moneyNode);
    edges.push({
      id: `edge-${uuidv4()}`,
      source: dealNode.id,
      target: moneyNode.id,
      type: 'pays_to',
    });
  });
  
  // 6. Detect and create discrepancy nodes
  const discrepancies = detectDiscrepancies(documents, allMetrics);
  discrepancies.forEach(d => {
    const discNode = createDiscrepancyNode(d.field, d.values, d.severity);
    nodes.push(discNode);
    // Link discrepancy to source documents
    d.sourceIds.forEach(sourceId => {
      if (docNodeMap[sourceId]) {
        edges.push({
          id: `edge-${uuidv4()}`,
          source: docNodeMap[sourceId],
          target: discNode.id,
          type: 'conflicts_with',
        });
      }
    });
  });
  
  // 7. Calculate PE score and update deal node
  const peScore = calculateOverallPEScore(metricNodes);
  (nodes.find(n => n.id === dealNode.id) as DealNode).peScore = peScore;
  
  return {
    nodes,
    edges,
    peScore,
    discrepancyCount: discrepancies.length,
  };
}

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Format metric name for display
 */
export function formatMetricName(name: string): string {
  return name
    .replace(/_/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase());
}

/**
 * Format metric value with unit
 */
export function formatMetricValue(metric: MetricNode): string {
  const { value, unit } = metric;
  
  if (unit === '%') {
    return `${value.toFixed(1)}%`;
  }
  if (unit === 'x') {
    return `${value.toFixed(1)}x`;
  }
  if (unit === '$') {
    if (value >= 1000000000) {
      return `$${(value / 1000000000).toFixed(1)}B`;
    }
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`;
    }
    return `$${value.toFixed(0)}`;
  }
  if (unit === 'years') {
    return `${value.toFixed(1)} years`;
  }
  
  return value.toString();
}

/**
 * Format currency value
 */
export function formatCurrency(value: number, currency: string = 'USD'): string {
  if (value >= 1000000000) {
    return `$${(value / 1000000000).toFixed(2)}B`;
  }
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `$${(value / 1000).toFixed(0)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export default buildDealOntology;
