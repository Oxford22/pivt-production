import { useState, useCallback, useMemo, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  MarkerType,
  Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Search, Filter, Zap, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ObjectInspector } from './ObjectInspector';
import { NewtonOntologyChat } from './NewtonOntologyChat';
import { ImpactAnalysisPanel } from './ImpactAnalysisPanel';
import { useOntology } from '@/hooks/useOntology';
import type { OntologyObject, ObjectType } from '@/lib/ontology/types';
import { getLayoutedElements } from '@/components/lineage/layoutUtils';

interface GraphExplorerProps {
  dealId: string;
  onClose?: () => void;
}

const objectTypeColors: Record<ObjectType, string> = {
  deal: '#3b82f6',
  party: '#a855f7',
  recipient: '#22c55e',
  bank_account: '#f59e0b',
  document: '#06b6d4',
  data_point: '#6366f1',
  waterfall: '#ec4899',
  waterfall_tier: '#f43f5e',
  escrow: '#10b981',
  discrepancy: '#ef4444',
  calculation: '#f97316',
};

const objectTypeLabels: Record<ObjectType, string> = {
  deal: 'Deal',
  party: 'Party',
  recipient: 'Recipient',
  bank_account: 'Bank',
  document: 'Document',
  data_point: 'Data Point',
  waterfall: 'Waterfall',
  waterfall_tier: 'Tier',
  escrow: 'Escrow',
  discrepancy: 'Discrepancy',
  calculation: 'Calculation',
};

const getNodeLabel = (obj: OntologyObject): string => {
  switch (obj.type) {
    case 'deal': return obj.name;
    case 'party': return obj.name;
    case 'recipient': return obj.legalName;
    case 'bank_account': return obj.bankName || 'Bank';
    case 'document': return obj.filename;
    case 'data_point': return `${obj.fieldName}`;
    case 'waterfall_tier': return obj.tierName;
    case 'discrepancy': return obj.description.substring(0, 20) + '...';
    case 'calculation': return obj.calculationType;
    default: return obj.id.substring(0, 8);
  }
};

