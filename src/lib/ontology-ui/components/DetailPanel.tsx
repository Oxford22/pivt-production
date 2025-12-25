/**
 * PIVT 2.0 Detail Panel
 * Slide-in panel showing entity details
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ArrowLeft,
  Check,
  Clock,
  AlertCircle,
  FileText,
  Users,
  DollarSign,
  Building2,
  ExternalLink,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { colors, typography, layout, shadows, animations } from '../design-tokens';
import {
  useOntologyGraphStore,
  AnyEntity,
  DealEntity,
  PartyEntity,
  DocumentEntity,
  MoneyFlowEntity,
  DiscrepancyEntity,
  FundEntity,
} from '../ontology-graph-store';
import { formatCurrency, getStatusColor, getEntityColor } from '../design-tokens';

export const DetailPanel: React.FC = () => {
  const { detailPanelEntityId, closeDetailPanel, getEntity, getConnectedEntities, focusEntity } = useOntologyGraphStore();

  const entity = detailPanelEntityId ? getEntity(detailPanelEntityId) : null;
  const connectedEntities = detailPanelEntityId ? getConnectedEntities(detailPanelEntityId) : [];

  return (
    <AnimatePresence>
      {entity && (
        <motion.div
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
          style={{
            position: 'fixed',
            top: layout.headerHeight,
            right: 0,
            bottom: 0,
            width: layout.detailPanelWidth,
            background: colors.background.surface,
            borderLeft: `1px solid ${colors.border.subtle}`,
            boxShadow: '-8px 0 24px rgba(0, 0, 0, 0.4)',
            zIndex: 95,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              height: 56,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 16px',
              borderBottom: `1px solid ${colors.border.subtle}`,
            }}
          >
            <button
              onClick={closeDetailPanel}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                background: 'transparent',
                border: 'none',
                color: colors.text.secondary,
                cursor: 'pointer',
                fontSize: 14,
                padding: '8px 0',
              }}
            >
              <ArrowLeft size={16} />
              Back
            </button>
            <button
              onClick={closeDetailPanel}
              style={{
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'transparent',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                color: colors.text.secondary,
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
            {/* Entity Card (Hero) */}
            <EntityHeroCard entity={entity} />

            {/* Entity-specific content */}
            {entity.type === 'party' && <PartyDetails entity={entity as PartyEntity} />}
            {entity.type === 'deal' && <DealDetails entity={entity as DealEntity} />}
            {entity.type === 'document' && <DocumentDetails entity={entity as DocumentEntity} />}
            {entity.type === 'money_flow' && <MoneyFlowDetails entity={entity as MoneyFlowEntity} />}
            {entity.type === 'discrepancy' && <DiscrepancyDetails entity={entity as DiscrepancyEntity} />}

            {/* Connected Entities */}
            {connectedEntities.length > 0 && (
              <Section title="Connected Entities">
                {connectedEntities.slice(0, 5).map((connected) => (
                  <ConnectedEntityCard
                    key={connected.id}
                    entity={connected}
                    onClick={() => {
                      focusEntity(connected.id);
                      closeDetailPanel();
                    }}
                  />
                ))}
                {connectedEntities.length > 5 && (
                  <div style={{ fontSize: 13, color: colors.text.tertiary, marginTop: 8 }}>
                    + {connectedEntities.length - 5} more connections
                  </div>
                )}
              </Section>
            )}

            {/* Actions */}
            <Section title="Actions">
              <ActionButton primary label="View in Graph" onClick={() => {
                focusEntity(entity.id);
                closeDetailPanel();
              }} />
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <ActionButton label="Edit" onClick={() => {}} />
                <ActionButton label="Export" onClick={() => {}} />
              </div>
            </Section>

            {/* Activity */}
            <CollapsibleSection title="Activity" count={12}>
              <div style={{ fontSize: 13, color: colors.text.secondary }}>
                Last updated {new Date(entity.updatedAt).toLocaleDateString()}
              </div>
            </CollapsibleSection>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// ═══════════════════════════════════════════════════════════════
// ENTITY HERO CARD
// ═══════════════════════════════════════════════════════════════

