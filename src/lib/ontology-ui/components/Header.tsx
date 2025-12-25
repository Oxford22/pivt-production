/**
 * PIVT 2.0 Header Bar
 * Glassmorphism header with breadcrumb navigation
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Menu, Search, Settings, ChevronRight, Home } from 'lucide-react';
import { colors, typography, glass, layout } from '../design-tokens';
import { useOntologyGraphStore } from '../ontology-graph-store';

interface HeaderProps {
  onMenuClick: () => void;
  onSearchClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick, onSearchClick }) => {
  const { focusedEntityId, navigationStack, navigateBack, getEntity } = useOntologyGraphStore();

  // Build breadcrumb from navigation stack
  const breadcrumbs = React.useMemo(() => {
    const crumbs: { id: string | null; label: string }[] = [{ id: null, label: 'Universe' }];

    navigationStack.forEach((nav) => {
      if (nav.entityId) {
        const entity = getEntity(nav.entityId);
        if (entity) {
          crumbs.push({ id: nav.entityId, label: entity.displayName });
        }
      }
    });

    if (focusedEntityId) {
      const entity = getEntity(focusedEntityId);
      if (entity) {
        crumbs.push({ id: focusedEntityId, label: entity.displayName });
      }
    }

    return crumbs;
  }, [navigationStack, focusedEntityId, getEntity]);

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: layout.headerHeight,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        ...glass.heavy,
        borderBottom: `1px solid rgba(255, 255, 255, 0.1)`,
      }}
    >
      {/* Menu Toggle */}
      <button
        onClick={onMenuClick}
        style={{
          width: 40,
          height: 40,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          border: 'none',
          borderRadius: 8,
          cursor: 'pointer',
          color: colors.text.secondary,
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = colors.background.hover;
          e.currentTarget.style.color = colors.text.primary;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.color = colors.text.secondary;
        }}
      >
        <Menu size={20} />
      </button>

      {/* Logo */}
      <div
        style={{
          marginLeft: 12,
          marginRight: 24,
          fontSize: 18,
          fontWeight: 700,
          color: colors.text.primary,
          letterSpacing: '-0.02em',
          cursor: 'pointer',
        }}
        onClick={() => {
          // Navigate to universe view
          while (navigationStack.length > 0) {
            navigateBack();
          }
        }}
      >
        PIVT
      </div>

      {/* Breadcrumb Navigation */}
      <nav style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
        {breadcrumbs.map((crumb, index) => (
          <React.Fragment key={crumb.id || 'universe'}>
            {index > 0 && (
              <ChevronRight
                size={14}
                style={{ margin: '0 8px', color: colors.text.tertiary }}
              />
            )}
            <button
              onClick={() => {
                // Navigate back to this level
                const stepsBack = breadcrumbs.length - 1 - index;
                for (let i = 0; i < stepsBack; i++) {
                  navigateBack();
                }
              }}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '4px 8px',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 14,
                fontWeight: 500,
                color: index === breadcrumbs.length - 1 ? colors.text.primary : colors.text.secondary,
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                if (index !== breadcrumbs.length - 1) {
                  e.currentTarget.style.color = colors.text.primary;
                  e.currentTarget.style.textDecoration = 'underline';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = index === breadcrumbs.length - 1 ? colors.text.primary : colors.text.secondary;
                e.currentTarget.style.textDecoration = 'none';
              }}
            >
              {index === 0 ? <Home size={14} style={{ marginRight: 4 }} /> : null}
              {crumb.label}
            </button>
          </React.Fragment>
        ))}
      </nav>

      {/* Right Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {/* Search */}
        <button
          onClick={onSearchClick}
          style={{
            width: 40,
            height: 40,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            color: colors.text.secondary,
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = colors.background.hover;
            e.currentTarget.style.color = colors.text.primary;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = colors.text.secondary;
          }}
          title="Search (⌘K)"
        >
          <Search size={20} />
        </button>

        {/* User Avatar */}
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: colors.gradient.premium,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 14,
            fontWeight: 600,
            color: colors.text.primary,
            cursor: 'pointer',
          }}
        >
          WC
        </div>

        {/* Settings */}
        <button
          style={{
            width: 40,
            height: 40,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            color: colors.text.secondary,
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = colors.background.hover;
            e.currentTarget.style.color = colors.text.primary;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = colors.text.secondary;
          }}
        >
          <Settings size={20} />
        </button>
      </div>
    </header>
  );
};
