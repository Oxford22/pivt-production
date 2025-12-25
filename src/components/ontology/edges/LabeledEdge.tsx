import React from 'react';
import { BaseEdge, getBezierPath, EdgeLabelRenderer } from '@xyflow/react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface LabeledEdgeData {
  label?: string;
  animated?: boolean;
  color?: string;
}

interface LabeledEdgeProps {
  id: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: any;
  targetPosition: any;
  data?: LabeledEdgeData;
  style?: React.CSSProperties;
  selected?: boolean;
}

export const LabeledEdge: React.FC<LabeledEdgeProps> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  style,
  selected,
}) => {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const edgeColor = data?.color || '#64748b';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          ...style,
          stroke: selected ? '#22d3ee' : edgeColor,
          strokeWidth: selected ? 2 : 1.5,
        }}
      />
      
      {/* Animated particles for money flow */}
      {data?.animated && (
        <motion.circle
          r={3}
          fill="#22c55e"
          filter="url(#glow)"
          initial={{ offsetDistance: '0%' }}
          animate={{ offsetDistance: '100%' }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{
            offsetPath: `path("${edgePath}")`,
          }}
        />
      )}

      {/* Edge Label */}
      {data?.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
            }}
            className={cn(
              "px-2 py-0.5 rounded-full",
              "bg-slate-900/90 backdrop-blur-sm",
              "border border-slate-700/50",
              "text-[9px] font-mono text-slate-400",
              "whitespace-nowrap",
              selected && "border-cyan-500/50 text-cyan-400"
            )}
          >
            --{data.label}--&gt;
          </div>
        </EdgeLabelRenderer>
      )}

      {/* SVG Filter for glow effect */}
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </>
  );
};

// Animated money flow edge
export const MoneyFlowEdge: React.FC<LabeledEdgeProps> = (props) => {
  return <LabeledEdge {...props} data={{ ...props.data, animated: true, color: '#22c55e' }} />;
};

// Risk edge (red, pulsing)
export const RiskEdge: React.FC<LabeledEdgeProps> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  style,
  selected,
}) => {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <motion.path
        id={id}
        d={edgePath}
        fill="none"
        strokeWidth={2}
        stroke="#ef4444"
        strokeDasharray="5,5"
        animate={{ opacity: [1, 0.5, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={style}
      />
      
      {data?.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
            }}
            className="px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/50 text-[9px] font-mono text-red-400 whitespace-nowrap"
          >
            --{data.label}--&gt;
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
};

// Export edge types map for React Flow
export const palantirEdgeTypes = {
  labeled: LabeledEdge,
  moneyFlow: MoneyFlowEdge,
  risk: RiskEdge,
};
