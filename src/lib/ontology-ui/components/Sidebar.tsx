/**
 * PIVT 2.0 Context Rail (Sidebar)
 * Collapsible sidebar with context-aware navigation
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Briefcase,
  FileText,
  Users,
  DollarSign,
  AlertTriangle,
  Zap,
  Upload,
  CheckCircle,
  BarChart3,
  HelpCircle,
} from 'lucide-react';
import { colors, typography, layout, animations } from '../design-tokens';
import { useOntologyGraphStore, EntityType } from '../ontology-graph-store';

interface SidebarProps {
  expanded: boolean;
}

interface NavItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  badge?: number;
  type?: EntityType;
}

const mainNavItems: NavItem[] = [
  { id: 'universe', icon: <Home size={18} />, label: 'Universe' },
  { id: 'funds', icon: <Briefcase size={18} />, label: 'Funds', type: 'fund' },
  { id: 'deals', icon: <FileText size={18} />, label: 'Deals', type: 'deal' },
  { id: 'parties', icon: <Users size={18} />, label: 'Parties', type: 'party' },
  { id: 'documents', icon: <FileText size={18} />, label: 'Documents', type: 'document' },
  { id: 'money', icon: <DollarSign size={18} />, label: 'Money Flows', type: 'money_flow' },
  { id: 'problems', icon: <AlertTriangle size={18} />, label: 'Problems', type: 'discrepancy' },
];

const quickActions: NavItem[] = [
  { id: 'new-deal', icon: <Zap size={18} />, label: 'New Deal' },
  { id: 'upload', icon: <Upload size={18} />, label: 'Upload Documents' },
  { id: 'review', icon: <CheckCircle size={18} />, label: 'Review Pending' },
];

const bottomNav: NavItem[] = [
  { id: 'reports', icon: <BarChart3 size={18} />, label: 'Reports' },
  { id: 'help', icon: <HelpCircle size={18} />, label: 'Help' },
];

export const Sidebar: React.FC<SidebarProps> = ({ expanded }) => {
  const { getEntitiesByType, focusedEntityId, getEntity, selectEntity } = useOntologyGraphStore();

  // Get problem count for badge
  const problemCount = getEntitiesByType('discrepancy').filter((d) => d.status === 'problem').length;

  // Update nav items with counts
  const navItemsWithCounts = mainNavItems.map((item) => {
    if (item.id === 'problems') {
      return { ...item, badge: problemCount };
    }
    if (item.type) {
      const count = getEntitiesByType(item.type).length;
      return { ...item, badge: count > 0 ? count : undefined };
    }
    return item;
  });

  // Get context items based on focused entity
  const contextItems = React.useMemo(() => {
    if (!focusedEntityId) return [];
    const entity = getEntity(focusedEntityId);
    if (!entity) return [];

    // Return context-specific navigation based on entity type
    if (entity.type === 'deal') {
      return [
        { id: 'deal-overview', icon: <FileText size={18} />, label: 'Deal Overview' },
        { id: 'deal-parties', icon: <Users size={18} />, label: 'Parties', badge: 4 },
        { id: 'deal-docs', icon: <FileText size={18} />, label: 'Documents', badge: 12 },
        { id: 'deal-money', icon: <DollarSign size={18} />, label: 'Funds Flow' },
        { id: 'deal-conditions', icon: <CheckCircle size={18} />, label: 'Conditions', badge: 8 },
        { id: 'deal-issues', icon: <AlertTriangle size={18} />, label: 'Discrepancies', badge: 2 },
      ];
    }
    return [];
  }, [focusedEntityId, getEntity]);

  const width = expanded ? layout.sidebarExpanded : layout.sidebarCollapsed;

  return (
    <motion.aside
      initial={false}
      animate={{ width }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      style={{
        position: 'fixed',
        top: layout.headerHeight,
        left: 0,
        bottom: 0,
        background: colors.background.surface,
        borderRight: `1px solid ${colors.border.subtle}`,
        zIndex: 90,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Main Navigation */}
      <div style={{ flex: 1, padding: expanded ? '16px 12px' : '16px 8px', overflowY: 'auto' }}>
        {expanded && (
          <div
            style={{
              ...typography.overline,
              color: colors.text.tertiary,
              padding: '0 12px',
              marginBottom: 8,
            }}
          >
            Navigation
          </div>
        )}

        {navItemsWithCounts.map((item) => (
          <NavButton key={item.id} item={item} expanded={expanded} active={item.id === 'universe'} />
        ))}

        {/* Divider */}
        <div
          style={{
            height: 1,
            background: colors.border.subtle,
            margin: expanded ? '16px 12px' : '16px 8px',
          }}
        />

        {/* Quick Actions */}
        {expanded && (
          <div
            style={{
              ...typography.overline,
              color: colors.text.tertiary,
              padding: '0 12px',
              marginBottom: 8,
            }}
          >
            Quick Actions
          </div>
        )}

        {quickActions.map((item) => (
          <NavButton key={item.id} item={item} expanded={expanded} />
        ))}

        {/* Context Section */}
        {contextItems.length > 0 && (
          <>
            <div
              style={{
                height: 1,
                background: colors.border.subtle,
                margin: expanded ? '16px 12px' : '16px 8px',
              }}
            />

            {expanded && (
              <div
                style={{
                  ...typography.overline,
                  color: colors.text.tertiary,
                  padding: '0 12px',
                  marginBottom: 8,
                }}
              >
                Context
              </div>
            )}

            {contextItems.map((item) => (
              <NavButton key={item.id} item={item} expanded={expanded} />
            ))}
          </>
        )}
      </div>

      {/* Bottom Navigation */}
      <div style={{ padding: expanded ? '16px 12px' : '16px 8px', borderTop: `1px solid ${colors.border.subtle}` }}>
        {bottomNav.map((item) => (
          <NavButton key={item.id} item={item} expanded={expanded} />
        ))}
      </div>
    </motion.aside>
  );
};

