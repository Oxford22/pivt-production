// /src/pages/AlertCenter.tsx
// Centralized alert management and monitoring

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, AlertTriangle, AlertCircle, Info, CheckCircle2,
  Clock, Filter, RefreshCw, ExternalLink, X, Check,
  ChevronRight, Building2, Users, FileText, Wallet
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import {
  generateAlerts,
  getAlertSummary,
  type Alert,
  type AlertSummary,
  type AlertSeverity,
  type AlertCategory,
} from '@/lib/alerts/alertService';

const severityConfig: Record<AlertSeverity, { icon: React.ElementType; color: string; bg: string }> = {
  critical: { icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-500/10 border-red-500/50' },
  high: { icon: AlertTriangle, color: 'text-orange-500', bg: 'bg-orange-500/10 border-orange-500/50' },
  medium: { icon: AlertTriangle, color: 'text-yellow-500', bg: 'bg-yellow-500/10 border-yellow-500/50' },
  low: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-500/10 border-blue-500/50' },
  info: { icon: Info, color: 'text-gray-500', bg: 'bg-gray-500/10 border-gray-500/50' },
};

const categoryConfig: Record<AlertCategory, { label: string; icon: React.ElementType }> = {
  covenant_breach: { label: 'Covenant Breach', icon: AlertCircle },
  covenant_warning: { label: 'Covenant Warning', icon: AlertTriangle },
  maturity_approaching: { label: 'Maturity', icon: Clock },
  payment_due: { label: 'Payment Due', icon: Wallet },
  kyc_expiring: { label: 'KYC/Verification', icon: Users },
  document_missing: { label: 'Documents', icon: FileText },
  capital_call_due: { label: 'Capital Call', icon: Wallet },
  distribution_pending: { label: 'Distribution', icon: Wallet },
  bank_verification: { label: 'Bank Verification', icon: Building2 },
  compliance: { label: 'Compliance', icon: CheckCircle2 },
  system: { label: 'System', icon: Bell },
};

export default function AlertCenter() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [summary, setSummary] = useState<AlertSummary | null>(null);
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    setIsLoading(true);
    try {
      const [alertsData, summaryData] = await Promise.all([
        generateAlerts(),
        getAlertSummary(),
      ]);
      setAlerts(alertsData);
      setSummary(summaryData);
    } catch (error) {
      console.error('Failed to load alerts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcknowledge = (alertId: string) => {
    setAcknowledgedAlerts(prev => new Set([...prev, alertId]));
  };

  const handleNavigate = (url: string | null) => {
    if (url) navigate(url);
  };

  // Filter alerts
  const filteredAlerts = alerts.filter(alert => {
    if (severityFilter !== 'all' && alert.severity !== severityFilter) return false;
    if (categoryFilter !== 'all' && alert.category !== categoryFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        alert.title.toLowerCase().includes(query) ||
        alert.message.toLowerCase().includes(query) ||
        alert.entityName?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  // Group alerts by category for tabs
  const criticalAlerts = filteredAlerts.filter(a => a.severity === 'critical');
  const actionRequiredAlerts = filteredAlerts.filter(a => a.actionRequired && !acknowledgedAlerts.has(a.id));

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Bell className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Alert Center</h1>
                <p className="text-sm text-muted-foreground">Monitor and manage platform alerts</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={loadAlerts}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-6 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <Card className="border-red-500/50 bg-red-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Critical</p>
                  <p className="text-3xl font-bold text-red-500">{summary?.critical || 0}</p>
                </div>
                <AlertCircle className="h-8 w-8 text-red-500/50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-orange-500/50 bg-orange-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">High</p>
                  <p className="text-3xl font-bold text-orange-500">{summary?.high || 0}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-orange-500/50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-yellow-500/50 bg-yellow-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Medium</p>
                  <p className="text-3xl font-bold text-yellow-500">{summary?.medium || 0}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-yellow-500/50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-500/50 bg-blue-500/5">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Low</p>
                  <p className="text-3xl font-bold text-blue-500">{summary?.low || 0}</p>
                </div>
                <Info className="h-8 w-8 text-blue-500/50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Action Required</p>
                  <p className="text-3xl font-bold">{summary?.actionRequired || 0}</p>
                </div>
                <Clock className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Total Alerts</p>
                  <p className="text-3xl font-bold">{summary?.total || 0}</p>
                </div>
                <Bell className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severity</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {Object.entries(categoryConfig).map(([key, config]) => (
                <SelectItem key={key} value={key}>{config.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Input
            placeholder="Search alerts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-64"
          />
        </div>

        {/* Alert Tabs */}
        <Tabs defaultValue="all" className="space-y-4">
          <TabsList>
            <TabsTrigger value="all">
              All Alerts ({filteredAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="critical" className="text-red-500">
              Critical ({criticalAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="action">
              Action Required ({actionRequiredAlerts.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-2">
            {filteredAlerts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-green-500" />
                  <p className="text-lg font-medium">No alerts</p>
                  <p className="text-sm text-muted-foreground">All systems operating normally</p>
                </CardContent>
              </Card>
            ) : (
              filteredAlerts.map(alert => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  isAcknowledged={acknowledgedAlerts.has(alert.id)}
                  onAcknowledge={() => handleAcknowledge(alert.id)}
                  onNavigate={() => handleNavigate(alert.actionUrl)}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="critical" className="space-y-2">
            {criticalAlerts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-green-500" />
                  <p className="text-lg font-medium">No critical alerts</p>
                  <p className="text-sm text-muted-foreground">No immediate action required</p>
                </CardContent>
              </Card>
            ) : (
              criticalAlerts.map(alert => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  isAcknowledged={acknowledgedAlerts.has(alert.id)}
                  onAcknowledge={() => handleAcknowledge(alert.id)}
                  onNavigate={() => handleNavigate(alert.actionUrl)}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="action" className="space-y-2">
            {actionRequiredAlerts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-green-500" />
                  <p className="text-lg font-medium">No pending actions</p>
                  <p className="text-sm text-muted-foreground">All action items have been addressed</p>
                </CardContent>
              </Card>
            ) : (
              actionRequiredAlerts.map(alert => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  isAcknowledged={acknowledgedAlerts.has(alert.id)}
                  onAcknowledge={() => handleAcknowledge(alert.id)}
                  onNavigate={() => handleNavigate(alert.actionUrl)}
                />
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Alert Card Component
function AlertCard({
  alert,
  isAcknowledged,
  onAcknowledge,
  onNavigate,
}: {
  alert: Alert;
  isAcknowledged: boolean;
  onAcknowledge: () => void;
  onNavigate: () => void;
}) {
  const severityStyle = severityConfig[alert.severity];
  const categoryInfo = categoryConfig[alert.category];
  const SeverityIcon = severityStyle.icon;
  const CategoryIcon = categoryInfo.icon;

  return (
    <Card className={`${severityStyle.bg} ${isAcknowledged ? 'opacity-60' : ''}`}>
      <CardContent className="py-4">
        <div className="flex items-start gap-4">
          <div className={`p-2 rounded-full ${severityStyle.bg}`}>
            <SeverityIcon className={`h-5 w-5 ${severityStyle.color}`} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold">{alert.title}</h3>
              <Badge variant="outline" className="text-xs">
                <CategoryIcon className="h-3 w-3 mr-1" />
                {categoryInfo.label}
              </Badge>
              {alert.actionRequired && !isAcknowledged && (
                <Badge variant="destructive" className="text-xs">Action Required</Badge>
              )}
            </div>

            <p className="text-sm text-muted-foreground mb-2">{alert.message}</p>

            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              {alert.entityName && (
                <span className="flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {alert.entityName}
                </span>
              )}
              {alert.dueDate && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Due: {new Date(alert.dueDate).toLocaleDateString()}
                </span>
              )}
              <span>
                Created: {new Date(alert.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isAcknowledged && (
              <Button variant="ghost" size="sm" onClick={onAcknowledge}>
                <Check className="h-4 w-4" />
              </Button>
            )}
            {alert.actionUrl && (
              <Button variant="outline" size="sm" onClick={onNavigate}>
                View
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
