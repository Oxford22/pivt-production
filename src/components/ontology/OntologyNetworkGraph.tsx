import { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

// High contrast color palette
const C = {
  bg: '#FFFFFF',
  bgAlt: '#FAFAFA',
  black: '#000000',
  text: '#0A0A0A',
  textMuted: '#4A4A4A',
  lineFaint: '#CCCCCC',
  blue: '#2563EB',
  purple: '#7C3AED',
  teal: '#0D9488',
  orange: '#EA580C',
  red: '#DC2626',
  green: '#16A34A',
};

// Node types
export type NodeType = 'query' | 'action' | 'function' | 'model' | 'object' | 'data';

// Node icon mapping
const getNodeIcon = (type: NodeType): string => {
  const icons: Record<NodeType, string> = {
    query: '⬡',
    action: '→',
    function: 'fx',
    model: '⚙',
    object: '◆',
    data: '▣',
  };
  return icons[type] || '●';
};

// Network node interface
export interface NetworkNode {
  id: string;
  x: number;
  y: number;
  label: string;
  type: NodeType;
  size?: 'small' | 'normal' | 'large';
  connections?: number;
  group?: string;
}

// Connection interface
export interface NetworkConnection {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  curved?: boolean;
}

// SVG Node Component
interface NodeProps {
  node: NetworkNode;
  selected: boolean;
  onClick: () => void;
  highlighted?: boolean;
}

function GraphNode({ node, selected, onClick, highlighted }: NodeProps) {
  const { x, y, label, type, size = 'normal' } = node;
  const r = size === 'large' ? 22 : size === 'small' ? 12 : 16;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={onClick}
      style={{ cursor: 'pointer' }}
      className="transition-transform"
    >
      {/* Highlight ring */}
      {highlighted && (
        <circle
          r={r + 10}
          fill="none"
          stroke={C.blue}
          strokeWidth="2"
          strokeDasharray="4,4"
          className="animate-pulse"
        />
      )}

      {/* Connection indicator */}
      {node.connections && node.connections > 0 && (
        <circle r={r + 8} fill="none" stroke={C.lineFaint} strokeWidth="1" strokeDasharray="2,2" />
      )}

      {/* Main circle */}
      <circle
        r={r}
        fill={selected ? C.black : C.bg}
        stroke={C.black}
        strokeWidth={selected ? 3 : 2}
        className="transition-all"
      />

      {/* Icon */}
      <text
        y={r > 16 ? 5 : 4}
        textAnchor="middle"
        fontSize={r > 16 ? 12 : 10}
        fontStyle={type === 'function' ? 'italic' : 'normal'}
        fontWeight="700"
        fill={selected ? C.bg : C.black}
      >
        {getNodeIcon(type)}
      </text>

      {/* Label */}
      <g transform={`translate(0, ${r + 14})`}>
        <rect
          x={-label.length * 3.5 - 8}
          y="-9"
          width={label.length * 7 + 16}
          height="18"
          rx="9"
          fill={C.bg}
          stroke={C.black}
          strokeWidth="1.5"
        />
        <text
          textAnchor="middle"
          y="4"
          fontSize="9"
          fontWeight="800"
          fill={C.black}
          letterSpacing="0.5"
        >
          {label}
        </text>
      </g>
    </g>
  );
}

// SVG Connection Line Component
interface ConnectionLineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
  curved?: boolean;
  dashed?: boolean;
  highlighted?: boolean;
}

