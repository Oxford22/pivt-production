import { useState, useCallback, useRef } from 'react';
import type { Edge, Node } from '@xyflow/react';
import type { OntologyRelationship } from '@/lib/ontology/types';

interface PathTracingState {
  isTracing: boolean;
  tracedPath: string[];
  tracedEdges: string[];
  currentStep: number;
  animationProgress: number;
}

interface UsePathTracingOptions {
  onNodesChange: (updater: (nodes: Node[]) => Node[]) => void;
  onEdgesChange: (updater: (edges: Edge[]) => Edge[]) => void;
  relationships: OntologyRelationship[];
}

export function usePathTracing({ onNodesChange, onEdgesChange, relationships }: UsePathTracingOptions) {
  const [state, setState] = useState<PathTracingState>({
    isTracing: false,
    tracedPath: [],
    tracedEdges: [],
    currentStep: 0,
    animationProgress: 0,
  });

  const animationRef = useRef<number | null>(null);
  const timeoutRefs = useRef<NodeJS.Timeout[]>([]);

  const clearAnimation = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    timeoutRefs.current.forEach(clearTimeout);
    timeoutRefs.current = [];
  }, []);

  const resetTracing = useCallback(() => {
    clearAnimation();
    setState({
      isTracing: false,
      tracedPath: [],
      tracedEdges: [],
      currentStep: 0,
      animationProgress: 0,
    });

    // Reset all node and edge styles
    onNodesChange((nodes) =>
      nodes.map((node) => ({
        ...node,
        data: { ...node.data, isTraced: false, traceOrder: undefined },
        className: node.className?.replace(/trace-node-\d+/g, '').trim(),
      }))
    );

    onEdgesChange((edges) =>
      edges.map((edge) => ({
        ...edge,
        animated: false,
        className: edge.className?.replace(/trace-edge|trace-active/g, '').trim(),
        style: {
          ...edge.style,
          stroke: undefined,
          strokeWidth: undefined,
          filter: undefined,
        },
      }))
    );
  }, [clearAnimation, onNodesChange, onEdgesChange]);

  const findPath = useCallback((startId: string, direction: 'upstream' | 'downstream' | 'both'): { nodes: string[], edges: string[] } => {
    const visitedNodes = new Set<string>();
    const visitedEdges = new Set<string>();
    const path: string[] = [];

    const traverse = (nodeId: string, dir: 'upstream' | 'downstream') => {
      if (visitedNodes.has(nodeId)) return;
      visitedNodes.add(nodeId);
      path.push(nodeId);

      const relevantRels = relationships.filter((rel) => {
        if (dir === 'upstream') {
          return rel.toId === nodeId;
        } else {
          return rel.fromId === nodeId;
        }
      });

      relevantRels.forEach((rel) => {
        visitedEdges.add(rel.id);
        const nextNodeId = dir === 'upstream' ? rel.fromId : rel.toId;
        traverse(nextNodeId, dir);
      });
    };

    if (direction === 'upstream' || direction === 'both') {
      traverse(startId, 'upstream');
    }
    
    if (direction === 'downstream' || direction === 'both') {
      // Reset visited for downstream if doing both
      if (direction === 'both') {
        visitedNodes.clear();
        visitedNodes.add(startId);
      }
      traverse(startId, 'downstream');
    }

    return { nodes: path, edges: Array.from(visitedEdges) };
  }, [relationships]);

  const traceFullPath = useCallback((objectId: string, direction: 'upstream' | 'downstream' | 'both' = 'both') => {
    resetTracing();

    const { nodes: pathNodes, edges: pathEdges } = findPath(objectId, direction);

    if (pathNodes.length === 0) return;

    setState({
      isTracing: true,
      tracedPath: pathNodes,
      tracedEdges: pathEdges,
      currentStep: 0,
      animationProgress: 0,
    });

    // Dim all non-path nodes
    onNodesChange((nodes) =>
      nodes.map((node) => ({
        ...node,
        style: {
          ...node.style,
          opacity: pathNodes.includes(node.id) ? 1 : 0.2,
          transition: 'opacity 0.3s ease-out',
        },
      }))
    );

    // Animate nodes sequentially
    pathNodes.forEach((nodeId, index) => {
      const timeout = setTimeout(() => {
        onNodesChange((nodes) =>
          nodes.map((node) => {
            if (node.id === nodeId) {
              return {
                ...node,
                data: { ...node.data, isTraced: true, traceOrder: index + 1 },
                className: `${node.className || ''} trace-node-${index}`.trim(),
              };
            }
            return node;
          })
        );

        setState((prev) => ({
          ...prev,
          currentStep: index + 1,
          animationProgress: ((index + 1) / pathNodes.length) * 100,
        }));
      }, index * 400);

      timeoutRefs.current.push(timeout);
    });

    // Animate edges with flowing effect
    pathEdges.forEach((edgeId, index) => {
      const timeout = setTimeout(() => {
        onEdgesChange((edges) =>
          edges.map((edge) => {
            if (edge.id === edgeId) {
              return {
                ...edge,
                animated: true,
                className: `${edge.className || ''} trace-edge trace-active`.trim(),
                style: {
                  ...edge.style,
                  stroke: '#3b82f6',
                  strokeWidth: 3,
                  filter: 'drop-shadow(0 0 6px rgba(59, 130, 246, 0.5))',
                },
              };
            }
            // Dim non-path edges
            if (!pathEdges.includes(edge.id)) {
              return {
                ...edge,
                style: {
                  ...edge.style,
                  opacity: 0.15,
                },
              };
            }
            return edge;
          })
        );
      }, index * 300 + 200);

      timeoutRefs.current.push(timeout);
    });

    // Mark animation complete
    const completeTimeout = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        isTracing: false,
      }));
    }, Math.max(pathNodes.length * 400, pathEdges.length * 300) + 500);

    timeoutRefs.current.push(completeTimeout);
  }, [findPath, resetTracing, onNodesChange, onEdgesChange]);

  return {
    ...state,
    traceFullPath,
    resetTracing,
    isPathTraced: state.tracedPath.length > 0,
  };
}
