/**
 * PIVT Ontology Graph Component
 * Visualizes the deal ontology using React Flow
 */

import React, { useCallback, useMemo, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  ConnectionMode,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { OntologyNode } from './OntologyNode';
import { useOntologyStore } from '@/lib/pivt-ontology/ontology-store';
import { OntologyNodeType } from '@/lib/pivt-ontology/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  FileText,
  Users,
  Building2,
  AlertTriangle,
  Briefcase,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from 'lucide-react';

const nodeTypes = {
  ontologyNode: OntologyNode,
};

const nodeTypeColors: Record<OntologyNodeType, string> = {
  deal: '#3b82f6',
  party: '#8b5cf6',
  recipient: '#10b981',
  document: '#f59e0b',
  discrepancy: '#ef4444',
  payment: '#06b6d4',
  milestone: '#ec4899',
  covenant: '#6366f1',
  facility: '#14b8a6',
};

interface OntologyGraphProps {
  dealId?: string;
}

export function OntologyGraph({ dealId }: OntologyGraphProps) {
  const { currentGraph, loadGraphForDeal } = useOntologyStore();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Load graph when dealId changes
  useEffect(() => {
    if (dealId) {
      loadGraphForDeal(dealId);
    }
  }, [dealId, loadGraphForDeal]);

  // Convert ontology to React Flow format with improved layout
  useEffect(() => {
    if (!currentGraph) {
      setNodes([]);
      setEdges([]);
      return;
    }

    // Group nodes by type for better layout
    const nodesByType: Record<string, typeof currentGraph.nodes> = {};
    currentGraph.nodes.forEach(node => {
      if (!nodesByType[node.type]) {
        nodesByType[node.type] = [];
      }
      nodesByType[node.type].push(node);
    });

    // Layout configuration
    const centerX = 400;
    const centerY = 300;
    const layerSpacing = 180;

    // Create positioned nodes
    const flowNodes: Node[] = [];
    
    // Deal node at center
    const dealNodes = nodesByType['deal'] || [];
    dealNodes.forEach((node, i) => {
      flowNodes.push({
        id: node.id,
        type: 'ontologyNode',
        position: { x: centerX - 100, y: centerY - 50 },
        data: {
          label: node.label,
          nodeType: node.type,
          properties: node.properties,
          confidence: node.confidence,
          color: nodeTypeColors[node.type],
        },
      });
    });

    // Documents in a row above
    const docNodes = nodesByType['document'] || [];
    docNodes.forEach((node, i) => {
      const totalWidth = docNodes.length * 200;
      const startX = centerX - totalWidth / 2;
      flowNodes.push({
        id: node.id,
        type: 'ontologyNode',
        position: { x: startX + i * 200, y: centerY - layerSpacing },
        data: {
          label: node.label,
          nodeType: node.type,
          properties: node.properties,
          confidence: node.confidence,
          color: nodeTypeColors[node.type],
        },
      });
    });

    // Parties on the left
    const partyNodes = nodesByType['party'] || [];
    partyNodes.forEach((node, i) => {
      flowNodes.push({
        id: node.id,
        type: 'ontologyNode',
        position: { x: centerX - layerSpacing * 1.5, y: centerY - 100 + i * 80 },
        data: {
          label: node.label,
          nodeType: node.type,
          properties: node.properties,
          confidence: node.confidence,
          color: nodeTypeColors[node.type],
        },
      });
    });

    // Recipients on the right
    const recipientNodes = nodesByType['recipient'] || [];
    recipientNodes.forEach((node, i) => {
      flowNodes.push({
        id: node.id,
        type: 'ontologyNode',
        position: { x: centerX + layerSpacing * 1.2, y: centerY - 100 + i * 80 },
        data: {
          label: node.label,
          nodeType: node.type,
          properties: node.properties,
          confidence: node.confidence,
          color: nodeTypeColors[node.type],
        },
      });
    });

    // Discrepancies below
    const discNodes = nodesByType['discrepancy'] || [];
    discNodes.forEach((node, i) => {
      const totalWidth = discNodes.length * 200;
      const startX = centerX - totalWidth / 2;
      flowNodes.push({
        id: node.id,
        type: 'ontologyNode',
        position: { x: startX + i * 200, y: centerY + layerSpacing },
        data: {
          label: node.label,
          nodeType: node.type,
          properties: node.properties,
          confidence: node.confidence,
          color: nodeTypeColors[node.type],
        },
      });
    });

    // Other node types (payments, facilities, etc.) in remaining space
    const otherTypes = ['payment', 'facility', 'milestone', 'covenant'];
    let otherIndex = 0;
    otherTypes.forEach(type => {
      const typeNodes = nodesByType[type] || [];
      typeNodes.forEach((node, i) => {
        flowNodes.push({
          id: node.id,
          type: 'ontologyNode',
          position: { 
            x: centerX + layerSpacing * 0.5 + (otherIndex % 3) * 180, 
            y: centerY + layerSpacing * 0.5 + Math.floor(otherIndex / 3) * 80 
          },
          data: {
            label: node.label,
            nodeType: node.type as OntologyNodeType,
            properties: node.properties,
            confidence: node.confidence,
            color: nodeTypeColors[node.type as OntologyNodeType],
          },
        });
        otherIndex++;
      });
    });

    // Create edges
    const flowEdges: Edge[] = currentGraph.edges.map(edge => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.label,
      type: 'smoothstep',
      animated: edge.type === 'has_discrepancy',
      style: {
        stroke: edge.type === 'has_discrepancy' ? '#ef4444' : '#64748b',
        strokeWidth: edge.type === 'has_discrepancy' ? 2 : 1,
      },
      labelStyle: {
        fontSize: 10,
        fill: '#64748b',
      },
    }));

    setNodes(flowNodes);
    setEdges(flowEdges);
  }, [currentGraph, setNodes, setEdges]);

  // Stats for the legend
  const stats = useMemo(() => {
    if (!currentGraph) return null;
    return {
      documents: currentGraph.nodes.filter(n => n.type === 'document').length,
      parties: currentGraph.nodes.filter(n => n.type === 'party').length,
      recipients: currentGraph.nodes.filter(n => n.type === 'recipient').length,
      discrepancies: currentGraph.nodes.filter(n => n.type === 'discrepancy').length,
    };
  }, [currentGraph]);

  if (!currentGraph || nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-muted/20 rounded-lg border border-dashed border-border">
        <Briefcase className="h-12 w-12 text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-medium text-muted-foreground mb-2">No Ontology Data</h3>
        <p className="text-sm text-muted-foreground/70 text-center max-w-md">
          Upload and process documents to build the deal ontology graph.
          The graph will show relationships between deals, parties, recipients, and documents.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{
          type: 'smoothstep',
        }}
      >
        <Background color="#e2e8f0" gap={20} />
        <Controls showInteractive={false} />
        <MiniMap
          nodeColor={(node) => node.data?.color || '#64748b'}
          maskColor="rgba(0, 0, 0, 0.1)"
          className="!bg-background/80 !border-border"
        />

        {/* Legend Panel */}
        <Panel position="top-left" className="!m-4">
          <div className="bg-background/95 backdrop-blur-sm border border-border rounded-lg p-3 shadow-lg">
            <p className="text-xs font-medium text-muted-foreground mb-2">Legend</p>
            <div className="flex flex-wrap gap-2">
              {stats && (
                <>
                  <Badge variant="outline" className="gap-1 text-xs" style={{ borderColor: nodeTypeColors.document, color: nodeTypeColors.document }}>
                    <FileText className="h-3 w-3" />
                    {stats.documents} Docs
                  </Badge>
                  <Badge variant="outline" className="gap-1 text-xs" style={{ borderColor: nodeTypeColors.party, color: nodeTypeColors.party }}>
                    <Building2 className="h-3 w-3" />
                    {stats.parties} Parties
                  </Badge>
                  <Badge variant="outline" className="gap-1 text-xs" style={{ borderColor: nodeTypeColors.recipient, color: nodeTypeColors.recipient }}>
                    <Users className="h-3 w-3" />
                    {stats.recipients} Recipients
                  </Badge>
                  {stats.discrepancies > 0 && (
                    <Badge variant="outline" className="gap-1 text-xs" style={{ borderColor: nodeTypeColors.discrepancy, color: nodeTypeColors.discrepancy }}>
                      <AlertTriangle className="h-3 w-3" />
                      {stats.discrepancies} Issues
                    </Badge>
                  )}
                </>
              )}
            </div>
          </div>
        </Panel>

        {/* Stats Panel */}
        <Panel position="top-right" className="!m-4">
          <div className="bg-background/95 backdrop-blur-sm border border-border rounded-lg px-3 py-2 shadow-lg">
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span>{nodes.length} nodes</span>
              <span>{edges.length} edges</span>
            </div>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}
