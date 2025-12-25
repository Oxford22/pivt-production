/**
 * DealOntologyGraph Component
 * React Flow-based visualization of the deal-centric knowledge graph
 * Shows deal at center with parties, documents, metrics, money, and discrepancies
 */

import React, { useMemo, useCallback, useState } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  NodeTypes,
  EdgeTypes,
  MarkerType,
  Position,
  Handle,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  FileText,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  Users,
  X,
  ExternalLink,
  CheckCircle,
  Clock,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  useDealOntologyStore,
  OntologyNode,
  DealNode as DealNodeType,
  PartyNode as PartyNodeType,
  DocumentNode as DocumentNodeType,
  MetricNode as MetricNodeType,
  MoneyNode as MoneyNodeType,
  DiscrepancyNode as DiscrepancyNodeType,
  PERating,
} from '@/lib/pivt-ontology/deal-ontology-store';
import { formatCurrency, formatMetricValue } from '@/lib/pivt-ontology/deal-ontology-builder';

// ============================================================================
// NODE COLORS
// ============================================================================

const NODE_COLORS = {
  deal: { bg: '#1e40af', border: '#1e3a8a', text: '#ffffff' },      // Blue
  party: { bg: '#7c3aed', border: '#6d28d9', text: '#ffffff' },     // Purple
  document: { bg: '#059669', border: '#047857', text: '#ffffff' },  // Green
  metric: { bg: '#d97706', border: '#b45309', text: '#ffffff' },    // Amber
  money: { bg: '#ca8a04', border: '#a16207', text: '#ffffff' },     // Yellow
  discrepancy: { bg: '#dc2626', border: '#b91c1c', text: '#ffffff' }, // Red
};

const PE_RATING_COLORS: Record<PERating, string> = {
  elite: '#22c55e',
  strong: '#84cc16',
  acceptable: '#eab308',
  weak: '#f97316',
  danger: '#ef4444',
};

// ============================================================================
// CUSTOM NODE COMPONENTS
// ============================================================================

interface CustomNodeProps {
  data: {
    node: OntologyNode;
    onSelect: (node: OntologyNode) => void;
  };
  selected: boolean;
}

/**
 * Deal Node - Center of the graph
 */
const DealNodeComponent: React.FC<CustomNodeProps> = ({ data, selected }) => {
  const node = data.node as DealNodeType;
  const colors = NODE_COLORS.deal;
  
  return (
    <div
      className={cn(
        'px-6 py-4 rounded-xl shadow-lg cursor-pointer transition-all duration-200',
        'min-w-[200px] text-center',
        selected && 'ring-4 ring-blue-300'
      )}
      style={{ backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 2 }}
      onClick={() => data.onSelect(node)}
    >
      <Handle type="source" position={Position.Top} className="opacity-0" />
      <Handle type="source" position={Position.Right} className="opacity-0" />
      <Handle type="source" position={Position.Bottom} className="opacity-0" />
      <Handle type="source" position={Position.Left} className="opacity-0" />
      
      <div className="text-white">
        <div className="font-bold text-lg mb-1">{node.name}</div>
        <div className="text-3xl font-bold mb-2">{formatCurrency(node.purchasePrice)}</div>
        <div className="flex items-center justify-center gap-2">
          <span className="text-sm opacity-80">PE Score:</span>
          <span 
            className="px-2 py-0.5 rounded text-sm font-bold"
            style={{ backgroundColor: getPEScoreColor(node.peScore) }}
          >
            {node.peScore}
          </span>
        </div>
        <div className="text-xs opacity-60 mt-2 capitalize">{node.status}</div>
      </div>
    </div>
  );
};

/**
 * Party Node
 */