function ConnectionLine({ x1, y1, x2, y2, label, curved = false, dashed = false, highlighted }: ConnectionLineProps) {
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;

  const path = curved
    ? `M${x1},${y1} Q${midX},${midY - 30} ${x2},${y2}`
    : `M${x1},${y1} L${x2},${y2}`;

  return (
    <g>
      <path
        d={path}
        fill="none"
        stroke={highlighted ? C.blue : C.black}
        strokeWidth={highlighted ? 2.5 : 1.5}
        strokeDasharray={dashed ? '4,4' : 'none'}
        className="transition-all"
      />
      {label && (
        <g transform={`translate(${midX}, ${midY - 5})`}>
          <rect x="-20" y="-9" width="40" height="18" rx="3" fill={C.bg} stroke={C.lineFaint} strokeWidth="1" />
          <text textAnchor="middle" y="4" fontSize="8" fontWeight="700" fill={C.textMuted}>
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

// Data Flow Chevrons Component
interface DataFlowProps {
  x: number;
  y: number;
  direction?: 'right' | 'left' | 'down' | 'up';
  length?: number;
}

function DataFlow({ x, y, direction = 'right', length = 4 }: DataFlowProps) {
  const chevrons = Array.from({ length }, (_, i) => i);
  const dx = direction === 'right' ? 10 : direction === 'left' ? -10 : 0;
  const dy = direction === 'down' ? 10 : direction === 'up' ? -10 : 0;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {chevrons.map((i) => {
        const rotation =
          direction === 'right' ? 0 : direction === 'left' ? 180 : direction === 'down' ? 90 : -90;
        return (
          <polygon
            key={i}
            points="-4,-5 4,0 -4,5"
            fill={C.black}
            opacity={0.3 + i * 0.2}
            transform={`translate(${i * dx}, ${i * dy}) rotate(${rotation})`}
          />
        );
      })}
    </g>
  );
}

// Central Hub Component
interface CentralHubProps {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  description?: string;
}

function CentralHub({ x, y, title, subtitle, description }: CentralHubProps) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle r="70" fill={C.bg} stroke={C.black} strokeWidth="3" />
      <circle r="55" fill={C.bg} stroke={C.black} strokeWidth="1.5" />
      <text y="-12" textAnchor="middle" fontSize="18" fontWeight="900" fill={C.black}>
        {title}
      </text>
      <text y="8" textAnchor="middle" fontSize="14" fontWeight="700" fill={C.black}>
        {subtitle}
      </text>
      {description && (
        <text y="28" textAnchor="middle" fontSize="10" fontWeight="500" fill={C.textMuted}>
          {description}
        </text>
      )}
    </g>
  );
}

// Object Card in SVG
interface ObjectCardSVGProps {
  x: number;
  y: number;
  name: string;
  color: string;
  selected: boolean;
  onClick: () => void;
}

function ObjectCardSVG({ x, y, name, color, selected, onClick }: ObjectCardSVGProps) {
  return (
    <g transform={`translate(${x}, ${y})`} onClick={onClick} style={{ cursor: 'pointer' }}>
      <rect
        width="140"
        height="100"
        rx="4"
        fill={C.bg}
        stroke={selected ? color : C.black}
        strokeWidth={selected ? 3 : 1.5}
        className="transition-all"
      />
      {/* Header */}
      <rect width="140" height="26" rx="4" fill={C.bgAlt} />
      <rect y="22" width="140" height="4" fill={C.bgAlt} />
      <text x="70" y="17" textAnchor="middle" fontSize="12" fontWeight="800" fill={C.black}>
        {name}
      </text>

      {/* Properties list */}
      {[
        { icon: '≡', label: 'Properties' },
        { icon: 'fx', label: 'Functions' },
        { icon: '→', label: 'Actions' },
        { icon: '⟳', label: 'Automations' },
      ].map((item, i) => (
        <g key={item.label} transform={`translate(12, ${34 + i * 16})`}>
          <text x="0" y="10" fontSize="11" fontWeight="600" fill={C.textMuted}>
            {item.icon}
          </text>
          <text x="20" y="10" fontSize="10" fontWeight="500" fill={C.textMuted}>
            {item.label}
          </text>
        </g>
      ))}
    </g>
  );
}

// Legend Component
interface LegendProps {
  x: number;
  y: number;
}

function Legend({ x, y }: LegendProps) {
  const items: { type: NodeType; label: string }[] = [
    { type: 'query', label: 'Query' },
    { type: 'action', label: 'Action' },
    { type: 'function', label: 'Function' },
    { type: 'data', label: 'Data Source' },
  ];

  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="-10" y="-10" width="440" height="60" rx="4" fill={C.bgAlt} stroke={C.black} strokeWidth="1.5" />
      {items.map((item, i) => (
        <g key={item.type} transform={`translate(${i * 105 + 20}, 15)`}>
          <circle r="14" fill={C.bg} stroke={C.black} strokeWidth="2" />
          <text
            y="5"
            textAnchor="middle"
            fontSize="10"
            fontStyle={item.type === 'function' ? 'italic' : 'normal'}
            fontWeight="700"
            fill={C.black}
          >
            {getNodeIcon(item.type)}
          </text>
          <text y="36" textAnchor="middle" fontSize="10" fontWeight="600" fill={C.textMuted}>
            {item.label}
          </text>
        </g>
      ))}
    </g>
  );
}

