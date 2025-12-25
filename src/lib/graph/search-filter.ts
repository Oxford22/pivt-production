/**
 * Search-to-Highlight Filtering for PIVT Knowledge Graph
 * Implements the fade-to-30% pattern for non-matching nodes
 */

import { Node, Edge } from 'reactflow';
import { OntologyNode } from '@/lib/pivt-ontology/deal-ontology-store';

// ============================================================================
// TYPES
// ============================================================================

export interface SearchOptions {
  /** Fields to search within node data */
  searchFields?: string[];
  /** Whether to search case-sensitively */
  caseSensitive?: boolean;
  /** Opacity for non-matching nodes (0-1) */
  fadeOpacity?: number;
  /** Whether to highlight matching edges */
  highlightEdges?: boolean;
  /** Border style for matching nodes */
  highlightBorder?: string;
  /** Whether to use fuzzy matching */
  fuzzyMatch?: boolean;
  /** Minimum score for fuzzy matching (0-1) */
  fuzzyThreshold?: number;
}

export interface FilterCriteria {
  /** Node types to include */
  nodeTypes?: string[];
  /** Status values to include */
  statuses?: string[];
  /** Minimum confidence score */
  minConfidence?: number;
  /** PE ratings to include */
  peRatings?: string[];
  /** Severity levels for discrepancies */
  severities?: string[];
  /** Date range filter */
  dateRange?: { start: Date; end: Date };
  /** Custom filter function */
  customFilter?: (node: Node) => boolean;
}

export interface SearchResult {
  nodes: Node[];
  edges: Edge[];
  matchCount: number;
  matchingNodeIds: Set<string>;
}

// ============================================================================
// DEFAULT OPTIONS
// ============================================================================

const DEFAULT_SEARCH_OPTIONS: SearchOptions = {
  searchFields: ['name', 'displayName', 'recipientName', 'displayField', 'label'],
  caseSensitive: false,
  fadeOpacity: 0.3,
  highlightEdges: true,
  highlightBorder: '3px solid #3b82f6',
  fuzzyMatch: false,
  fuzzyThreshold: 0.6,
};

// ============================================================================
// SEARCH FUNCTIONS
// ============================================================================

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
}

/**
 * Calculate fuzzy match score (0-1)
 */
function fuzzyMatchScore(query: string, text: string): number {
  const distance = levenshteinDistance(query.toLowerCase(), text.toLowerCase());
  const maxLength = Math.max(query.length, text.length);
  return maxLength > 0 ? 1 - distance / maxLength : 1;
}

/**
 * Check if a node matches the search query
 */
