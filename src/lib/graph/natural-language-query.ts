/**
 * Natural Language Query Parser for Newton AI
 * Translates natural language questions into graph queries
 * Inspired by Neo4j Bloom's natural language search
 */

import { Node, Edge } from 'reactflow';
import { OntologyNode, DealOntologyState } from '@/lib/pivt-ontology/deal-ontology-store';

// ============================================================================
// TYPES
// ============================================================================

export type QueryType = 
  | 'find_entity'
  | 'find_related'
  | 'find_documents'
  | 'find_discrepancies'
  | 'find_metrics'
  | 'find_payments'
  | 'find_parties'
  | 'find_blockers'
  | 'calculate'
  | 'compare'
  | 'explain'
  | 'summarize'
  | 'fulltext_search';

export interface ParsedQuery {
  type: QueryType;
  intent: string;
  entities: string[];
  filters: Record<string, any>;
  originalQuery: string;
  confidence: number;
}

export interface QueryResult {
  answer: string;
  nodes?: Node[];
  edges?: Edge[];
  data?: any;
  suggestions?: string[];
  followUpQuestions?: string[];
}

export interface QueryPattern {
  regex: RegExp;
  type: QueryType;
  intent: string;
  extract: (match: RegExpMatchArray) => { entities: string[]; filters: Record<string, any> };
}

// ============================================================================
// QUERY PATTERNS
// ============================================================================

/**
 * Natural language patterns for query parsing
 * Ordered by specificity (more specific patterns first)
 */
