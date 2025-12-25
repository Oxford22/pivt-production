/**
 * PIVT Design System
 * 
 * iPhone Simplicity + Bloomberg Credibility
 * 
 * Three Laws:
 * 1. ONE ACTION PER SCREEN - Every screen has ONE primary thing to do
 * 2. ZERO LEARNING CURVE - First-time user = Expert user
 * 3. TRUST THROUGH CLARITY - Professional = Clear, not complex
 */

// ============================================================================
// TYPOGRAPHY
// ============================================================================

export const typography = {
  // Font families
  fontFamily: {
    sans: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    mono: 'JetBrains Mono, SF Mono, Monaco, "Cascadia Code", monospace',
  },

  // Display - Hero numbers, main focus
  display: {
    fontFamily: 'Inter',
    fontWeight: 300, // Light
    fontSize: {
      sm: '48px',
      md: '56px',
      lg: '64px',
    },
    letterSpacing: '-0.02em',
    color: '#111827',
  },

  // Title - Section headers, entity names
  title: {
    fontFamily: 'Inter',
    fontWeight: 600, // Semibold
    fontSize: {
      sm: '20px',
      lg: '24px',
    },
    letterSpacing: '-0.01em',
    color: '#111827',
  },

  // Headline - Card titles, important labels
  headline: {
    fontFamily: 'Inter',
    fontWeight: 500, // Medium
    fontSize: {
      sm: '16px',
      lg: '18px',
    },
    letterSpacing: '0',
    color: '#111827',
  },

  // Body - Descriptions, content
  body: {
    fontFamily: 'Inter',
    fontWeight: 400, // Regular
    fontSize: {
      sm: '14px',
      lg: '15px',
    },
    lineHeight: 1.5,
    color: '#374151',
  },

  // Caption - Secondary info, timestamps
  caption: {
    fontFamily: 'Inter',
    fontWeight: 400, // Regular
    fontSize: {
      sm: '12px',
      lg: '13px',
    },
    letterSpacing: '0.01em',
    color: '#6B7280',
  },

  // Mono - Numbers, metrics, code
  mono: {
    fontFamily: 'JetBrains Mono, SF Mono, monospace',
    fontWeight: 500, // Medium
    fontSize: {
      xs: '14px',
      sm: '16px',
      md: '24px',
      lg: '32px',
    },
    letterSpacing: '0',
    color: '#111827',
  },

  // Label - All caps labels, category tags
  label: {
    fontFamily: 'Inter',
    fontWeight: 600, // Semibold
    fontSize: {
      sm: '10px',
      lg: '11px',
    },
    letterSpacing: '0.08em',
    textTransform: 'uppercase' as const,
    color: '#9CA3AF',
  },
} as const;

// ============================================================================
// COLORS
// ============================================================================

export const colors = {
  // Core colors
  background: '#FFFFFF',      // Pure white (main canvas)
  surface: '#F9FAFB',         // Off-white (cards, panels)
  border: '#E5E7EB',          // Light gray (dividers, borders)
  borderLight: '#F3F4F6',     // Very light gray (subtle dividers)

  // Text colors
  text: {
    primary: '#111827',       // Near-black (headlines, numbers)
    secondary: '#374151',     // Dark gray (body text)
    tertiary: '#6B7280',      // Medium gray (captions)
    muted: '#9CA3AF',         // Light gray (disabled, hints)
  },

  // Status colors (use sparingly - only for status indication)
  status: {
    positive: '#059669',      // Emerald (growth, success, healthy)
    positiveLight: '#D1FAE5', // Emerald 100 (positive backgrounds)
    warning: '#D97706',       // Amber (caution, review needed)
    warningLight: '#FEF3C7',  // Amber 100 (warning backgrounds)
    negative: '#DC2626',      // Red (decline, error, critical)
    negativeLight: '#FEE2E2', // Red 100 (negative backgrounds)
  },

  // Accent colors (for interactive elements only)
  accent: {
    primary: '#2563EB',       // Blue (buttons, links, selection)
    primaryHover: '#1D4ED8',  // Blue 700 (hover state)
    primaryLight: '#DBEAFE',  // Blue 100 (selected backgrounds)
  },

  // Entity colors (for visual categorization in graphs)
  entity: {
    fund: '#1E40AF',          // Blue 800
    company: '#3B82F6',       // Blue 500
    segment: '#6366F1',       // Indigo 500
    product: '#8B5CF6',       // Violet 500
    customer: '#A855F7',      // Purple 500
  },

  // Health score colors
  health: {
    strong: '#059669',        // 80-100
    good: '#10B981',          // 60-79
    fair: '#F59E0B',          // 40-59
    weak: '#F97316',          // 20-39
    critical: '#DC2626',      // 0-19
  },
} as const;

// ============================================================================
// SPACING
// ============================================================================

