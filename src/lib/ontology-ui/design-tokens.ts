/**
 * PIVT 2.0 Design Tokens
 * Cyber-Institutional Dark Theme
 * 
 * Based on the Ontology-First UI Specification
 */

// ═══════════════════════════════════════════════════════════════
// COLORS
// ═══════════════════════════════════════════════════════════════

export const colors = {
  // Dark Foundation
  background: {
    deep: '#0A0A0B',      // The void - infinite canvas
    surface: '#141416',   // Cards, panels - one layer up
    elevated: '#1C1C1F',  // Modals, dropdowns - two layers up
    hover: '#242428',     // Interactive surface on hover
  },
  
  // Borders
  border: {
    subtle: '#27272A',    // Dividers, card borders
    default: '#3F3F46',   // Input borders, separators
    focus: '#3B82F6',     // Focused input ring
  },
  
  // Semantic Colors (Status Indicators)
  status: {
    success: {
      base: '#10B981',    // Emerald - healthy, complete, good
      glow: '#10B98133',  // Emerald at 20% - node glow
      bg: '#10B98115',    // Emerald at 8% - surface tint
    },
    warning: {
      base: '#F59E0B',    // Amber - needs attention, in progress
      glow: '#F59E0B33',  // Amber at 20%
      bg: '#F59E0B15',    // Amber at 8%
    },
    danger: {
      base: '#EF4444',    // Red - error, blocker, critical
      glow: '#EF444433',  // Red at 20%
      bg: '#EF444415',    // Red at 8%
    },
    info: {
      base: '#3B82F6',    // Blue - informational, interactive
      glow: '#3B82F633',  // Blue at 20%
      bg: '#3B82F615',    // Blue at 8%
    },
  },
  
  // Text Hierarchy
  text: {
    primary: '#FAFAFA',   // Headlines, important values
    secondary: '#A1A1AA', // Body text, descriptions
    tertiary: '#71717A',  // Metadata, timestamps, hints
    muted: '#52525B',     // Disabled, placeholders
  },
  
  // Entity Type Colors (Accent)
  entity: {
    fund: '#8B5CF6',      // Violet
    deal: '#3B82F6',      // Blue
    party: '#EC4899',     // Pink
    document: '#10B981',  // Emerald
    money: '#F59E0B',     // Amber
    discrepancy: '#EF4444', // Red
    covenant: '#6366F1',  // Indigo
    person: '#14B8A6',    // Teal
  },
  
  // Gradients
  gradient: {
    premium: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
    success: 'linear-gradient(135deg, #10B981 0%, #14B8A6 100%)',
    danger: 'linear-gradient(135deg, #EF4444 0%, #F97316 100%)',
    glass: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
  },
} as const;

// ═══════════════════════════════════════════════════════════════
// TYPOGRAPHY
// ═══════════════════════════════════════════════════════════════

