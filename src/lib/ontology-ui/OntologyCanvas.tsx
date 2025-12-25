/**
 * PIVT 2.0 Ontology Canvas
 * Main React Flow canvas with semantic zoom
 */

import React, { useCallback, useEffect, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  BackgroundVariant,
  Node,
  Edge,
  OnNodesChange,
  OnEdgesChange,
  NodeMouseHandler,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { motion, AnimatePresence } from 'framer-motion';

import { colors, layout, getZoomLevel } from './design-tokens';
import { nodeTypes } from './nodes';
import {
  useOntologyGraphStore,
  generateSampleOntologyData,
  OntologyNode,
  OntologyEdge,
} from './ontology-graph-store';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DetailPanel } from './components/DetailPanel';
import { CommandPalette } from './components/CommandPalette';

// ═══════════════════════════════════════════════════════════════
// MAIN CANVAS COMPONENT
// ═══════════════════════════════════════════════════════════════

const OntologyCanvasInner: React.FC = () => {
  const reactFlowInstance = useReactFlow();
  const initialized = useRef(false);

  const {
    sidebarExpanded,
    toggleSidebar,
    commandPaletteOpen,
    toggleCommandPalette,
    setViewport,
    setNodes: setStoreNodes,
    setEdges: setStoreEdges,
    setEntities,
    openDetailPanel,
    selectEntity,
    hoverEntity,
    xRayMode,
    setXRayMode,
    zoomLevel,
  } = useOntologyGraphStore();

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState<OntologyNode['data']>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Initialize with sample data
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const { entities, nodes: sampleNodes, edges: sampleEdges } = generateSampleOntologyData();
    setEntities(entities);
    setStoreNodes(sampleNodes);
    setStoreEdges(sampleEdges);
    setNodes(sampleNodes);
    setEdges(sampleEdges);

    // Center on deal node
    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.2, duration: 500 });
    }, 100);
  }, [setEntities, setStoreNodes, setStoreEdges, setNodes, setEdges, reactFlowInstance]);

  // Handle viewport changes
  const onMoveEnd = useCallback(
    (event: any, viewport: { x: number; y: number; zoom: number }) => {
      setViewport(viewport);
    },
    [setViewport]
  );

  // Handle node click
  const onNodeClick: NodeMouseHandler = useCallback(
    (event, node) => {
      selectEntity(node.id);
      openDetailPanel(node.id);
    },
    [selectEntity, openDetailPanel]
  );

  // Handle node hover
  const onNodeMouseEnter: NodeMouseHandler = useCallback(
    (event, node) => {
      hoverEntity(node.id);
    },
    [hoverEntity]
  );

  const onNodeMouseLeave: NodeMouseHandler = useCallback(() => {
    hoverEntity(null);
  }, [hoverEntity]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K for command palette
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        toggleCommandPalette();
      }
      // Spacebar for X-Ray mode
      if (e.code === 'Space' && !e.repeat && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        setXRayMode(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setXRayMode(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [toggleCommandPalette, setXRayMode]);

  // Get current zoom level name
  const currentZoomLevel = getZoomLevel(zoomLevel);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        background: colors.background.deep,
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      {/* Header */}
      <Header onMenuClick={toggleSidebar} onSearchClick={toggleCommandPalette} />

      {/* Sidebar */}
      <Sidebar expanded={sidebarExpanded} />

      {/* Main Canvas */}
      <div
        style={{
          position: 'absolute',
          top: layout.headerHeight,
          left: sidebarExpanded ? layout.sidebarExpanded : layout.sidebarCollapsed,
          right: 0,
          bottom: 0,
          transition: 'left 0.25s ease',
        }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onMoveEnd={onMoveEnd}
          onNodeClick={onNodeClick}
          onNodeMouseEnter={onNodeMouseEnter}
          onNodeMouseLeave={onNodeMouseLeave}
          nodeTypes={nodeTypes}
          fitView
          minZoom={0.1}
          maxZoom={3}
          defaultViewport={{ x: 0, y: 0, zoom: 0.5 }}
          proOptions={{ hideAttribution: true }}
          style={{
            background: colors.background.deep,
          }}
        >
          {/* Background */}
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1}
            color={colors.border.subtle}
          />

          {/* Controls */}
          <Controls
            style={{
              background: colors.background.surface,
              border: `1px solid ${colors.border.subtle}`,
              borderRadius: 8,
            }}
          />

          {/* Minimap */}
          <MiniMap
            style={{
              background: colors.background.surface,
              border: `1px solid ${colors.border.subtle}`,
              borderRadius: 8,
            }}
            nodeColor={(node) => {
              const type = node.type;
              if (type === 'dealNode') return colors.entity.deal;
              if (type === 'partyNode') return colors.entity.party;
              if (type === 'documentNode') return colors.entity.document;
              if (type === 'moneyNode') return colors.entity.money;
              if (type === 'discrepancyNode') return colors.entity.discrepancy;
              if (type === 'fundNode') return colors.entity.fund;
              return colors.text.tertiary;
            }}
            maskColor="rgba(10, 10, 11, 0.8)"
          />
        </ReactFlow>

        {/* Zoom Level Indicator */}
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            left: 24,
            padding: '8px 16px',
            background: colors.background.surface,
            border: `1px solid ${colors.border.subtle}`,
            borderRadius: 8,
            fontSize: 12,
            color: colors.text.secondary,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span style={{ color: colors.text.tertiary }}>Zoom:</span>
          <span style={{ fontWeight: 500, color: colors.text.primary, textTransform: 'capitalize' }}>
            {currentZoomLevel}
          </span>
          <span style={{ color: colors.text.tertiary }}>({Math.round(zoomLevel * 100)}%)</span>
        </div>

        {/* X-Ray Mode Overlay */}
        <AnimatePresence>
          {xRayMode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(10, 10, 11, 0.4)',
                backdropFilter: 'blur(8px)',
                pointerEvents: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  padding: '16px 24px',
                  background: colors.background.surface,
                  borderRadius: 12,
                  border: `1px solid ${colors.border.subtle}`,
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 500, color: colors.text.primary, marginBottom: 4 }}>
                  X-Ray Mode
                </div>
                <div style={{ fontSize: 12, color: colors.text.tertiary }}>Release Spacebar to exit</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Detail Panel */}
      <DetailPanel />

      {/* Command Palette */}
      <CommandPalette open={commandPaletteOpen} onClose={toggleCommandPalette} />
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// WRAPPED COMPONENT WITH PROVIDER
// ═══════════════════════════════════════════════════════════════

export const OntologyCanvas: React.FC = () => {
  return (
    <ReactFlowProvider>
      <OntologyCanvasInner />
    </ReactFlowProvider>
  );
};

export default OntologyCanvas;
