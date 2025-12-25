/**
 * PIVT Ontology Builder
 * Builds a deal ontology graph from document extraction results
 */

// Use crypto.randomUUID() instead of uuid package
const uuidv4 = () => crypto.randomUUID();
import {
  OntologyGraph,
  OntologyNode,
  OntologyEdge,
  DealNode,
  PartyNode,
  RecipientNode,
  DocumentNode,
  DiscrepancyNode,
  PaymentNode,
  FacilityNode,
  MetricNode,
  MetricType,
  ExtractionResult,
  DiscrepancyResult,
  OntologyNodeType,
  OntologyEdgeType,
  DocumentType,
  PartyRole,
} from './types';

// Generate unique ID
const generateId = (prefix: string) => `${prefix}_${uuidv4().slice(0, 8)}`;

// Create timestamp
const now = () => new Date().toISOString();

/**
 * Build an ontology graph from extraction results
 */
export function buildOntologyFromExtractions(
  dealId: string,
  dealName: string,
  extractions: ExtractionResult[]
): OntologyGraph {
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  
  // Create deal node
  const dealNode = createDealNode(dealId, dealName, extractions);
  nodes.push(dealNode);
  
  // Process each extraction result
  for (const extraction of extractions) {
    // Create document node
    const docNode = createDocumentNode(extraction);
    nodes.push(docNode);
    edges.push(createEdge(dealNode.id, docNode.id, 'has_document'));
    
    // Extract parties
    if (extraction.extractedData.parties) {
      for (const party of extraction.extractedData.parties) {
        if (party.name) {
          // Check if party already exists
          const existingParty = nodes.find(
            n => n.type === 'party' && n.label.toLowerCase() === party.name!.toLowerCase()
          );
          
          if (existingParty) {
            edges.push(createEdge(docNode.id, existingParty.id, 'extracted_from'));
          } else {
            const partyNode = createPartyNode(party);
            nodes.push(partyNode);
            edges.push(createEdge(dealNode.id, partyNode.id, 'has_party'));
            edges.push(createEdge(docNode.id, partyNode.id, 'extracted_from'));
          }
        }
      }
    }
    
    // Extract recipients
    if (extraction.extractedData.recipients) {
      for (const recipient of extraction.extractedData.recipients) {
        if (recipient.name) {
          const recipientNode = createRecipientNode(recipient);
          nodes.push(recipientNode);
          edges.push(createEdge(dealNode.id, recipientNode.id, 'has_recipient'));
          edges.push(createEdge(docNode.id, recipientNode.id, 'extracted_from'));
          
          // Create payment node if amount exists
          if (recipient.netAmount || recipient.grossAmount) {
            const paymentNode = createPaymentNode(recipientNode.id, recipient);
            nodes.push(paymentNode);
            edges.push(createEdge(recipientNode.id, paymentNode.id, 'has_payment'));
          }
        }
      }
    }
    
    // Extract facilities (for credit deals)
    if (extraction.extractedData.facilities) {
      for (const facility of extraction.extractedData.facilities) {
        if (facility.name) {
          const facilityNode = createFacilityNode(facility);
          nodes.push(facilityNode);
          edges.push(createEdge(dealNode.id, facilityNode.id, 'has_party')); // Using has_party for facilities
          edges.push(createEdge(docNode.id, facilityNode.id, 'extracted_from'));
        }
      }
    }
    
    // Extract financial metrics
    if (extraction.rawExtraction?.metrics) {
      for (const metric of extraction.rawExtraction.metrics) {
        if (metric.metric_type && metric.value !== undefined) {
          const metricNode = createMetricNode(metric);
          nodes.push(metricNode);
          edges.push(createEdge(dealNode.id, metricNode.id, 'has_metric'));
          edges.push(createEdge(docNode.id, metricNode.id, 'extracted_from'));
        }
      }
    }
    
    // Update deal node with extracted metadata
    mergeDealMetadata(dealNode, extraction);
  }
  
  return {
    id: generateId('graph'),
    dealId,
    nodes,
    edges,
    metadata: {
      createdAt: now(),
      updatedAt: now(),
      version: 1,
      documentsProcessed: extractions.length,
      totalNodes: nodes.length,
      totalEdges: edges.length,
      discrepancyCount: 0,
    },
  };
}

