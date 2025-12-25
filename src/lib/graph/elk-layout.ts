/**
 * ELK.js Layout Engine for PIVT Knowledge Graph
 * Provides hierarchical and layered layouts optimized for deal-centric ontology
 */

import ELK, { ElkNode, ElkExtendedEdge } from 'elkjs/lib/elk.bundled.js';
import { Node, Edge } from 'reactflow';
import { OntologyNode } from '@/lib/pivt-ontology/deal-ontology-store';

// ============================================================================
// TYPES
// ============================================================================

export type LayoutDirection = 'DOWN' | 'UP' | 'RIGHT' | 'LEFT';
export type LayoutAlgorithm = 'layered' | 'force' | 'stress' | 'radial' | 'mrtree';

export interface LayoutOptions {
  algorithm?: LayoutAlgorithm;
  direction?: LayoutDirection;
  nodeSpacing?: number;
  layerSpacing?: number;
  edgeSpacing?: number;
  animate?: boolean;
}

export interface NodeDimensions {
  width: number;
  height: number;
}

// Default node dimensions by type
const NODE_DIMENSIONS: Record<string, NodeDimensions> = {
  deal: { width: 220, height: 120 },
  party: { width: 160, height: 100 },
  document: { width: 150, height: 90 },
  metric: { width: 140, height: 100 },
  money: { width: 150, height: 100 },
  discrepancy: { width: 160, height: 100 },
  action: { width: 180, height: 110 },
  milestone: { width: 200, height: 80 },
  default: { width: 150, height: 80 },
};

// ============================================================================
// ELK INSTANCE
// ============================================================================

const elk = new ELK();

// ============================================================================
// LAYOUT PRESETS
// ============================================================================

/**
 * Layout presets optimized for different views
 */
export const LAYOUT_PRESETS = {
  // Deal-centric hierarchical view (default)
  dealHierarchy: {
    algorithm: 'layered' as LayoutAlgorithm,
    direction: 'DOWN' as LayoutDirection,
    nodeSpacing: 80,
    layerSpacing: 120,
    edgeSpacing: 30,
  },
  
  // Document lineage view
  documentLineage: {
    algorithm: 'layered' as LayoutAlgorithm,
    direction: 'RIGHT' as LayoutDirection,
    nodeSpacing: 60,
    layerSpacing: 150,
    edgeSpacing: 20,
  },
  
  // Party relationship view
  partyNetwork: {
    algorithm: 'force' as LayoutAlgorithm,
    direction: 'DOWN' as LayoutDirection,
    nodeSpacing: 100,
    layerSpacing: 100,
    edgeSpacing: 40,
  },
  
  // Waterfall payment view
  waterfallFlow: {
    algorithm: 'layered' as LayoutAlgorithm,
    direction: 'DOWN' as LayoutDirection,
    nodeSpacing: 40,
    layerSpacing: 100,
    edgeSpacing: 20,
  },
  
  // Closing workflow view
  closingWorkflow: {
    algorithm: 'layered' as LayoutAlgorithm,
    direction: 'RIGHT' as LayoutDirection,
    nodeSpacing: 60,
    layerSpacing: 180,
    edgeSpacing: 25,
  },
  
  // Radial overview
  radialOverview: {
    algorithm: 'radial' as LayoutAlgorithm,
    direction: 'DOWN' as LayoutDirection,
    nodeSpacing: 80,
    layerSpacing: 150,
    edgeSpacing: 30,
  },
  
  // Tree structure
  treeView: {
    algorithm: 'mrtree' as LayoutAlgorithm,
    direction: 'DOWN' as LayoutDirection,
    nodeSpacing: 60,
    layerSpacing: 100,
    edgeSpacing: 20,
  },
};

// ============================================================================
// LAYOUT FUNCTIONS
// ============================================================================

/**
 * Get node dimensions based on type
 */
function getNodeDimensions(nodeType: string): NodeDimensions {
  return NODE_DIMENSIONS[nodeType] || NODE_DIMENSIONS.default;
}

/**
 * Convert React Flow nodes to ELK format
 */
function toElkNodes(nodes: Node[]): ElkNode[] {
  return nodes.map(node => {
    const dimensions = getNodeDimensions(node.type || 'default');
    return {
      id: node.id,
      width: node.data?.width || dimensions.width,
      height: node.data?.height || dimensions.height,
      // Preserve node type for later reference
      labels: [{ text: node.type || 'default' }],
    };
  });
}

/**
 * Convert React Flow edges to ELK format
 */
function toElkEdges(edges: Edge[]): ElkExtendedEdge[] {
  return edges.map(edge => ({
    id: edge.id,
    sources: [edge.source],
    targets: [edge.target],
  }));
}

/**
 * Build ELK layout options from our options
 */
