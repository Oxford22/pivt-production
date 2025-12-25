import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle 
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { 
  AlertTriangle, AlertCircle, Info, CheckCircle2, 
  DollarSign, Eye, Check, X, ArrowRight 
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Discrepancy {
  type: string;
  severity: 'critical' | 'warning' | 'info';
  field: string;
  description: string;
  sourceALabel: string;
  sourceAValue: string;
  sourceBLabel: string;
  sourceBValue: string;
  variance?: number;
  varianceDescription?: string;
  recipientName?: string;
  status?: 'pending' | 'resolved' | 'ignored';
}

interface Props {
  discrepancies: Discrepancy[];
  summary: {
    total: number;
    critical: number;
    warning: number;
    info: number;
    totalExposure: number;
  } | null;
  onUpdateDiscrepancy: (id: string, updates: Partial<Discrepancy>) => void;
  extractions: Array<{ type: string; name: string; data: any }>;
}

const SEVERITY_CONFIG = {
  critical: { icon: AlertCircle, color: 'text-destructive', bg: 'bg-destructive/10', badge: 'destructive' as const },
  warning: { icon: AlertTriangle, color: 'text-yellow-600', bg: 'bg-yellow-500/10', badge: 'secondary' as const },
  info: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-500/10', badge: 'outline' as const },
};

const TYPE_LABELS: Record<string, string> = {
  payment_amount_mismatch: 'Payment Amount Mismatch',
  name_mismatch: 'Name Mismatch',
  missing_recipient: 'Missing Recipient',
  share_count_mismatch: 'Share Count Mismatch',
  purchase_price_mismatch: 'Purchase Price Mismatch',
  per_share_price_error: 'Per-Share Price Error',
  escrow_amount_mismatch: 'Escrow Amount Mismatch',
  duplicate_recipient: 'Possible Duplicate',
  invalid_bank_details: 'Invalid Bank Details',
};

export function DiscrepancyDashboard({ discrepancies, summary, onUpdateDiscrepancy, extractions }: Props) {
  const [selectedDiscrepancy, setSelectedDiscrepancy] = useState<{ index: number; discrepancy: Discrepancy } | null>(null);
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning' | 'info' | 'pending' | 'resolved'>('all');

  const filteredDiscrepancies = discrepancies.filter(d => {
    if (filter === 'all') return true;
    if (filter === 'pending') return d.status === 'pending';
    if (filter === 'resolved') return d.status === 'resolved' || d.status === 'ignored';
    return d.severity === filter;
  });

  const pendingCount = discrepancies.filter(d => d.status === 'pending').length;
  const resolvedCount = discrepancies.filter(d => d.status === 'resolved' || d.status === 'ignored').length;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Discrepancies</p>
                  <p className="text-3xl font-bold">{summary.total}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card className={cn(summary.critical > 0 && "border-destructive")}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Critical Issues</p>
                  <p className="text-3xl font-bold text-destructive">{summary.critical}</p>
                </div>
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">$ Exposure</p>
                  <p className="text-3xl font-bold">${(summary.totalExposure / 1000000).toFixed(2)}M</p>
                </div>
                <DollarSign className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Resolved</p>
                  <p className="text-3xl font-bold text-green-600">{resolvedCount}/{summary.total}</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground mr-2">Filter:</span>
        {[
          { value: 'all', label: 'All', count: discrepancies.length },
          { value: 'critical', label: 'Critical', count: summary?.critical || 0 },
          { value: 'warning', label: 'Warning', count: summary?.warning || 0 },
          { value: 'pending', label: 'Pending', count: pendingCount },
          { value: 'resolved', label: 'Resolved', count: resolvedCount },
        ].map(f => (
          <Button
            key={f.value}
            variant={filter === f.value ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f.value as any)}
          >
            {f.label}
            <Badge variant="secondary" className="ml-2">{f.count}</Badge>
          </Button>
        ))}
      </div>

      {/* Discrepancy List */}
      <Card>
        <CardHeader>
          <CardTitle>Verification Results</CardTitle>
          <CardDescription>
            Review and resolve discrepancies between your M&A documents
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {filteredDiscrepancies.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No discrepancies match the selected filter
            </div>
          ) : (
            filteredDiscrepancies.map((disc, index) => {
              const config = SEVERITY_CONFIG[disc.severity];
              const Icon = config.icon;
              const isResolved = disc.status === 'resolved' || disc.status === 'ignored';

              return (
                <div
                  key={index}
                  className={cn(
                    "flex items-start gap-4 p-4 rounded-lg border transition-colors",
                    isResolved && "opacity-60",
                    config.bg
                  )}
                >
                  <Icon className={cn("h-5 w-5 mt-0.5", config.color)} />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{TYPE_LABELS[disc.type] || disc.type}</span>
                      <Badge variant={config.badge}>{disc.severity}</Badge>
                      {isResolved && (
                        <Badge variant="outline" className="bg-green-500/10 text-green-600">
                          {disc.status}
                        </Badge>
                      )}
                    </div>
                    
                    <p className="text-sm text-muted-foreground mb-2">{disc.description}</p>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="p-2 bg-background rounded border">
                        <span className="text-xs text-muted-foreground">{disc.sourceALabel}</span>
                        <p className="font-mono font-medium">{disc.sourceAValue}</p>
                      </div>
                      <div className="p-2 bg-background rounded border">
                        <span className="text-xs text-muted-foreground">{disc.sourceBLabel}</span>
                        <p className="font-mono font-medium">{disc.sourceBValue}</p>
                      </div>
                    </div>

                    {disc.varianceDescription && (
                      <p className="text-sm font-medium mt-2 text-destructive">
                        Variance: {disc.varianceDescription}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedDiscrepancy({ index, discrepancy: disc })}
                    >
                      <Eye className="h-4 w-4 mr-1" /> Details
                    </Button>
                    
                    {!isResolved && (
                      <>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => onUpdateDiscrepancy(index.toString(), { status: 'resolved' })}
                        >
                          <Check className="h-4 w-4 mr-1" /> Resolve
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onUpdateDiscrepancy(index.toString(), { status: 'ignored' })}
                        >
                          <X className="h-4 w-4 mr-1" /> Ignore
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Detail Sheet */}
      <Sheet open={!!selectedDiscrepancy} onOpenChange={() => setSelectedDiscrepancy(null)}>
        <SheetContent className="w-[600px] sm:max-w-[600px]">
          {selectedDiscrepancy && (
            <>
              <SheetHeader>
                <SheetTitle>
                  {TYPE_LABELS[selectedDiscrepancy.discrepancy.type] || selectedDiscrepancy.discrepancy.type}
                </SheetTitle>
                <SheetDescription>
                  {selectedDiscrepancy.discrepancy.description}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                {/* Side by Side Comparison */}
                <div>
                  <h4 className="font-medium mb-3">Document Comparison</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">{selectedDiscrepancy.discrepancy.sourceALabel}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="font-mono text-lg">{selectedDiscrepancy.discrepancy.sourceAValue}</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">{selectedDiscrepancy.discrepancy.sourceBLabel}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="font-mono text-lg">{selectedDiscrepancy.discrepancy.sourceBValue}</p>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                {selectedDiscrepancy.discrepancy.variance && (
                  <div className="p-4 bg-destructive/10 rounded-lg">
                    <p className="text-sm text-muted-foreground">Financial Exposure</p>
                    <p className="text-2xl font-bold text-destructive">
                      ${selectedDiscrepancy.discrepancy.variance.toLocaleString()}
                    </p>
                    {selectedDiscrepancy.discrepancy.varianceDescription && (
                      <p className="text-sm mt-1">{selectedDiscrepancy.discrepancy.varianceDescription}</p>
                    )}
                  </div>
                )}

                <Separator />

                {/* Resolution Actions */}
                <div>
                  <h4 className="font-medium mb-3">Resolution</h4>
                  <div className="space-y-2">
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => {
                        onUpdateDiscrepancy(selectedDiscrepancy.index.toString(), { status: 'resolved' });
                        setSelectedDiscrepancy(null);
                      }}
                    >
                      <ArrowRight className="h-4 w-4 mr-2" />
                      Use {selectedDiscrepancy.discrepancy.sourceALabel} Value
                    </Button>
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => {
                        onUpdateDiscrepancy(selectedDiscrepancy.index.toString(), { status: 'resolved' });
                        setSelectedDiscrepancy(null);
                      }}
                    >
                      <ArrowRight className="h-4 w-4 mr-2" />
                      Use {selectedDiscrepancy.discrepancy.sourceBLabel} Value
                    </Button>
                    <Button 
                      className="w-full justify-start" 
                      variant="ghost"
                      onClick={() => {
                        onUpdateDiscrepancy(selectedDiscrepancy.index.toString(), { status: 'ignored' });
                        setSelectedDiscrepancy(null);
                      }}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Mark as Non-Issue
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