// Stats Component
interface StatsProps {
  x: number;
  y: number;
  objects: number;
  links: number;
}

function Stats({ x, y, objects, links }: StatsProps) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="-10" y="-10" width="200" height="60" rx="4" fill={C.bgAlt} stroke={C.black} strokeWidth="1.5" />
      <text x="90" y="12" textAnchor="middle" fontSize="12" fontWeight="800" fill={C.black}>
        ONTOLOGY STATS
      </text>
      <text x="40" y="38" fontSize="11" fontWeight="600" fill={C.textMuted}>
        Objects: {objects}
      </text>
      <text x="130" y="38" fontSize="11" fontWeight="600" fill={C.textMuted}>
        Links: {links}
      </text>
    </g>
  );
}

// Main Network Graph Component
interface OntologyNetworkGraphProps {
  nodes: NetworkNode[];
  connections: NetworkConnection[];
  objectCards?: { name: string; color: string; x: number; y: number }[];
  selectedNode?: string | null;
  onNodeSelect?: (nodeId: string | null) => void;
  showHub?: boolean;
  hubTitle?: string;
  hubSubtitle?: string;
  hubDescription?: string;
  showLegend?: boolean;
  showStats?: boolean;
  totalObjects?: number;
  totalLinks?: number;
  width?: number;
  height?: number;
  className?: string;
}

