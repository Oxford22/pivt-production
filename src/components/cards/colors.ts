/**
 * PIVT High-Legibility Color System
 * 
 * Design Principles:
 * 1. High contrast between text and backgrounds
 * 2. Consistent semantic meaning (purple = parties, green = documents, etc.)
 * 3. Accessible color combinations (WCAG AA compliant)
 * 4. Subtle backgrounds with bold accent colors
 */

export const COLORS = {
  // Primary semantic colors - Bold, high contrast
  deal: '#2563EB',        // Blue - Deal (primary focus)
  party: '#7C3AED',       // Purple - Parties (WHO)
  document: '#059669',    // Green - Documents (WHAT)
  money: '#D97706',       // Gold/Amber - Money (HOW MUCH)
  problem: '#DC2626',     // Red - Problems (attention)
  metric: '#0891B2',      // Cyan - Metrics
  action: '#4F46E5',      // Indigo - Actions
  
  // Background colors - Subtle, high contrast with text
  dealBg: '#EFF6FF',      // Light blue
  partyBg: '#F5F3FF',     // Light purple
  documentBg: '#ECFDF5',  // Light green
  moneyBg: '#FFFBEB',     // Light amber
  problemBg: '#FEF2F2',   // Light red
  metricBg: '#ECFEFF',    // Light cyan
  actionBg: '#EEF2FF',    // Light indigo
  
  // Status colors
  success: '#059669',     // Green
  successBg: '#ECFDF5',
  warning: '#D97706',     // Amber
  warningBg: '#FFFBEB',
  error: '#DC2626',       // Red
  errorBg: '#FEF2F2',
  info: '#2563EB',        // Blue
  infoBg: '#EFF6FF',
  
  // Neutral colors
  background: '#FAFAFA',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  borderStrong: '#D1D5DB',
  
  // Text colors - High contrast
  textPrimary: '#111827',   // Near black
  textSecondary: '#4B5563', // Dark gray
  textMuted: '#9CA3AF',     // Medium gray
  textInverse: '#FFFFFF',   // White
  
  // PE Rating colors
  peElite: '#059669',       // Green - Elite (80+)
  peStrong: '#65A30D',      // Lime - Strong (60-79)
  peAcceptable: '#EAB308',  // Yellow - Acceptable (40-59)
  peWeak: '#F97316',        // Orange - Weak (20-39)
  peDanger: '#DC2626',      // Red - Danger (<20)
} as const;

export type ColorKey = keyof typeof COLORS;

/**
 * Get PE rating color based on score
 */
export function getPERatingColor(score: number): string {
  if (score >= 80) return COLORS.peElite;
  if (score >= 60) return COLORS.peStrong;
  if (score >= 40) return COLORS.peAcceptable;
  if (score >= 20) return COLORS.peWeak;
  return COLORS.peDanger;
}

/**
 * Get PE rating label based on score
 */
export function getPERatingLabel(score: number): string {
  if (score >= 80) return 'Elite';
  if (score >= 60) return 'Strong';
  if (score >= 40) return 'Acceptable';
  if (score >= 20) return 'Weak';
  return 'Danger';
}

/**
 * Get status color
 */
export function getStatusColor(status: string): { color: string; bg: string } {
  switch (status.toLowerCase()) {
    case 'complete':
    case 'completed':
    case 'paid':
    case 'verified':
    case 'success':
      return { color: COLORS.success, bg: COLORS.successBg };
    case 'pending':
    case 'processing':
    case 'in_progress':
    case 'warning':
      return { color: COLORS.warning, bg: COLORS.warningBg };
    case 'blocked':
    case 'failed':
    case 'error':
    case 'rejected':
      return { color: COLORS.error, bg: COLORS.errorBg };
    default:
      return { color: COLORS.info, bg: COLORS.infoBg };
  }
}

/**
 * Get severity color
 */
export function getSeverityColor(severity: string): { color: string; bg: string } {
  switch (severity.toLowerCase()) {
    case 'critical':
    case 'high':
      return { color: COLORS.error, bg: COLORS.errorBg };
    case 'medium':
      return { color: COLORS.warning, bg: COLORS.warningBg };
    case 'low':
      return { color: COLORS.info, bg: COLORS.infoBg };
    default:
      return { color: COLORS.textMuted, bg: COLORS.background };
  }
}

/**
 * Get confidence color
 */
export function getConfidenceColor(confidence: number): string {
  if (confidence >= 90) return COLORS.success;
  if (confidence >= 70) return COLORS.warning;
  return COLORS.error;
}
