import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Building2, DollarSign, Users, Calendar, TrendingUp, 
  FileCheck, Layers, UserCheck, BarChart3, ChevronDown, ChevronUp,
  TrendingDown, Percent, Target
} from "lucide-react";
import { PEMetricsAnalysis } from './PEMetricsAnalysis';
import { cn } from "@/lib/utils";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Party {
  name: string;
  role: string;
  confidence?: number;
}

interface Recipient {
  name: string;
  netPayment: number;
  ownershipPercentage: number;
  entityType?: string;
  confidence?: number;
}

interface WaterfallTier {
  tierNumber: number;
  category: string;
  totalAmount: number;
  description?: string;
}

interface DocumentConfidence {
  fileName: string;
  documentType: string;
  confidence: number;
  metricsExtracted: number;
}

interface FinancialMetric {
  metric_type: string;
  value: number;
  period_label?: string;
  period_type?: string;
  confidence?: number;
  currency?: string;
  excerpt?: string;
  table_name?: string;
}

interface ExtractionResultsPanelProps {
  dealInfo: {
    dealName?: string;
    targetCompany?: string;
    buyerName?: string;
    sponsorName?: string;
    purchasePrice?: number;
    closingDate?: string;
    signingDate?: string;
    dealStructure?: string;
    // Additional financial fields
    revenue?: number;
    ebitda?: number;
    enterpriseValue?: number;
    equityValue?: number;
  };
  recipients: Recipient[];
  parties: Party[];
  waterfallTiers: WaterfallTier[];
  documentConfidences: DocumentConfidence[];
  metrics?: FinancialMetric[];
  className?: string;
}

const roleColors: Record<string, string> = {
  buyer: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  seller: "bg-green-500/20 text-green-400 border-green-500/30",
  target: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  advisor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  legal: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  lender: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  escrow: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
  default: "bg-muted text-muted-foreground border-border",
};

const getRoleColor = (role: string) => {
  const normalizedRole = role.toLowerCase();
  for (const [key, value] of Object.entries(roleColors)) {
    if (normalizedRole.includes(key)) return value;
  }
  return roleColors.default;
};

const getConfidenceColor = (confidence: number) => {
  if (confidence >= 90) return "text-green-400";
  if (confidence >= 70) return "text-yellow-400";
  return "text-red-400";
};

const getConfidenceBg = (confidence: number) => {
  if (confidence >= 90) return "bg-green-500/20 border-green-500/30";
  if (confidence >= 70) return "bg-yellow-500/20 border-yellow-500/30";
  return "bg-red-500/20 border-red-500/30";
};

const formatMetricType = (type: string): string => {
  const typeMap: Record<string, string> = {
    revenue: 'Revenue',
    ebitda: 'EBITDA',
    adjusted_ebitda: 'Adj. EBITDA',
    ebitda_margin: 'EBITDA Margin',
    gross_margin: 'Gross Margin',
    arr: 'ARR',
    mrr: 'MRR',
    purchase_price: 'Purchase Price',
    enterprise_value: 'Enterprise Value',
    equity_value: 'Equity Value',
    net_working_capital: 'Net Working Capital',
    gross_profit: 'Gross Profit',
  };
  return typeMap[type] || type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};

const formatMetricValue = (metric: FinancialMetric): string => {
  const { metric_type, value, currency = 'USD' } = metric;
  
  // Handle percentage metrics
  if (metric_type.includes('margin') || metric_type.includes('percent') || metric_type === 'gross_margin') {
    if (value <= 1) {
      return `${(value * 100).toFixed(1)}%`;
    }
    return `${value.toFixed(1)}%`;
  }
  
  // Handle currency metrics
  return formatCurrency(value, { compact: true, currency });
};