// ═══════════════════════════════════════════════════════════════
// NAV BUTTON COMPONENT
// ═══════════════════════════════════════════════════════════════

interface NavButtonProps {
  item: NavItem;
  expanded: boolean;
  active?: boolean;
}

const NavButton: React.FC<NavButtonProps> = ({ item, expanded, active }) => {
  const [hovered, setHovered] = React.useState(false);

  return (
    <button
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: '100%',
        height: 40,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: expanded ? '0 12px' : '0',
        justifyContent: expanded ? 'flex-start' : 'center',
        background: active ? `${colors.status.info.base}15` : hovered ? colors.background.hover : 'transparent',
        border: 'none',
        borderRadius: 8,
        cursor: 'pointer',
        color: active ? colors.text.primary : hovered ? colors.text.primary : colors.text.secondary,
        transition: 'all 0.15s ease',
        position: 'relative',
        marginBottom: 4,
      }}
      title={!expanded ? item.label : undefined}
    >
      {/* Active indicator */}
      {active && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: '50%',
            transform: 'translateY(-50%)',
            width: 3,
            height: 20,
            background: colors.status.info.base,
            borderRadius: '0 2px 2px 0',
          }}
        />
      )}

      {/* Icon */}
      <span style={{ flexShrink: 0 }}>{item.icon}</span>

      {/* Label */}
      <AnimatePresence>
        {expanded && (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            style={{
              fontSize: 14,
              fontWeight: 400,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
            }}
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Badge */}
      {item.badge !== undefined && item.badge > 0 && (
        <span
          style={{
            marginLeft: 'auto',
            padding: '2px 6px',
            borderRadius: 9999,
            background: item.id === 'problems' ? colors.status.danger.base : colors.status.info.base,
            color: colors.text.primary,
            fontSize: 11,
            fontWeight: 600,
            minWidth: expanded ? 'auto' : 18,
            textAlign: 'center',
          }}
        >
          {item.badge}
        </span>
      )}
    </button>
  );
};
