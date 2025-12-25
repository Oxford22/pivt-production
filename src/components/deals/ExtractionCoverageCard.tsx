import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, AlertCircle, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDealFinancials, MetricType } from "@/hooks/useDealFinancials";

interface ExtractionCoverageCardProps {
  dealId: string;
  onUploadClick?: () => void;
}

const metricLabels: Record<string, string> = {
  purchase_price: 'Purchase Price',
  enterprise_value: 'Enterprise Value',
  adjusted_ebitda: 'EBITDA',
  revenue: 'Revenue',
  net_working_capital: 'Net Working Cap',
  debt: 'Debt',
  total_debt: 'Total Debt',
  cash: 'Cash',
  gross_profit: 'Gross Profit',
  target_nwc: 'Target NWC',
  ebitda: 'Raw EBITDA',
  escrow_amount: 'Escrow Amount',
};

export function ExtractionCoverageCard({ dealId, onUploadClick }: ExtractionCoverageCardProps) {
  const { getExtractionCoverage, isLoading } = useDealFinancials(dealId);
  
  if (isLoading) return null;

  const coverage = getExtractionCoverage();

  const getIcon = (item: { extracted: boolean; verified: boolean; confidence: number }) => {
    if (item.verified) {
      return <CheckCircle2 className="h-4 w-4 text-green-600" />;
    }
    if (item.extracted && item.confidence >= 0.7) {
      return <div className="h-4 w-4 rounded-full border-2 border-green-500 bg-green-100" />;
    }
    if (item.extracted) {
      return <div className="h-4 w-4 rounded-full border-2 border-amber-500 bg-amber-100" />;
    }
    return <Circle className="h-4 w-4 text-muted-foreground/50" />;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-medium">Extraction Coverage</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Metric Grid */}
        <div className="grid grid-cols-3 gap-3">
          {coverage.coverage.map((item) => (
            <div 
              key={item.metric} 
              className={cn(
                "flex items-center gap-2 p-2 rounded-md",
                item.extracted ? "bg-muted/50" : "bg-transparent"
              )}
            >
              {getIcon(item)}
              <span className={cn(
                "text-sm",
                item.extracted ? "text-foreground" : "text-muted-foreground"
              )}>
                {metricLabels[item.metric]}
              </span>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="flex items-center justify-between pt-2 border-t">
          <div className="text-sm">
            <span className="font-medium">{coverage.extracted} of {coverage.total}</span>
            <span className="text-muted-foreground"> key metrics extracted</span>
          </div>
          
          {coverage.missing.length > 0 && (
            <Button variant="outline" size="sm" onClick={onUploadClick}>
              <Upload className="h-4 w-4 mr-1" />
              Upload Docs
            </Button>
          )}
        </div>

        {/* Missing Metrics Hint */}
        {coverage.missing.length > 0 && coverage.missing.length <= 3 && (
          <p className="text-xs text-muted-foreground flex items-start gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
            Missing: {coverage.missing.map(m => metricLabels[m]).join(', ')} 
            — likely in SPA Exhibit or QofE Report
          </p>
        )}
      </CardContent>
    </Card>
  );
}
