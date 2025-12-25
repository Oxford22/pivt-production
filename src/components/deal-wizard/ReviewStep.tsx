import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Circle,
  ChevronRight,
  ChevronLeft,
  Search,
  Filter,
  Download,
  Edit2,
  Eye,
  AlertCircle,
  Users,
  Shield,
  FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Recipient, Discrepancy, DealSetupData, ExtractionResult } from "./types";
import { DiscrepancyPanel } from "./DiscrepancyPanel";
import { DuplicateDetectionPanel } from "./DuplicateDetectionPanel";
import { DataQualityScore } from "./DataQualityScore";
import { DealSummaryPanel } from "./DealSummaryPanel";
import { useDataQualityScore } from "@/hooks/useDataQualityScore";
import { toast } from "@/hooks/use-toast";

interface ReviewStepProps {
  dealSetup: DealSetupData;
  recipients: Recipient[];
  discrepancies: Discrepancy[];
  extractions: ExtractionResult[];
  onResolveDiscrepancy: (id: string, resolution: string, resolvedValue: string) => void;
  onIgnoreDiscrepancy: (id: string) => void;
  onUpdateRecipient: (id: string, updates: Partial<Recipient>) => void;
  onMergeRecipients?: (keepId: string, mergeIds: string[]) => void;
  onRemoveRecipient?: (id: string) => void;
  onNext: () => void;
  onBack: () => void;
  dealId?: string;
}

