/**
 * PIVT 2.0 Custom Node Components
 * React Flow node types with semantic zoom awareness
 */

import React, { memo, useMemo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { motion } from 'framer-motion';
import {
  Building2,
  FileText,
  Users,
  DollarSign,
  AlertTriangle,
  Check,
  Clock,
  AlertCircle,
  Briefcase,
} from 'lucide-react';
import { colors, typography, shadows, glass, getStatusColor, formatCurrency, getZoomLevel } from '../design-tokens';
import { OntologyNodeData, DealEntity, PartyEntity, DocumentEntity, MoneyFlowEntity, DiscrepancyEntity, FundEntity } from '../ontology-graph-store';
import { useOntologyGraphStore } from '../ontology-graph-store';

// ═══════════════════════════════════════════════════════════════
// SHARED STYLES
// ═══════════════════════════════════════════════════════════════

const baseNodeStyle: React.CSSProperties = {
  fontFamily: typography.fontFamily.primary,
  color: colors.text.primary,
  borderRadius: 16,
  transition: 'all 0.2s ease',
};

const handleStyle: React.CSSProperties = {
  width: 8,
  height: 8,
  background: colors.border.default,
  border: 'none',
};

// ═══════════════════════════════════════════════════════════════
// STATUS BADGE COMPONENT
// ═══════════════════════════════════════════════════════════════

const StatusBadge: React.FC<{ status: 'verified' | 'pending' | 'problem' | 'inactive' }> = ({ status }) => {
  const statusColors = getStatusColor(status);
  const labels = { verified: 'Verified', pending: 'Pending', problem: 'Issue', inactive: 'Inactive' };
  const icons = {
    verified: <Check size={10} />,
    pending: <Clock size={10} />,
    problem: <AlertCircle size={10} />,
    inactive: null,
  };

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '2px 8px',
        borderRadius: 9999,
        background: statusColors.bg,
        color: statusColors.base,
        fontSize: 11,
        fontWeight: 500,
      }}
    >
      {icons[status]}
      {labels[status]}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// FUND NODE
// ═══════════════════════════════════════════════════════════════

export const FundNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data.entity as FundEntity;
  const zoomLevel = useOntologyGraphStore((s) => s.zoomLevel);
  const currentZoom = getZoomLevel(zoomLevel);
  const isCompact = currentZoom === 'universe';

  const statusColors = getStatusColor(entity.status);

  if (isCompact) {
    // Compact circular node for universe view
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{
          width: 100,
          height: 100,
          borderRadius: '50%',
          background: colors.background.surface,
          border: `3px solid ${colors.entity.fund}`,
          boxShadow: selected ? shadows.node.selected : shadows.node.default,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <Handle type="target" position={Position.Top} style={{ ...handleStyle, opacity: 0 }} />
        <Briefcase size={20} color={colors.entity.fund} />
        <div style={{ fontSize: 11, fontWeight: 600, marginTop: 4, textAlign: 'center', padding: '0 8px' }}>
          {entity.displayName}
        </div>
        <Handle type="source" position={Position.Bottom} style={{ ...handleStyle, opacity: 0 }} />
      </motion.div>
    );
  }

  // Expanded fund node
  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        ...baseNodeStyle,
        width: 280,
        padding: 20,
        background: colors.background.surface,
        border: `1px solid ${colors.border.subtle}`,
        boxShadow: selected ? shadows.node.selected : shadows.node.default,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />
      
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: `${colors.entity.fund}20`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Briefcase size={20} color={colors.entity.fund} />
        </div>
        <div>
          <div style={{ fontSize: 11, color: colors.text.tertiary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Fund
          </div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{entity.displayName}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: colors.text.tertiary }}>Target Size</div>
          <div style={{ fontSize: 18, fontFamily: typography.fontFamily.mono, fontWeight: 500 }}>
            {formatCurrency(entity.targetSize, true)}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11, color: colors.text.tertiary }}>Deployed</div>
          <div style={{ fontSize: 18, fontFamily: typography.fontFamily.mono, fontWeight: 500, color: colors.status.success.base }}>
            {formatCurrency(entity.deployedCapital, true)}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <StatusBadge status={entity.status} />
        <div style={{ fontSize: 12, color: colors.text.secondary }}>
          {entity.dealCount} deals
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