const PartyNodeComponent: React.FC<CustomNodeProps> = ({ data, selected }) => {
  const node = data.node as PartyNodeType;
  const colors = NODE_COLORS.party;
  
  const roleIcon = {
    buyer: '🏢',
    seller: '💼',
    target: '🎯',
    counsel: '⚖️',
    escrow_agent: '🏦',
    lender: '💰',
    investor: '📈',
    advisor: '🤝',
    shareholder: '👤',
  };
  
  return (
    <div
      className={cn(
        'px-4 py-3 rounded-lg shadow-md cursor-pointer transition-all duration-200',
        'min-w-[140px]',
        selected && 'ring-2 ring-purple-300'
      )}
      style={{ backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 2 }}
      onClick={() => data.onSelect(node)}
    >
      <Handle type="target" position={Position.Top} className="opacity-0" />
      <Handle type="source" position={Position.Bottom} className="opacity-0" />
      
      <div className="text-white text-center">
        <div className="text-2xl mb-1">{roleIcon[node.role] || '👤'}</div>
        <div className="font-semibold text-sm truncate">{node.name}</div>
        <div className="text-xs opacity-70 capitalize">{node.role.replace('_', ' ')}</div>
        {node.kycStatus && (
          <div className="mt-1">
            <span className={cn(
              'text-xs px-1.5 py-0.5 rounded',
              node.kycStatus === 'verified' && 'bg-green-500',
              node.kycStatus === 'pending' && 'bg-yellow-500',
              node.kycStatus === 'failed' && 'bg-red-500'
            )}>
              {node.kycStatus}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Document Node
 */
const DocumentNodeComponent: React.FC<CustomNodeProps> = ({ data, selected }) => {
  const node = data.node as DocumentNodeType;
  const colors = NODE_COLORS.document;
  
  return (
    <div
      className={cn(
        'px-4 py-3 rounded-lg shadow-md cursor-pointer transition-all duration-200',
        'min-w-[130px]',
        selected && 'ring-2 ring-green-300'
      )}
      style={{ backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 2 }}
      onClick={() => data.onSelect(node)}
    >
      <Handle type="target" position={Position.Top} className="opacity-0" />
      <Handle type="source" position={Position.Bottom} className="opacity-0" />
      
      <div className="text-white text-center">
        <FileText className="w-6 h-6 mx-auto mb-1" />
        <div className="font-semibold text-sm truncate">{node.name}</div>
        <div className="text-xs opacity-70 uppercase">{node.docType}</div>
        <div className="mt-1 flex items-center justify-center gap-1">
          <div 
            className="h-1.5 w-16 bg-white/30 rounded-full overflow-hidden"
          >
            <div 
              className="h-full bg-white rounded-full"
              style={{ width: `${node.confidence}%` }}
            />
          </div>
          <span className="text-xs">{node.confidence}%</span>
        </div>
      </div>
    </div>
  );
};

/**
 * Metric Node
 */
const MetricNodeComponent: React.FC<CustomNodeProps> = ({ data, selected }) => {
  const node = data.node as MetricNodeType;
  const colors = NODE_COLORS.metric;
  
  return (
    <div
      className={cn(
        'px-4 py-3 rounded-lg shadow-md cursor-pointer transition-all duration-200',
        'min-w-[120px]',
        selected && 'ring-2 ring-amber-300'
      )}
      style={{ backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 2 }}
      onClick={() => data.onSelect(node)}
    >
      <Handle type="target" position={Position.Top} className="opacity-0" />
      <Handle type="source" position={Position.Bottom} className="opacity-0" />
      
      <div className="text-white text-center">
        <TrendingUp className="w-5 h-5 mx-auto mb-1" />
        <div className="font-semibold text-sm truncate">{node.displayName}</div>
        <div className="text-lg font-bold">{formatMetricValue(node)}</div>
        <div 
          className="text-xs px-2 py-0.5 rounded mt-1 inline-block font-medium"
          style={{ backgroundColor: PE_RATING_COLORS[node.peRating] }}
        >
          {node.peRating}
        </div>
      </div>
    </div>
  );
};

/**
 * Money Node
 */
const MoneyNodeComponent: React.FC<CustomNodeProps> = ({ data, selected }) => {
  const node = data.node as MoneyNodeType;
  const colors = NODE_COLORS.money;
  
  const statusIcon = {
    calculated: <Clock className="w-3 h-3" />,
    verified: <CheckCircle className="w-3 h-3" />,
    approved: <CheckCircle className="w-3 h-3" />,
    paid: <CheckCircle className="w-3 h-3 text-green-300" />,
    blocked: <XCircle className="w-3 h-3 text-red-300" />,
  };
  
  return (
    <div
      className={cn(
        'px-4 py-3 rounded-lg shadow-md cursor-pointer transition-all duration-200',
        'min-w-[130px]',
        selected && 'ring-2 ring-yellow-300'
      )}
      style={{ backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 2 }}
      onClick={() => data.onSelect(node)}
    >
      <Handle type="target" position={Position.Top} className="opacity-0" />
      
      <div className="text-white text-center">
        <DollarSign className="w-5 h-5 mx-auto mb-1" />
        <div className="font-semibold text-sm truncate">{node.recipientName}</div>
        <div className="text-lg font-bold">{formatCurrency(node.amount)}</div>
        <div className="flex items-center justify-center gap-1 mt-1 text-xs opacity-80">
          {statusIcon[node.status]}
          <span className="capitalize">{node.status}</span>
        </div>
        <div className="text-xs opacity-60">{node.tierName}</div>
      </div>
    </div>
  );
};

/**
 * Discrepancy Node - Pulsing red alert
 */
const DiscrepancyNodeComponent: React.FC<CustomNodeProps> = ({ data, selected }) => {
  const node = data.node as DiscrepancyNodeType;
  const colors = NODE_COLORS.discrepancy;
  
  return (
    <motion.div
      animate={!node.resolved ? { scale: [1, 1.05, 1] } : {}}
      transition={{ repeat: Infinity, duration: 2 }}
      className={cn(
        'px-4 py-3 rounded-lg shadow-md cursor-pointer transition-all duration-200',
        'min-w-[140px]',
        selected && 'ring-2 ring-red-300',
        node.resolved && 'opacity-60'
      )}
      style={{ backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 2 }}
      onClick={() => data.onSelect(node)}
    >
      <Handle type="target" position={Position.Top} className="opacity-0" />
      
      <div className="text-white text-center">
        <AlertTriangle className="w-6 h-6 mx-auto mb-1" />
        <div className="font-bold text-sm">⚠️ {node.displayField}</div>
        <div className="text-xs mt-1">
          {node.values.map((v, i) => (
            <span key={i}>
              {i > 0 && ' vs '}
              {typeof v.value === 'number' ? formatCurrency(v.value) : v.value}
            </span>
          ))}
        </div>
        <div className={cn(
          'text-xs px-2 py-0.5 rounded mt-2 inline-block font-medium uppercase',
          node.severity === 'critical' && 'bg-red-900',
          node.severity === 'high' && 'bg-orange-700',
          node.severity === 'medium' && 'bg-yellow-700',
          node.severity === 'low' && 'bg-gray-600'
        )}>
          {node.severity}
        </div>
        {node.resolved && (
          <div className="text-xs mt-1 text-green-300">✓ Resolved</div>
        )}
      </div>
    </motion.div>
  );
};

// ============================================================================
// NODE TYPES REGISTRY
// ============================================================================

const nodeTypes: NodeTypes = {
  deal: DealNodeComponent,
  party: PartyNodeComponent,
  document: DocumentNodeComponent,
  metric: MetricNodeComponent,
  money: MoneyNodeComponent,
  discrepancy: DiscrepancyNodeComponent,
};

// ============================================================================
// LAYOUT HELPERS
// ============================================================================

/**
 * Get PE score color
 */
function getPEScoreColor(score: number): string {
  if (score >= 80) return PE_RATING_COLORS.elite;
  if (score >= 60) return PE_RATING_COLORS.strong;
  if (score >= 40) return PE_RATING_COLORS.acceptable;
  if (score >= 20) return PE_RATING_COLORS.weak;
  return PE_RATING_COLORS.danger;
}

/**
 * Calculate radial layout positions
 */
function calculateRadialLayout(
  nodes: OntologyNode[],
  centerX: number = 400,
  centerY: number = 300
): Node[] {
  const flowNodes: Node[] = [];
  
  // Find deal node (center)
  const dealNode = nodes.find(n => n.type === 'deal');
  if (!dealNode) return flowNodes;
  
  // Add deal node at center
  flowNodes.push({
    id: dealNode.id,
    type: 'deal',
    position: { x: centerX - 100, y: centerY - 60 },
    data: { node: dealNode, onSelect: () => {} },
  });
  
  // Group other nodes by type
  const nodesByType: Record<string, OntologyNode[]> = {
    party: [],
    document: [],
    metric: [],
    money: [],
    discrepancy: [],
  };
  
  nodes.forEach(n => {
    if (n.type !== 'deal' && nodesByType[n.type]) {
      nodesByType[n.type].push(n);
    }
  });
  
  // Layout configuration for each type (angle range, radius)
  const layoutConfig: Record<string, { startAngle: number; endAngle: number; radius: number }> = {
    party: { startAngle: -60, endAngle: 60, radius: 250 },
    document: { startAngle: 60, endAngle: 120, radius: 280 },
    metric: { startAngle: 120, endAngle: 180, radius: 250 },
    money: { startAngle: 180, endAngle: 240, radius: 280 },
    discrepancy: { startAngle: 240, endAngle: 300, radius: 200 },
  };
  
  // Position nodes in arcs around center
  Object.entries(nodesByType).forEach(([type, typeNodes]) => {
    if (typeNodes.length === 0) return;
    
    const config = layoutConfig[type];
    const angleStep = (config.endAngle - config.startAngle) / Math.max(typeNodes.length - 1, 1);
    
    typeNodes.forEach((node, index) => {
      const angle = config.startAngle + (angleStep * index);
      const radians = (angle * Math.PI) / 180;
      
      const x = centerX + config.radius * Math.cos(radians) - 60;
      const y = centerY + config.radius * Math.sin(radians) - 40;
      
      flowNodes.push({
        id: node.id,
        type: node.type,
        position: { x, y },
        data: { node, onSelect: () => {} },
      });
    });
  });
  
  return flowNodes;
}

/**
 * Convert ontology edges to React Flow edges
 */
function convertToFlowEdges(edges: { id: string; source: string; target: string; type: string }[]): Edge[] {
  return edges.map(edge => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: 'smoothstep',
    animated: edge.type === 'conflicts_with',
    style: {
      stroke: edge.type === 'conflicts_with' ? '#ef4444' : '#64748b',
      strokeWidth: edge.type === 'conflicts_with' ? 2 : 1,
    },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: edge.type === 'conflicts_with' ? '#ef4444' : '#64748b',
    },
  }));
}

// ============================================================================
// NODE DETAIL PANEL
// ============================================================================

interface NodeDetailPanelProps {
  node: OntologyNode | null;
  onClose: () => void;
}

const NodeDetailPanel: React.FC<NodeDetailPanelProps> = ({ node, onClose }) => {
  if (!node) return null;
  
  const renderContent = () => {
    switch (node.type) {
      case 'deal': {
        const deal = node as DealNodeType;
        return (
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Purchase Price</div>
              <div className="text-2xl font-bold">{formatCurrency(deal.purchasePrice)}</div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-500">PE Score</div>
                <div className="text-xl font-bold" style={{ color: getPEScoreColor(deal.peScore) }}>
                  {deal.peScore}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Status</div>
                <div className="text-lg capitalize">{deal.status}</div>
              </div>
            </div>
            {deal.buyerName && (
              <div>
                <div className="text-sm text-gray-500">Buyer</div>
                <div>{deal.buyerName}</div>
              </div>
            )}
            {deal.sellerName && (
              <div>
                <div className="text-sm text-gray-500">Seller</div>
                <div>{deal.sellerName}</div>
              </div>
            )}
            {deal.expectedCloseDate && (
              <div>
                <div className="text-sm text-gray-500">Expected Close</div>
                <div>{new Date(deal.expectedCloseDate).toLocaleDateString()}</div>
              </div>
            )}
          </div>
        );
      }
      
      case 'party': {
        const party = node as PartyNodeType;
        return (
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Role</div>
              <div className="text-lg capitalize">{party.role.replace('_', ' ')}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Entity Type</div>
              <div className="capitalize">{party.entityType}</div>
            </div>
            {party.jurisdiction && (
              <div>
                <div className="text-sm text-gray-500">Jurisdiction</div>
                <div>{party.jurisdiction}</div>
              </div>
            )}
            {party.kycStatus && (
              <div>
                <div className="text-sm text-gray-500">KYC Status</div>
                <Badge variant={
                  party.kycStatus === 'verified' ? 'default' :
                  party.kycStatus === 'pending' ? 'secondary' : 'destructive'
                }>
                  {party.kycStatus}
                </Badge>
              </div>
            )}
          </div>
        );
      }
      
      case 'document': {
        const doc = node as DocumentNodeType;
        return (
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Document Type</div>
              <div className="text-lg uppercase">{doc.docType}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Extraction Confidence</div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500 rounded-full"
                    style={{ width: `${doc.confidence}%` }}
                  />
                </div>
                <span className="font-bold">{doc.confidence}%</span>
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Fields Extracted</div>
              <div>{doc.fieldsExtracted}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Status</div>
              <Badge>{doc.status}</Badge>
            </div>
          </div>
        );
      }
      
      case 'metric': {
        const metric = node as MetricNodeType;
        return (
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Value</div>
              <div className="text-2xl font-bold">{formatMetricValue(metric)}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">PE Rating</div>
              <Badge style={{ backgroundColor: PE_RATING_COLORS[metric.peRating] }}>
                {metric.peRating}
              </Badge>
            </div>
            <div>
              <div className="text-sm text-gray-500">PE Threshold</div>
              <div>{metric.peThreshold}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Source Document</div>
              <div>{metric.sourceDocName}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Category</div>
              <div className="capitalize">{metric.category}</div>
            </div>
          </div>
        );
      }
      
      case 'money': {
        const money = node as MoneyNodeType;
        return (
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Amount</div>
              <div className="text-2xl font-bold">{formatCurrency(money.amount)}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Tier</div>
              <div>{money.tierName} (Tier {money.tier})</div>
            </div>
            {money.percentage && (
              <div>
                <div className="text-sm text-gray-500">Percentage</div>
                <div>{money.percentage.toFixed(2)}%</div>
              </div>
            )}
            <div>
              <div className="text-sm text-gray-500">Status</div>
              <Badge variant={
                money.status === 'paid' ? 'default' :
                money.status === 'blocked' ? 'destructive' : 'secondary'
              }>
                {money.status}
              </Badge>
            </div>
            {money.bankVerified !== undefined && (
              <div>
                <div className="text-sm text-gray-500">Bank Verified</div>
                <div>{money.bankVerified ? '✓ Yes' : '✗ No'}</div>
              </div>
            )}
          </div>
        );
      }
      
      case 'discrepancy': {
        const disc = node as DiscrepancyNodeType;
        return (
          <div className="space-y-4">
            <div>
              <div className="text-sm text-gray-500">Severity</div>
              <Badge variant={
                disc.severity === 'critical' ? 'destructive' :
                disc.severity === 'high' ? 'destructive' : 'secondary'
              }>
                {disc.severity}
              </Badge>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-2">Conflicting Values</div>
              {disc.values.map((v, i) => (
                <div key={i} className="flex justify-between items-center py-1 border-b">
                  <span className="text-sm text-gray-600">{v.sourceDocName}</span>
                  <span className="font-mono font-bold">
                    {typeof v.value === 'number' ? formatCurrency(v.value) : v.value}
                  </span>
                </div>
              ))}
            </div>
            <div>
              <div className="text-sm text-gray-500">Status</div>
              <div>{disc.resolved ? '✓ Resolved' : '⚠ Unresolved'}</div>
            </div>
            {disc.resolved && disc.resolution && (
              <div>
                <div className="text-sm text-gray-500">Resolution</div>
                <div>{disc.resolution}</div>
              </div>
            )}
          </div>
        );
      }
      
      default:
        return null;
    }
  };
  
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        className="absolute top-4 right-4 w-80 bg-white rounded-lg shadow-xl border z-10"
      >
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: NODE_COLORS[node.type].bg }}
            />
            <span className="font-semibold capitalize">{node.type}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="p-4">
          <h3 className="text-lg font-bold mb-4">
            {(node as any).name || (node as any).displayField || (node as any).recipientName}
          </h3>
          {renderContent()}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

