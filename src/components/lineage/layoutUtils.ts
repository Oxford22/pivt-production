import dagre from '@dagrejs/dagre';
import { Node, Edge } from '@xyflow/react';

interface LayoutOptions {
  direction?: 'LR' | 'TB' | 'RL' | 'BT';
  nodeWidth?: number;
  nodeHeight?: number;
  nodeSeparation?: number;
  rankSeparation?: number;
}

export const getLayoutedElements = (
  nodes: Node[],
  edges: Edge[],
  options: LayoutOptions = {}
) => {
  const {
    direction = 'LR',
    nodeWidth = 250,
    nodeHeight = 120,
    nodeSeparation = 80,
    rankSeparation = 150
  } = options;

  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({ 
    rankdir: direction,
    nodesep: nodeSeparation,
    ranksep: rankSeparation,
    marginx: 50,
    marginy: 50
  });

  nodes.forEach((node) => {
    // Adjust size based on node type
    const width = node.type === 'tier' ? 280 : node.type === 'recipient' ? 260 : nodeWidth;
    const height = node.type === 'tier' ? 140 : node.type === 'recipient' ? 180 : nodeHeight;
    dagreGraph.setNode(node.id, { width, height });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    const width = node.type === 'tier' ? 280 : node.type === 'recipient' ? 260 : nodeWidth;
    const height = node.type === 'tier' ? 140 : node.type === 'recipient' ? 180 : nodeHeight;
    
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - width / 2,
        y: nodeWithPosition.y - height / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
};

// Impact analysis: find all nodes affected by a change
export const findAffectedNodes = (
  nodeId: string,
  edges: Edge[],
  direction: 'upstream' | 'downstream' | 'both' = 'downstream'
): Set<string> => {
  const affected = new Set<string>([nodeId]);
  const queue = [nodeId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    
    edges.forEach(edge => {
      if (direction === 'downstream' || direction === 'both') {
        if (edge.source === current && !affected.has(edge.target)) {
          affected.add(edge.target);
          queue.push(edge.target);
        }
      }
      if (direction === 'upstream' || direction === 'both') {
        if (edge.target === current && !affected.has(edge.source)) {
          affected.add(edge.source);
          queue.push(edge.source);
        }
      }
    });
  }

  return affected;
};

// Find the path between two nodes
export const findPath = (
  sourceId: string,
  targetId: string,
  edges: Edge[]
): string[] | null => {
  const visited = new Set<string>();
  const queue: { node: string; path: string[] }[] = [{ node: sourceId, path: [sourceId] }];

  while (queue.length > 0) {
    const { node, path } = queue.shift()!;
    
    if (node === targetId) {
      return path;
    }

    if (visited.has(node)) continue;
    visited.add(node);

    edges.forEach(edge => {
      if (edge.source === node && !visited.has(edge.target)) {
        queue.push({ node: edge.target, path: [...path, edge.target] });
      }
    });
  }

  return null;
};

// Calculate depth/level of each node from sources
export const calculateNodeDepths = (
  nodes: Node[],
  edges: Edge[]
): Map<string, number> => {
  const depths = new Map<string, number>();
  const sourceNodes = nodes.filter(n => !edges.some(e => e.target === n.id));
  
  // Initialize source nodes at depth 0
  sourceNodes.forEach(n => depths.set(n.id, 0));
  
  // BFS to calculate depths
  const queue = [...sourceNodes.map(n => n.id)];
  
  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentDepth = depths.get(current) || 0;
    
    edges.forEach(edge => {
      if (edge.source === current) {
        const existingDepth = depths.get(edge.target);
        if (existingDepth === undefined || existingDepth < currentDepth + 1) {
          depths.set(edge.target, currentDepth + 1);
          queue.push(edge.target);
        }
      }
    });
  }
  
  return depths;
};