FundNode.displayName = 'FundNode';

// ═══════════════════════════════════════════════════════════════
// DEAL NODE
// ═══════════════════════════════════════════════════════════════

export const DealNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data.entity as DealEntity;
  const zoomLevel = useOntologyGraphStore((s) => s.zoomLevel);
  const currentZoom = getZoomLevel(zoomLevel);
  const isCompact = currentZoom === 'universe' || currentZoom === 'fund';

  const statusColors = getStatusColor(entity.status);

  if (isCompact) {
    // Compact circular node
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{
          width: 120,
          height: 120,
          borderRadius: '50%',
          background: colors.background.surface,
          border: `3px solid ${statusColors.base}`,
          boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 20px ${statusColors.glow}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <Handle type="target" position={Position.Top} style={{ ...handleStyle, opacity: 0 }} />
        <div style={{ fontSize: 12, fontWeight: 600, textAlign: 'center', padding: '0 12px' }}>
          {entity.displayName}
        </div>
        <div style={{ fontSize: 14, fontFamily: typography.fontFamily.mono, color: colors.text.secondary, marginTop: 4 }}>
          {formatCurrency(entity.purchasePrice, true)}
        </div>
        <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: i < Math.ceil(entity.healthScore / 33) ? statusColors.base : colors.border.subtle,
              }}
            />
          ))}
        </div>
        <Handle type="source" position={Position.Bottom} style={{ ...handleStyle, opacity: 0 }} />
      </motion.div>
    );
  }

  // Expanded deal node (center card)
  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        ...baseNodeStyle,
        width: 360,
        padding: 24,
        background: colors.background.surface,
        border: `1px solid ${colors.border.subtle}`,
        boxShadow: selected ? shadows.node.selected : shadows.node.default,
        borderRadius: 24,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />

      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <div style={{ fontSize: 11, color: colors.text.tertiary, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
          {entity.stage.replace('_', ' ')}
        </div>
        <div style={{ fontSize: 20, fontWeight: 600 }}>{entity.displayName}</div>
      </div>

      {/* Purchase Price */}
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ fontSize: 32, fontFamily: typography.fontFamily.mono, fontWeight: 300 }}>
          {formatCurrency(entity.purchasePrice)}
        </div>
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <MetricPill label="Parties" value={entity.partyCount} status={entity.partyCount > 0 ? 'verified' : 'pending'} />
        <MetricPill label="Docs" value={`${entity.documentCount}`} status={entity.problemCount === 0 ? 'verified' : 'pending'} />
        <MetricPill label="Issues" value={entity.problemCount} status={entity.problemCount > 0 ? 'problem' : 'verified'} />
      </div>

      {/* Closing Info */}
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <div style={{ fontSize: 14, color: colors.text.secondary }}>
          Closing: {new Date(entity.targetCloseDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </div>
        <div style={{ fontSize: 13, fontFamily: typography.fontFamily.mono, color: colors.text.tertiary }}>
          ({entity.daysToClose} days)
        </div>
      </div>

      {/* Health Bar */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 11, color: colors.text.tertiary }}>Ready to Close</span>
          <span style={{ fontSize: 11, fontFamily: typography.fontFamily.mono, color: colors.text.secondary }}>{entity.healthScore}%</span>
        </div>
        <div style={{ height: 6, background: colors.background.hover, borderRadius: 3, overflow: 'hidden' }}>
          <div
            style={{
              width: `${entity.healthScore}%`,
              height: '100%',
              background: entity.healthScore >= 80 ? colors.status.success.base : entity.healthScore >= 50 ? colors.status.warning.base : colors.status.danger.base,
              borderRadius: 3,
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>

      {/* Action Button */}
      <button
        style={{
          width: '100%',
          padding: '10px 16px',
          background: 'transparent',
          border: `1px solid ${colors.border.default}`,
          borderRadius: 8,
          color: colors.text.primary,
          fontSize: 14,
          fontWeight: 500,
          cursor: 'pointer',
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = colors.background.hover;
          e.currentTarget.style.borderColor = colors.border.focus;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.borderColor = colors.border.default;
        }}
      >
        View Details
      </button>

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

DealNode.displayName = 'DealNode';

// ═══════════════════════════════════════════════════════════════
// METRIC PILL COMPONENT
// ═══════════════════════════════════════════════════════════════

const MetricPill: React.FC<{ label: string; value: string | number; status: 'verified' | 'pending' | 'problem' }> = ({
  label,
  value,
  status,
}) => {
  const statusColors = getStatusColor(status);
  const icons = {
    verified: <Check size={12} color={statusColors.base} />,
    pending: <Clock size={12} color={statusColors.base} />,
    problem: <AlertCircle size={12} color={statusColors.base} />,
  };

  return (
    <div
      style={{
        flex: 1,
        padding: '8px 12px',
        background: colors.background.elevated,
        borderRadius: 8,
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 2 }}>{value}</div>
      <div style={{ fontSize: 11, color: colors.text.tertiary }}>{label}</div>
      <div style={{ marginTop: 4 }}>{icons[status]}</div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// PARTY NODE
// ═══════════════════════════════════════════════════════════════

export const PartyNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data.entity as PartyEntity;
  const statusColors = getStatusColor(entity.status);

  const roleLabels: Record<string, string> = {
    buyer: 'BUYER',
    seller: 'SELLER',
    target: 'TARGET',
    escrow_agent: 'ESCROW',
    paying_agent: 'PAYING AGENT',
    buyer_counsel: 'BUYER COUNSEL',
    seller_counsel: 'SELLER COUNSEL',
    lender: 'LENDER',
    guarantor: 'GUARANTOR',
    indemnitor: 'INDEMNITOR',
  };

  const verificationChecks = [
    { key: 'kyc', label: 'KYC' },
    { key: 'bankAccount', label: 'Bank' },
    { key: 'signers', label: 'Signer' },
  ];

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        ...baseNodeStyle,
        width: 240,
        padding: 16,
        background: colors.background.surface,
        border: `1px solid ${statusColors.base}`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 12px ${statusColors.glow}`,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />

      {/* Header with role badge */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
        <div
          style={{
            padding: '4px 8px',
            background: `${colors.entity.party}20`,
            borderRadius: 4,
            fontSize: 10,
            fontWeight: 600,
            color: colors.entity.party,
            letterSpacing: '0.05em',
          }}
        >
          {roleLabels[entity.role] || entity.role.toUpperCase()}
        </div>
      </div>

      <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>{entity.displayName}</div>

      {/* Verification badges */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {verificationChecks.map(({ key, label }) => {
          const verified = entity.verificationStatus[key as keyof typeof entity.verificationStatus];
          return (
            <div
              key={key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                color: verified ? colors.status.success.base : colors.text.tertiary,
              }}
            >
              {verified ? <Check size={12} /> : <Clock size={12} />}
              {label}
            </div>
          );
        })}
      </div>

      <div style={{ borderTop: `1px solid ${colors.border.subtle}`, paddingTop: 12 }}>
        <div style={{ fontSize: 12, color: colors.text.secondary }}>{entity.jurisdiction}</div>
      </div>

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

PartyNode.displayName = 'PartyNode';

// ═══════════════════════════════════════════════════════════════
// DOCUMENT NODE
// ═══════════════════════════════════════════════════════════════

export const DocumentNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data.entity as DocumentEntity;
  const statusColors = getStatusColor(entity.status);

  const confidenceColor =
    entity.extractionConfidence >= 90
      ? colors.status.success.base
      : entity.extractionConfidence >= 70
      ? colors.status.warning.base
      : colors.status.danger.base;

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        ...baseNodeStyle,
        width: 200,
        padding: 16,
        background: colors.background.surface,
        border: `1px solid ${colors.border.subtle}`,
        boxShadow: selected ? shadows.node.selected : shadows.node.default,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: `${colors.entity.document}20`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <FileText size={16} color={colors.entity.document} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.3 }}>{entity.displayName}</div>
        </div>
      </div>

      {/* Confidence bar */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 11, color: colors.text.tertiary }}>Confidence</span>
          <span style={{ fontSize: 11, fontFamily: typography.fontFamily.mono, color: confidenceColor }}>
            {entity.extractionConfidence}%
          </span>
        </div>
        <div style={{ height: 4, background: colors.background.hover, borderRadius: 2, overflow: 'hidden' }}>
          <div
            style={{
              width: `${entity.extractionConfidence}%`,
              height: '100%',
              background: confidenceColor,
              borderRadius: 2,
            }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: colors.text.tertiary }}>
        <span>{entity.fieldCount} fields</span>
        {entity.discrepancyCount > 0 && (
          <span style={{ color: colors.status.danger.base }}>{entity.discrepancyCount} issues</span>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

DocumentNode.displayName = 'DocumentNode';

// ═══════════════════════════════════════════════════════════════
// MONEY FLOW NODE
// ═══════════════════════════════════════════════════════════════

export const MoneyNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data.entity as MoneyFlowEntity;
  const statusColors = getStatusColor(entity.status);

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        ...baseNodeStyle,
        width: 180,
        padding: 16,
        background: colors.background.surface,
        border: `1px solid ${colors.entity.money}`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 16px ${colors.entity.money}33`,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />
      <Handle type="target" position={Position.Left} style={handleStyle} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <DollarSign size={16} color={colors.entity.money} />
        <div style={{ fontSize: 11, color: colors.text.tertiary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {entity.purpose.replace('_', ' ')}
        </div>
      </div>

      <div style={{ fontSize: 20, fontFamily: typography.fontFamily.mono, fontWeight: 500, marginBottom: 8 }}>
        {formatCurrency(entity.amount, true)}
      </div>

      <StatusBadge status={entity.status} />

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
      <Handle type="source" position={Position.Right} style={handleStyle} />
    </motion.div>
  );
});

MoneyNode.displayName = 'MoneyNode';

// ═══════════════════════════════════════════════════════════════
// DISCREPANCY NODE
// ═══════════════════════════════════════════════════════════════

export const DiscrepancyNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data.entity as DiscrepancyEntity;

  const severityColors = {
    low: colors.status.info,
    medium: colors.status.warning,
    high: colors.status.danger,
    critical: colors.status.danger,
  };
  const sev = severityColors[entity.severity];

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        ...baseNodeStyle,
        width: 220,
        padding: 16,
        background: colors.background.surface,
        border: `2px solid ${sev.base}`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 20px ${sev.glow}`,
      }}
    >
      <Handle type="target" position={Position.Left} style={handleStyle} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <AlertTriangle size={16} color={sev.base} />
        <div
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: sev.base,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {entity.severity}
        </div>
      </div>

      <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 8 }}>{entity.displayName}</div>

      <div style={{ fontSize: 12, color: colors.text.secondary, marginBottom: 8 }}>{entity.impact}</div>

      <div style={{ display: 'flex', gap: 8, fontSize: 11 }}>
        <div style={{ flex: 1, padding: 8, background: colors.background.elevated, borderRadius: 6 }}>
          <div style={{ color: colors.text.tertiary, marginBottom: 2 }}>{entity.sourceAName}</div>
          <div style={{ fontFamily: typography.fontFamily.mono }}>{entity.sourceAValue}</div>
        </div>
        <div style={{ flex: 1, padding: 8, background: colors.background.elevated, borderRadius: 6 }}>
          <div style={{ color: colors.text.tertiary, marginBottom: 2 }}>{entity.sourceBName}</div>
          <div style={{ fontFamily: typography.fontFamily.mono }}>{entity.sourceBValue}</div>
        </div>
      </div>

      <Handle type="source" position={Position.Right} style={handleStyle} />
    </motion.div>
  );
});

DiscrepancyNode.displayName = 'DiscrepancyNode';

// ═══════════════════════════════════════════════════════════════
// NODE TYPES EXPORT
// ═══════════════════════════════════════════════════════════════

export const nodeTypes = {
  fundNode: FundNode,
  dealNode: DealNode,
  partyNode: PartyNode,
  documentNode: DocumentNode,
  moneyNode: MoneyNode,
  discrepancyNode: DiscrepancyNode,
};