interface DealOntologyGraphProps {
  className?: string;
}

export const DealOntologyGraph: React.FC<DealOntologyGraphProps> = ({ className }) => {
  const { nodes, edges, dealId, dealName, peScore, discrepancyCount } = useDealOntologyStore();
  const [selectedNode, setSelectedNode] = useState<OntologyNode | null>(null);
  
  // Convert to React Flow format
  const flowNodes = useMemo(() => {
    const layoutedNodes = calculateRadialLayout(nodes);
    return layoutedNodes.map(n => ({
      ...n,
      data: { ...n.data, onSelect: setSelectedNode },
    }));
  }, [nodes]);
  
  const flowEdges = useMemo(() => convertToFlowEdges(edges), [edges]);
  
  const [rfNodes, setRfNodes, onNodesChange] = useNodesState(flowNodes);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState(flowEdges);
  
  // Update nodes when store changes
  React.useEffect(() => {
    const layoutedNodes = calculateRadialLayout(nodes);
    setRfNodes(layoutedNodes.map(n => ({
      ...n,
      data: { ...n.data, onSelect: setSelectedNode },
    })));
    setRfEdges(convertToFlowEdges(edges));
  }, [nodes, edges, setRfNodes, setRfEdges]);
  
  if (!dealId || nodes.length === 0) {
    return (
      <div className={cn('flex flex-col items-center justify-center h-[500px] text-gray-500', className)}>
        <Building2 className="w-16 h-16 mb-4 opacity-50" />
        <p className="text-lg font-medium">No Deal Intelligence Yet</p>
        <p className="text-sm">Upload and extract documents in New Deal to build the graph</p>
      </div>
    );
  }
  
  return (
    <div className={cn('relative', className)}>
      {/* Header */}
      <div className="flex justify-between items-center mb-4 px-4">
        <div>
          <h2 className="text-xl font-bold">{dealName || 'Deal Intelligence Graph'}</h2>
          <p className="text-sm text-gray-500">
            {nodes.length} objects · {edges.length} relationships
          </p>
        </div>
        <div className="flex gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold" style={{ color: getPEScoreColor(peScore) }}>
              {peScore}
            </div>
            <div className="text-sm text-gray-500">PE Score</div>
          </div>
          {discrepancyCount > 0 && (
            <div className="text-center">
              <div className="text-3xl font-bold text-red-500">{discrepancyCount}</div>
              <div className="text-sm text-gray-500">Discrepancies</div>
            </div>
          )}
        </div>
      </div>
      
      {/* Graph */}
      <div className="h-[600px] w-full border rounded-lg bg-gray-50">
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          fitView
          attributionPosition="bottom-left"
          minZoom={0.3}
          maxZoom={1.5}
        >
          <Background color="#e5e7eb" gap={20} />
          <Controls />
          <MiniMap 
            nodeColor={(node) => NODE_COLORS[node.type as keyof typeof NODE_COLORS]?.bg || '#64748b'}
            maskColor="rgba(0,0,0,0.1)"
          />
        </ReactFlow>
        
        {/* Node Detail Panel */}
        <NodeDetailPanel node={selectedNode} onClose={() => setSelectedNode(null)} />
      </div>
      
      {/* Legend */}
      <div className="flex gap-6 mt-4 justify-center flex-wrap">
        {Object.entries(NODE_COLORS).map(([type, colors]) => (
          <div key={type} className="flex items-center gap-2">
            <div 
              className="w-4 h-4 rounded"
              style={{ backgroundColor: colors.bg }}
            />
            <span className="text-sm capitalize">{type}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DealOntologyGraph;
