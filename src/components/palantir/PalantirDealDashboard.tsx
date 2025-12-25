/**
 * Palantir Deal Dashboard Component
 * Displays M&A deals from Palantir ontology with KPIs and pipeline view
 */

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  AlertTriangle,
  Calendar,
  Building2,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { useDeals, useDealKPIs } from "@/hooks/usePalantirFoundry";
import { DEAL_STATUS_LABELS, DEAL_TYPE_LABELS, type PalantirDeal, type DealStatus } from "@/lib/palantir/types";
import { formatDistanceToNow } from "date-fns";

// ============ KPI Cards ============

function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  isLoading,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  trend?: { value: number; isPositive: boolean };
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <Card className="bg-card/50 backdrop-blur border-border/50">
        <CardContent className="p-6">
          <Skeleton className="h-4 w-24 mb-2" />
          <Skeleton className="h-8 w-32 mb-1" />
          <Skeleton className="h-3 w-20" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/50 backdrop-blur border-border/50 hover:border-primary/30 transition-colors">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-muted-foreground">{title}</span>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold">{value}</span>
          {trend && (
            <span
              className={`flex items-center text-xs ${
                trend.isPositive ? "text-green-500" : "text-red-500"
              }`}
            >
              {trend.isPositive ? (
                <TrendingUp className="h-3 w-3 mr-0.5" />
              ) : (
                <TrendingDown className="h-3 w-3 mr-0.5" />
              )}
              {trend.value}%
            </span>
          )}
        </div>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}

// ============ Pipeline Board ============

const PIPELINE_STAGES: DealStatus[] = [
  "pipeline",
  "loi_signed",
  "due_diligence",
  "definitive_agreement",
  "closing",
];

function PipelineBoard({ deals, isLoading }: { deals: PalantirDeal[]; isLoading: boolean }) {
  const dealsByStage = PIPELINE_STAGES.reduce((acc, stage) => {
    acc[stage] = deals.filter((d) => d.status === stage);
    return acc;
  }, {} as Record<DealStatus, PalantirDeal[]>);

  if (isLoading) {
    return (
      <div className="grid grid-cols-5 gap-4">
        {PIPELINE_STAGES.map((stage) => (
          <div key={stage} className="space-y-3">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-5 gap-4">
      {PIPELINE_STAGES.map((stage) => (
        <div key={stage} className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">{DEAL_STATUS_LABELS[stage]}</h4>
            <Badge variant="secondary" className="text-xs">
              {dealsByStage[stage].length}
            </Badge>
          </div>
          <ScrollArea className="h-[400px]">
            <div className="space-y-2 pr-2">
              {dealsByStage[stage].map((deal) => (
                <DealCard key={deal.dealId} deal={deal} compact />
              ))}
              {dealsByStage[stage].length === 0 && (
                <div className="text-center text-muted-foreground text-sm py-8 border border-dashed rounded-lg">
                  No deals
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      ))}
    </div>
  );
}

// ============ Deal Card ============

function DealCard({ deal, compact = false }: { deal: PalantirDeal; compact?: boolean }) {
  const confidentialityColors = {
    public: "bg-green-500/10 text-green-500 border-green-500/20",
    restricted: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    highly_confidential: "bg-red-500/10 text-red-500 border-red-500/20",
  };

  return (
    <Card
      className={`bg-card/80 border-border/50 hover:border-primary/30 transition-all cursor-pointer ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between">
          <h4 className={`font-medium ${compact ? "text-sm" : "text-base"}`}>{deal.dealName}</h4>
          <Badge variant="outline" className={`text-xs ${confidentialityColors[deal.confidentialityLevel]}`}>
            {deal.confidentialityLevel === "highly_confidential" ? "HC" : deal.confidentialityLevel.charAt(0).toUpperCase()}
          </Badge>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Building2 className="h-3 w-3" />
          <span className="truncate">{deal.targetCompanyName}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className={`font-semibold ${compact ? "text-sm" : "text-lg"}`}>
            ${(deal.dealValue / 1_000_000).toFixed(1)}M
          </span>
          {deal.expectedClosingDate && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDistanceToNow(new Date(deal.expectedClosingDate), { addSuffix: true })}
            </span>
          )}
        </div>

        {!compact && (
          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <Badge variant="secondary" className="text-xs">
              {DEAL_TYPE_LABELS[deal.dealType]}
            </Badge>
            <Button variant="ghost" size="sm" className="h-6 text-xs">
              View <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

// ============ Deal Table ============

function DealTable({ deals, isLoading }: { deals: PalantirDeal[]; isLoading: boolean }) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Deal Name</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Target</TableHead>
          <TableHead className="text-right">Value</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Expected Close</TableHead>
          <TableHead>Lead Advisor</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {deals.map((deal) => (
          <TableRow key={deal.dealId} className="cursor-pointer hover:bg-muted/50">
            <TableCell className="font-medium">{deal.dealName}</TableCell>
            <TableCell>
              <Badge variant="outline">{DEAL_TYPE_LABELS[deal.dealType]}</Badge>
            </TableCell>
            <TableCell>{deal.targetCompanyName}</TableCell>
            <TableCell className="text-right font-mono">
              ${(deal.dealValue / 1_000_000).toFixed(2)}M
            </TableCell>
            <TableCell>
              <Badge variant="secondary">{DEAL_STATUS_LABELS[deal.status]}</Badge>
            </TableCell>
            <TableCell>
              {deal.expectedClosingDate
                ? new Date(deal.expectedClosingDate).toLocaleDateString()
                : "—"}
            </TableCell>
            <TableCell>{deal.leadAdvisor || "—"}</TableCell>
          </TableRow>
        ))}
        {deals.length === 0 && (
          <TableRow>
            <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
              No deals found
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

// ============ Main Dashboard ============

export function PalantirDealDashboard() {
  const { deals, isLoading: dealsLoading, refetch } = useDeals();
  const { kpis, isLoading: kpisLoading } = useDealKPIs();
  const [activeTab, setActiveTab] = useState("pipeline");

  const formatCurrency = (value: number) => {
    if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`;
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(0)}M`;
    return `$${(value / 1_000).toFixed(0)}K`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Deal Dashboard</h2>
          <p className="text-muted-foreground">Palantir Ontology powered M&A tracking</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <KPICard
          title="Total Active Deals"
          value={kpis.activeDeals}
          subtitle={`${kpis.totalDeals} total`}
          icon={Building2}
          trend={{ value: 12, isPositive: true }}
          isLoading={kpisLoading}
        />
        <KPICard
          title="Aggregate Deal Value"
          value={formatCurrency(kpis.aggregateDealValue)}
          subtitle="Across all active deals"
          icon={DollarSign}
          isLoading={kpisLoading}
        />
        <KPICard
          title="Pending Compliance"
          value={kpis.pendingCompliance}
          subtitle="Items requiring attention"
          icon={AlertTriangle}
          isLoading={kpisLoading}
        />
        <KPICard
          title="Upcoming Milestones"
          value={kpis.upcomingMilestones}
          subtitle="Next 30 days"
          icon={Calendar}
          isLoading={kpisLoading}
        />
      </div>

      {/* Content Tabs */}
      <Card className="bg-card/50 backdrop-blur border-border/50">
        <CardHeader className="pb-0">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="pipeline">Pipeline View</TabsTrigger>
              <TabsTrigger value="table">Table View</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent className="pt-6">
          {activeTab === "pipeline" ? (
            <PipelineBoard deals={deals} isLoading={dealsLoading} />
          ) : (
            <DealTable deals={deals} isLoading={dealsLoading} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