export function OntologyNetworkGraph({
  nodes,
  connections,
  objectCards = [],
  selectedNode,
  onNodeSelect,
  showHub = true,
  hubTitle = 'PIVT',
  hubSubtitle = 'ONTOLOGY',
  hubDescription = 'Private Capital',
  showLegend = true,
  showStats = true,
  totalObjects = 847,
  totalLinks = 1204,
  width = 1200,
  height = 700,
  className,
}: OntologyNetworkGraphProps) {
  const getNodeById = useCallback((id: string) => nodes.find((n) => n.id === id), [nodes]);

  // Find connected nodes for highlighting
  const connectedNodes = useMemo(() => {
    if (!selectedNode) return new Set<string>();
    const connected = new Set<string>();
    connections.forEach((conn) => {
      if (conn.from === selectedNode) connected.add(conn.to);
      if (conn.to === selectedNode) connected.add(conn.from);
    });
    return connected;
  }, [selectedNode, connections]);

  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn('block', className)}
    >
      {/* Grid pattern */}
      <defs>
        <pattern id="ontology-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke={C.lineFaint} strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#ontology-grid)" opacity="0.5" />

      {/* Connection lines */}
      {connections.map((conn, i) => {
        const from = getNodeById(conn.from);
        const to = getNodeById(conn.to);
        if (!from || !to) return null;
        const isHighlighted =
          selectedNode && (conn.from === selectedNode || conn.to === selectedNode);
        return (
          <ConnectionLine
            key={i}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            label={conn.label}
            dashed={conn.dashed}
            curved={conn.curved}
            highlighted={isHighlighted}
          />
        );
      })}

      {/* Central Hub */}
      {showHub && (
        <>
          <CentralHub
            x={width / 2}
            y={280}
            title={hubTitle}
            subtitle={hubSubtitle}
            description={hubDescription}
          />
          {/* Hub connections to main query nodes */}
          {nodes
            .filter((n) => n.type === 'query' || n.id === 'call-wire')
            .map((node) => (
              <line
                key={`hub-${node.id}`}
                x1={width / 2}
                y1={280}
                x2={node.x}
                y2={node.y}
                stroke={C.lineFaint}
                strokeWidth="1.5"
                strokeDasharray="4,4"
              />
            ))}
        </>
      )}

      {/* Object Cards */}
      {objectCards.map((card, i) => (
        <ObjectCardSVG
          key={i}
          x={card.x}
          y={card.y}
          name={card.name}
          color={card.color}
          selected={selectedNode === card.name.toLowerCase()}
          onClick={() => onNodeSelect?.(selectedNode === card.name.toLowerCase() ? null : card.name.toLowerCase())}
        />
      ))}

      {/* Data flow indicators */}
      <DataFlow x={140} y={80} direction="right" />
      <DataFlow x={140} y={140} direction="right" />
      <DataFlow x={width - 160} y={80} direction="left" />
      <DataFlow x={width - 160} y={140} direction="left" />
      <DataFlow x={width / 2} y={570} direction="down" />

      {/* Network Nodes */}
      {nodes.map((node) => (
        <GraphNode
          key={node.id}
          node={node}
          selected={selectedNode === node.id}
          highlighted={connectedNodes.has(node.id)}
          onClick={() => onNodeSelect?.(selectedNode === node.id ? null : node.id)}
        />
      ))}

      {/* Legend */}
      {showLegend && <Legend x={40} y={height - 80} />}

      {/* Stats */}
      {showStats && <Stats x={width - 220} y={height - 80} objects={totalObjects} links={totalLinks} />}
    </svg>
  );
}

// Default node configuration for PIVT ontology
export const defaultPIVTNodes: NetworkNode[] = [
  // Top cluster - Deal entry
  { id: 'query-deal', x: 600, y: 60, label: 'QUERY DEAL', type: 'query' },
  { id: 'ingest-data', x: 480, y: 100, label: 'INGEST DATA', type: 'action' },
  { id: 'validate-schema', x: 720, y: 100, label: 'VALIDATE', type: 'function' },

  // Left cluster - Party operations
  { id: 'query-party', x: 180, y: 180, label: 'QUERY PARTY', type: 'query' },
  { id: 'call-kyc', x: 80, y: 240, label: 'CALL KYC', type: 'function' },
  { id: 'verify-bank', x: 180, y: 280, label: 'VERIFY BANK', type: 'function' },
  { id: 'resolve-blocker', x: 280, y: 240, label: 'RESOLVE', type: 'action' },

  // Right cluster - Amount operations
  { id: 'query-amount', x: 1020, y: 180, label: 'QUERY AMOUNT', type: 'query' },
  { id: 'calc-waterfall', x: 920, y: 240, label: 'CALC WATERFALL', type: 'function' },
  { id: 'calc-tax', x: 1020, y: 280, label: 'CALC TAX', type: 'function' },
  { id: 'execute-payment', x: 1120, y: 240, label: 'EXECUTE', type: 'action' },

  // Middle cluster - Document operations
  { id: 'query-doc', x: 420, y: 320, label: 'QUERY DOC', type: 'query' },
  { id: 'parse-captable', x: 340, y: 380, label: 'PARSE CAP', type: 'function' },
  { id: 'gen-report', x: 500, y: 380, label: 'GEN REPORT', type: 'function' },

  // Middle cluster - Verification
  { id: 'query-verify', x: 780, y: 320, label: 'QUERY VERIFY', type: 'query' },
  { id: 'check-compliance', x: 700, y: 380, label: 'COMPLIANCE', type: 'function' },
  { id: 'audit-trail', x: 860, y: 380, label: 'AUDIT TRAIL', type: 'function' },

  // Bottom cluster - Execution
  { id: 'propose-action', x: 480, y: 480, label: 'PROPOSE', type: 'action' },
  { id: 'call-wire', x: 600, y: 520, label: 'CALL WIRE', type: 'function' },
  { id: 'task-notify', x: 720, y: 480, label: 'NOTIFY', type: 'action' },

  // Data source nodes
  { id: 'src-captable', x: 100, y: 80, label: 'CAP TABLE', type: 'data' },
  { id: 'src-spa', x: 100, y: 140, label: 'SPA', type: 'data' },
  { id: 'src-banking', x: 1100, y: 80, label: 'BANKING', type: 'data' },
  { id: 'src-escrow', x: 1100, y: 140, label: 'ESCROW', type: 'data' },
];