const EntityHeroCard: React.FC<{ entity: AnyEntity }> = ({ entity }) => {
  const statusColors = getStatusColor(entity.status);
  const entityColor = getEntityColor(entity.type as any);

  const typeLabels: Record<string, string> = {
    fund: 'Fund',
    deal: 'Deal',
    party: 'Party',
    document: 'Document',
    money_flow: 'Money Flow',
    discrepancy: 'Discrepancy',
  };

  return (
    <div
      style={{
        padding: 20,
        background: colors.background.elevated,
        borderRadius: 16,
        border: `1px solid ${colors.border.subtle}`,
        marginBottom: 24,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: `${entityColor}20`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {entity.type === 'party' && <Users size={24} color={entityColor} />}
          {entity.type === 'deal' && <FileText size={24} color={entityColor} />}
          {entity.type === 'document' && <FileText size={24} color={entityColor} />}
          {entity.type === 'money_flow' && <DollarSign size={24} color={entityColor} />}
          {entity.type === 'discrepancy' && <AlertCircle size={24} color={entityColor} />}
          {entity.type === 'fund' && <Building2 size={24} color={entityColor} />}
        </div>
        <div>
          <div style={{ fontSize: 11, color: colors.text.tertiary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {typeLabels[entity.type] || entity.type}
          </div>
          <div style={{ fontSize: 18, fontWeight: 600 }}>{entity.displayName}</div>
        </div>
      </div>

      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          borderRadius: 9999,
          background: statusColors.bg,
          color: statusColors.base,
          fontSize: 12,
          fontWeight: 500,
        }}
      >
        {entity.status === 'verified' && <Check size={12} />}
        {entity.status === 'pending' && <Clock size={12} />}
        {entity.status === 'problem' && <AlertCircle size={12} />}
        {entity.status === 'verified' ? 'Verified' : entity.status === 'pending' ? 'Pending' : 'Issue'}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// ENTITY-SPECIFIC DETAILS
// ═══════════════════════════════════════════════════════════════

const PartyDetails: React.FC<{ entity: PartyEntity }> = ({ entity }) => {
  const checks = [
    { key: 'kyc', label: 'KYC Complete', verified: entity.verificationStatus.kyc },
    { key: 'bankAccount', label: 'Bank Account Confirmed', verified: entity.verificationStatus.bankAccount },
    { key: 'signers', label: 'Authorized Signers', verified: entity.verificationStatus.signers },
    { key: 'wireInstructions', label: 'Wire Instructions Validated', verified: entity.verificationStatus.wireInstructions },
    { key: 'taxDocuments', label: 'Tax Documents', verified: entity.verificationStatus.taxDocuments },
  ];

  return (
    <Section title="Verification Status">
      {checks.map(({ key, label, verified }) => (
        <div
          key={key}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 0',
            borderBottom: `1px solid ${colors.border.subtle}`,
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              background: verified ? colors.status.success.bg : colors.background.hover,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {verified ? (
              <Check size={14} color={colors.status.success.base} />
            ) : (
              <Clock size={14} color={colors.text.tertiary} />
            )}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, color: verified ? colors.text.primary : colors.text.secondary }}>{label}</div>
          </div>
        </div>
      ))}
    </Section>
  );
};

const DealDetails: React.FC<{ entity: DealEntity }> = ({ entity }) => {
  return (
    <>
      <Section title="Deal Information">
        <InfoRow label="Purchase Price" value={formatCurrency(entity.purchasePrice)} />
        <InfoRow label="Stage" value={entity.stage.replace('_', ' ')} />
        <InfoRow label="Target Close" value={new Date(entity.targetCloseDate).toLocaleDateString()} />
        <InfoRow label="Days to Close" value={`${entity.daysToClose} days`} />
        <InfoRow label="Health Score" value={`${entity.healthScore}%`} />
      </Section>

      <Section title="Summary">
        <div style={{ display: 'flex', gap: 12 }}>
          <StatCard label="Parties" value={entity.partyCount} />
          <StatCard label="Documents" value={entity.documentCount} />
          <StatCard label="Issues" value={entity.problemCount} danger={entity.problemCount > 0} />
        </div>
      </Section>
    </>
  );
};

const DocumentDetails: React.FC<{ entity: DocumentEntity }> = ({ entity }) => {
  return (
    <Section title="Document Information">
      <InfoRow label="File Name" value={entity.fileName} />
      <InfoRow label="Type" value={entity.documentType.replace('_', ' ')} />
      <InfoRow label="Pages" value={`${entity.pageCount} pages`} />
      <InfoRow label="Extraction Status" value={entity.extractionStatus} />
      <InfoRow label="Confidence" value={`${entity.extractionConfidence}%`} />
      <InfoRow label="Fields Extracted" value={`${entity.fieldCount} fields`} />
      {entity.discrepancyCount > 0 && (
        <InfoRow label="Discrepancies" value={`${entity.discrepancyCount} issues`} danger />
      )}
    </Section>
  );
};

const MoneyFlowDetails: React.FC<{ entity: MoneyFlowEntity }> = ({ entity }) => {
  return (
    <Section title="Payment Information">
      <InfoRow label="Amount" value={formatCurrency(entity.amount)} />
      <InfoRow label="Purpose" value={entity.purpose.replace('_', ' ')} />
      <InfoRow label="Method" value={entity.paymentMethod.toUpperCase()} />
      <InfoRow label="Status" value={entity.flowStatus} />
      <InfoRow label="Priority" value={`Tier ${entity.tier}`} />
    </Section>
  );
};

const DiscrepancyDetails: React.FC<{ entity: DiscrepancyEntity }> = ({ entity }) => {
  return (
    <>
      <Section title="Discrepancy Details">
        <InfoRow label="Field" value={entity.fieldName} />
        <InfoRow label="Severity" value={entity.severity.toUpperCase()} danger={entity.severity === 'critical' || entity.severity === 'high'} />
        <InfoRow label="Impact" value={entity.impact} />
      </Section>

      <Section title="Conflicting Values">
        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ flex: 1, padding: 12, background: colors.background.elevated, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: colors.text.tertiary, marginBottom: 4 }}>{entity.sourceAName}</div>
            <div style={{ fontSize: 14, fontFamily: typography.fontFamily.mono }}>{entity.sourceAValue}</div>
          </div>
          <div style={{ flex: 1, padding: 12, background: colors.background.elevated, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: colors.text.tertiary, marginBottom: 4 }}>{entity.sourceBName}</div>
            <div style={{ fontSize: 14, fontFamily: typography.fontFamily.mono }}>{entity.sourceBValue}</div>
          </div>
        </div>
      </Section>
    </>
  );
};