function buildElkOptions(options: LayoutOptions): Record<string, string> {
  const elkOptions: Record<string, string> = {};
  
  // Algorithm selection
  switch (options.algorithm) {
    case 'layered':
      elkOptions['elk.algorithm'] = 'layered';
      elkOptions['elk.layered.spacing.nodeNodeBetweenLayers'] = String(options.layerSpacing || 100);
      elkOptions['elk.layered.spacing.edgeNodeBetweenLayers'] = String(options.edgeSpacing || 30);
      elkOptions['elk.layered.nodePlacement.strategy'] = 'NETWORK_SIMPLEX';
      elkOptions['elk.layered.crossingMinimization.strategy'] = 'LAYER_SWEEP';
      break;
    case 'force':
      elkOptions['elk.algorithm'] = 'force';
      elkOptions['elk.force.iterations'] = '300';
      elkOptions['elk.force.repulsion'] = '5.0';
      break;
    case 'stress':
      elkOptions['elk.algorithm'] = 'stress';
      elkOptions['elk.stress.desiredEdgeLength'] = String(options.layerSpacing || 150);
      break;
    case 'radial':
      elkOptions['elk.algorithm'] = 'radial';
      elkOptions['elk.radial.radius'] = String(options.layerSpacing || 150);
      break;
    case 'mrtree':
      elkOptions['elk.algorithm'] = 'mrtree';
      elkOptions['elk.mrtree.weighting'] = 'CONSTRAINT';
      break;
    default:
      elkOptions['elk.algorithm'] = 'layered';
  }
  
  // Direction
  elkOptions['elk.direction'] = options.direction || 'DOWN';
  
  // Spacing
  elkOptions['elk.spacing.nodeNode'] = String(options.nodeSpacing || 80);
  elkOptions['elk.spacing.edgeEdge'] = String(options.edgeSpacing || 30);
  elkOptions['elk.spacing.edgeNode'] = String(options.edgeSpacing || 30);
  
  // Additional optimizations
  elkOptions['elk.edgeRouting'] = 'ORTHOGONAL';
  elkOptions['elk.separateConnectedComponents'] = 'true';
  elkOptions['elk.spacing.componentComponent'] = '100';
  
  return elkOptions;
}

/**
 * Apply ELK layout to React Flow nodes and edges
 */
export async function applyElkLayout(
  nodes: Node[],
  edges: Edge[],
  options: LayoutOptions = LAYOUT_PRESETS.dealHierarchy
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  if (nodes.length === 0) {
    return { nodes, edges };
  }
  
  const elkGraph: ElkNode = {
    id: 'root',
    layoutOptions: buildElkOptions(options),
    children: toElkNodes(nodes),
    edges: toElkEdges(edges),
  };
  
  try {
    const layoutedGraph = await elk.layout(elkGraph);
    
    // Map positions back to React Flow nodes
    const layoutedNodes = nodes.map(node => {
      const elkNode = layoutedGraph.children?.find(n => n.id === node.id);
      if (elkNode) {
        return {
          ...node,
          position: {
            x: elkNode.x || 0,
            y: elkNode.y || 0,
          },
        };
      }
      return node;
    });
    
    return { nodes: layoutedNodes, edges };
  } catch (error) {
    console.error('ELK layout error:', error);
    // Return original nodes with fallback positions
    return { nodes, edges };
  }
}

/**
 * Apply layout with deal node centered at top
 */
export async function applyDealCentricLayout(
  nodes: Node[],
  edges: Edge[],
  options: Partial<LayoutOptions> = {}
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  // Find deal node
  const dealNode = nodes.find(n => n.type === 'deal');
  
  if (!dealNode) {
    return applyElkLayout(nodes, edges, { ...LAYOUT_PRESETS.dealHierarchy, ...options });
  }
  
  // Create hierarchical groups based on edge connections
  const result = await applyElkLayout(nodes, edges, {
    ...LAYOUT_PRESETS.dealHierarchy,
    ...options,
  });
  
  // Center the layout horizontally
  if (result.nodes.length > 0) {
    const minX = Math.min(...result.nodes.map(n => n.position.x));
    const maxX = Math.max(...result.nodes.map(n => n.position.x + (getNodeDimensions(n.type || 'default').width)));
    const centerOffset = (maxX - minX) / 2;
    
    result.nodes = result.nodes.map(n => ({
      ...n,
      position: {
        x: n.position.x - minX + 50, // Add padding
        y: n.position.y + 50,
      },
    }));
  }
  
  return result;
}

/**
 * Apply layout optimized for document lineage view
 */
export async function applyDocumentLineageLayout(
  nodes: Node[],
  edges: Edge[]
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  return applyElkLayout(nodes, edges, LAYOUT_PRESETS.documentLineage);
}

/**
 * Apply layout optimized for waterfall payment view
 */
export async function applyWaterfallLayout(
  nodes: Node[],
  edges: Edge[]
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  // Sort money nodes by tier
  const sortedNodes = [...nodes].sort((a, b) => {
    if (a.type === 'deal') return -1;
    if (b.type === 'deal') return 1;
    if (a.type === 'money' && b.type === 'money') {
      return (a.data?.tier || 0) - (b.data?.tier || 0);
    }
    return 0;
  });
  
  return applyElkLayout(sortedNodes, edges, LAYOUT_PRESETS.waterfallFlow);
}

