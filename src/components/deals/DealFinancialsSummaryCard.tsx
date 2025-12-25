import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  CheckCircle2, 
  AlertTriangle, 
  Circle, 
  Edit2, 
  ArrowRight,
  TrendingUp
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDealFinancials, MetricType } from "@/hooks/useDealFinancials";
import { useState } from "react";
import { MetricDetailModal } from "./MetricDetailModal";

interface DealFinancialsSummaryCardProps {
  dealId: string;
  onViewDiscrepancies?: () => void;
}

const formatCurrency = (value: number, compact = false) => {
  if (compact && value >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const formatMultiple = (value: number) => `${value.toFixed(1)}x`;

const getConfidenceIcon = (confidence: number | null, isVerified: boolean) => {
  if (isVerified) {
    return <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />;
  }
  if (confidence === null) return null;
  if (confidence >= 0.9) {
    return <div className="h-3.5 w-3.5 rounded-full bg-green-500 flex items-center justify-center">
      <div className="h-1.5 w-1.5 rounded-full bg-white" />
    </div>;
  }
  if (confidence >= 0.7) {
    return <div className="h-3.5 w-3.5 rounded-full border-2 border-amber-500 bg-amber-100" />;
  }
  return <Circle className="h-3.5 w-3.5 text-muted-foreground" />;
};

const getConfidenceLabel = (confidence: number | null, isVerified: boolean, sourceName?: string) => {
  if (isVerified) return '✓ Verified';
  if (sourceName) return sourceName;
  if (confidence === null) return '';
  if (confidence >= 0.9) return `◐ ${Math.round(confidence * 100)}% conf`;
  if (confidence >= 0.7) return `◑ ${Math.round(confidence * 100)}% conf`;
  return `○ ${Math.round(confidence * 100)}% conf`;
};

export function DealFinancialsSummaryCard({ dealId, onViewDiscrepancies }: DealFinancialsSummaryCardProps) {
  const { 
    financials, 
    discrepancies, 
    isLoading, 
    getBestMetric, 
    getImpliedMultiple 
  } = useDealFinancials(dealId);
  
  const [selectedMetric, setSelectedMetric] = useState<MetricType | null>(null);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (financials.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-8 text-center">
          <TrendingUp className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
          <h3 className="font-medium text-muted-foreground">No Financial Metrics</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Upload and process deal documents to extract financial data
          </p>
        </CardContent>
      </Card>
    );
  }

  const ev = getBestMetric('enterprise_value') || getBestMetric('purchase_price');
  const ebitda = getBestMetric('adjusted_ebitda', 'LTM') || getBestMetric('ebitda', 'LTM');
  const revenue = getBestMetric('revenue', 'LTM');
  const nwc = getBestMetric('net_working_capital');
  const targetNwc = getBestMetric('target_nwc');
  
  const evEbitdaMultiple = getImpliedMultiple('ev_ebitda');
  const grossMarginMetric = getBestMetric('gross_profit');

  const openDiscrepancies = discrepancies.filter(d => d.status === 'open');
  const hasDiscrepancies = openDiscrepancies.length > 0;

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg font-semibold">Deal Financials</CardTitle>
          <Button variant="ghost" size="sm">
            <Edit2 className="h-4 w-4 mr-1" />
            Edit
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Primary Metrics Row */}
          <div className="grid grid-cols-3 gap-6">
            {/* Enterprise Value */}
            <button 
              className="text-left hover:bg-muted/50 rounded-lg p-2 -m-2 transition-colors"
              onClick={() => setSelectedMetric(ev?.metric_type as MetricType)}
            >
              <p className="text-sm text-muted-foreground">Enterprise Value</p>
              <p className="text-2xl font-bold font-mono">
                {ev ? formatCurrency(ev.value, true) : '—'}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                {ev && getConfidenceIcon(ev.confidence_score, ev.is_verified)}
                <span className="text-xs text-muted-foreground">
                  {ev ? getConfidenceLabel(ev.confidence_score, ev.is_verified) : 'Not extracted'}
                </span>
              </div>
            </button>

            {/* Adjusted EBITDA */}
            <button 
              className="text-left hover:bg-muted/50 rounded-lg p-2 -m-2 transition-colors"
              onClick={() => setSelectedMetric('adjusted_ebitda')}
            >
              <p className="text-sm text-muted-foreground">Adj. EBITDA (LTM)</p>
              <p className="text-2xl font-bold font-mono">
                {ebitda ? formatCurrency(ebitda.value, true) : '—'}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                {ebitda && getConfidenceIcon(ebitda.confidence_score, ebitda.is_verified)}
                <span className="text-xs text-muted-foreground">
                  {ebitda ? getConfidenceLabel(
                    ebitda.confidence_score, 
                    ebitda.is_verified,
                    ebitda.source_document?.file_name?.split('.')[0]
                  ) : 'Not extracted'}
                </span>
              </div>
            </button>

            {/* Multiple */}
            <div className="text-left p-2 -m-2">
              <p className="text-sm text-muted-foreground">Multiple</p>
              <p className="text-2xl font-bold font-mono">
                {evEbitdaMultiple ? formatMultiple(evEbitdaMultiple) : '—'}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                {evEbitdaMultiple && (
                  <Badge variant="outline" className="text-xs font-normal">
                    implied
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t" />

          {/* Secondary Metrics Row */}
          <div className="grid grid-cols-3 gap-6">
            {/* Revenue */}
            <button 
              className="text-left hover:bg-muted/50 rounded-lg p-2 -m-2 transition-colors"
              onClick={() => setSelectedMetric('revenue')}
            >
              <p className="text-sm text-muted-foreground">Revenue (LTM)</p>
              <p className="text-xl font-semibold font-mono">
                {revenue ? formatCurrency(revenue.value, true) : '—'}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                {revenue && getConfidenceIcon(revenue.confidence_score, revenue.is_verified)}
                <span className="text-xs text-muted-foreground">
                  {revenue 
                    ? getConfidenceLabel(revenue.confidence_score, revenue.is_verified)
                    : 'Not extracted'}
                </span>
              </div>
            </button>

            {/* Gross Margin - placeholder */}
            <div className="text-left p-2 -m-2">
              <p className="text-sm text-muted-foreground">Gross Margin</p>
              <p className="text-xl font-semibold font-mono">—</p>
              <span className="text-xs text-muted-foreground">Not extracted</span>
            </div>

            {/* NWC */}
            <button 
              className="text-left hover:bg-muted/50 rounded-lg p-2 -m-2 transition-colors"
              onClick={() => setSelectedMetric('net_working_capital')}
            >
              <p className="text-sm text-muted-foreground">Net Working Capital</p>
              <p className="text-xl font-semibold font-mono">
                {nwc ? formatCurrency(nwc.value, true) : '—'}
                {targetNwc && (
                  <span className="text-sm font-normal text-muted-foreground ml-1">
                    (Target: {formatCurrency(targetNwc.value, true)})
                  </span>
                )}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                {nwc && getConfidenceIcon(nwc.confidence_score, nwc.is_verified)}
                <span className="text-xs text-muted-foreground">
                  {nwc 
                    ? getConfidenceLabel(nwc.confidence_score, nwc.is_verified)
                    : 'Not extracted'}
                </span>
              </div>
            </button>
          </div>

          {/* Discrepancy Warning */}
          {hasDiscrepancies && (
            <div className={cn(
              "flex items-center justify-between p-3 rounded-lg border",
              openDiscrepancies.some(d => d.severity === 'critical') 
                ? "bg-red-50 border-red-200" 
                : "bg-amber-50 border-amber-200"
            )}>
              <div className="flex items-center gap-2">
                <AlertTriangle className={cn(
                  "h-5 w-5",
                  openDiscrepancies.some(d => d.severity === 'critical')
                    ? "text-red-600"
                    : "text-amber-600"
                )} />
                <span className={cn(
                  "text-sm font-medium",
                  openDiscrepancies.some(d => d.severity === 'critical')
                    ? "text-red-800"
                    : "text-amber-800"
                )}>
                  {openDiscrepancies.length} metric{openDiscrepancies.length !== 1 ? 's have' : ' has'} conflicting values across documents
                </span>
              </div>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={onViewDiscrepancies}
                className={cn(
                  openDiscrepancies.some(d => d.severity === 'critical')
                    ? "text-red-700 hover:bg-red-100"
                    : "text-amber-700 hover:bg-amber-100"
                )}
              >
                View Details
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Metric Detail Modal */}
      {selectedMetric && (
        <MetricDetailModal
          dealId={dealId}
          metricType={selectedMetric}
          open={!!selectedMetric}
          onOpenChange={(open) => !open && setSelectedMetric(null)}
        />
      )}
    </>
  );
}