/**
 * Add discrepancies to an existing ontology graph
 */
export function addDiscrepanciesToOntology(
  graph: OntologyGraph,
  discrepancies: DiscrepancyResult
): OntologyGraph {
  const newNodes = [...graph.nodes];
  const newEdges = [...graph.edges];
  
  for (const disc of discrepancies.discrepancies) {
    const discNode = createDiscrepancyNode(disc);
    newNodes.push(discNode);
    
    // Find source and target documents
    const sourceDoc = newNodes.find(
      n => n.type === 'document' && n.label.includes(disc.sourceDocument)
    );
    const targetDoc = newNodes.find(
      n => n.type === 'document' && n.label.includes(disc.targetDocument)
    );
    
    if (sourceDoc) {
      newEdges.push(createEdge(discNode.id, sourceDoc.id, 'references'));
    }
    if (targetDoc) {
      newEdges.push(createEdge(discNode.id, targetDoc.id, 'references'));
    }
    
    // Link to deal
    const dealNode = newNodes.find(n => n.type === 'deal');
    if (dealNode) {
      newEdges.push(createEdge(dealNode.id, discNode.id, 'has_discrepancy'));
    }
  }
  
  return {
    ...graph,
    nodes: newNodes,
    edges: newEdges,
    metadata: {
      ...graph.metadata,
      updatedAt: now(),
      totalNodes: newNodes.length,
      totalEdges: newEdges.length,
      discrepancyCount: discrepancies.summary.total,
    },
  };
}

/**
 * Create a deal node
 */
function createDealNode(dealId: string, dealName: string, extractions: ExtractionResult[]): DealNode {
  // Try to extract deal metadata from extractions
  let properties: DealNode['properties'] = {
    dealName,
    status: 'active',
  };
  
  for (const extraction of extractions) {
    if (extraction.extractedData.dealMetadata) {
      properties = { ...properties, ...extraction.extractedData.dealMetadata };
    }
    if (extraction.extractedData.financials?.purchasePrice) {
      properties.purchasePrice = extraction.extractedData.financials.purchasePrice;
    }
  }
  
  return {
    id: dealId,
    type: 'deal',
    label: properties.projectName || dealName,
    properties,
    confidence: Math.max(...extractions.map(e => e.confidence), 0),
    createdAt: now(),
    updatedAt: now(),
  };
}

/**
 * Create a document node
 */
function createDocumentNode(extraction: ExtractionResult): DocumentNode {
  return {
    id: extraction.documentId || generateId('doc'),
    type: 'document',
    label: extraction.documentName,
    properties: {
      fileName: extraction.documentName,
      fileType: extraction.documentName.split('.').pop() || 'unknown',
      documentType: extraction.documentType,
      uploadedAt: now(),
      processedAt: now(),
      extractionConfidence: extraction.confidence,
      fieldsExtracted: extraction.fieldsExtracted,
    },
    confidence: extraction.confidence,
    createdAt: now(),
    updatedAt: now(),
  };
}

/**
 * Create a party node
 */
function createPartyNode(party: Partial<PartyNode['properties']>): PartyNode {
  return {
    id: generateId('party'),
    type: 'party',
    label: party.name || 'Unknown Party',
    properties: {
      name: party.name || 'Unknown Party',
      role: party.role || 'advisor',
      entityType: party.entityType,
      jurisdiction: party.jurisdiction,
      contactName: party.contactName,
      contactEmail: party.contactEmail,
    },
    createdAt: now(),
    updatedAt: now(),
  };
}

/**
 * Create a recipient node
 */
function createRecipientNode(recipient: Partial<RecipientNode['properties']>): RecipientNode {
  return {
    id: generateId('recipient'),
    type: 'recipient',
    label: recipient.name || 'Unknown Recipient',
    properties: {
      name: recipient.name || 'Unknown Recipient',
      ownershipPercentage: recipient.ownershipPercentage,
      grossAmount: recipient.grossAmount,
      netAmount: recipient.netAmount,
      holdbackAmount: recipient.holdbackAmount,
      escrowAmount: recipient.escrowAmount,
      bankName: recipient.bankName,
      accountNumber: recipient.accountNumber,
      routingNumber: recipient.routingNumber,
      kycStatus: recipient.kycStatus || 'pending',
    },
    createdAt: now(),
    updatedAt: now(),
  };
}