function nodeMatchesQuery(
  node: Node,
  query: string,
  options: SearchOptions
): boolean {
  if (!query || query.trim() === '') return true;
  
  const searchQuery = options.caseSensitive ? query : query.toLowerCase();
  const fields = options.searchFields || DEFAULT_SEARCH_OPTIONS.searchFields!;
  
  for (const field of fields) {
    const value = node.data?.[field];
    if (value === undefined || value === null) continue;
    
    const textValue = String(value);
    const searchText = options.caseSensitive ? textValue : textValue.toLowerCase();
    
    // Exact/substring match
    if (searchText.includes(searchQuery)) {
      return true;
    }
    
    // Fuzzy match
    if (options.fuzzyMatch) {
      const score = fuzzyMatchScore(searchQuery, textValue);
      if (score >= (options.fuzzyThreshold || DEFAULT_SEARCH_OPTIONS.fuzzyThreshold!)) {
        return true;
      }
    }
  }
  
  // Also check node type
  if (node.type) {
    const typeText = options.caseSensitive ? node.type : node.type.toLowerCase();
    if (typeText.includes(searchQuery)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Check if a node matches filter criteria
 */
function nodeMatchesFilter(node: Node, criteria: FilterCriteria): boolean {
  // Node type filter
  if (criteria.nodeTypes && criteria.nodeTypes.length > 0) {
    if (!node.type || !criteria.nodeTypes.includes(node.type)) {
      return false;
    }
  }
  
  // Status filter
  if (criteria.statuses && criteria.statuses.length > 0) {
    const status = node.data?.status;
    if (!status || !criteria.statuses.includes(status)) {
      return false;
    }
  }
  
  // Confidence filter
  if (criteria.minConfidence !== undefined) {
    const confidence = node.data?.confidence;
    if (confidence !== undefined && confidence < criteria.minConfidence) {
      return false;
    }
  }
  
  // PE rating filter
  if (criteria.peRatings && criteria.peRatings.length > 0) {
    const peRating = node.data?.peRating;
    if (!peRating || !criteria.peRatings.includes(peRating)) {
      return false;
    }
  }
  
  // Severity filter (for discrepancies)
  if (criteria.severities && criteria.severities.length > 0) {
    const severity = node.data?.severity;
    if (!severity || !criteria.severities.includes(severity)) {
      return false;
    }
  }
  
  // Date range filter
  if (criteria.dateRange) {
    const createdAt = node.data?.createdAt;
    if (createdAt) {
      const date = new Date(createdAt);
      if (date < criteria.dateRange.start || date > criteria.dateRange.end) {
        return false;
      }
    }
  }
  
  // Custom filter
  if (criteria.customFilter && !criteria.customFilter(node)) {
    return false;
  }
  
  return true;
}

/**
 * Apply search-to-highlight filtering to nodes
 * Non-matching nodes fade to 30% opacity
 */
export function applySearchHighlight(
  nodes: Node[],
  edges: Edge[],
  query: string,
  options: SearchOptions = {}
): SearchResult {
  const mergedOptions = { ...DEFAULT_SEARCH_OPTIONS, ...options };
  const matchingNodeIds = new Set<string>();
  
  // Find matching nodes
  const processedNodes = nodes.map(node => {
    const matches = nodeMatchesQuery(node, query, mergedOptions);
    
    if (matches) {
      matchingNodeIds.add(node.id);
    }
    
    // Apply styles based on match
    const isHighlighted = matches || !query || query.trim() === '';
    
    return {
      ...node,
      style: {
        ...node.style,
        opacity: isHighlighted ? 1 : mergedOptions.fadeOpacity,
        border: isHighlighted && query && query.trim() !== '' 
          ? mergedOptions.highlightBorder 
          : undefined,
        transition: 'opacity 0.3s ease, border 0.3s ease',
      },
      data: {
        ...node.data,
        _isHighlighted: isHighlighted,
        _matchesSearch: matches,
      },
    };
  });
  
  // Process edges
  const processedEdges = edges.map(edge => {
    const sourceMatches = matchingNodeIds.has(edge.source);
    const targetMatches = matchingNodeIds.has(edge.target);
    const edgeMatches = sourceMatches || targetMatches;
    
    return {
      ...edge,
      style: {
        ...edge.style,
        opacity: edgeMatches || !query || query.trim() === '' 
          ? 1 
          : mergedOptions.fadeOpacity,
        stroke: edgeMatches && mergedOptions.highlightEdges && query && query.trim() !== ''
          ? '#3b82f6'
          : edge.style?.stroke,
        strokeWidth: edgeMatches && mergedOptions.highlightEdges && query && query.trim() !== ''
          ? 2
          : edge.style?.strokeWidth || 1,
        transition: 'opacity 0.3s ease, stroke 0.3s ease',
      },
      animated: edgeMatches && query && query.trim() !== '',
    };
  });
  
  return {
    nodes: processedNodes,
    edges: processedEdges,
    matchCount: matchingNodeIds.size,
    matchingNodeIds,
  };
}

/**
 * Apply filter criteria to nodes
 */
export function applyFilter(
  nodes: Node[],
  edges: Edge[],
  criteria: FilterCriteria,
  options: SearchOptions = {}
): SearchResult {
  const mergedOptions = { ...DEFAULT_SEARCH_OPTIONS, ...options };
  const matchingNodeIds = new Set<string>();
  
  // Find matching nodes
  const processedNodes = nodes.map(node => {
    const matches = nodeMatchesFilter(node, criteria);
    
    if (matches) {
      matchingNodeIds.add(node.id);
    }
    
    return {
      ...node,
      style: {
        ...node.style,
        opacity: matches ? 1 : mergedOptions.fadeOpacity,
        transition: 'opacity 0.3s ease',
      },
      data: {
        ...node.data,
        _isFiltered: !matches,
      },
    };
  });
  
  // Process edges
  const processedEdges = edges.map(edge => {
    const sourceMatches = matchingNodeIds.has(edge.source);
    const targetMatches = matchingNodeIds.has(edge.target);
    const edgeMatches = sourceMatches && targetMatches;
    
    return {
      ...edge,
      style: {
        ...edge.style,
        opacity: edgeMatches ? 1 : mergedOptions.fadeOpacity,
        transition: 'opacity 0.3s ease',
      },
    };
  });
  
  return {
    nodes: processedNodes,
    edges: processedEdges,
    matchCount: matchingNodeIds.size,
    matchingNodeIds,
  };
}

/**
 * Combine search and filter
 */
export function applySearchAndFilter(
  nodes: Node[],
  edges: Edge[],
  query: string,
  criteria: FilterCriteria,
  options: SearchOptions = {}
): SearchResult {
  const mergedOptions = { ...DEFAULT_SEARCH_OPTIONS, ...options };
  const matchingNodeIds = new Set<string>();
  
  // Find matching nodes (must match both search and filter)
  const processedNodes = nodes.map(node => {
    const matchesSearch = nodeMatchesQuery(node, query, mergedOptions);
    const matchesFilter = nodeMatchesFilter(node, criteria);
    const matches = matchesSearch && matchesFilter;
    
    if (matches) {
      matchingNodeIds.add(node.id);
    }
    
    const hasQuery = query && query.trim() !== '';
    const hasFilter = Object.keys(criteria).length > 0;
    const isHighlighted = matches || (!hasQuery && !hasFilter);
    
    return {
      ...node,
      style: {
        ...node.style,
        opacity: isHighlighted ? 1 : mergedOptions.fadeOpacity,
        border: matches && hasQuery ? mergedOptions.highlightBorder : undefined,
        transition: 'opacity 0.3s ease, border 0.3s ease',
      },
      data: {
        ...node.data,
        _isHighlighted: isHighlighted,
        _matchesSearch: matchesSearch,
        _matchesFilter: matchesFilter,
      },
    };
  });
  
  // Process edges
  const processedEdges = edges.map(edge => {
    const sourceMatches = matchingNodeIds.has(edge.source);
    const targetMatches = matchingNodeIds.has(edge.target);
    const edgeMatches = sourceMatches || targetMatches;
    
    const hasQuery = query && query.trim() !== '';
    const hasFilter = Object.keys(criteria).length > 0;
    
    return {
      ...edge,
      style: {
        ...edge.style,
        opacity: edgeMatches || (!hasQuery && !hasFilter) ? 1 : mergedOptions.fadeOpacity,
        stroke: edgeMatches && mergedOptions.highlightEdges && hasQuery
          ? '#3b82f6'
          : edge.style?.stroke,
        transition: 'opacity 0.3s ease, stroke 0.3s ease',
      },
      animated: edgeMatches && hasQuery,
    };
  });
  
  return {
    nodes: processedNodes,
    edges: processedEdges,
    matchCount: matchingNodeIds.size,
    matchingNodeIds,
  };
}

/**
 * Clear all search/filter highlighting
 */
export function clearHighlighting(nodes: Node[], edges: Edge[]): { nodes: Node[]; edges: Edge[] } {
  const clearedNodes = nodes.map(node => ({
    ...node,
    style: {
      ...node.style,
      opacity: 1,
      border: undefined,
    },
    data: {
      ...node.data,
      _isHighlighted: undefined,
      _matchesSearch: undefined,
      _matchesFilter: undefined,
      _isFiltered: undefined,
    },
  }));
  
  const clearedEdges = edges.map(edge => ({
    ...edge,
    style: {
      ...edge.style,
      opacity: 1,
      stroke: undefined,
      strokeWidth: undefined,
    },
    animated: false,
  }));
  
  return { nodes: clearedNodes, edges: clearedEdges };
}

// ============================================================================
// HIGHLIGHT UTILITIES
// ============================================================================

/**
 * Highlight specific nodes by ID
 */
export function highlightNodes(
  nodes: Node[],
  edges: Edge[],
  nodeIds: string[],
  options: SearchOptions = {}
): SearchResult {
  const mergedOptions = { ...DEFAULT_SEARCH_OPTIONS, ...options };
  const nodeIdSet = new Set(nodeIds);
  
  const processedNodes = nodes.map(node => ({
    ...node,
    style: {
      ...node.style,
      opacity: nodeIdSet.has(node.id) ? 1 : mergedOptions.fadeOpacity,
      border: nodeIdSet.has(node.id) ? mergedOptions.highlightBorder : undefined,
      transition: 'opacity 0.3s ease, border 0.3s ease',
    },
  }));
  
  const processedEdges = edges.map(edge => {
    const connected = nodeIdSet.has(edge.source) || nodeIdSet.has(edge.target);
    return {
      ...edge,
      style: {
        ...edge.style,
        opacity: connected ? 1 : mergedOptions.fadeOpacity,
        transition: 'opacity 0.3s ease',
      },
    };
  });
  
  return {
    nodes: processedNodes,
    edges: processedEdges,
    matchCount: nodeIds.length,
    matchingNodeIds: nodeIdSet,
  };
}

/**
 * Highlight a node and its connected neighbors
 */
export function highlightNodeWithNeighbors(
  nodes: Node[],
  edges: Edge[],
  nodeId: string,
  depth: number = 1,
  options: SearchOptions = {}
): SearchResult {
  const mergedOptions = { ...DEFAULT_SEARCH_OPTIONS, ...options };
  const connectedIds = new Set<string>([nodeId]);
  
  // Find connected nodes up to specified depth
  for (let d = 0; d < depth; d++) {
    const currentIds = new Set(connectedIds);
    edges.forEach(edge => {
      if (currentIds.has(edge.source)) {
        connectedIds.add(edge.target);
      }
      if (currentIds.has(edge.target)) {
        connectedIds.add(edge.source);
      }
    });
  }
  
  return highlightNodes(nodes, edges, Array.from(connectedIds), options);
}

/**
 * Get search suggestions based on node data
 */
export function getSearchSuggestions(
  nodes: Node[],
  query: string,
  maxSuggestions: number = 10
): string[] {
  if (!query || query.trim() === '') return [];
  
  const searchQuery = query.toLowerCase();
  const suggestions = new Set<string>();
  
  const searchFields = ['name', 'displayName', 'recipientName', 'displayField', 'label'];
  
  nodes.forEach(node => {
    searchFields.forEach(field => {
      const value = node.data?.[field];
      if (value && typeof value === 'string') {
        if (value.toLowerCase().includes(searchQuery)) {
          suggestions.add(value);
        }
      }
    });
    
    // Also suggest node types
    if (node.type && node.type.toLowerCase().includes(searchQuery)) {
      suggestions.add(node.type);
    }
  });
  
  return Array.from(suggestions).slice(0, maxSuggestions);
}

export default {
  applySearchHighlight,
  applyFilter,
  applySearchAndFilter,
  clearHighlighting,
  highlightNodes,
  highlightNodeWithNeighbors,
  getSearchSuggestions,
};
