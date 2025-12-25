import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Users, 
  FileText, 
  CreditCard, 
  Clock, 
  CheckCircle2, 
  AlertTriangle,
  AlertCircle,
  ArrowRight,
  Brain,
  Sparkles
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { DealFinancialsSummaryCard } from "./DealFinancialsSummaryCard";
import { ExtractionCoverageCard } from "./ExtractionCoverageCard";
import { DealInsightsPanel } from "./DealInsightsPanel";

interface DealOverviewTabProps {
  dealId: string;
  deal: {
    id: string;
    name: string;
    total_consideration: number;
    currency: string | null;
    status: string;
  };
  onTabChange?: (tab: string) => void;
}

interface DealStats {
  partiesCount: number;
  documentsCount: number;
  processedDocuments: number;
  paymentsReady: number;
  paymentsPending: number;
}

interface Discrepancy {
  id: string;
  type: string;
  severity: string;
  field: string;
  description: string;
  status: string;
}

interface AuditEntry {
  id: string;
  action_type: string;
  action_description: string;
  created_at: string;
  user_id: string;
  profiles?: { full_name: string | null } | null;
}

export function DealOverviewTab({ dealId, deal, onTabChange }: DealOverviewTabProps) {
  const [stats, setStats] = useState<DealStats | null>(null);
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([]);
  const [recentActivity, setRecentActivity] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch counts in parallel
        const [partiesRes, docsRes, paymentsRes, activityRes, discrepanciesRes] = await Promise.all([
          supabase.from("parties").select("id", { count: "exact", head: true }).eq("deal_id", dealId),
          supabase.from("deal_documents").select("id, extraction_status").eq("deal_id", dealId),
          supabase.from("payments").select("id, status").eq("deal_id", dealId),
          supabase.from("audit_log").select("*, profiles(full_name)").eq("deal_id", dealId).order("created_at", { ascending: false }).limit(10),
          supabase.from("deal_discrepancies").select("*").eq("deal_id", dealId).neq("status", "resolved"),
        ]);

        const payments = paymentsRes.data || [];
        const paymentsReady = payments.filter((p) => p.status === "ready" || p.status === "approved").length;
        const paymentsPending = payments.filter((p) => !["completed", "cancelled", "failed"].includes(p.status)).length;

        const documents = docsRes.data || [];
        const processedDocuments = documents.filter((d) => d.extraction_status === "completed").length;

        setStats({
          partiesCount: partiesRes.count || 0,
          documentsCount: documents.length,
          processedDocuments,
          paymentsReady,
          paymentsPending,
        });

        setDiscrepancies(discrepanciesRes.data || []);
        setRecentActivity(activityRes.data || []);
      } catch (error) {
        console.error("Error fetching deal overview:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [dealId]);

  const formatCurrency = (value: number, currency = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const getActionIcon = (actionType: string) => {
    if (actionType.includes("payment")) return <CreditCard className="h-4 w-4" />;
    if (actionType.includes("document")) return <FileText className="h-4 w-4" />;
    if (actionType.includes("party")) return <Users className="h-4 w-4" />;
    return <Clock className="h-4 w-4" />;
  };

  // Calculate discrepancy stats
  const criticalCount = discrepancies.filter(d => d.severity === 'critical').length;
  const highCount = discrepancies.filter(d => d.severity === 'high').length;
  const otherCount = discrepancies.filter(d => !['critical', 'high'].includes(d.severity)).length;
  const hasDiscrepancies = discrepancies.length > 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Deal Financials Summary Card */}
      <DealFinancialsSummaryCard 
        dealId={dealId} 
        onViewDiscrepancies={() => onTabChange?.("documents")} 
      />

      {/* Discrepancy Alert Banner */}
      {hasDiscrepancies && (
        <Card className={cn(
          "border-2",
          criticalCount > 0 ? "border-red-300 bg-red-50" : "border-amber-300 bg-amber-50"
        )}>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-2 rounded-full",
                  criticalCount > 0 ? "bg-red-100" : "bg-amber-100"
                )}>
                  <AlertTriangle className={cn(
                    "h-6 w-6",
                    criticalCount > 0 ? "text-red-600" : "text-amber-600"
                  )} />
                </div>
                <div>
                  <h3 className={cn(
                    "font-semibold",
                    criticalCount > 0 ? "text-red-800" : "text-amber-800"
                  )}>
                    {discrepancies.length} Discrepanc{discrepancies.length === 1 ? 'y' : 'ies'} Detected
                  </h3>
                  <p className={cn(
                    "text-sm",
                    criticalCount > 0 ? "text-red-700" : "text-amber-700"
                  )}>
                    {criticalCount > 0 && `${criticalCount} critical`}
                    {criticalCount > 0 && highCount > 0 && ', '}
                    {highCount > 0 && `${highCount} high priority`}
                    {(criticalCount > 0 || highCount > 0) && otherCount > 0 && ', '}
                    {otherCount > 0 && `${otherCount} other`}
                    {' '}issue{discrepancies.length !== 1 ? 's' : ''} require attention
                  </p>
                </div>
              </div>
              <Button 
                variant="outline" 
                className={cn(
                  criticalCount > 0 
                    ? "border-red-300 text-red-700 hover:bg-red-100" 
                    : "border-amber-300 text-amber-700 hover:bg-amber-100"
                )}
                onClick={() => onTabChange?.("documents")}
              >
                View Details
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <span className="text-2xl">💰</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">
              {formatCurrency(deal.total_consideration, deal.currency || "USD")}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Parties</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{stats?.partiesCount || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Payments Ready</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-success">
              {stats?.paymentsReady || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              of {stats?.paymentsPending || 0} pending
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Documents</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">{stats?.documentsCount || 0}</div>
            <p className="text-xs text-muted-foreground">
              {stats?.processedDocuments || 0} processed
            </p>
          </CardContent>
        </Card>

        <Card className={cn(
          hasDiscrepancies && (criticalCount > 0 ? "border-red-200" : "border-amber-200")
        )}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Issues</CardTitle>
            {hasDiscrepancies ? (
              <AlertCircle className={cn(
                "h-4 w-4",
                criticalCount > 0 ? "text-red-500" : "text-amber-500"
              )} />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            )}
          </CardHeader>
          <CardContent>
            <div className={cn(
              "text-2xl font-bold font-mono",
              hasDiscrepancies 
                ? (criticalCount > 0 ? "text-red-600" : "text-amber-600")
                : "text-green-600"
            )}>
              {discrepancies.length}
            </div>
            <p className="text-xs text-muted-foreground">
              {hasDiscrepancies ? "need attention" : "all clear"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* AI Processing Status */}
      {stats && stats.documentsCount > 0 && stats.processedDocuments < stats.documentsCount && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-blue-100">
                <Brain className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-blue-800">AI Document Processing</h3>
                  <Sparkles className="h-4 w-4 text-blue-500" />
                </div>
                <p className="text-sm text-blue-700">
                  {stats.processedDocuments} of {stats.documentsCount} documents processed. 
                  Go to Documents tab to process remaining files.
                </p>
              </div>
              <Button 
                variant="outline" 
                className="border-blue-300 text-blue-700 hover:bg-blue-100"
                onClick={() => onTabChange?.("documents")}
              >
                Process Documents
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Deal Insights Panel */}
      <DealInsightsPanel 
        dealId={dealId} 
        onViewDiscrepancies={() => onTabChange?.("documents")} 
      />

      {/* Top Discrepancies Preview */}
      {discrepancies.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Top Issues
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => onTabChange?.("documents")}>
              View All
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {discrepancies.slice(0, 3).map((disc) => (
                <div 
                  key={disc.id} 
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-lg border",
                    disc.severity === 'critical' ? "bg-red-50 border-red-200" :
                    disc.severity === 'high' ? "bg-orange-50 border-orange-200" :
                    "bg-yellow-50 border-yellow-200"
                  )}
                >
                  <AlertCircle className={cn(
                    "h-5 w-5 mt-0.5",
                    disc.severity === 'critical' ? "text-red-500" :
                    disc.severity === 'high' ? "text-orange-500" :
                    "text-yellow-500"
                  )} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{disc.field}</span>
                      <Badge variant={
                        disc.severity === 'critical' ? 'destructive' :
                        disc.severity === 'high' ? 'default' : 'secondary'
                      } className="text-xs">
                        {disc.severity}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{disc.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {recentActivity.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No activity yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentActivity.map((entry) => (
                <div key={entry.id} className="flex items-start gap-3">
                  <div className="p-2 rounded-full bg-muted">
                    {getActionIcon(entry.action_type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">{entry.action_description}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{entry.profiles?.full_name || "System"}</span>
                      <span>•</span>
                      <span>{formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
