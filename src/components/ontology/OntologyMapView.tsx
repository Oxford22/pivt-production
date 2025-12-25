import React, { useState, useCallback } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  BackgroundVariant,
  NodeMouseHandler,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { LayoutGrid, List, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { palantirNodeTypes } from './nodes/PalantirNodes';
import { palantirEdgeTypes } from './edges/LabeledEdge';
import { ObjectDetailPanel } from './ObjectDetailPanel';
import { OntologyContextMenu } from './OntologyContextMenu';
import { NewtonCommandBar } from '@/components/shell/NewtonCommandBar';

interface OntologyMapViewProps {
  initialNodes: Node[];
  initialEdges: Edge[];
  mode: 'ma' | 'credit' | 'treasury';
  onViewChange?: (view: 'graph' | 'list') => void;
  currentView?: 'graph' | 'list';
}

export const OntologyMapView: React.FC<OntologyMapViewProps> = ({
  initialNodes,
  initialEdges,
  mode,
  onViewChange,
  currentView = 'graph',
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; node: Node } | null>(null);
  const [newtonOpen, setNewtonOpen] = useState(false);

  // Handle node click
  const onNodeClick: NodeMouseHandler = useCallback((event, node) => {
    setSelectedNode(node);
    setContextMenu(null);
  }, []);

  // Handle node right-click
  const onNodeContextMenu: NodeMouseHandler = useCallback((event, node) => {
    event.preventDefault();
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      node,
    });
  }, []);

  // Close context menu on pane click
  const onPaneClick = useCallback(() => {
    setContextMenu(null);
  }, []);

  // Filter nodes based on query (called from Newton Command Bar)
  const filterNodes = useCallback((query: string) => {
    const lowerQuery = query.toLowerCase();
    setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        hidden: !JSON.stringify(node.data).toLowerCase().includes(lowerQuery),
      }))
    );
  }, [setNodes]);

  // Highlight specific nodes
  const highlightNodes = useCallback((nodeIds: string[]) => {
    setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        selected: nodeIds.includes(node.id),
      }))
    );
  }, [setNodes]);

  // Expand node neighbors
  const expandNode = useCallback((nodeId: string) => {
    // Find connected nodes and highlight them
    const connectedNodeIds = edges
      .filter((e) => e.source === nodeId || e.target === nodeId)
      .map((e) => (e.source === nodeId ? e.target : e.source));
    
    highlightNodes([nodeId, ...connectedNodeIds]);
  }, [edges, highlightNodes]);

  // MiniMap node color
  const nodeColor = useCallback((node: Node) => {
    const type = node.type;
    if (type?.includes('borrower') || type?.includes('target')) return '#3b82f6';
    if (type?.includes('risk') || type?.includes('covenant')) return '#ef4444';
    if (type?.includes('fund') || type?.includes('lp')) return '#22c55e';
    return '#64748b';
  }, []);

  const modeColors = {
    ma: { accent: '#3b82f6', label: 'M&A Deal Network' },
    credit: { accent: '#f59e0b', label: 'Credit Risk Web' },
    treasury: { accent: '#22c55e', label: 'Treasury Cash Flow' },
  };

  return (
    <div className="h-full w-full relative bg-slate-950">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onNodeContextMenu={onNodeContextMenu}
        onPaneClick={onPaneClick}
        nodeTypes={palantirNodeTypes as any}
        edgeTypes={palantirEdgeTypes as any}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.3}
        maxZoom={2}
        className="bg-slate-950"
        proOptions={{ hideAttribution: true }}
      >
        {/* Grid Background */}
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="rgba(100, 116, 139, 0.2)"
          className="bg-slate-950"
        />

        {/* Controls */}
        <Controls
          className="bg-slate-800/90 border-slate-700 rounded-lg overflow-hidden"
          showInteractive={false}
        />

        {/* MiniMap */}
        <MiniMap
          nodeColor={nodeColor}
          maskColor="rgba(15, 23, 42, 0.8)"
          className="bg-slate-900/90 border border-slate-700 rounded-lg"
          pannable
          zoomable
        />

        {/* Top Panel - Mode Label & View Toggle */}
        <Panel position="top-left" className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/90 backdrop-blur-sm rounded-lg border border-slate-700">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: modeColors[mode].accent }}
            />
            <span className="text-sm font-medium text-slate-200">
              {modeColors[mode].label}
            </span>
          </div>
        </Panel>

        <Panel position="top-right" className="flex items-center gap-2">
          {/* Newton Intelligence Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setNewtonOpen(true)}
            className={cn(
              "h-8 px-3 bg-slate-800/90 backdrop-blur-sm border border-cyan-500/30 rounded-lg",
              "text-cyan-400 hover:text-cyan-300 hover:bg-slate-700/90 hover:border-cyan-400/50",
              "shadow-[0_0_20px_rgba(34,211,238,0.1)]"
            )}
          >
            <Sparkles className="h-4 w-4 mr-1.5" />
            Newton
          </Button>

          {/* View Toggle */}
          <div className="flex items-center bg-slate-800/90 backdrop-blur-sm rounded-lg border border-slate-700 overflow-hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onViewChange?.('graph')}
              className={cn(
                "rounded-none h-8 px-3",
                currentView === 'graph'
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-700/50"
              )}
            >
              <LayoutGrid className="h-4 w-4 mr-1.5" />
              Graph
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onViewChange?.('list')}
              className={cn(
                "rounded-none h-8 px-3",
                currentView === 'list'
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-700/50"
              )}
            >
              <List className="h-4 w-4 mr-1.5" />
              List
            </Button>
          </div>
        </Panel>
      </ReactFlow>

      {/* Newton Command Bar (controlled) */}
      <NewtonCommandBar 
        isOpen={newtonOpen}
        onOpenChange={setNewtonOpen}
      />

      {/* Object Detail Panel */}
      <AnimatePresence>
        {selectedNode && (
          <ObjectDetailPanel
            node={selectedNode}
            onClose={() => setSelectedNode(null)}
            onExpandNeighbors={() => expandNode(selectedNode.id)}
          />
        )}
      </AnimatePresence>

      {/* Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <OntologyContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            node={contextMenu.node}
            onClose={() => setContextMenu(null)}
            onViewDetails={() => {
              setSelectedNode(contextMenu.node);
              setContextMenu(null);
            }}
            onExpandNeighbors={() => {
              expandNode(contextMenu.node.id);
              setContextMenu(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default OntologyMapView;