export const ReviewStep = ({
  dealSetup,
  recipients,
  discrepancies,
  extractions,
  onResolveDiscrepancy,
  onIgnoreDiscrepancy,
  onUpdateRecipient,
  onMergeRecipients,
  onRemoveRecipient,
  onNext,
  onBack,
  dealId
}: ReviewStepProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showDiscrepanciesOnly, setShowDiscrepanciesOnly] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'recipients' | 'duplicates' | 'quality'>('summary');
  const [dismissedGroups, setDismissedGroups] = useState<Set<string>>(new Set());

  // Calculate data quality score
  const qualityResult = useDataQualityScore(dealSetup, extractions, recipients);

  const handleMergeRecipients = useCallback((keepId: string, mergeIds: string[]) => {
    if (onMergeRecipients) {
      onMergeRecipients(keepId, mergeIds);
      toast({
        title: "Recipients merged",
        description: `${mergeIds.length} duplicate${mergeIds.length > 1 ? 's' : ''} merged successfully.`
      });
    }
  }, [onMergeRecipients]);

  const handleDismissGroup = useCallback((groupId: string) => {
    setDismissedGroups(prev => new Set([...prev, groupId]));
  }, []);

  const pendingDiscrepancies = discrepancies.filter(d => d.status === 'pending');
  const criticalCount = pendingDiscrepancies.filter(d => d.severity === 'critical').length;
  const warningCount = pendingDiscrepancies.filter(d => d.severity === 'warning').length;
  const canProceed = criticalCount === 0 && qualityResult.isApprovalReady;

  // Calculate totals
  const totalGross = recipients.reduce((sum, r) => sum + (r.grossAmount || 0), 0);
  const totalNet = recipients.reduce((sum, r) => sum + (r.netPayment || 0), 0);
  const totalAtRisk = discrepancies
    .filter(d => d.status === 'pending' && d.variance)
    .reduce((sum, d) => sum + (d.variance || 0), 0);

  // Filter recipients
  const filteredRecipients = recipients.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase());
    const hasDiscrepancy = discrepancies.some(d => d.recipientName === r.name && d.status === 'pending');
    return matchesSearch && (!showDiscrepanciesOnly || hasDiscrepancy);
  });

  const getRecipientStatus = (recipient: Recipient) => {
    const recipientDiscrepancies = discrepancies.filter(
      d => d.recipientName === recipient.name && d.status === 'pending'
    );
    if (recipientDiscrepancies.some(d => d.severity === 'critical')) return 'error';
    if (recipientDiscrepancies.some(d => d.severity === 'warning')) return 'warning';
    if (recipientDiscrepancies.length > 0) return 'info';
    if (recipient.source === 'merged' || recipient.bankName) return 'verified';
    return 'pending';
  };

  const StatusIcon = ({ status }: { status: string }) => {
    switch (status) {
      case 'verified':
        return <CheckCircle2 className="h-4 w-4 text-success" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-warning" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-destructive" />;
      default:
        return <Circle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const formatCurrency = (num: number) => {
    if (num >= 1000000) {
      return `$${(num / 1000000).toFixed(2)}M`;
    }
    return `$${num.toLocaleString()}`;
  };

  return (
    <div className="flex gap-6">
      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {/* Stats Bar */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-border/50 rounded-xl p-4"
          >
            <p className="text-sm text-muted-foreground mb-1">Recipients</p>
            <p className="text-2xl font-semibold text-foreground">{recipients.length}</p>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-card border border-border/50 rounded-xl p-4"
          >
            <p className="text-sm text-muted-foreground mb-1">Total Gross</p>
            <p className="text-2xl font-semibold text-foreground">{formatCurrency(totalGross)}</p>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-card border border-border/50 rounded-xl p-4"
          >
            <p className="text-sm text-muted-foreground mb-1">Total Net</p>
            <p className="text-2xl font-semibold text-foreground">{formatCurrency(totalNet)}</p>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className={cn(
              "border rounded-xl p-4",
              totalAtRisk > 0 ? "bg-destructive/10 border-destructive/30" : "bg-success/10 border-success/30"
            )}
          >
            <p className="text-sm text-muted-foreground mb-1">At Risk</p>
            <p className={cn(
              "text-2xl font-semibold",
              totalAtRisk > 0 ? "text-destructive" : "text-success"
            )}>
              {formatCurrency(totalAtRisk)}
            </p>
          </motion.div>
        </div>

        {/* Filters */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search recipients..."
                className="pl-9 w-[260px]"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Switch
                checked={showDiscrepanciesOnly}
                onCheckedChange={setShowDiscrepanciesOnly}
                id="show-discrepancies"
              />
              <label htmlFor="show-discrepancies" className="text-sm text-muted-foreground cursor-pointer">
                Show discrepancies only
              </label>
            </div>
          </div>
          
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Recipients Table */}
        <div className="bg-card border border-border/50 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Name</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Source</th>
                  <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Shares</th>
                  <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Ownership</th>
                  <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Gross</th>
                  <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Net</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Bank</th>
                  <th className="text-center text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filteredRecipients.map((recipient) => {
                  const status = getRecipientStatus(recipient);
                  return (
                    <motion.tr
                      key={recipient.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={cn(
                        "hover:bg-muted/30 transition-colors",
                        status === 'error' && "bg-destructive/5",
                        status === 'warning' && "bg-warning/5"
                      )}
                    >
                      <td className="px-4 py-3">
                        <StatusIcon status={status} />
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-foreground">{recipient.name}</span>
                        {recipient.type && (
                          <Badge variant="outline" className="ml-2 text-xs">
                            {recipient.type}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground capitalize">
                        {recipient.source === 'merged' ? (
                          <span className="text-success">All Sources</span>
                        ) : recipient.source}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-mono">
                        {recipient.shares?.toLocaleString() || '-'}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-mono">
                        {recipient.ownershipPercentage ? `${(recipient.ownershipPercentage * 100).toFixed(2)}%` : '-'}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-mono">
                        {recipient.grossAmount ? formatCurrency(recipient.grossAmount) : '-'}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-mono font-medium">
                        {recipient.netPayment ? formatCurrency(recipient.netPayment) : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {recipient.bankName ? (
                          <span>{recipient.bankName} ****{recipient.accountNumber?.slice(-4)}</span>
                        ) : (
                          <span className="text-warning">Missing</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setSelectedRecipient(recipient.id)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex items-center justify-between mt-6 pt-6 border-t border-border/50">
          <Button variant="ghost" onClick={onBack} className="h-12 px-6">
            <ChevronLeft className="mr-2 h-5 w-5" />
            Back
          </Button>
          
          <div className="flex items-center gap-4">
            {/* Data Quality Compact Badge */}
            <DataQualityScore qualityResult={qualityResult} compact />
            
            {!canProceed && (
              <div className="flex items-center gap-2 text-warning">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">
                  {criticalCount > 0 
                    ? `Resolve ${criticalCount} critical discrepancies` 
                    : `${qualityResult.blockers.length} data issue(s)`}
                </span>
              </div>
            )}
            
            <Button 
              onClick={onNext}
              disabled={!canProceed}
              className="h-12 px-8 text-base font-medium"
            >
              Approve Deal
              <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Side Panel with Tabs */}
      <div className="w-[400px] shrink-0 space-y-4">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'summary' | 'recipients' | 'duplicates' | 'quality')}>
          <TabsList className="w-full grid grid-cols-4">
            <TabsTrigger value="summary">
              <FileText className="h-4 w-4" />
            </TabsTrigger>
            <TabsTrigger value="recipients">
              <AlertTriangle className="h-4 w-4" />
              {pendingDiscrepancies.length > 0 && (
                <Badge variant="destructive" className="ml-1 h-5 px-1.5 text-xs">{pendingDiscrepancies.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="duplicates">
              <Users className="h-4 w-4" />
            </TabsTrigger>
            <TabsTrigger value="quality">
              <Shield className="h-4 w-4" />
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="summary" className="mt-4">
            <ScrollArea className="h-[calc(100vh-320px)]">
              <DealSummaryPanel dealSetup={dealSetup} extractions={extractions} />
            </ScrollArea>
          </TabsContent>
          
          <TabsContent value="recipients" className="mt-4">
            <DiscrepancyPanel
              discrepancies={pendingDiscrepancies}
              onResolve={onResolveDiscrepancy}
              onIgnore={onIgnoreDiscrepancy}
            />
          </TabsContent>
          
          <TabsContent value="duplicates" className="mt-4">
            <DuplicateDetectionPanel
              recipients={recipients}
              dealId={dealId || ''}
              onMergeRecipients={handleMergeRecipients}
              onDismissGroup={handleDismissGroup}
            />
          </TabsContent>
          
          <TabsContent value="quality" className="mt-4">
            <DataQualityScore qualityResult={qualityResult} showDetails />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};
