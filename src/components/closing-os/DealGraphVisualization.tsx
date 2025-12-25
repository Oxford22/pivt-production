import React, { useCallback, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  Position,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { 
  Building, 
  User, 
  TrendingUp, 
  Scale, 
  Shield, 
  Layers, 
  CreditCard, 
  FileText, 
  Coins,
  Building2,
  Eye,
  EyeOff
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { MockGraphNode, MockGraphEdge } from '@/data/closingOSMockData';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

interface DealGraphVisualizationProps {
  nodes: MockGraphNode[];
  edges: MockGraphEdge[];
  onNodeClick?: (nodeId: string) => void;
}

const nodeTypeConfig: Record<string, { icon: React.ElementType; color: string; bgColor: string }> = {
  buyer: { icon: Building, color: '#22c55e', bgColor: 'rgba(34, 197, 94, 0.1)' },
  seller: { icon: User, color: '#3b82f6', bgColor: 'rgba(59, 130, 246, 0.1)' },
  investor: { icon: TrendingUp, color: '#8b5cf6', bgColor: 'rgba(139, 92, 246, 0.1)' },
  counsel: { icon: Scale, color: '#f97316', bgColor: 'rgba(249, 115, 22, 0.1)' },
  escrow_agent: { icon: Shield, color: '#6b7280', bgColor: 'rgba(107, 114, 128, 0.1)' },
  company: { icon: Building2, color: '#06b6d4', bgColor: 'rgba(6, 182, 212, 0.1)' },
  spv: { icon: Layers, color: '#6366f1', bgColor: 'rgba(99, 102, 241, 0.1)' },
  bank_account: { icon: CreditCard, color: '#475569', bgColor: 'rgba(71, 85, 105, 0.1)' },
  document: { icon: FileText, color: '#f59e0b', bgColor: 'rgba(245, 158, 11, 0.1)' },
  asset: { icon: Coins, color: '#10b981', bgColor: 'rgba(16, 185, 129, 0.1)' },
};

const statusColors: Record<string, string> = {
  active: '#22c55e',
  pending: '#f59e0b',
  blocked: '#ef4444',
  complete: '#6b7280',
};

const edgeTypeStyles: Record<string, { stroke: string; strokeDasharray?: string; animated?: boolean }> = {
  ownership: { stroke: '#22c55e' },
  payment_pending: { stroke: '#f59e0b', strokeDasharray: '5,5', animated: true },
  payment_blocked: { stroke: '#ef4444', animated: true },
  payment_complete: { stroke: '#22c55e' },
  approval_required: { stroke: '#f97316', strokeDasharray: '2,2' },
  document_dependency: { stroke: '#6b7280', strokeDasharray: '3,3' },
};

// Custom node component
const CustomNode: React.FC<{ data: any }> = ({ data }) => {
  const config = nodeTypeConfig[data.nodeType] || nodeTypeConfig.asset;
  const Icon = config.icon;
  const statusColor = statusColors[data.status] || statusColors.active;

  return (
    <div
      className="rounded-xl border-2 p-3 min-w-[140px] shadow-lg"
      style={{
        backgroundColor: '#1e293b',
        borderColor: config.color,
        boxShadow: `0 0 20px ${config.bgColor}`,
      }}
    >
      <div className="flex items-center gap-2 mb-2">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: config.bgColor }}
        >
          <Icon className="h-4 w-4" style={{ color: config.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-white truncate">{data.label}</h4>
          <span className="text-xs text-slate-500 capitalize">{data.nodeType.replace('_', ' ')}</span>
        </div>
        <div
          className="w-2.5 h-2.5 rounded-full animate-pulse"
          style={{ backgroundColor: statusColor, boxShadow: `0 0 8px ${statusColor}` }}
        />
      </div>
      
      {/* Data tags */}
      <div className="flex flex-wrap gap-1">
        {data.amount && (
          <span className="px-1.5 py-0.5 bg-slate-800 rounded text-[10px] font-mono text-slate-300">
            ${(data.amount / 1000000).toFixed(1)}M
          </span>
        )}
        {data.shares && (
          <span className="px-1.5 py-0.5 bg-slate-800 rounded text-[10px] font-mono text-slate-300">
            {(data.shares / 1000000).toFixed(1)}M shares
          </span>
        )}
        {data.payout && (
          <span className="px-1.5 py-0.5 bg-emerald-500/20 rounded text-[10px] font-mono text-emerald-400">
            ${(data.payout / 1000000).toFixed(2)}M
          </span>
        )}
        {data.holdback && (
          <span className="px-1.5 py-0.5 bg-amber-500/20 rounded text-[10px] font-mono text-amber-400">
            Escrow: ${(data.holdback / 1000000).toFixed(1)}M
          </span>
        )}
        {data.role && (
          <span className="px-1.5 py-0.5 bg-slate-800 rounded text-[10px] text-slate-400">
            {data.role}
          </span>
        )}
        {data.bank && (
          <span className="px-1.5 py-0.5 bg-slate-800 rounded text-[10px] text-slate-400">
            {data.bank} •••{data.last4}
          </span>
        )}
      </div>
    </div>
  );
};

const nodeTypes = {
  custom: CustomNode,
};

export const DealGraphVisualization: React.FC<DealGraphVisualizationProps> = ({
  nodes: graphNodes,
  edges: graphEdges,
  onNodeClick,
}) => {
  const [showCriticalPath, setShowCriticalPath] = useState(false);

  // Convert mock data to React Flow format
  const flowNodes: Node[] = useMemo(() => {
    const positions: Record<string, { x: number; y: number }> = {};
    const typeGroups: Record<string, MockGraphNode[]> = {};
    
    // Group nodes by type
    graphNodes.forEach(node => {
      if (!typeGroups[node.type]) typeGroups[node.type] = [];
      typeGroups[node.type].push(node);
    });

    // Position nodes by type
    const typeOrder = ['buyer', 'company', 'investor', 'counsel', 'escrow_agent', 'document', 'bank_account'];
    let yOffset = 0;
    
    typeOrder.forEach((type, typeIdx) => {
      const nodesOfType = typeGroups[type] || [];
      nodesOfType.forEach((node, idx) => {
        positions[node.id] = {
          x: typeIdx * 220,
          y: idx * 150 + (typeIdx % 2) * 50,
        };
      });
    });

    return graphNodes.map(node => ({
      id: node.id,
      type: 'custom',
      position: positions[node.id] || { x: 0, y: 0 },
      data: {
        label: node.label,
        nodeType: node.type,
        status: node.status,
        ...node.data,
      },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    }));
  }, [graphNodes]);

  const flowEdges: Edge[] = useMemo(() => {
    return graphEdges.map(edge => {
      const style = edgeTypeStyles[edge.type] || edgeTypeStyles.ownership;
      const isBlocked = edge.type === 'payment_blocked';
      const isPending = edge.type === 'payment_pending';
      
      // In critical path mode, dim non-blocked edges
      const opacity = showCriticalPath && !isBlocked ? 0.3 : 1;

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'smoothstep',
        animated: style.animated,
        style: {
          stroke: style.stroke,
          strokeWidth: isBlocked ? 3 : 2,
          strokeDasharray: style.strokeDasharray,
          opacity,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: style.stroke,
        },
        label: edge.label || (edge.amount ? `$${(edge.amount / 1000000).toFixed(1)}M` : undefined),
        labelStyle: {
          fill: '#94a3b8',
          fontSize: 10,
          fontFamily: 'JetBrains Mono, monospace',
        },
        labelBgStyle: {
          fill: '#1e293b',
          fillOpacity: 0.9,
        },
      };
    });
  }, [graphEdges, showCriticalPath]);

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges);

  const handleNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    onNodeClick?.(node.id);
  }, [onNodeClick]);

  return (
    <div className="h-full w-full relative bg-slate-950">
      {/* Controls Overlay */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-4 bg-slate-900/90 backdrop-blur-sm rounded-lg p-3 border border-slate-800">
        <div className="flex items-center gap-2">
          <Switch
            id="critical-path"
            checked={showCriticalPath}
            onCheckedChange={setShowCriticalPath}
          />
          <Label htmlFor="critical-path" className="text-xs text-slate-400 cursor-pointer">
            Show Critical Path
          </Label>
        </div>
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-10 bg-slate-900/90 backdrop-blur-sm rounded-lg p-3 border border-slate-800">
        <h4 className="text-xs font-medium text-slate-400 mb-2">Edge Types</h4>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-emerald-500" />
            <span className="text-slate-500">Complete</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-amber-500" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #f59e0b 0, #f59e0b 4px, transparent 4px, transparent 8px)' }} />
            <span className="text-slate-500">Pending</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-red-500" />
            <span className="text-slate-500">Blocked</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-slate-500" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #6b7280 0, #6b7280 2px, transparent 2px, transparent 4px)' }} />
            <span className="text-slate-500">Dependency</span>
          </div>
        </div>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.3}
        maxZoom={1.5}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#334155" gap={20} size={1} />
        <Controls className="!bg-slate-900 !border-slate-700 [&>button]:!bg-slate-800 [&>button]:!border-slate-700 [&>button]:!text-slate-400 [&>button:hover]:!bg-slate-700" />
        <MiniMap
          nodeColor={(node) => {
            const config = nodeTypeConfig[node.data?.nodeType as string];
            return config?.color || '#6b7280';
          }}
          className="!bg-slate-900 !border-slate-700"
          maskColor="rgba(15, 23, 42, 0.8)"
        />
      </ReactFlow>
    </div>
  );
};
