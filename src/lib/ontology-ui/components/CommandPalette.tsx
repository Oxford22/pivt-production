/**
 * PIVT 2.0 Command Palette
 * Cmd+K triggered search and quick actions
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  FileText,
  Users,
  DollarSign,
  AlertTriangle,
  Zap,
  Upload,
  CheckCircle,
  Briefcase,
  ArrowRight,
} from 'lucide-react';
import { colors, typography, layout, shadows, glass } from '../design-tokens';
import { useOntologyGraphStore, AnyEntity, EntityType } from '../ontology-graph-store';
import { getEntityColor } from '../design-tokens';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface SearchResult {
  id: string;
  type: 'entity' | 'action' | 'recent';
  entity?: AnyEntity;
  action?: { id: string; label: string; icon: React.ReactNode; shortcut?: string };
}

const quickActions = [
  { id: 'new-deal', label: 'New Deal', icon: <Zap size={18} />, shortcut: '⌘N' },
  { id: 'upload', label: 'Upload Documents', icon: <Upload size={18} />, shortcut: '⌘U' },
  { id: 'review', label: 'Review Pending Items', icon: <CheckCircle size={18} />, shortcut: '⌘R' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const { entities, focusEntity, openDetailPanel } = useOntologyGraphStore();

  // Search results
  const results = useMemo(() => {
    const items: SearchResult[] = [];

    // If no query, show recent + quick actions
    if (!query.trim()) {
      // Recent entities (just show first 3)
      let count = 0;
      entities.forEach((entity) => {
        if (count < 3) {
          items.push({ id: entity.id, type: 'recent', entity });
          count++;
        }
      });

      // Quick actions
      quickActions.forEach((action) => {
        items.push({ id: action.id, type: 'action', action });
      });

      return items;
    }

    // Search entities
    const lowerQuery = query.toLowerCase();
    entities.forEach((entity) => {
      if (entity.displayName.toLowerCase().includes(lowerQuery)) {
        items.push({ id: entity.id, type: 'entity', entity });
      }
    });

    return items.slice(0, 10);
  }, [query, entities]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((i) => Math.max(i - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (results[selectedIndex]) {
            handleSelect(results[selectedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, results, selectedIndex, onClose]);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const handleSelect = (result: SearchResult) => {
    if (result.entity) {
      focusEntity(result.entity.id);
      openDetailPanel(result.entity.id);
    } else if (result.action) {
      // Handle action
      console.log('Execute action:', result.action.id);
    }
    onClose();
  };

  const getEntityIcon = (type: EntityType) => {
    const color = getEntityColor(type as any);
    switch (type) {
      case 'fund':
        return <Briefcase size={18} color={color} />;
      case 'deal':
        return <FileText size={18} color={color} />;
      case 'party':
        return <Users size={18} color={color} />;
      case 'document':
        return <FileText size={18} color={color} />;
      case 'money_flow':
        return <DollarSign size={18} color={color} />;
      case 'discrepancy':
        return <AlertTriangle size={18} color={color} />;
      default:
        return <FileText size={18} color={color} />;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(4px)',
              zIndex: 200,
            }}
          />

          {/* Palette */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            style={{
              position: 'fixed',
              top: '20%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 640,
              maxHeight: 480,
              background: colors.background.elevated,
              borderRadius: 16,
              border: `1px solid ${colors.border.subtle}`,
              boxShadow: shadows.level4,
              zIndex: 201,
              overflow: 'hidden',
            }}
          >
            {/* Search Input */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '16px 20px',
                borderBottom: `1px solid ${colors.border.subtle}`,
              }}
            >
              <Search size={20} color={colors.text.tertiary} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Search or type a command..."
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: 16,
                  color: colors.text.primary,
                  fontFamily: typography.fontFamily.primary,
                }}
              />
              <div
                style={{
                  padding: '4px 8px',
                  background: colors.background.hover,
                  borderRadius: 4,
                  fontSize: 12,
                  color: colors.text.tertiary,
                  fontFamily: typography.fontFamily.mono,
                }}
              >
                ⌘K
              </div>
            </div>

            {/* Results */}
            <div style={{ maxHeight: 400, overflowY: 'auto', padding: '8px 0' }}>
              {!query.trim() && (
                <>
                  {/* Recent Section */}
                  <div
                    style={{
                      ...typography.overline,
                      color: colors.text.tertiary,
                      padding: '8px 20px',
                    }}
                  >
                    Recent
                  </div>
                  {results
                    .filter((r) => r.type === 'recent')
                    .map((result, index) => (
                      <ResultItem
                        key={result.id}
                        result={result}
                        selected={index === selectedIndex}
                        onClick={() => handleSelect(result)}
                        getEntityIcon={getEntityIcon}
                      />
                    ))}

                  {/* Quick Actions Section */}
                  <div
                    style={{
                      ...typography.overline,
                      color: colors.text.tertiary,
                      padding: '8px 20px',
                      marginTop: 8,
                    }}
                  >
                    Quick Actions
                  </div>
                  {results
                    .filter((r) => r.type === 'action')
                    .map((result, index) => {
                      const actualIndex = results.filter((r) => r.type === 'recent').length + index;
                      return (
                        <ResultItem
                          key={result.id}
                          result={result}
                          selected={actualIndex === selectedIndex}
                          onClick={() => handleSelect(result)}
                          getEntityIcon={getEntityIcon}
                        />
                      );
                    })}

                  {/* Natural Language Hints */}
                  <div style={{ padding: '16px 20px', borderTop: `1px solid ${colors.border.subtle}`, marginTop: 8 }}>
                    <div style={{ ...typography.overline, color: colors.text.tertiary, marginBottom: 8 }}>
                      Natural Language
                    </div>
                    <div style={{ fontSize: 13, color: colors.text.secondary, lineHeight: 1.6 }}>
                      Try: "Show all deals closing this month"
                      <br />
                      Try: "Find documents with confidence &lt; 80%"
                      <br />
                      Try: "Parties missing wire instructions"
                    </div>
                  </div>
                </>
              )}

              {query.trim() && results.length === 0 && (
                <div style={{ padding: '32px 20px', textAlign: 'center' }}>
                  <div style={{ fontSize: 14, color: colors.text.tertiary }}>No results found</div>
                </div>
              )}

              {query.trim() &&
                results.map((result, index) => (
                  <ResultItem
                    key={result.id}
                    result={result}
                    selected={index === selectedIndex}
                    onClick={() => handleSelect(result)}
                    getEntityIcon={getEntityIcon}
                  />
                ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// ═══════════════════════════════════════════════════════════════
// RESULT ITEM COMPONENT
// ═══════════════════════════════════════════════════════════════

interface ResultItemProps {
  result: SearchResult;
  selected: boolean;
  onClick: () => void;
  getEntityIcon: (type: EntityType) => React.ReactNode;
}

const ResultItem: React.FC<ResultItemProps> = ({ result, selected, onClick, getEntityIcon }) => {
  const typeLabels: Record<string, string> = {
    fund: 'Fund',
    deal: 'Deal',
    party: 'Party',
    document: 'Document',
    money_flow: 'Money Flow',
    discrepancy: 'Discrepancy',
  };

  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 20px',
        background: selected ? `${colors.status.info.base}20` : 'transparent',
        border: 'none',
        borderLeft: selected ? `2px solid ${colors.status.info.base}` : '2px solid transparent',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'all 0.1s ease',
      }}
      onMouseEnter={(e) => {
        if (!selected) {
          e.currentTarget.style.background = colors.background.hover;
        }
      }}
      onMouseLeave={(e) => {
        if (!selected) {
          e.currentTarget.style.background = 'transparent';
        }
      }}
    >
      {/* Icon */}
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 8,
          background: colors.background.hover,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {result.entity && getEntityIcon(result.entity.type)}
        {result.action && result.action.icon}
      </div>

      {/* Label */}
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, color: colors.text.primary, fontWeight: 500 }}>
          {result.entity?.displayName || result.action?.label}
        </div>
        {result.entity && (
          <div style={{ fontSize: 12, color: colors.text.tertiary }}>{typeLabels[result.entity.type]}</div>
        )}
      </div>

      {/* Badge / Shortcut */}
      {result.entity && (
        <div
          style={{
            padding: '2px 8px',
            background: colors.background.hover,
            borderRadius: 4,
            fontSize: 11,
            color: colors.text.tertiary,
          }}
        >
          {typeLabels[result.entity.type]}
        </div>
      )}
      {result.action?.shortcut && (
        <div
          style={{
            padding: '2px 8px',
            background: colors.background.hover,
            borderRadius: 4,
            fontSize: 11,
            color: colors.text.tertiary,
            fontFamily: typography.fontFamily.mono,
          }}
        >
          {result.action.shortcut}
        </div>
      )}

      {/* Arrow */}
      <ArrowRight size={14} color={colors.text.tertiary} style={{ opacity: selected ? 1 : 0 }} />
    </button>
  );
};