// Default connections for PIVT ontology
export const defaultPIVTConnections: NetworkConnection[] = [
  // Top flow
  { from: 'src-captable', to: 'ingest-data' },
  { from: 'src-spa', to: 'ingest-data' },
  { from: 'src-banking', to: 'validate-schema' },
  { from: 'src-escrow', to: 'validate-schema' },
  { from: 'ingest-data', to: 'query-deal' },
  { from: 'validate-schema', to: 'query-deal' },

  // Deal to clusters
  { from: 'query-deal', to: 'query-party' },
  { from: 'query-deal', to: 'query-amount' },
  { from: 'query-deal', to: 'query-doc' },
  { from: 'query-deal', to: 'query-verify' },

  // Party cluster
  { from: 'query-party', to: 'call-kyc' },
  { from: 'query-party', to: 'verify-bank' },
  { from: 'query-party', to: 'resolve-blocker' },
  { from: 'call-kyc', to: 'resolve-blocker' },
  { from: 'verify-bank', to: 'resolve-blocker' },

  // Amount cluster
  { from: 'query-amount', to: 'calc-waterfall' },
  { from: 'query-amount', to: 'calc-tax' },
  { from: 'query-amount', to: 'execute-payment' },
  { from: 'calc-waterfall', to: 'execute-payment' },
  { from: 'calc-tax', to: 'execute-payment' },

  // Doc cluster
  { from: 'query-doc', to: 'parse-captable' },
  { from: 'query-doc', to: 'gen-report' },
  { from: 'parse-captable', to: 'calc-waterfall' },

  // Verify cluster
  { from: 'query-verify', to: 'check-compliance' },
  { from: 'query-verify', to: 'audit-trail' },
  { from: 'check-compliance', to: 'execute-payment' },

  // Bottom execution
  { from: 'resolve-blocker', to: 'propose-action' },
  { from: 'propose-action', to: 'call-wire' },
  { from: 'call-wire', to: 'task-notify' },
  { from: 'execute-payment', to: 'task-notify' },
  { from: 'gen-report', to: 'propose-action' },
  { from: 'audit-trail', to: 'task-notify' },
];

// Default object cards for PIVT ontology
export const defaultPIVTObjectCards = [
  { name: 'Deal', color: '#7C3AED', x: 40, y: 400 },
  { name: 'Party', color: '#2563EB', x: 200, y: 450 },
  { name: 'Amount', color: '#0D9488', x: 360, y: 550 },
  { name: 'Document', color: '#EA580C', x: 700, y: 550 },
  { name: 'Verification', color: '#16A34A', x: 860, y: 450 },
  { name: 'Payment', color: '#7C3AED', x: 1020, y: 400 },
];

export default OntologyNetworkGraph;