export const spacing = {
  xs: '4px',    // Tight spacing (inline elements)
  sm: '8px',    // Small spacing (related items)
  md: '12px',   // Medium spacing (list items)
  lg: '16px',   // Large spacing (sections)
  xl: '24px',   // Extra large (major sections)
  '2xl': '32px', // Double extra (page sections)
  '3xl': '48px', // Triple extra (hero areas)
  '4xl': '64px', // Quad extra (major divisions)
} as const;

// ============================================================================
// SHADOWS
// ============================================================================

export const shadows = {
  // Subtle - cards at rest
  sm: '0 1px 2px rgba(0, 0, 0, 0.04)',
  
  // Default - cards on hover, dropdowns
  default: '0 1px 3px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04)',
  
  // Elevated - modals, popovers
  lg: '0 4px 6px rgba(0, 0, 0, 0.04), 0 10px 15px rgba(0, 0, 0, 0.06)',
  
  // Panel - slide-in panels
  panel: '-4px 0 24px rgba(0, 0, 0, 0.1)',
} as const;

// ============================================================================
// BORDER RADIUS
// ============================================================================

export const radius = {
  sm: '6px',      // Small elements (badges, chips)
  default: '8px', // Default (inputs, small cards)
  md: '12px',     // Medium (cards, panels)
  lg: '16px',     // Large (modals, featured cards)
  full: '9999px', // Circular (avatars, dots)
} as const;

// ============================================================================
// ANIMATIONS
// ============================================================================

export const animations = {
  // Standard easing
  easing: {
    default: 'cubic-bezier(0.4, 0, 0.2, 1)',
    in: 'cubic-bezier(0.4, 0, 1, 1)',
    out: 'cubic-bezier(0, 0, 0.2, 1)',
    spring: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
  },
  
  // Durations
  duration: {
    fast: '150ms',
    default: '200ms',
    slow: '300ms',
    panel: '250ms',
  },
} as const;

// ============================================================================
// NUMBER FORMATTING
// ============================================================================

/**
 * Format currency with smart abbreviation
 * $1.55B, $450M, $75M, $1.2M, $850K, $12.5K, $999
 */
export function formatCurrency(value: number, currency = 'USD'): string {
  const absValue = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  
  if (absValue >= 1_000_000_000) {
    const formatted = (absValue / 1_000_000_000).toFixed(2);
    // Remove trailing zeros
    const clean = parseFloat(formatted).toString();
    return `${sign}${symbol}${clean}B`;
  }
  if (absValue >= 1_000_000) {
    const formatted = (absValue / 1_000_000).toFixed(1);
    const clean = parseFloat(formatted).toString();
    return `${sign}${symbol}${clean}M`;
  }
  if (absValue >= 1_000) {
    const formatted = (absValue / 1_000).toFixed(1);
    const clean = parseFloat(formatted).toString();
    return `${sign}${symbol}${clean}K`;
  }
  return `${sign}${symbol}${absValue.toFixed(0)}`;
}

/**
 * Format percentage - One decimal max, drop if whole
 * 18.2%, 15%, 8.2%, 0.3%
 */
export function formatPercent(value: number): string {
  const percent = value * 100;
  if (percent === Math.floor(percent)) {
    return `${percent}%`;
  }
  return `${percent.toFixed(1)}%`;
}

/**
 * Format multiple - One decimal, always show x
 * 3.5x, 12x, 1.3x
 */
export function formatMultiple(value: number): string {
  if (value === Math.floor(value)) {
    return `${value}x`;
  }
  return `${value.toFixed(1)}x`;
}

/**
 * Format growth - Always show sign
 * +18%, -5%, 0%
 */
export function formatGrowth(value: number): string {
  const percent = value * 100;
  if (percent === 0) return '0%';
  const sign = percent > 0 ? '+' : '';
  if (percent === Math.floor(percent)) {
    return `${sign}${percent}%`;
  }
  return `${sign}${percent.toFixed(1)}%`;
}

/**
 * Format large counts - Abbreviate at 1000+
 * 23, 340, 1.2K, 15K
 */