const QUERY_PATTERNS: QueryPattern[] = [
  // Discrepancy queries
  {
    regex: /(?:what(?:'s| is| are)?|show|find|list) (?:the )?(?:data )?(?:discrepanc(?:y|ies)|conflict(?:s)?|issue(?:s)?|problem(?:s)?)/i,
    type: 'find_discrepancies',
    intent: 'Find data discrepancies',
    extract: () => ({ entities: [], filters: {} }),
  },
  {
    regex: /(?:what(?:'s| is)?|show) blocking (?:the )?(?:deal|close|closing|payments?)/i,
    type: 'find_blockers',
    intent: 'Find blockers',
    extract: () => ({ entities: [], filters: { type: 'blocker' } }),
  },
  {
    regex: /(?:discrepanc(?:y|ies)|conflict(?:s)?) (?:in|for|with) (.+)/i,
    type: 'find_discrepancies',
    intent: 'Find discrepancies for entity',
    extract: (match) => ({ entities: [match[1].trim()], filters: {} }),
  },
  
  // Payment/Money queries
  {
    regex: /(?:who|which) (?:shareholders?|recipients?|parties?) (?:are |is )?(?:getting|receiving|owed) (?:the )?(?:most|largest|biggest)/i,
    type: 'find_payments',
    intent: 'Find largest payments',
    extract: () => ({ entities: [], filters: { sort: 'amount_desc', limit: 10 } }),
  },
  {
    regex: /(?:show|list|find|what(?:'s| is| are)?) (?:the )?(?:blocked|pending|held) (?:payments?|money|funds?)/i,
    type: 'find_payments',
    intent: 'Find blocked payments',
    extract: () => ({ entities: [], filters: { status: 'blocked' } }),
  },
  {
    regex: /(?:how much|what(?:'s| is)) (?:the )?(?:total|sum) (?:consideration|deal value|purchase price|amount)/i,
    type: 'calculate',
    intent: 'Calculate total consideration',
    extract: () => ({ entities: [], filters: { metric: 'total_consideration' } }),
  },
  {
    regex: /(?:how much|what) (?:is|does) (.+) (?:getting|receiving|owed|paid)/i,
    type: 'find_payments',
    intent: 'Find payment for entity',
    extract: (match) => ({ entities: [match[1].trim()], filters: {} }),
  },
  
  // Party queries
  {
    regex: /(?:who|which) (?:is|are) (?:the )?(?:buyer(?:s)?|acquirer(?:s)?)/i,
    type: 'find_parties',
    intent: 'Find buyers',
    extract: () => ({ entities: [], filters: { role: 'buyer' } }),
  },
  {
    regex: /(?:who|which) (?:is|are) (?:the )?(?:seller(?:s)?|target(?:s)?)/i,
    type: 'find_parties',
    intent: 'Find sellers',
    extract: () => ({ entities: [], filters: { role: 'seller' } }),
  },
  {
    regex: /(?:who|which|list|show) (?:are )?(?:the )?(?:parties|shareholders?|stakeholders?|investors?)/i,
    type: 'find_parties',
    intent: 'Find all parties',
    extract: () => ({ entities: [], filters: {} }),
  },
  {
    regex: /(?:parties?|companies?|entities?) (?:connected to|related to|associated with|owned by) (.+)/i,
    type: 'find_related',
    intent: 'Find related parties',
    extract: (match) => ({ entities: [match[1].trim()], filters: { type: 'party' } }),
  },
  
  // Document queries
  {
    regex: /(?:show|list|find|what(?:'s| is| are)?) (?:the )?documents? (?:for|in|of) (?:the )?(?:deal|this deal)/i,
    type: 'find_documents',
    intent: 'Find deal documents',
    extract: () => ({ entities: [], filters: {} }),
  },
  {
    regex: /(?:where|which document) (?:is|does|did) (.+) (?:come from|extracted from|mentioned|appear)/i,
    type: 'find_documents',
    intent: 'Find document source',
    extract: (match) => ({ entities: [match[1].trim()], filters: { provenance: true } }),
  },
  {
    regex: /documents? (?:for|about|mentioning|containing) (.+)/i,
    type: 'find_documents',
    intent: 'Find documents for entity',
    extract: (match) => ({ entities: [match[1].trim()], filters: {} }),
  },
  
  // Metric queries
  {
    regex: /(?:what(?:'s| is| are)?|show|tell me) (?:the )?(?:EBITDA|revenue|margin|growth|multiple|valuation)/i,
    type: 'find_metrics',
    intent: 'Find specific metric',
    extract: (match) => {
      const metricMatch = match[0].match(/(EBITDA|revenue|margin|growth|multiple|valuation)/i);
      return { entities: [], filters: { metric: metricMatch?.[1]?.toLowerCase() } };
    },
  },
  {
    regex: /(?:what(?:'s| is| are)?|show|list) (?:the )?(?:key )?metrics?/i,
    type: 'find_metrics',
    intent: 'Find all metrics',
    extract: () => ({ entities: [], filters: {} }),
  },
  {
    regex: /(?:how|what) (?:is|does) (?:the )?(?:deal|company) (?:performing|rated|scored)/i,
    type: 'find_metrics',
    intent: 'Find PE score',
    extract: () => ({ entities: [], filters: { type: 'pe_score' } }),
  },
  
  // Explanation queries
  {
    regex: /(?:explain|describe|what is|how does?) (?:the )?(?:waterfall|distribution|payment structure)/i,
    type: 'explain',
    intent: 'Explain waterfall',
    extract: () => ({ entities: [], filters: { topic: 'waterfall' } }),
  },
  {
    regex: /(?:explain|describe|how does?) (?:the )?(?:deal|transaction) (?:work|structure)/i,
    type: 'explain',
    intent: 'Explain deal structure',
    extract: () => ({ entities: [], filters: { topic: 'deal_structure' } }),
  },
  {
    regex: /(?:explain|describe|what (?:is|are)) (?:the )?(.+) (?:relationship|connection)/i,
    type: 'explain',
    intent: 'Explain relationship',
    extract: (match) => ({ entities: [match[1].trim()], filters: { topic: 'relationship' } }),
  },
  {
    regex: /(?:how does?|explain|what is) (?:the )?(.+) (?:calculate|work|function)/i,
    type: 'explain',
    intent: 'Explain calculation',
    extract: (match) => ({ entities: [match[1].trim()], filters: { topic: 'calculation' } }),
  },
  
  // Summary queries
  {
    regex: /(?:summarize|summary|overview|give me a summary of) (?:the )?(?:deal|transaction)/i,
    type: 'summarize',
    intent: 'Summarize deal',
    extract: () => ({ entities: [], filters: { scope: 'deal' } }),
  },
  {
    regex: /(?:what(?:'s| is)?|give me) (?:the )?(?:status|state|progress)/i,
    type: 'summarize',
    intent: 'Summarize status',
    extract: () => ({ entities: [], filters: { scope: 'status' } }),
  },
  
  // Comparison queries
  {
    regex: /compare (.+) (?:to|with|and|vs\.?) (.+)/i,
    type: 'compare',
    intent: 'Compare entities',
    extract: (match) => ({ entities: [match[1].trim(), match[2].trim()], filters: {} }),
  },
  
  // Generic entity search
  {
    regex: /(?:find|show|search for|look for|where is) (.+)/i,
    type: 'find_entity',
    intent: 'Find entity',
    extract: (match) => ({ entities: [match[1].trim()], filters: {} }),
  },
];

// ============================================================================
// QUERY PARSER
// ============================================================================

/**
 * Parse natural language query into structured format
 */
export function parseNaturalQuery(query: string): ParsedQuery {
  const normalizedQuery = query.trim();
  
  for (const pattern of QUERY_PATTERNS) {
    const match = normalizedQuery.match(pattern.regex);
    if (match) {
      const { entities, filters } = pattern.extract(match);
      return {
        type: pattern.type,
        intent: pattern.intent,
        entities,
        filters,
        originalQuery: normalizedQuery,
        confidence: 0.9, // High confidence for pattern match
      };
    }
  }
  
  // Fallback to fulltext search
  return {
    type: 'fulltext_search',
    intent: 'Search',
    entities: [normalizedQuery],
    filters: {},
    originalQuery: normalizedQuery,
    confidence: 0.5,
  };
}

// ============================================================================
// QUERY EXECUTOR
// ============================================================================

/**
 * Execute parsed query against ontology state
 */
export function executeQuery(
  parsedQuery: ParsedQuery,
  state: DealOntologyState
): QueryResult {
  const { type, entities, filters } = parsedQuery;
  const nodes = state.nodes;
  const edges = state.edges;
  
  switch (type) {
    case 'find_discrepancies':
      return executeDiscrepancyQuery(nodes, edges, entities, filters);
    
    case 'find_blockers':
      return executeBlockerQuery(nodes, edges, filters);
    
    case 'find_payments':
      return executePaymentQuery(nodes, edges, entities, filters);
    
    case 'find_parties':
      return executePartyQuery(nodes, edges, filters);
    
    case 'find_documents':
      return executeDocumentQuery(nodes, edges, entities, filters);
    
    case 'find_metrics':
      return executeMetricQuery(nodes, edges, filters, state);
    
    case 'find_related':
      return executeRelatedQuery(nodes, edges, entities, filters);
    
    case 'find_entity':
      return executeEntitySearch(nodes, edges, entities);
    
    case 'calculate':
      return executeCalculation(nodes, filters, state);
    
    case 'compare':
      return executeComparison(nodes, entities);
    
    case 'explain':
      return executeExplanation(nodes, edges, entities, filters, state);
    
    case 'summarize':
      return executeSummary(nodes, edges, filters, state);
    
    case 'fulltext_search':
    default:
      return executeFulltextSearch(nodes, edges, entities[0] || '');
  }
}

// ============================================================================
// QUERY EXECUTORS
// ============================================================================

function executeDiscrepancyQuery(
  nodes: OntologyNode[],
  edges: any[],
  entities: string[],
  filters: Record<string, any>
): QueryResult {
  let discrepancies = nodes.filter(n => n.type === 'discrepancy');
  
  if (entities.length > 0) {
    const entityLower = entities[0].toLowerCase();
    discrepancies = discrepancies.filter(d => 
      d.field?.toLowerCase().includes(entityLower) ||
      d.displayField?.toLowerCase().includes(entityLower)
    );
  }
  
  const critical = discrepancies.filter(d => d.severity === 'critical');
  const high = discrepancies.filter(d => d.severity === 'high');
  
  if (discrepancies.length === 0) {
    return {
      answer: "No data discrepancies found. All extracted values are consistent across documents.",
      suggestions: ["Show all metrics", "List documents"],
    };
  }
  
  const answer = `Found **${discrepancies.length} discrepancies**:\n\n` +
    (critical.length > 0 ? `🔴 **${critical.length} Critical**: ${critical.map(d => d.displayField || d.field).join(', ')}\n` : '') +
    (high.length > 0 ? `🟠 **${high.length} High**: ${high.map(d => d.displayField || d.field).join(', ')}\n` : '') +
    `\nThese require review before closing.`;
  
  return {
    answer,
    nodes: discrepancies,
    data: { critical: critical.length, high: high.length, total: discrepancies.length },
    followUpQuestions: [
      "How do I resolve these discrepancies?",
      "Which documents have conflicts?",
      "What's the impact on the deal?",
    ],
  };
}

function executeBlockerQuery(
  nodes: OntologyNode[],
  edges: any[],
  filters: Record<string, any>
): QueryResult {
  const discrepancies = nodes.filter(n => n.type === 'discrepancy' && !n.resolved);
  const blockedPayments = nodes.filter(n => n.type === 'money' && n.status === 'blocked');
  
  const totalBlockers = discrepancies.length + blockedPayments.length;
  
  if (totalBlockers === 0) {
    return {
      answer: "No blockers found. The deal is clear to proceed.",
      suggestions: ["Show deal summary", "List pending actions"],
    };
  }
  
  let answer = `Found **${totalBlockers} blockers**:\n\n`;
  
  if (discrepancies.length > 0) {
    answer += `📊 **${discrepancies.length} Data Conflicts**:\n`;
    discrepancies.slice(0, 3).forEach(d => {
      answer += `  • ${d.displayField || d.field}: ${d.variance ? `${(d.variance * 100).toFixed(1)}% variance` : 'mismatch'}\n`;
    });
    if (discrepancies.length > 3) {
      answer += `  • ...and ${discrepancies.length - 3} more\n`;
    }
  }
  
  if (blockedPayments.length > 0) {
    const blockedAmount = blockedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    answer += `\n💰 **${blockedPayments.length} Blocked Payments** ($${(blockedAmount / 1e6).toFixed(1)}M):\n`;
    blockedPayments.slice(0, 3).forEach(p => {
      answer += `  • ${p.recipientName || p.label}: $${((p.amount || 0) / 1e6).toFixed(2)}M\n`;
    });
  }
  
  return {
    answer,
    nodes: [...discrepancies, ...blockedPayments],
    data: { discrepancies: discrepancies.length, blockedPayments: blockedPayments.length },
    followUpQuestions: [
      "How do I resolve these blockers?",
      "What's the total blocked amount?",
      "Who needs to approve?",
    ],
  };
}

function executePaymentQuery(
  nodes: OntologyNode[],
  edges: any[],
  entities: string[],
  filters: Record<string, any>
): QueryResult {
  let payments = nodes.filter(n => n.type === 'money');
  
  // Apply filters
  if (filters.status) {
    payments = payments.filter(p => p.status === filters.status);
  }
  
  // Search for specific entity
  if (entities.length > 0) {
    const entityLower = entities[0].toLowerCase();
    const matchingPayment = payments.find(p => 
      p.recipientName?.toLowerCase().includes(entityLower) ||
      p.label?.toLowerCase().includes(entityLower)
    );
    
    if (matchingPayment) {
      return {
        answer: `**${matchingPayment.recipientName || matchingPayment.label}** is receiving **$${((matchingPayment.amount || 0) / 1e6).toFixed(2)}M**\n\n` +
          `Status: ${matchingPayment.status || 'pending'}\n` +
          `Tier: ${matchingPayment.tier || 'N/A'}`,
        nodes: [matchingPayment],
        data: matchingPayment,
      };
    }
  }
  
  // Sort if requested
  if (filters.sort === 'amount_desc') {
    payments = payments.sort((a, b) => (b.amount || 0) - (a.amount || 0));
  }
  
  // Limit results
  if (filters.limit) {
    payments = payments.slice(0, filters.limit);
  }
  
  const totalAmount = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  
  let answer = `Found **${payments.length} payments** totaling **$${(totalAmount / 1e6).toFixed(1)}M**:\n\n`;
  payments.slice(0, 5).forEach((p, i) => {
    answer += `${i + 1}. ${p.recipientName || p.label}: $${((p.amount || 0) / 1e6).toFixed(2)}M (${p.status || 'pending'})\n`;
  });
  
  if (payments.length > 5) {
    answer += `\n...and ${payments.length - 5} more recipients`;
  }
  
  return {
    answer,
    nodes: payments,
    data: { total: totalAmount, count: payments.length },
    followUpQuestions: [
      "Show blocked payments",
      "Who's getting the most?",
      "What's the payment schedule?",
    ],
  };
}

function executePartyQuery(
  nodes: OntologyNode[],
  edges: any[],
  filters: Record<string, any>
): QueryResult {
  let parties = nodes.filter(n => n.type === 'party');
  
  if (filters.role) {
    parties = parties.filter(p => p.role?.toLowerCase() === filters.role.toLowerCase());
  }
  
  if (parties.length === 0) {
    return {
      answer: "No parties found matching the criteria.",
      suggestions: ["List all parties", "Show deal summary"],
    };
  }
  
  let answer = `Found **${parties.length} parties**:\n\n`;
  parties.forEach(p => {
    answer += `• **${p.name || p.displayName}** (${p.role || 'party'})\n`;
  });
  
  return {
    answer,
    nodes: parties,
    data: { count: parties.length },
    followUpQuestions: [
      "Show buyer details",
      "Who are the shareholders?",
      "What's each party's role?",
    ],
  };
}

function executeDocumentQuery(
  nodes: OntologyNode[],
  edges: any[],
  entities: string[],
  filters: Record<string, any>
): QueryResult {
  let documents = nodes.filter(n => n.type === 'document');
  
  if (entities.length > 0) {
    const entityLower = entities[0].toLowerCase();
    // Find documents that mention the entity
    documents = documents.filter(d => 
      d.name?.toLowerCase().includes(entityLower) ||
      d.displayName?.toLowerCase().includes(entityLower)
    );
  }
  
  if (documents.length === 0) {
    return {
      answer: "No documents found matching the criteria.",
      suggestions: ["List all documents", "Show deal summary"],
    };
  }
  
  let answer = `Found **${documents.length} documents**:\n\n`;
  documents.forEach(d => {
    answer += `📄 **${d.displayName || d.name}**\n`;
    if (d.confidence) {
      answer += `   Confidence: ${(d.confidence * 100).toFixed(0)}%\n`;
    }
  });
  
  return {
    answer,
    nodes: documents,
    data: { count: documents.length },
    followUpQuestions: [
      "What data was extracted?",
      "Are there any discrepancies?",
      "Show document details",
    ],
  };
}

function executeMetricQuery(
  nodes: OntologyNode[],
  edges: any[],
  filters: Record<string, any>,
  state: DealOntologyState
): QueryResult {
  let metrics = nodes.filter(n => n.type === 'metric');
  
  if (filters.metric) {
    const metricLower = filters.metric.toLowerCase();
    metrics = metrics.filter(m => 
      m.name?.toLowerCase().includes(metricLower) ||
      m.displayName?.toLowerCase().includes(metricLower)
    );
  }
  
  if (filters.type === 'pe_score') {
    const peScore = state.peScore;
    return {
      answer: `The deal has a **PE Score of ${peScore}/100**.\n\n` +
        `This score is calculated based on key metrics including EBITDA margin, revenue growth, leverage ratios, and other PE investment criteria.`,
      data: { peScore },
      followUpQuestions: [
        "What metrics affect the score?",
        "How can the score improve?",
        "Show all metrics",
      ],
    };
  }
  
  if (metrics.length === 0) {
    return {
      answer: "No metrics found matching the criteria.",
      suggestions: ["Show all metrics", "What's the PE score?"],
    };
  }
  
  let answer = `Found **${metrics.length} metrics**:\n\n`;
  metrics.forEach(m => {
    const value = m.value !== undefined ? m.value : m.displayValue;
    const rating = m.peRating ? ` (${m.peRating})` : '';
    answer += `• **${m.displayName || m.name}**: ${value}${rating}\n`;
  });
  
  return {
    answer,
    nodes: metrics,
    data: { count: metrics.length },
    followUpQuestions: [
      "What's the PE score?",
      "Are there any concerns?",
      "Compare to industry benchmarks",
    ],
  };
}

function executeRelatedQuery(
  nodes: OntologyNode[],
  edges: any[],
  entities: string[],
  filters: Record<string, any>
): QueryResult {
  if (entities.length === 0) {
    return {
      answer: "Please specify an entity to find relationships for.",
      suggestions: ["Show all parties", "Show deal structure"],
    };
  }
  
  const entityLower = entities[0].toLowerCase();
  const sourceNode = nodes.find(n => 
    n.name?.toLowerCase().includes(entityLower) ||
    n.displayName?.toLowerCase().includes(entityLower) ||
    n.recipientName?.toLowerCase().includes(entityLower)
  );
  
  if (!sourceNode) {
    return {
      answer: `Could not find entity "${entities[0]}".`,
      suggestions: ["List all parties", "Search for a different name"],
    };
  }
  
  // Find connected nodes
  const connectedEdges = edges.filter(e => e.source === sourceNode.id || e.target === sourceNode.id);
  const connectedNodeIds = new Set(connectedEdges.flatMap(e => [e.source, e.target]));
  connectedNodeIds.delete(sourceNode.id);
  
  let connectedNodes = nodes.filter(n => connectedNodeIds.has(n.id));
  
  if (filters.type) {
    connectedNodes = connectedNodes.filter(n => n.type === filters.type);
  }
  
  let answer = `**${sourceNode.displayName || sourceNode.name}** is connected to **${connectedNodes.length} entities**:\n\n`;
  connectedNodes.forEach(n => {
    answer += `• ${n.displayName || n.name || n.recipientName} (${n.type})\n`;
  });
  
  return {
    answer,
    nodes: [sourceNode, ...connectedNodes],
    edges: connectedEdges,
    followUpQuestions: [
      "Show more details",
      "What's the relationship type?",
      "Find other connections",
    ],
  };
}

function executeEntitySearch(
  nodes: OntologyNode[],
  edges: any[],
  entities: string[]
): QueryResult {
  if (entities.length === 0) {
    return {
      answer: "Please specify what you're looking for.",
      suggestions: ["Show deal summary", "List all parties", "Show metrics"],
    };
  }
  
  const searchTerm = entities[0].toLowerCase();
  const matchingNodes = nodes.filter(n => 
    n.name?.toLowerCase().includes(searchTerm) ||
    n.displayName?.toLowerCase().includes(searchTerm) ||
    n.recipientName?.toLowerCase().includes(searchTerm) ||
    n.displayField?.toLowerCase().includes(searchTerm)
  );
  
  if (matchingNodes.length === 0) {
    return {
      answer: `No results found for "${entities[0]}".`,
      suggestions: ["Try a different search", "List all entities"],
    };
  }
  
  let answer = `Found **${matchingNodes.length} results** for "${entities[0]}":\n\n`;
  matchingNodes.slice(0, 10).forEach(n => {
    answer += `• **${n.displayName || n.name || n.recipientName}** (${n.type})\n`;
  });
  
  return {
    answer,
    nodes: matchingNodes,
    followUpQuestions: [
      "Show more details",
      "Find related entities",
    ],
  };
}

function executeCalculation(
  nodes: OntologyNode[],
  filters: Record<string, any>,
  state: DealOntologyState
): QueryResult {
  if (filters.metric === 'total_consideration') {
    const dealNode = nodes.find(n => n.type === 'deal');
    const totalConsideration = dealNode?.purchasePrice || dealNode?.enterpriseValue || 0;
    
    return {
      answer: `The **total consideration** is **$${(totalConsideration / 1e6).toFixed(1)}M**.`,
      data: { totalConsideration },
      followUpQuestions: [
        "How is this distributed?",
        "Show sources and uses",
        "What's the payment schedule?",
      ],
    };
  }
  
  return {
    answer: "I can help calculate various deal metrics. What would you like to know?",
    suggestions: ["Total consideration", "Payment breakdown", "PE score"],
  };
}

function executeComparison(
  nodes: OntologyNode[],
  entities: string[]
): QueryResult {
  if (entities.length < 2) {
    return {
      answer: "Please specify two entities to compare.",
      suggestions: ["Compare buyer and seller", "Compare documents"],
    };
  }
  
  const entity1 = nodes.find(n => 
    n.name?.toLowerCase().includes(entities[0].toLowerCase()) ||
    n.displayName?.toLowerCase().includes(entities[0].toLowerCase())
  );
  
  const entity2 = nodes.find(n => 
    n.name?.toLowerCase().includes(entities[1].toLowerCase()) ||
    n.displayName?.toLowerCase().includes(entities[1].toLowerCase())
  );
  
  if (!entity1 || !entity2) {
    return {
      answer: "Could not find one or both entities for comparison.",
      suggestions: ["List all entities", "Try different names"],
    };
  }
  
  let answer = `**Comparing ${entity1.displayName || entity1.name} vs ${entity2.displayName || entity2.name}**:\n\n`;
  answer += `| Attribute | ${entity1.displayName || entity1.name} | ${entity2.displayName || entity2.name} |\n`;
  answer += `|-----------|--------|--------|\n`;
  answer += `| Type | ${entity1.type} | ${entity2.type} |\n`;
  
  return {
    answer,
    nodes: [entity1, entity2],
    followUpQuestions: [
      "Show more details",
      "Find relationships between them",
    ],
  };
}

function executeExplanation(
  nodes: OntologyNode[],
  edges: any[],
  entities: string[],
  filters: Record<string, any>,
  state: DealOntologyState
): QueryResult {
  const topic = filters.topic;
  
  switch (topic) {
    case 'waterfall':
      return {
        answer: `**Payment Waterfall Structure**\n\n` +
          `The waterfall determines how proceeds are distributed:\n\n` +
          `1. **Tier 1 - Senior Debt**: Lenders are paid first\n` +
          `2. **Tier 2 - Transaction Costs**: Legal, advisory fees\n` +
          `3. **Tier 3 - Preferred Equity**: Preferred shareholders\n` +
          `4. **Tier 4 - Common Equity**: Remaining to common shareholders\n\n` +
          `Each tier must be fully satisfied before the next receives payment.`,
        followUpQuestions: [
          "Show payment amounts by tier",
          "Who's in each tier?",
          "What's my payout?",
        ],
      };
    
    case 'deal_structure':
      const dealNode = nodes.find(n => n.type === 'deal');
      return {
        answer: `**Deal Structure**\n\n` +
          `Deal: ${dealNode?.name || state.dealName || 'Unknown'}\n` +
          `Total Value: $${((dealNode?.purchasePrice || 0) / 1e6).toFixed(1)}M\n\n` +
          `The deal involves ${nodes.filter(n => n.type === 'party').length} parties, ` +
          `${nodes.filter(n => n.type === 'document').length} documents, and ` +
          `${nodes.filter(n => n.type === 'money').length} payment recipients.`,
        followUpQuestions: [
          "Who are the parties?",
          "Show all documents",
          "What's the timeline?",
        ],
      };
    
    default:
      return {
        answer: "I can explain various aspects of the deal. What would you like to know about?",
        suggestions: ["Explain the waterfall", "Explain deal structure", "Explain metrics"],
      };
  }
}

function executeSummary(
  nodes: OntologyNode[],
  edges: any[],
  filters: Record<string, any>,
  state: DealOntologyState
): QueryResult {
  const dealNode = nodes.find(n => n.type === 'deal');
  const parties = nodes.filter(n => n.type === 'party');
  const documents = nodes.filter(n => n.type === 'document');
  const payments = nodes.filter(n => n.type === 'money');
  const discrepancies = nodes.filter(n => n.type === 'discrepancy' && !n.resolved);
  
  const totalPayments = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  
  let answer = `**Deal Summary: ${dealNode?.name || state.dealName || 'Unknown'}**\n\n`;
  answer += `💰 **Value**: $${((dealNode?.purchasePrice || totalPayments) / 1e6).toFixed(1)}M\n`;
  answer += `📊 **PE Score**: ${state.peScore}/100\n`;
  answer += `👥 **Parties**: ${parties.length}\n`;
  answer += `📄 **Documents**: ${documents.length}\n`;
  answer += `💸 **Recipients**: ${payments.length}\n`;
  
  if (discrepancies.length > 0) {
    answer += `\n⚠️ **${discrepancies.length} unresolved discrepancies** require attention.`;
  } else {
    answer += `\n✅ No data conflicts detected.`;
  }
  
  return {
    answer,
    data: {
      dealName: dealNode?.name || state.dealName,
      value: dealNode?.purchasePrice || totalPayments,
      peScore: state.peScore,
      parties: parties.length,
      documents: documents.length,
      payments: payments.length,
      discrepancies: discrepancies.length,
    },
    followUpQuestions: [
      "What's blocking the close?",
      "Show all parties",
      "List discrepancies",
    ],
  };
}

function executeFulltextSearch(
  nodes: OntologyNode[],
  edges: any[],
  query: string
): QueryResult {
  const searchLower = query.toLowerCase();
  const matchingNodes = nodes.filter(n => {
    const searchableText = [
      n.name,
      n.displayName,
      n.recipientName,
      n.displayField,
      n.label,
      n.type,
    ].filter(Boolean).join(' ').toLowerCase();
    
    return searchableText.includes(searchLower);
  });
  
  if (matchingNodes.length === 0) {
    return {
      answer: `No results found for "${query}". Try a different search term or ask a specific question.`,
      suggestions: [
        "Show deal summary",
        "List all parties",
        "What's blocking the close?",
      ],
    };
  }
  
  let answer = `Found **${matchingNodes.length} results** for "${query}":\n\n`;
  matchingNodes.slice(0, 10).forEach(n => {
    answer += `• **${n.displayName || n.name || n.recipientName || n.label}** (${n.type})\n`;
  });
  
  return {
    answer,
    nodes: matchingNodes,
  };
}

// ============================================================================
// SUGGESTED QUESTIONS
// ============================================================================

/**
 * Get context-aware suggested questions based on current state
 */
export function getSuggestedQuestions(state: DealOntologyState): string[] {
  const suggestions: string[] = [];
  const nodes = state.nodes;
  
  // Always include these
  suggestions.push("Give me a deal summary");
  
  // Check for discrepancies
  const discrepancies = nodes.filter(n => n.type === 'discrepancy' && !n.resolved);
  if (discrepancies.length > 0) {
    suggestions.push("What's blocking the close?");
    suggestions.push("Show data discrepancies");
  }
  
  // Check for blocked payments
  const blockedPayments = nodes.filter(n => n.type === 'money' && n.status === 'blocked');
  if (blockedPayments.length > 0) {
    suggestions.push("Show blocked payments");
  }
  
  // Add metric questions
  suggestions.push("What's the PE score?");
  suggestions.push("Show key metrics");
  
  // Add party questions
  suggestions.push("Who are the parties?");
  suggestions.push("Who's getting the most?");
  
  // Add explanation questions
  suggestions.push("Explain the waterfall");
  
  return suggestions.slice(0, 6);
}

export default {
  parseNaturalQuery,
  executeQuery,
  getSuggestedQuestions,
};
