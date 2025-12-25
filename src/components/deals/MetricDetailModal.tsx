import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  ExternalLink,
  Save,
  Crown
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDealFinancials, MetricType, DealFinancial } from "@/hooks/useDealFinancials";
import { useState } from "react";

interface MetricDetailModalProps {
  dealId: string;
  metricType: MetricType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const metricLabels: Record<string, string> = {
  ebitda: 'EBITDA',
  adjusted_ebitda: 'Adjusted EBITDA',
  revenue: 'Revenue',
  gross_profit: 'Gross Profit',
  enterprise_value: 'Enterprise Value',
  purchase_price: 'Purchase Price',
  net_working_capital: 'Net Working Capital',
  target_nwc: 'Target NWC',
  debt: 'Debt',
  total_debt: 'Total Debt',
  cash: 'Cash',
  escrow_amount: 'Escrow Amount',
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export function MetricDetailModal({ dealId, metricType, open, onOpenChange }: MetricDetailModalProps) {
  const { 
    financials, 
    discrepancies, 
    getBestMetric, 
    verifyMetric, 
    addMetric,
    resolveDiscrepancy 
  } = useDealFinancials(dealId);
  
  const [manualValue, setManualValue] = useState('');

  const metric = getBestMetric(metricType);
  const allMetricsOfType = financials.filter(f => f.metric_type === metricType);
  const relatedDiscrepancies = discrepancies.filter(d => d.metric_type === metricType && d.status === 'open');

  const handleSaveManual = () => {
    const value = parseFloat(manualValue.replace(/[^0-9.]/g, ''));
    if (!isNaN(value)) {
      addMetric.mutate({
        metric_type: metricType,
        value,
        period: metric?.period || undefined,
      });
      setManualValue('');
    }
  };

  // Get the two sources for side-by-side comparison
  const getComparisonSources = () => {
    if (relatedDiscrepancies.length === 0) return null;
    const disc = relatedDiscrepancies[0];
    const primary = allMetricsOfType.find(m => m.id === disc.primary_source_id);
    const conflicting = allMetricsOfType.find(m => m.id === disc.conflicting_source_id);
    return { primary, conflicting, discrepancy: disc };
  };

  const comparison = getComparisonSources();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{metricLabels[metricType]}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Current Value */}
          {metric ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Current Value</p>
                  <p className="text-3xl font-bold font-mono">
                    {formatCurrency(metric.value)}
                    {metric.period && (
                      <span className="text-lg font-normal text-muted-foreground ml-2">
                        ({metric.period})
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {metric.is_verified ? (
                    <Badge className="bg-green-100 text-green-800 border-green-200">
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      Verified
                    </Badge>
                  ) : (
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => verifyMetric.mutate(metric.id)}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-1" />
                      Verify
                    </Button>
                  )}
                </div>
              </div>

              {metric.verified_by && metric.verified_at && (
                <p className="text-sm text-muted-foreground">
                  Verified on {new Date(metric.verified_at).toLocaleDateString()}
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-4 text-muted-foreground">
              No value extracted for this metric
            </div>
          )}

          {/* Side-by-Side Source Comparison (for discrepancies) */}
          {comparison && comparison.primary && comparison.conflicting && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                <h3 className="font-medium text-amber-800">Source Comparison</h3>
                <Badge variant="outline" className={cn(
                  comparison.discrepancy.severity === 'critical' ? "border-red-300 text-red-700" :
                  comparison.discrepancy.severity === 'high' ? "border-orange-300 text-orange-700" :
                  "border-amber-300 text-amber-700"
                )}>
                  {comparison.discrepancy.variance_percent?.toFixed(1)}% variance
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Primary Source (Higher Trust) */}
                <div className={cn(
                  "border rounded-lg p-4 relative",
                  "bg-green-50/50 border-green-200"
                )}>
                  <div className="absolute -top-2 left-3 px-2 bg-green-100 text-green-800 text-xs font-medium rounded">
                    <Crown className="h-3 w-3 inline mr-1" />
                    Recommended
                  </div>
                  
                  <div className="mt-2 space-y-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">
                        {comparison.primary.source_document?.file_name || 'Source Document'}
                      </span>
                    </div>
                    
                    {comparison.primary.source_page && (
                      <p className="text-xs text-muted-foreground">Page {comparison.primary.source_page}</p>
                    )}
                    
                    <p className="text-2xl font-bold font-mono text-green-800">
                      {formatCurrency(comparison.primary.value)}
                    </p>
                    
                    {comparison.primary.source_excerpt && (
                      <blockquote className="text-sm italic text-muted-foreground border-l-2 border-green-300 pl-3">
                        "{comparison.primary.source_excerpt}"
                      </blockquote>
                    )}
                    
                    <Button 
                      size="sm" 
                      className="w-full bg-green-600 hover:bg-green-700"
                      onClick={() => resolveDiscrepancy.mutate({
                        discrepancyId: comparison.discrepancy.id,
                        resolution: 'resolved',
                        useValue: 'primary',
                      })}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-1" />
                      Use This
                    </Button>
                  </div>
                </div>

                {/* Conflicting Source */}
                <div className="border rounded-lg p-4 bg-muted/30">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">
                        {comparison.conflicting.source_document?.file_name || 'Source Document'}
                      </span>
                    </div>
                    
                    {comparison.conflicting.source_page && (
                      <p className="text-xs text-muted-foreground">Page {comparison.conflicting.source_page}</p>
                    )}
                    
                    <p className="text-2xl font-bold font-mono">
                      {formatCurrency(comparison.conflicting.value)}
                    </p>
                    
                    {comparison.conflicting.source_excerpt && (
                      <blockquote className="text-sm italic text-muted-foreground border-l-2 pl-3">
                        "{comparison.conflicting.source_excerpt}"
                      </blockquote>
                    )}
                    
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="w-full"
                      onClick={() => resolveDiscrepancy.mutate({
                        discrepancyId: comparison.discrepancy.id,
                        resolution: 'resolved',
                        useValue: 'conflicting',
                      })}
                    >
                      Use This
                    </Button>
                  </div>
                </div>
              </div>

              <div className="flex justify-center">
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="text-muted-foreground"
                  onClick={() => resolveDiscrepancy.mutate({
                    discrepancyId: comparison.discrepancy.id,
                    resolution: 'ignored',
                  })}
                >
                  Ignore This Discrepancy
                </Button>
              </div>
            </div>
          )}

          {/* Source Information (when no discrepancy) */}
          {!comparison && metric?.source_document && (
            <div className="border rounded-lg p-4 bg-muted/30">
              <div className="flex items-start gap-3">
                <FileText className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{metric.source_document.file_name}</p>
                    <Button variant="ghost" size="sm">
                      <ExternalLink className="h-4 w-4 mr-1" />
                      View Document
                    </Button>
                  </div>
                  {metric.source_page && (
                    <p className="text-sm text-muted-foreground">Page {metric.source_page}</p>
                  )}
                  {metric.source_excerpt && (
                    <blockquote className="mt-2 text-sm italic text-muted-foreground border-l-2 pl-3">
                      "{metric.source_excerpt}"
                    </blockquote>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* All Sources */}
          {allMetricsOfType.length > 1 && !comparison && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground">All Sources</h3>
              <div className="space-y-2">
                {allMetricsOfType.map((m) => (
                  <div 
                    key={m.id} 
                    className={cn(
                      "flex items-center justify-between p-3 rounded-lg border",
                      m.id === metric?.id ? "bg-primary/5 border-primary/20" : "bg-muted/30"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">
                          {m.source_document?.file_name || 'Unknown source'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {m.extraction_method === 'manual_entry' ? 'Manual entry' : 'AI extracted'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-medium">{formatCurrency(m.value)}</p>
                      {m.is_verified && (
                        <Badge variant="outline" className="text-xs">Verified</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Manual Override */}
          <div className="border-t pt-4">
            <Label className="text-sm text-muted-foreground">Manual Override</Label>
            <div className="flex gap-2 mt-2">
              <Input
                placeholder="Enter value..."
                value={manualValue}
                onChange={(e) => setManualValue(e.target.value)}
                className="font-mono"
              />
              <Button onClick={handleSaveManual} disabled={!manualValue}>
                <Save className="h-4 w-4 mr-1" />
                Save
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Will be marked as manually entered with 100% confidence
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