export function GraphExplorer({ dealId, onClose }: GraphExplorerProps) {
  const {
    objects,
    relationships,
    indexes,
    isLoading,
    getRelationships,
    getLineage,
    getImpactRadius,
    findObjectById,
    searchObjects,
  } = useOntology(dealId);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedObject, setSelectedObject] = useState<OntologyObject | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedObjects, setHighlightedObjects] = useState<Set<string>>(new Set());
  const [showImpactPanel, setShowImpactPanel] = useState(false);
  const [visibleTypes, setVisibleTypes] = useState<Set<ObjectType>>(
    new Set(['deal', 'recipient', 'document', 'waterfall_tier', 'discrepancy'])
  );

  // Build graph from ontology data
  useEffect(() => {
    const allObjects: OntologyObject[] = [];
    
    Object.entries(objects).forEach(([key, typeObjects]) => {
      Object.values(typeObjects as Record<string, OntologyObject>).forEach((obj) => {
        if (visibleTypes.has(obj.type)) {
          allObjects.push(obj);
        }
      });
    });

    // Filter by search
    const filteredObjects = searchQuery
      ? allObjects.filter(obj => {
          const label = getNodeLabel(obj).toLowerCase();
          return label.includes(searchQuery.toLowerCase());
        })
      : allObjects;

    // Create nodes
    const graphNodes: Node[] = filteredObjects.map((obj, index) => ({
      id: obj.id,
      type: 'default',
      position: { x: 0, y: 0 },
      data: {
        label: getNodeLabel(obj),
        objectType: obj.type,
      },
      style: {
        background: `${objectTypeColors[obj.type]}20`,
        border: `2px solid ${objectTypeColors[obj.type]}`,
        borderRadius: '8px',
        padding: '10px 14px',
        color: objectTypeColors[obj.type],
        fontWeight: 500,
        fontSize: '12px',
        minWidth: '120px',
        textAlign: 'center' as const,
      },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    }));

    // Create edges from visible relationships
    const visibleNodeIds = new Set(filteredObjects.map(o => o.id));
    const graphEdges: Edge[] = relationships
      .filter(rel => visibleNodeIds.has(rel.fromId) && visibleNodeIds.has(rel.toId))
      .map(rel => ({
        id: rel.id,
        source: rel.fromId,
        target: rel.toId,
        animated: rel.relationshipType.includes('CONFLICT'),
        style: {
          stroke: rel.relationshipType.includes('CONFLICT') ? '#ef4444' : '#64748b',
          strokeWidth: 1.5,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: rel.relationshipType.includes('CONFLICT') ? '#ef4444' : '#64748b',
        },
        label: rel.relationshipType.replace(/_/g, ' '),
        labelStyle: {
          fontSize: 9,
          fill: '#94a3b8',
        },
        labelBgStyle: {
          fill: 'hsl(var(--background))',
        },
      }));

    // Apply layout
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
      graphNodes,
      graphEdges,
      { direction: 'LR', nodeWidth: 150, nodeHeight: 50 }
    );

    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [objects, relationships, visibleTypes, searchQuery, setNodes, setEdges]);

  const handleNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    const obj = findObjectById(node.id);
    if (obj) {
      setSelectedObject(obj);
    }
  }, [findObjectById]);

  const handleNavigate = useCallback((objectId: string, objectType: string) => {
    const obj = findObjectById(objectId);
    if (obj) {
      setSelectedObject(obj);
    }
  }, [findObjectById]);

  const toggleType = (type: ObjectType) => {
    setVisibleTypes(prev => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  };

  const selectedRelationships = useMemo(() => {
    if (!selectedObject) return [];
    return getRelationships(selectedObject.id, 'both');
  }, [selectedObject, getRelationships]);

  const selectedLineage = useMemo(() => {
    if (!selectedObject) return undefined;
    return getLineage(selectedObject.id);
  }, [selectedObject, getLineage]);

  const selectedImpact = useMemo(() => {
    if (!selectedObject) return undefined;
    return getImpactRadius(selectedObject.id);
  }, [selectedObject, getImpactRadius]);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-muted-foreground">Loading ontology graph...</div>
      </div>
    );
  }

  const totalObjects = Object.values(objects).reduce(
    (sum, typeObjs) => sum + Object.keys(typeObjs).length,
    0
  );

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Toolbar */}
      <div className="p-4 border-b border-border flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search objects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4 mr-2" />
              Filter Types
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {(Object.keys(objectTypeLabels) as ObjectType[]).map((type) => (
              <DropdownMenuCheckboxItem
                key={type}
                checked={visibleTypes.has(type)}
                onCheckedChange={() => toggleType(type)}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: objectTypeColors[type] }}
                  />
                  {objectTypeLabels[type]}
                </div>
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{totalObjects} objects</span>
          <span>•</span>
          <span>{relationships.length} relationships</span>
        </div>

        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        )}
      </div>

      {/* Legend */}
      <div className="px-4 py-2 border-b border-border flex items-center gap-3 overflow-x-auto">
        {(Object.keys(objectTypeLabels) as ObjectType[])
          .filter(type => visibleTypes.has(type))
          .map((type) => (
            <Badge
              key={type}
              variant="outline"
              className="shrink-0"
              style={{
                borderColor: objectTypeColors[type],
                color: objectTypeColors[type],
              }}
            >
              {objectTypeLabels[type]}
            </Badge>
          ))}
      </div>

      {/* Graph */}
      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          fitView
          minZoom={0.1}
          maxZoom={2}
          defaultEdgeOptions={{
            type: 'smoothstep',
          }}
        >
          <Background color="#334155" gap={20} />
          <Controls />
          <MiniMap
            nodeColor={(node) => objectTypeColors[(node.data as any).objectType] || '#64748b'}
            maskColor="rgba(0, 0, 0, 0.8)"
            style={{ background: 'hsl(var(--card))' }}
          />
        </ReactFlow>

        {/* Object Inspector */}
        {selectedObject && !showImpactPanel && (
          <ObjectInspector
            object={selectedObject}
            relationships={selectedRelationships}
            lineage={selectedLineage}
            impact={selectedImpact}
            onClose={() => setSelectedObject(null)}
            onNavigate={handleNavigate}
          />
        )}

        {/* Impact Analysis Panel */}
        {showImpactPanel && selectedObject && (
          <ImpactAnalysisPanel
            object={selectedObject}
            dealId={dealId}
            onClose={() => setShowImpactPanel(false)}
            onHighlightObjects={(ids) => setHighlightedObjects(new Set(ids))}
          />
        )}

        {/* Newton Ontology Chat */}
        <NewtonOntologyChat
          dealId={dealId}
          onHighlightObjects={(ids) => setHighlightedObjects(new Set(ids))}
          onSelectObject={(id) => {
            const obj = findObjectById(id);
            if (obj) setSelectedObject(obj);
          }}
        />
      </div>
    </div>
  );
}