export function ExtractionResultsPanel({
  dealInfo,
  recipients,
  parties,
  waterfallTiers,
  documentConfidences,
  metrics = [],
  className,
}: ExtractionResultsPanelProps) {
  const [showAllRecipients, setShowAllRecipients] = useState(false);
  const [showAllParties, setShowAllParties] = useState(false);
  const [showAllMetrics, setShowAllMetrics] = useState(false);

  const displayedRecipients = showAllRecipients ? recipients : recipients.slice(0, 5);
  const displayedParties = showAllParties ? parties : parties.slice(0, 8);

  // Group metrics by type for summary
  const metricsByType = metrics.reduce((acc, m) => {
    if (!acc[m.metric_type]) acc[m.metric_type] = [];
    acc[m.metric_type].push(m);
    return acc;
  }, {} as Record<string, FinancialMetric[]>);

  // Get latest value for key metrics
  const latestRevenue = metricsByType['revenue']?.sort((a, b) => 
    (b.period_label || '').localeCompare(a.period_label || '')
  )[0];
  const latestEbitda = metricsByType['ebitda']?.sort((a, b) => 
    (b.period_label || '').localeCompare(a.period_label || '')
  )[0];
  const arr = metricsByType['arr']?.[0];
  const grossMargin = metricsByType['gross_margin']?.[0];

  // Check if we have any data to display
  const hasData = dealInfo.dealName || dealInfo.targetCompany || dealInfo.buyerName || 
    dealInfo.purchasePrice || dealInfo.revenue || dealInfo.ebitda ||
    recipients.length > 0 || parties.length > 0 || waterfallTiers.length > 0 ||
    metrics.length > 0 || documentConfidences.length > 0;

  if (!hasData) return null;

  // Prepare metrics for table display
  const displayedMetrics = showAllMetrics ? metrics : metrics.slice(0, 8);

  return (
    <Card className={cn("border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 to-transparent", className)}>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2 text-emerald-400">
          <FileCheck className="h-5 w-5" />
          Extraction Results
          <Badge className="ml-2 bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
            AI Processed
          </Badge>
          {metrics.length > 0 && (
            <Badge variant="outline" className="ml-1 text-xs">
              {metrics.length} metrics extracted
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Key Financial Metrics Summary */}
        {(latestRevenue || latestEbitda || arr || grossMargin || dealInfo.purchasePrice || dealInfo.revenue || dealInfo.ebitda) && (
          <div>
            <h3 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Key Financial Metrics
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(latestRevenue || dealInfo.revenue) && (
                <div className="p-4 bg-background/50 rounded-lg border border-emerald-500/20">
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <DollarSign className="h-4 w-4" />
                    <span className="text-xs font-medium">Revenue</span>
                  </div>
                  <p className="text-xl font-bold">
                    {formatCurrency(latestRevenue?.value || dealInfo.revenue || 0, { compact: true })}
                  </p>
                  {latestRevenue?.period_label && (
                    <p className="text-xs text-muted-foreground mt-1">{latestRevenue.period_label}</p>
                  )}
                </div>
              )}
              {(latestEbitda || dealInfo.ebitda) && (
                <div className="p-4 bg-background/50 rounded-lg border border-emerald-500/20">
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <TrendingUp className="h-4 w-4" />
                    <span className="text-xs font-medium">EBITDA</span>
                  </div>
                  <p className="text-xl font-bold">
                    {formatCurrency(latestEbitda?.value || dealInfo.ebitda || 0, { compact: true })}
                  </p>
                  {latestEbitda?.period_label && (
                    <p className="text-xs text-muted-foreground mt-1">{latestEbitda.period_label}</p>
                  )}
                </div>
              )}
              {arr && (
                <div className="p-4 bg-background/50 rounded-lg border border-emerald-500/20">
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <BarChart3 className="h-4 w-4" />
                    <span className="text-xs font-medium">ARR</span>
                  </div>
                  <p className="text-xl font-bold">
                    {formatCurrency(arr.value, { compact: true })}
                  </p>
                  {arr.period_label && (
                    <p className="text-xs text-muted-foreground mt-1">{arr.period_label}</p>
                  )}
                </div>
              )}
              {grossMargin && (
                <div className="p-4 bg-background/50 rounded-lg border border-emerald-500/20">
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <Percent className="h-4 w-4" />
                    <span className="text-xs font-medium">Gross Margin</span>
                  </div>
                  <p className="text-xl font-bold">
                    {grossMargin.value <= 1 ? `${(grossMargin.value * 100).toFixed(0)}%` : `${grossMargin.value.toFixed(0)}%`}
                  </p>
                </div>
              )}
              {dealInfo.purchasePrice && (
                <div className="p-4 bg-background/50 rounded-lg border border-emerald-500/20">
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <DollarSign className="h-4 w-4" />
                    <span className="text-xs font-medium">Purchase Price</span>
                  </div>
                  <p className="text-xl font-bold">{formatCurrency(dealInfo.purchasePrice, { compact: true })}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Deal Info Section */}
        {(dealInfo.dealName || dealInfo.targetCompany || dealInfo.buyerName || dealInfo.closingDate) && (
          <div className="pt-4 border-t border-emerald-500/20">
            <h3 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Deal Information
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              {dealInfo.dealName && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Deal Name:</span>
                  <span className="font-medium">{dealInfo.dealName}</span>
                </div>
              )}
              {dealInfo.targetCompany && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Target:</span>
                  <span className="font-medium">{dealInfo.targetCompany}</span>
                </div>
              )}
              {dealInfo.buyerName && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Buyer:</span>
                  <span className="font-medium">{dealInfo.buyerName}</span>
                </div>
              )}
              {dealInfo.sponsorName && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Sponsor:</span>
                  <span className="font-medium">{dealInfo.sponsorName}</span>
                </div>
              )}
              {dealInfo.dealStructure && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Structure:</span>
                  <span className="font-medium">{dealInfo.dealStructure}</span>
                </div>
              )}
              {dealInfo.closingDate && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Closing Date:</span>
                  <span className="font-medium">{dealInfo.closingDate}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Detailed Metrics Table */}
        {metrics.length > 0 && (
          <div className="pt-4 border-t border-emerald-500/20">
            <h3 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              All Extracted Metrics ({metrics.length})
            </h3>
            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="text-xs">Metric</TableHead>
                    <TableHead className="text-xs text-right">Value</TableHead>
                    <TableHead className="text-xs">Period</TableHead>
                    <TableHead className="text-xs text-right">Confidence</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedMetrics.map((metric, i) => (
                    <TableRow key={i} className="hover:bg-muted/20">
                      <TableCell className="font-medium text-sm">
                        {formatMetricType(metric.metric_type)}
                        {metric.table_name && (
                          <span className="text-xs text-muted-foreground ml-2">
                            ({metric.table_name})
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold">
                        {formatMetricValue(metric)}
                      </TableCell>
                      <TableCell className="text-sm">
                        {metric.period_label || metric.period_type || '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        {metric.confidence !== undefined && (
                          <span className={cn("font-mono text-xs", getConfidenceColor(metric.confidence * 100))}>
                            {Math.round(metric.confidence * 100)}%
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {metrics.length > 8 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllMetrics(!showAllMetrics)}
                className="mt-2 text-xs text-muted-foreground"
              >
                {showAllMetrics ? (
                  <>
                    <ChevronUp className="h-3 w-3 mr-1" />
                    Show less
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3 mr-1" />
                    Show all {metrics.length} metrics
                  </>
                )}
              </Button>
            )}
          </div>
        )}

        {/* Recipients Section */}
        {recipients.length > 0 && (
          <div className="pt-4 border-t border-emerald-500/20">
            <h3 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2">
              <UserCheck className="h-4 w-4" />
              Recipients ({recipients.length})
            </h3>
            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="text-xs">Name</TableHead>
                    <TableHead className="text-xs text-right">Net Payment</TableHead>
                    <TableHead className="text-xs text-right">Ownership %</TableHead>
                    <TableHead className="text-xs text-right">Confidence</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedRecipients.map((recipient, i) => (
                    <TableRow key={i} className="hover:bg-muted/20">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {recipient.name}
                          {recipient.entityType && (
                            <Badge variant="outline" className="text-xs">
                              {recipient.entityType}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatCurrency(recipient.netPayment)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatPercent(recipient.ownershipPercentage)}
                      </TableCell>
                      <TableCell className="text-right">
                        {recipient.confidence !== undefined && (
                          <span className={cn("font-mono text-xs", getConfidenceColor(recipient.confidence * 100))}>
                            {formatPercent(recipient.confidence)}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {recipients.length > 5 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllRecipients(!showAllRecipients)}
                className="mt-2 text-xs text-muted-foreground"
              >
                {showAllRecipients ? (
                  <>
                    <ChevronUp className="h-3 w-3 mr-1" />
                    Show less
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3 mr-1" />
                    Show all {recipients.length} recipients
                  </>
                )}
              </Button>
            )}
          </div>
        )}

        {/* Parties Section */}
        {parties.length > 0 && (
          <div className="pt-4 border-t border-emerald-500/20">
            <h3 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Parties ({parties.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {displayedParties.map((party, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 px-3 py-2 bg-background/50 rounded-lg border border-border"
                >
                  <span className="font-medium text-sm">{party.name}</span>
                  <Badge className={cn("text-xs", getRoleColor(party.role))}>
                    {party.role}
                  </Badge>
                  {party.confidence !== undefined && (
                    <span className={cn("text-xs font-mono", getConfidenceColor(party.confidence * 100))}>
                      {Math.round(party.confidence * 100)}%
                    </span>
                  )}
                </div>
              ))}
            </div>
            {parties.length > 8 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllParties(!showAllParties)}
                className="mt-2 text-xs text-muted-foreground"
              >
                {showAllParties ? (
                  <>
                    <ChevronUp className="h-3 w-3 mr-1" />
                    Show less
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3 mr-1" />
                    Show all {parties.length} parties
                  </>
                )}
              </Button>
            )}
          </div>
        )}

        {/* Waterfall Tiers Section */}
        {waterfallTiers.length > 0 && (
          <div className="pt-4 border-t border-emerald-500/20">
            <h3 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2">
              <Layers className="h-4 w-4" />
              Waterfall Tiers ({waterfallTiers.length})
            </h3>
            <div className="space-y-2">
              {waterfallTiers.map((tier, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 bg-background/50 rounded-lg border border-border"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-sm">
                      {tier.tierNumber}
                    </div>
                    <div>
                      <span className="font-medium">{tier.category}</span>
                      {tier.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{tier.description}</p>
                      )}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-lg">
                    {formatCurrency(tier.totalAmount, { compact: true })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PE Metrics Analysis Section */}
        {metrics.length > 0 && (
          <div className="pt-4 border-t border-emerald-500/20">
            <h3 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2">
              <Target className="h-4 w-4" />
              PE Investment Analysis
            </h3>
            <PEMetricsAnalysis 
              metrics={metrics}
              ebitda={dealInfo.ebitda || latestEbitda?.value}
              revenue={dealInfo.revenue || latestRevenue?.value}
            />
          </div>
        )}

        {/* Document Confidence Section */}
        {documentConfidences.length > 0 && (
          <div className="pt-4 border-t border-emerald-500/20">
            <h3 className="text-sm font-medium text-emerald-400 mb-3 flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Document Confidence Scores
            </h3>
            <div className="space-y-2">
              {documentConfidences.map((doc, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 bg-background/50 rounded-lg border border-border"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{doc.fileName}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {doc.documentType}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {doc.metricsExtracted} fields extracted
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className={cn(
                    "px-3 py-1.5 rounded-lg border text-sm font-bold",
                    getConfidenceBg(doc.confidence)
                  )}>
                    <span className={getConfidenceColor(doc.confidence)}>
                      {doc.confidence}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