/**
 * Apply layout optimized for closing workflow view
 */
export async function applyClosingWorkflowLayout(
  nodes: Node[],
  edges: Edge[]
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  return applyElkLayout(nodes, edges, LAYOUT_PRESETS.closingWorkflow);
}

// ============================================================================
// INCREMENTAL LAYOUT
// ============================================================================

/**
 * Apply incremental layout when adding new nodes
 * Preserves existing node positions where possible
 */
export async function applyIncrementalLayout(
  existingNodes: Node[],
  newNodes: Node[],
  edges: Edge[],
  options: LayoutOptions = LAYOUT_PRESETS.dealHierarchy
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  // Layout only new nodes
  const newNodeIds = new Set(newNodes.map(n => n.id));
  const relevantEdges = edges.filter(
    e => newNodeIds.has(e.source) || newNodeIds.has(e.target)
  );
  
  // Get layout for new nodes
  const { nodes: layoutedNewNodes } = await applyElkLayout(newNodes, relevantEdges, options);
  
  // Find bounds of existing nodes
  const existingBounds = {
    maxY: Math.max(...existingNodes.map(n => n.position.y + getNodeDimensions(n.type || 'default').height), 0),
  };
  
  // Offset new nodes below existing ones
  const offsetNewNodes = layoutedNewNodes.map(n => ({
    ...n,
    position: {
      x: n.position.x,
      y: n.position.y + existingBounds.maxY + 100,
    },
  }));
  
  return {
    nodes: [...existingNodes, ...offsetNewNodes],
    edges,
  };
}

// ============================================================================
// LAYOUT ANIMATION
// ============================================================================

/**
 * Animate nodes from current positions to new positions
 */
export function animateLayout(
  currentNodes: Node[],
  targetNodes: Node[],
  duration: number = 500,
  onUpdate: (nodes: Node[]) => void,
  onComplete?: () => void
): void {
  const startTime = Date.now();
  const nodePositions = new Map(currentNodes.map(n => [n.id, { ...n.position }]));
  const targetPositions = new Map(targetNodes.map(n => [n.id, { ...n.position }]));
  
  const animate = () => {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Easing function (ease-out cubic)
    const eased = 1 - Math.pow(1 - progress, 3);
    
    const interpolatedNodes = currentNodes.map(node => {
      const start = nodePositions.get(node.id);
      const target = targetPositions.get(node.id);
      
      if (!start || !target) return node;
      
      return {
        ...node,
        position: {
          x: start.x + (target.x - start.x) * eased,
          y: start.y + (target.y - start.y) * eased,
        },
      };
    });
    
    onUpdate(interpolatedNodes);
    
    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      onComplete?.();
    }
  };
  
  requestAnimationFrame(animate);
}

// ============================================================================
// LAYOUT UTILITIES
// ============================================================================

/**
 * Calculate graph bounds
 */
export function calculateGraphBounds(nodes: Node[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  center: { x: number; y: number };
} {
  if (nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0, center: { x: 0, y: 0 } };
  }
  
  const positions = nodes.map(n => ({
    x: n.position.x,
    y: n.position.y,
    width: getNodeDimensions(n.type || 'default').width,
    height: getNodeDimensions(n.type || 'default').height,
  }));
  
  const minX = Math.min(...positions.map(p => p.x));
  const minY = Math.min(...positions.map(p => p.y));
  const maxX = Math.max(...positions.map(p => p.x + p.width));
  const maxY = Math.max(...positions.map(p => p.y + p.height));
  
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    center: {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
    },
  };
}

/**
 * Fit graph to viewport
 */
export function calculateFitView(
  nodes: Node[],
  viewportWidth: number,
  viewportHeight: number,
  padding: number = 50
): { x: number; y: number; zoom: number } {
  const bounds = calculateGraphBounds(nodes);
  
  if (bounds.width === 0 || bounds.height === 0) {
    return { x: 0, y: 0, zoom: 1 };
  }
  
  const availableWidth = viewportWidth - padding * 2;
  const availableHeight = viewportHeight - padding * 2;
  
  const zoomX = availableWidth / bounds.width;
  const zoomY = availableHeight / bounds.height;
  const zoom = Math.min(zoomX, zoomY, 1.5); // Cap at 1.5x zoom
  
  const x = (viewportWidth - bounds.width * zoom) / 2 - bounds.minX * zoom;
  const y = (viewportHeight - bounds.height * zoom) / 2 - bounds.minY * zoom;
  
  return { x, y, zoom };
}

export default {
  applyElkLayout,
  applyDealCentricLayout,
  applyDocumentLineageLayout,
  applyWaterfallLayout,
  applyClosingWorkflowLayout,
  applyIncrementalLayout,
  animateLayout,
  calculateGraphBounds,
  calculateFitView,
  LAYOUT_PRESETS,
};