export const typography = {
  fontFamily: {
    primary: 'Inter, system-ui, -apple-system, sans-serif',
    mono: 'JetBrains Mono, monospace',
  },
  
  // Type Scale
  display: {
    fontSize: '48px',
    lineHeight: '56px',
    letterSpacing: '-0.02em',
    fontWeight: 300,
  },
  h1: {
    fontSize: '32px',
    lineHeight: '40px',
    letterSpacing: '-0.02em',
    fontWeight: 600,
  },
  h2: {
    fontSize: '24px',
    lineHeight: '32px',
    letterSpacing: '-0.01em',
    fontWeight: 600,
  },
  h3: {
    fontSize: '20px',
    lineHeight: '28px',
    letterSpacing: '-0.01em',
    fontWeight: 500,
  },
  bodyLarge: {
    fontSize: '16px',
    lineHeight: '24px',
    letterSpacing: '0',
    fontWeight: 400,
  },
  body: {
    fontSize: '14px',
    lineHeight: '20px',
    letterSpacing: '0',
    fontWeight: 400,
  },
  bodySmall: {
    fontSize: '13px',
    lineHeight: '18px',
    letterSpacing: '0',
    fontWeight: 400,
  },
  caption: {
    fontSize: '12px',
    lineHeight: '16px',
    letterSpacing: '0.01em',
    fontWeight: 500,
  },
  overline: {
    fontSize: '11px',
    lineHeight: '14px',
    letterSpacing: '0.08em',
    fontWeight: 600,
    textTransform: 'uppercase' as const,
  },
  micro: {
    fontSize: '10px',
    lineHeight: '12px',
    letterSpacing: '0.04em',
    fontWeight: 500,
  },
  
  // Currency Display
  currency: {
    large: { fontSize: '32px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 500 },
    medium: { fontSize: '20px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 500 },
    small: { fontSize: '14px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 400 },
  },
} as const;

// ═══════════════════════════════════════════════════════════════
// SHADOWS
// ═══════════════════════════════════════════════════════════════

export const shadows = {
  level1: '0 1px 2px rgba(0, 0, 0, 0.3)',
  level2: '0 4px 8px rgba(0, 0, 0, 0.4)',
  level3: '0 8px 24px rgba(0, 0, 0, 0.5)',
  level4: '0 16px 48px rgba(0, 0, 0, 0.6)',
  
  // Glow effects
  glow: {
    success: '0 0 20px rgba(16, 185, 129, 0.4)',
    warning: '0 0 20px rgba(245, 158, 11, 0.4)',
    danger: '0 0 20px rgba(239, 68, 68, 0.4)',
    info: '0 0 20px rgba(59, 130, 246, 0.4)',
  },
  
  // Node shadows
  node: {
    default: '0 4px 12px rgba(0, 0, 0, 0.4)',
    hover: '0 8px 24px rgba(0, 0, 0, 0.5)',
    selected: '0 0 0 2px #3B82F6, 0 8px 24px rgba(0, 0, 0, 0.5)',
  },
} as const;

// ═══════════════════════════════════════════════════════════════
// GLASSMORPHISM
// ═══════════════════════════════════════════════════════════════

export const glass = {
  light: {
    background: 'rgba(255, 255, 255, 0.05)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
  medium: {
    background: 'rgba(255, 255, 255, 0.08)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
  },
  heavy: {
    background: 'rgba(20, 20, 22, 0.9)',
    backdropFilter: 'blur(40px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
} as const;

// ═══════════════════════════════════════════════════════════════
// ANIMATIONS
// ═══════════════════════════════════════════════════════════════

export const animations = {
  // Durations
  duration: {
    instant: 100,
    fast: 150,
    normal: 250,
    slow: 400,
    xslow: 600,
  },
  
  // Easings
  easing: {
    default: 'cubic-bezier(0.4, 0, 0.2, 1)',
    enter: 'cubic-bezier(0, 0, 0.2, 1)',
    exit: 'cubic-bezier(0.4, 0, 1, 1)',
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  },
  
  // Framer Motion variants
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.25 },
  },
  slideInRight: {
    initial: { x: '100%', opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: '100%', opacity: 0 },
    transition: { duration: 0.25, ease: [0.4, 0, 0.2, 1] },
  },
  slideInLeft: {
    initial: { x: '-100%', opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: '-100%', opacity: 0 },
    transition: { duration: 0.25, ease: [0.4, 0, 0.2, 1] },
  },
  scaleIn: {
    initial: { scale: 0.95, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: 0.95, opacity: 0 },
    transition: { duration: 0.2 },
  },
} as const;

// ═══════════════════════════════════════════════════════════════
// SPACING & LAYOUT
// ═══════════════════════════════════════════════════════════════

export const layout = {
  // Header
  headerHeight: 56,
  
  // Sidebar
  sidebarExpanded: 240,
  sidebarCollapsed: 64,
  
  // Detail Panel
  detailPanelWidth: 420,
  
  // Minimap
  minimapWidth: 160,
  minimapHeight: 120,
  
  // Spacing
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  
  // Border Radius
  radius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    xxl: 24,
    full: 9999,
  },
} as const;

// ═══════════════════════════════════════════════════════════════
// ZOOM LEVELS
// ═══════════════════════════════════════════════════════════════

export const zoomLevels = {
  universe: { min: 0.1, max: 0.25 },  // Level 0: Full firm view
  fund: { min: 0.25, max: 0.5 },      // Level 1: Fund view
  deal: { min: 0.5, max: 1.0 },       // Level 2: Deal view
  entity: { min: 1.0, max: 3.0 },     // Level 3: Entity detail
} as const;

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

export function getStatusColor(status: 'verified' | 'pending' | 'problem' | 'inactive') {
  switch (status) {
    case 'verified': return colors.status.success;
    case 'pending': return colors.status.warning;
    case 'problem': return colors.status.danger;
    case 'inactive': return { base: colors.text.muted, glow: 'transparent', bg: 'transparent' };
  }
}

export function getEntityColor(type: keyof typeof colors.entity) {
  return colors.entity[type] || colors.entity.deal;
}

export function getZoomLevel(zoom: number): 'universe' | 'fund' | 'deal' | 'entity' {
  if (zoom < zoomLevels.fund.min) return 'universe';
  if (zoom < zoomLevels.deal.min) return 'fund';
  if (zoom < zoomLevels.entity.min) return 'deal';
  return 'entity';
}

export function formatCurrency(amount: number, compact = false): string {
  if (compact) {
    if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(1)}B`;
    if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
    if (amount >= 1_000) return `$${(amount / 1_000).toFixed(0)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