/**
 * Create a payment node
 */
function createPaymentNode(
  recipientId: string,
  recipient: Partial<RecipientNode['properties']>
): PaymentNode {
  return {
    id: generateId('payment'),
    type: 'payment',
    label: `Payment to ${recipient.name}`,
    properties: {
      amount: recipient.netAmount || recipient.grossAmount || 0,
      currency: 'USD',
      paymentType: 'closing',
      status: 'pending',
      recipientId,
    },
    createdAt: now(),
    updatedAt: now(),
  };
}

/**
 * Create a facility node
 */
function createFacilityNode(facility: Partial<FacilityNode['properties']>): FacilityNode {
  return {
    id: generateId('facility'),
    type: 'facility',
    label: facility.name || 'Credit Facility',
    properties: {
      name: facility.name || 'Credit Facility',
      facilityType: facility.facilityType || 'term_loan',
      commitmentAmount: facility.commitmentAmount || 0,
      drawnAmount: facility.drawnAmount,
      availableAmount: facility.availableAmount,
      interestRate: facility.interestRate,
      maturityDate: facility.maturityDate,
      currency: facility.currency || 'USD',
    },
    createdAt: now(),
    updatedAt: now(),
  };
}

/**
 * Create a metric node
 */
function createMetricNode(metric: any): MetricNode {
  const formatMetricLabel = (type: string, value: number, period?: string): string => {
    const typeLabels: Record<string, string> = {
      revenue: 'Revenue',
      ebitda: 'EBITDA',
      adjusted_ebitda: 'Adj. EBITDA',
      arr: 'ARR',
      mrr: 'MRR',
      gross_margin: 'Gross Margin',
      ebitda_margin: 'EBITDA Margin',
      purchase_price: 'Purchase Price',
      enterprise_value: 'EV',
      equity_value: 'Equity Value',
      net_working_capital: 'NWC',
    };
    const label = typeLabels[type] || type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    
    // Format value
    let valueStr: string;
    if (type.includes('margin') || type.includes('percent')) {
      valueStr = value <= 1 ? `${(value * 100).toFixed(1)}%` : `${value.toFixed(1)}%`;
    } else if (value >= 1000000000) {
      valueStr = `$${(value / 1000000000).toFixed(1)}B`;
    } else if (value >= 1000000) {
      valueStr = `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      valueStr = `$${(value / 1000).toFixed(1)}K`;
    } else {
      valueStr = `$${value.toFixed(0)}`;
    }
    
    return period ? `${label}: ${valueStr} (${period})` : `${label}: ${valueStr}`;
  };

  return {
    id: generateId('metric'),
    type: 'metric',
    label: formatMetricLabel(metric.metric_type, metric.value, metric.period_label),
    properties: {
      metricType: metric.metric_type as MetricType,
      metricSubtype: metric.metric_subtype,
      value: metric.value,
      valueLow: metric.value_low,
      valueHigh: metric.value_high,
      currency: metric.currency || 'USD',
      periodType: metric.period_type,
      periodLabel: metric.period_label,
      periodEndDate: metric.period_end_date,
      tableName: metric.table_name,
      excerpt: metric.excerpt,
      isAdjusted: metric.is_adjusted,
      adjustmentType: metric.adjustment_type,
      notes: metric.notes,
    },
    confidence: metric.confidence,
    createdAt: now(),
    updatedAt: now(),
  };
}

/**
 * Create a discrepancy node
 */
function createDiscrepancyNode(disc: DiscrepancyResult['discrepancies'][0]): DiscrepancyNode {
  return {
    id: generateId('disc'),
    type: 'discrepancy',
    label: `${disc.severity.toUpperCase()}: ${disc.field}`,
    properties: {
      discrepancyType: disc.type,
      severity: disc.severity,
      status: 'open',
      description: disc.description,
      field: disc.field,
      sourceValue: String(disc.sourceValue),
      targetValue: String(disc.targetValue),
      sourceDocumentId: disc.sourceDocument,
      targetDocumentId: disc.targetDocument,
      recommendation: disc.recommendation,
    },
    createdAt: now(),
    updatedAt: now(),
  };
}

/**
 * Create an edge between two nodes
 */
function createEdge(source: string, target: string, type: OntologyEdgeType, label?: string): OntologyEdge {
  return {
    id: generateId('edge'),
    source,
    target,
    type,
    label: label || type.replace(/_/g, ' '),
  };
}

/**
 * Merge deal metadata from extraction into deal node
 */
function mergeDealMetadata(dealNode: DealNode, extraction: ExtractionResult): void {
  const meta = extraction.extractedData.dealMetadata;
  const fin = extraction.extractedData.financials;
  
  if (meta) {
    if (meta.projectName && !dealNode.properties.projectName) {
      dealNode.properties.projectName = meta.projectName;
      dealNode.label = meta.projectName;
    }
    if (meta.targetName && !dealNode.properties.targetName) {
      dealNode.properties.targetName = meta.targetName;
    }
    if (meta.buyerName && !dealNode.properties.buyerName) {
      dealNode.properties.buyerName = meta.buyerName;
    }
    if (meta.closingDate && !dealNode.properties.closingDate) {
      dealNode.properties.closingDate = meta.closingDate;
    }
    if (meta.dealType && !dealNode.properties.dealType) {
      dealNode.properties.dealType = meta.dealType;
    }
  }
  
  if (fin) {
    if (fin.purchasePrice && !dealNode.properties.purchasePrice) {
      dealNode.properties.purchasePrice = fin.purchasePrice;
    }
  }
  
  dealNode.updatedAt = now();
}

/**
 * Convert ontology graph to React Flow format for visualization
 */
export function ontologyToReactFlow(graph: OntologyGraph) {
  const nodeTypeColors: Record<OntologyNodeType, string> = {
    deal: '#3b82f6',      // blue
    party: '#8b5cf6',     // purple
    recipient: '#10b981', // green
    document: '#f59e0b',  // amber
    discrepancy: '#ef4444', // red
    payment: '#06b6d4',   // cyan
    milestone: '#ec4899', // pink
    covenant: '#6366f1',  // indigo
    facility: '#14b8a6',  // teal
    metric: '#22c55e',    // emerald - for financial metrics
  };
  
  const nodes = graph.nodes.map((node, index) => {
    // Position nodes in a radial layout around the deal
    const isDeal = node.type === 'deal';
    const angle = isDeal ? 0 : (index / graph.nodes.length) * 2 * Math.PI;
    const radius = isDeal ? 0 : 300;
    
    return {
      id: node.id,
      type: 'ontologyNode',
      position: {
        x: 400 + radius * Math.cos(angle),
        y: 300 + radius * Math.sin(angle),
      },
      data: {
        label: node.label,
        nodeType: node.type,
        properties: node.properties,
        confidence: node.confidence,
        color: nodeTypeColors[node.type],
      },
    };
  });
  
  const edges = graph.edges.map(edge => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
    type: 'smoothstep',
    animated: edge.type === 'has_discrepancy',
    style: {
      stroke: edge.type === 'has_discrepancy' ? '#ef4444' : '#64748b',
    },
  }));
  
  return { nodes, edges };
}

/**
 * Get ontology statistics
 */
export function getOntologyStats(graph: OntologyGraph) {
  const nodesByType = graph.nodes.reduce((acc, node) => {
    acc[node.type] = (acc[node.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const discrepancies = graph.nodes.filter(n => n.type === 'discrepancy') as DiscrepancyNode[];
  const discrepancyBySeverity = discrepancies.reduce((acc, d) => {
    acc[d.properties.severity] = (acc[d.properties.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  return {
    totalNodes: graph.nodes.length,
    totalEdges: graph.edges.length,
    nodesByType,
    documentsProcessed: graph.metadata.documentsProcessed,
    discrepancies: {
      total: discrepancies.length,
      ...discrepancyBySeverity,
    },
  };
}