// ═══════════════════════════════════════════════════════════════
// HELPER COMPONENTS
// ═══════════════════════════════════════════════════════════════

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div style={{ marginBottom: 24 }}>
    <div
      style={{
        ...typography.overline,
        color: colors.text.tertiary,
        marginBottom: 12,
      }}
    >
      {title}
    </div>
    {children}
  </div>
);

const CollapsibleSection: React.FC<{ title: string; count?: number; children: React.ReactNode }> = ({
  title,
  count,
  children,
}) => {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div style={{ marginBottom: 24 }}>
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'transparent',
          border: 'none',
          padding: '8px 0',
          cursor: 'pointer',
          color: colors.text.secondary,
        }}
      >
        {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        <span style={{ ...typography.overline, color: colors.text.tertiary }}>{title}</span>
        {count && <span style={{ fontSize: 12, color: colors.text.tertiary }}>({count} events)</span>}
      </button>
      {expanded && <div style={{ paddingLeft: 24 }}>{children}</div>}
    </div>
  );
};

const InfoRow: React.FC<{ label: string; value: string; danger?: boolean }> = ({ label, value, danger }) => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      padding: '8px 0',
      borderBottom: `1px solid ${colors.border.subtle}`,
    }}
  >
    <span style={{ fontSize: 13, color: colors.text.tertiary }}>{label}</span>
    <span style={{ fontSize: 13, color: danger ? colors.status.danger.base : colors.text.primary, fontWeight: 500 }}>
      {value}
    </span>
  </div>
);

const StatCard: React.FC<{ label: string; value: number; danger?: boolean }> = ({ label, value, danger }) => (
  <div
    style={{
      flex: 1,
      padding: 12,
      background: colors.background.elevated,
      borderRadius: 8,
      textAlign: 'center',
    }}
  >
    <div style={{ fontSize: 20, fontWeight: 600, color: danger ? colors.status.danger.base : colors.text.primary }}>
      {value}
    </div>
    <div style={{ fontSize: 11, color: colors.text.tertiary }}>{label}</div>
  </div>
);

const ConnectedEntityCard: React.FC<{ entity: AnyEntity; onClick: () => void }> = ({ entity, onClick }) => {
  const entityColor = getEntityColor(entity.type as any);

  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        background: colors.background.elevated,
        border: `1px solid ${colors.border.subtle}`,
        borderRadius: 8,
        cursor: 'pointer',
        marginBottom: 8,
        textAlign: 'left',
        transition: 'all 0.15s ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = colors.border.default;
        e.currentTarget.style.background = colors.background.hover;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = colors.border.subtle;
        e.currentTarget.style.background = colors.background.elevated;
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: `${entityColor}20`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {entity.type === 'party' && <Users size={16} color={entityColor} />}
        {entity.type === 'deal' && <FileText size={16} color={entityColor} />}
        {entity.type === 'document' && <FileText size={16} color={entityColor} />}
        {entity.type === 'money_flow' && <DollarSign size={16} color={entityColor} />}
        {entity.type === 'discrepancy' && <AlertCircle size={16} color={entityColor} />}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: colors.text.primary }}>{entity.displayName}</div>
        <div style={{ fontSize: 11, color: colors.text.tertiary }}>{entity.type}</div>
      </div>
      <ChevronRight size={16} color={colors.text.tertiary} />
    </button>
  );
};

const ActionButton: React.FC<{ label: string; onClick: () => void; primary?: boolean }> = ({
  label,
  onClick,
  primary,
}) => (
  <button
    onClick={onClick}
    style={{
      flex: 1,
      padding: '10px 16px',
      background: primary ? colors.gradient.premium : 'transparent',
      border: primary ? 'none' : `1px solid ${colors.border.default}`,
      borderRadius: 8,
      color: colors.text.primary,
      fontSize: 14,
      fontWeight: 500,
      cursor: 'pointer',
      transition: 'all 0.15s ease',
    }}
  >
    {label}
  </button>
);
