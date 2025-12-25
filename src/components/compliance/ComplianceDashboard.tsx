import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  FileText,
  Building2,
  Search,
  RefreshCw,
  Download,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useComplianceEngine } from '@/hooks/useComplianceEngine';
import { useComplianceReport } from '@/hooks/useComplianceReport';
import { cn } from '@/lib/utils';

interface ComplianceDashboardProps {
  dealId: string;
  dealName?: string;
}

export function ComplianceDashboard({ dealId, dealName }: ComplianceDashboardProps) {
  const { checkDealCompliance, isLoading: checkingCompliance } = useComplianceEngine();
  const { generateReport, report, isLoading: generatingReport } = useComplianceReport();
  const [searchQuery, setSearchQuery] = useState('');
  const [complianceData, setComplianceData] = useState<any>(null);

  useEffect(() => {
    if (dealId) {
      loadComplianceData();
    }
  }, [dealId]);

  const loadComplianceData = async () => {
    const data = await checkDealCompliance(dealId);
    if (data) {
      setComplianceData(data);
    }
  };

  const handleGenerateReport = async () => {
    await generateReport(dealId);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'compliant':
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case 'blocked':
        return <XCircle className="h-4 w-4 text-destructive" />;
      case 'pending_review':
        return <Clock className="h-4 w-4 text-amber-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      compliant: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
      blocked: 'bg-destructive/10 text-destructive border-destructive/20',
      pending_review: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
      warning: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    };
    return variants[status] || 'bg-muted text-muted-foreground';
  };

  const filteredRecipients = complianceData?.recipients?.filter((r: any) =>
    r.recipient_name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const stats = complianceData ? {
    total: complianceData.total_recipients,
    compliant: complianceData.compliant,
    blocked: complianceData.blocked,
    pending: complianceData.pending_review,
    warning: complianceData.warning,
    complianceRate: complianceData.total_recipients > 0
      ? Math.round((complianceData.compliant / complianceData.total_recipients) * 100)
      : 0,
  } : { total: 0, compliant: 0, blocked: 0, pending: 0, warning: 0, complianceRate: 0 };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Compliance Dashboard</h2>
            <p className="text-sm text-muted-foreground">{dealName || 'Deal Compliance Overview'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadComplianceData}
            disabled={checkingCompliance}
          >
            <RefreshCw className={cn('h-4 w-4 mr-2', checkingCompliance && 'animate-spin')} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={handleGenerateReport}
            disabled={generatingReport}
          >
            <Download className="h-4 w-4 mr-2" />
            Generate Report
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-5 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-card/50 backdrop-blur border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Recipients</span>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="text-2xl font-bold mt-2">{stats.total}</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className="bg-emerald-500/5 border-emerald-500/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-emerald-500">Compliant</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-bold mt-2 text-emerald-500">{stats.compliant}</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-destructive/5 border-destructive/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-destructive">Blocked</span>
                <XCircle className="h-4 w-4 text-destructive" />
              </div>
              <p className="text-2xl font-bold mt-2 text-destructive">{stats.blocked}</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Card className="bg-amber-500/5 border-amber-500/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-amber-500">Pending Review</span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <p className="text-2xl font-bold mt-2 text-amber-500">{stats.pending}</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-primary">Compliance Rate</span>
                <Shield className="h-4 w-4 text-primary" />
              </div>
              <p className="text-2xl font-bold mt-2 text-primary">{stats.complianceRate}%</p>
              <Progress value={stats.complianceRate} className="h-1 mt-2" />
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-3 gap-6">
        {/* Recipients List */}
        <Card className="col-span-2 bg-card/50 backdrop-blur border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Recipients Compliance Status</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search recipients..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 bg-background/50"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              <div className="space-y-2">
                {filteredRecipients.map((recipient: any, index: number) => (
                  <motion.div
                    key={recipient.recipient_id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-3 rounded-lg bg-background/50 border border-border/50 hover:border-primary/30 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(recipient.overall_status)}
                        <div>
                          <p className="font-medium">{recipient.recipient_name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            {recipient.blockers.length > 0 && (
                              <span className="text-xs text-destructive">
                                {recipient.blockers.length} blocker(s)
                              </span>
                            )}
                            {recipient.warnings.length > 0 && (
                              <span className="text-xs text-amber-500">
                                {recipient.warnings.length} warning(s)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Badge className={getStatusBadge(recipient.overall_status)}>
                        {recipient.overall_status.replace('_', ' ')}
                      </Badge>
                    </div>
                    
                    {/* Compliance checks summary */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {recipient.checks.slice(0, 4).map((check: any) => (
                        <div
                          key={check.rule_id}
                          className={cn(
                            'flex items-center gap-1 text-xs px-2 py-1 rounded-full',
                            check.passed
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : check.severity === 'critical'
                              ? 'bg-destructive/10 text-destructive'
                              : 'bg-amber-500/10 text-amber-500'
                          )}
                        >
                          {check.passed ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {check.rule_name}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ))}
                
                {filteredRecipients.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    {checkingCompliance ? 'Loading compliance data...' : 'No recipients found'}
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Summary Panel */}
        <Card className="bg-card/50 backdrop-blur border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Compliance Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* KYC Summary */}
            <div className="p-3 rounded-lg bg-background/50 border border-border/50">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">KYC Status</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Verified</span>
                  <span className="text-emerald-500">{report?.kyc_summary?.verified || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pending</span>
                  <span className="text-amber-500">{report?.kyc_summary?.pending || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Failed</span>
                  <span className="text-destructive">{report?.kyc_summary?.failed || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Expired</span>
                  <span className="text-destructive">{report?.kyc_summary?.expired || 0}</span>
                </div>
              </div>
            </div>

            {/* Tax Forms Summary */}
            <div className="p-3 rounded-lg bg-background/50 border border-border/50">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">Tax Forms</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">W-9</span>
                  <span>{report?.tax_summary?.w9_count || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">W-8BEN</span>
                  <span>{report?.tax_summary?.w8ben_count || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">W-8BEN-E</span>
                  <span>{report?.tax_summary?.w8bene_count || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Missing</span>
                  <span className="text-destructive">{report?.tax_summary?.missing || 0}</span>
                </div>
              </div>
            </div>

            {/* Bank Verification Summary */}
            <div className="p-3 rounded-lg bg-background/50 border border-border/50">
              <div className="flex items-center gap-2 mb-2">
                <Building2 className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">Bank Verification</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Verified</span>
                  <span className="text-emerald-500">{report?.bank_summary?.verified || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Unverified</span>
                  <span className="text-amber-500">{report?.bank_summary?.unverified || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Plaid</span>
                  <span>{report?.bank_summary?.plaid_verified || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Manual</span>
                  <span>{report?.bank_summary?.manual_verified || 0}</span>
                </div>
              </div>
            </div>

            {/* Deal Proceed Status */}
            <div className={cn(
              'p-4 rounded-lg border',
              complianceData?.can_proceed_with_deal
                ? 'bg-emerald-500/10 border-emerald-500/20'
                : 'bg-destructive/10 border-destructive/20'
            )}>
              <div className="flex items-center gap-2">
                {complianceData?.can_proceed_with_deal ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    <span className="font-medium text-emerald-500">Ready to Proceed</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-destructive" />
                    <span className="font-medium text-destructive">Compliance Issues</span>
                  </>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {complianceData?.can_proceed_with_deal
                  ? 'All recipients meet compliance requirements'
                  : `${stats.blocked} recipient(s) have blocking issues`
                }
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