export function formatCount(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`;
  }
  return value.toString();
}

// ============================================================================
// HEALTH SCORE UTILITIES
// ============================================================================

export type HealthLevel = 'strong' | 'good' | 'fair' | 'weak' | 'critical';

export function getHealthLevel(score: number): HealthLevel {
  if (score >= 80) return 'strong';
  if (score >= 60) return 'good';
  if (score >= 40) return 'fair';
  if (score >= 20) return 'weak';
  return 'critical';
}

export function getHealthLabel(score: number): string {
  const level = getHealthLevel(score);
  return level.charAt(0).toUpperCase() + level.slice(1);
}

export function getHealthColor(score: number): string {
  return colors.health[getHealthLevel(score)];
}

// ============================================================================
// COMPONENT DIMENSIONS
// ============================================================================

export const dimensions = {
  // Entity block
  entityBlock: {
    width: '280px',
    minHeight: '120px',
    padding: '20px',
  },
  
  // Input fields
  input: {
    height: '44px',
    padding: '12px 14px',
  },
  
  // Buttons
  button: {
    height: '44px',
    paddingX: '24px',
  },
  
  // Table rows
  tableRow: {
    minHeight: '56px',
  },
  
  // Detail panel
  detailPanel: {
    width: '400px',
    mobileWidth: '100%',
  },
  
  // Header
  header: {
    height: '64px',
  },
  
  // Breadcrumb bar
  breadcrumb: {
    height: '48px',
  },
  
  // KPI strip
  kpiStrip: {
    height: '100px',
  },
} as const;

// ============================================================================
// TAILWIND CLASS HELPERS
// ============================================================================

export const tw = {
  // Typography classes
  display: 'font-light text-5xl tracking-tight text-gray-900',
  title: 'font-semibold text-xl tracking-tight text-gray-900',
  headline: 'font-medium text-base text-gray-900',
  body: 'font-normal text-sm text-gray-700 leading-relaxed',
  caption: 'font-normal text-xs text-gray-500 tracking-wide',
  mono: 'font-mono font-medium text-gray-900',
  label: 'font-semibold text-[10px] uppercase tracking-widest text-gray-400',
  
  // Card styles
  card: 'bg-white border border-gray-200 rounded-xl shadow-sm',
  cardHover: 'hover:shadow transition-shadow duration-200',
  
  // Surface styles
  surface: 'bg-gray-50',
  
  // Button styles
  buttonPrimary: 'bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 active:scale-[0.98] transition-all',
  buttonSecondary: 'bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors',
  buttonTertiary: 'text-blue-600 font-medium hover:underline',
  buttonDestructive: 'bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors',
  
  // Input styles
  input: 'h-11 px-3.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all',
  
  // Status colors
  positive: 'text-emerald-600',
  warning: 'text-amber-600',
  negative: 'text-red-600',
  
  // Backgrounds
  positiveBg: 'bg-emerald-50',
  warningBg: 'bg-amber-50',
  negativeBg: 'bg-red-50',
} as const;

// ============================================================================
// CSS VARIABLES (for use in global CSS)
// ============================================================================

export const cssVariables = `
:root {
  /* Typography */
  --font-sans: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-mono: JetBrains Mono, SF Mono, Monaco, "Cascadia Code", monospace;
  
  /* Colors - Core */
  --color-background: #FFFFFF;
  --color-surface: #F9FAFB;
  --color-border: #E5E7EB;
  --color-border-light: #F3F4F6;
  
  /* Colors - Text */
  --color-text-primary: #111827;
  --color-text-secondary: #374151;
  --color-text-tertiary: #6B7280;
  --color-text-muted: #9CA3AF;
  
  /* Colors - Status */
  --color-positive: #059669;
  --color-positive-light: #D1FAE5;
  --color-warning: #D97706;
  --color-warning-light: #FEF3C7;
  --color-negative: #DC2626;
  --color-negative-light: #FEE2E2;
  
  /* Colors - Accent */
  --color-accent: #2563EB;
  --color-accent-hover: #1D4ED8;
  --color-accent-light: #DBEAFE;
  
  /* Colors - Health */
  --color-health-strong: #059669;
  --color-health-good: #10B981;
  --color-health-fair: #F59E0B;
  --color-health-weak: #F97316;
  --color-health-critical: #DC2626;
  
  /* Spacing */
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 12px;
  --spacing-lg: 16px;
  --spacing-xl: 24px;
  --spacing-2xl: 32px;
  --spacing-3xl: 48px;
  --spacing-4xl: 64px;
  
  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.04);
  --shadow-default: 0 1px 3px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04);
  --shadow-lg: 0 4px 6px rgba(0, 0, 0, 0.04), 0 10px 15px rgba(0, 0, 0, 0.06);
  --shadow-panel: -4px 0 24px rgba(0, 0, 0, 0.1);
  
  /* Border Radius */
  --radius-sm: 6px;
  --radius-default: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-full: 9999px;
  
  /* Animation */
  --ease-default: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
  --ease-spring: cubic-bezier(0.175, 0.885, 0.32, 1.275);
  --duration-fast: 150ms;
  --duration-default: 200ms;
  --duration-slow: 300ms;
}
`;

export default {
  typography,
  colors,
  spacing,
  shadows,
  radius,
  animations,
  dimensions,
  tw,
  formatCurrency,
  formatPercent,
  formatMultiple,
  formatGrowth,
  formatCount,
  getHealthLevel,
  getHealthLabel,
  getHealthColor,
};
