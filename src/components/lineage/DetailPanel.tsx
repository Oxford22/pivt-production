import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  FileText, 
  Calculator, 
  History, 
  ExternalLink,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Edit2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { LineageNode, VerificationStatus } from './types';

interface DetailPanelProps {
  node: LineageNode | null;
  onClose: () => void;
  onTraceUpstream: () => void;
  onTraceDownstream: () => void;
}

const statusConfig: Record<VerificationStatus, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  verified: { label: 'Verified', color: 'text-success', icon: CheckCircle2 },
  pending: { label: 'Pending Review', color: 'text-warning', icon: Clock },
  discrepancy: { label: 'Discrepancy', color: 'text-destructive', icon: AlertTriangle },
  draft: { label: 'Draft', color: 'text-muted-foreground', icon: Edit2 }
};

// Mock audit history for demonstration
const mockAuditHistory = [
  { id: '1', action: 'Value Updated', user: 'Sarah Chen', timestamp: new Date(Date.now() - 3600000), details: 'Updated share count from 45,000 to 46,500' },
  { id: '2', action: 'Verified', user: 'Mike Johnson', timestamp: new Date(Date.now() - 7200000), details: 'Cross-referenced with cap table v3.2' },
  { id: '3', action: 'Created', user: 'System', timestamp: new Date(Date.now() - 86400000), details: 'Extracted from Stock Purchase Agreement' }
];

export const DetailPanel = ({ node, onClose, onTraceUpstream, onTraceDownstream }: DetailPanelProps) => {
  const [activeTab, setActiveTab] = useState('details');

  if (!node) return null;

  const status = statusConfig[node.data.status];
  const StatusIcon = status.icon;

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(num);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 400, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 400, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="absolute top-0 right-0 w-[380px] h-full bg-card border-l border-border/50 shadow-xl z-50 flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-border/50">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className="text-xs capitalize">
                  {node.data.type}
                </Badge>
                <span className={cn("flex items-center gap-1 text-xs", status.color)}>
                  <StatusIcon className="h-3 w-3" />
                  {status.label}
                </span>
              </div>
              <h3 className="font-semibold text-foreground truncate">{node.data.label}</h3>
              {node.data.description && (
                <p className="text-sm text-muted-foreground mt-1">{node.data.description}</p>
              )}
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="flex-shrink-0">
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2 mt-4">
            <Button variant="outline" size="sm" onClick={onTraceUpstream} className="flex-1">
              <ChevronRight className="h-4 w-4 mr-1 rotate-180" />
              Upstream
            </Button>
            <Button variant="outline" size="sm" onClick={onTraceDownstream} className="flex-1">
              Downstream
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <TabsList className="w-full justify-start px-4 border-b border-border/50 rounded-none bg-transparent">
            <TabsTrigger value="details" className="data-[state=active]:bg-muted">
              <FileText className="h-4 w-4 mr-2" />
              Details
            </TabsTrigger>
            <TabsTrigger value="calculation" className="data-[state=active]:bg-muted">
              <Calculator className="h-4 w-4 mr-2" />
              Calculation
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-muted">
              <History className="h-4 w-4 mr-2" />
              History
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1">
            <TabsContent value="details" className="p-4 m-0">
              <div className="space-y-4">
                {/* Amount */}
                {node.data.amount !== undefined && (
                  <div className="p-4 bg-muted/50 rounded-xl">
                    <p className="text-sm text-muted-foreground mb-1">Amount</p>
                    <p className="text-3xl font-bold text-foreground font-mono">
                      {formatCurrency(node.data.amount)}
                    </p>
                  </div>
                )}

                {/* Metadata */}
                <div className="space-y-3">
                  {node.data.sourceType && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Source Type</span>
                      <span className="text-sm font-medium capitalize">{node.data.sourceType.replace('_', ' ')}</span>
                    </div>
                  )}
                  
                  {node.data.confidence !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Confidence</span>
                      <span className={cn(
                        "text-sm font-medium",
                        node.data.confidence >= 90 ? "text-success" : node.data.confidence >= 70 ? "text-warning" : "text-destructive"
                      )}>
                        {node.data.confidence}%
                      </span>
                    </div>
                  )}

                  {node.data.tierNumber !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Tier</span>
                      <span className="text-sm font-medium">Tier {node.data.tierNumber}</span>
                    </div>
                  )}

                  {node.data.shares !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Shares</span>
                      <span className="text-sm font-medium font-mono">{node.data.shares.toLocaleString()}</span>
                    </div>
                  )}

                  {node.data.ownershipPercentage !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Ownership</span>
                      <span className="text-sm font-medium font-mono">{(node.data.ownershipPercentage * 100).toFixed(2)}%</span>
                    </div>
                  )}

                  {node.data.bankInfo && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Bank</span>
                      <span className="text-sm font-medium">{node.data.bankInfo}</span>
                    </div>
                  )}

                  {node.data.lastUpdated && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Last Updated</span>
                      <span className="text-sm font-medium">
                        {node.data.lastUpdated.toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>

                {/* Source Document Link */}
                {node.data.sourceType === 'document' && (
                  <Button variant="outline" className="w-full mt-4">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View Source Document
                  </Button>
                )}
              </div>
            </TabsContent>

            <TabsContent value="calculation" className="p-4 m-0">
              <div className="space-y-4">
                {node.data.formula ? (
                  <>
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Formula</p>
                      <div className="p-3 bg-muted rounded-lg">
                        <code className="text-sm font-mono text-foreground">{node.data.formula}</code>
                      </div>
                    </div>

                    {node.data.inputs && node.data.inputs.length > 0 && (
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Inputs</p>
                        <div className="space-y-2">
                          {node.data.inputs.map((input, i) => (
                            <div key={i} className="p-2 bg-muted/50 rounded-lg text-sm">
                              {input}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Calculator className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No calculation details available</p>
                    <p className="text-xs mt-1">This node represents source data</p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="history" className="p-4 m-0">
              <div className="space-y-3">
                {mockAuditHistory.map((entry) => (
                  <div key={entry.id} className="p-3 border border-border/50 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground">{entry.action}</span>
                      <span className="text-xs text-muted-foreground">
                        {entry.timestamp.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{entry.details}</p>
                    <p className="text-xs text-muted-foreground mt-1">by {entry.user}</p>
                  </div>
                ))}
              </div>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </motion.div>
    </AnimatePresence>
  );
};
