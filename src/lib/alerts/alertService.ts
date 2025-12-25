// /src/lib/alerts/alertService.ts
// Automated alert system for covenant breaches, due dates, and critical events
// Note: Uses mock data since required tables don't exist in the database schema

export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type AlertCategory = 
  | 'covenant_breach'
  | 'covenant_warning'
  | 'maturity_approaching'
  | 'payment_due'
  | 'kyc_expiring'
  | 'document_missing'
  | 'capital_call_due'
  | 'distribution_pending'
  | 'bank_verification'
  | 'compliance'
  | 'system';

export interface Alert {
  id: string;
  category: AlertCategory;
  severity: AlertSeverity;
  title: string;
  message: string;
  entityType: 'facility' | 'fund' | 'lp' | 'deal' | 'recipient' | 'system';
  entityId: string | null;
  entityName: string | null;
  dueDate: string | null;
  actionRequired: boolean;
  actionUrl: string | null;
  metadata: Record<string, any>;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
}

export interface AlertSummary {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  unacknowledged: number;
  actionRequired: number;
}

// Generate mock alerts for demo purposes
// In production, this would query actual database tables
export async function generateAlerts(): Promise<Alert[]> {
  const alerts: Alert[] = [];
  const now = new Date();

  // Generate sample alerts for demo
  alerts.push({
    id: 'alert-covenant-1',
    category: 'covenant_warning',
    severity: 'high',
    title: 'Covenant Near Threshold',
    message: 'ABC Corp leverage ratio cushion is only 12%. Monitor closely.',
    entityType: 'facility',
    entityId: 'facility-1',
    entityName: 'ABC Corp',
    dueDate: null,
    actionRequired: false,
    actionUrl: '/credit',
    metadata: { cushionPercent: 12 },
    createdAt: now.toISOString(),
    acknowledgedAt: null,
    resolvedAt: null,
  });

  alerts.push({
    id: 'alert-maturity-1',
    category: 'maturity_approaching',
    severity: 'medium',
    title: 'Facility Maturity Approaching',
    message: 'XYZ Holdings facility ($25M) matures in 45 days',
    entityType: 'facility',
    entityId: 'facility-2',
    entityName: 'XYZ Holdings',
    dueDate: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000).toISOString(),
    actionRequired: true,
    actionUrl: '/credit',
    metadata: { fundedAmount: 25000000, daysUntil: 45 },
    createdAt: now.toISOString(),
    acknowledgedAt: null,
    resolvedAt: null,
  });

  alerts.push({
    id: 'alert-capital-1',
    category: 'capital_call_due',
    severity: 'high',
    title: 'Capital Call Due',
    message: 'Growth Fund III capital call of $5M due in 5 days',
    entityType: 'fund',
    entityId: 'fund-1',
    entityName: 'Growth Fund III',
    dueDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    actionRequired: true,
    actionUrl: '/treasury',
    metadata: { callAmount: 5000000, daysUntil: 5 },
    createdAt: now.toISOString(),
    acknowledgedAt: null,
    resolvedAt: null,
  });

  alerts.push({
    id: 'alert-kyc-1',
    category: 'kyc_expiring',
    severity: 'medium',
    title: 'LP Verification Pending',
    message: 'Institutional Investor LP KYC verification is pending',
    entityType: 'lp',
    entityId: 'lp-1',
    entityName: 'Institutional Investor LP',
    dueDate: null,
    actionRequired: true,
    actionUrl: '/treasury',
    metadata: { lpType: 'institutional' },
    createdAt: now.toISOString(),
    acknowledgedAt: null,
    resolvedAt: null,
  });

  return alerts.sort((a, b) => {
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
    return severityOrder[a.severity] - severityOrder[b.severity];
  });
}

// Get alert summary counts
export async function getAlertSummary(): Promise<AlertSummary> {
  const alerts = await generateAlerts();

  return {
    total: alerts.length,
    critical: alerts.filter(a => a.severity === 'critical').length,
    high: alerts.filter(a => a.severity === 'high').length,
    medium: alerts.filter(a => a.severity === 'medium').length,
    low: alerts.filter(a => a.severity === 'low').length,
    unacknowledged: alerts.filter(a => !a.acknowledgedAt).length,
    actionRequired: alerts.filter(a => a.actionRequired).length,
  };
}

// Get alerts by category
export async function getAlertsByCategory(category: AlertCategory): Promise<Alert[]> {
  const alerts = await generateAlerts();
  return alerts.filter(a => a.category === category);
}

// Get alerts by entity
export async function getAlertsByEntity(entityType: string, entityId: string): Promise<Alert[]> {
  const alerts = await generateAlerts();
  return alerts.filter(a => a.entityType === entityType && a.entityId === entityId);
}

// Helper function
function formatCurrency(value: number | null): string {
  if (value === null) return '$0';
  if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}
