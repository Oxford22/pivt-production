import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  ArrowLeft, 
  Users, 
  FileText, 
  Calculator, 
  CreditCard, 
  Activity,
  PieChart,
  Plus,
  Upload,
  DollarSign,
  AlertCircle,
  Banknote,
  Layers,
  CheckSquare,
  Network,
} from "lucide-react";
import { DealOverviewTab } from "@/components/deals/DealOverviewTab";
import { DealPartiesTab } from "@/components/deals/DealPartiesTab";
import { DealDocumentsTab } from "@/components/deals/DealDocumentsTab";
import { DealCapTableTab } from "@/components/deals/DealCapTableTab";
import { DealWaterfallTab } from "@/components/deals/DealWaterfallTab";
import { DealPaymentsTab } from "@/components/deals/DealPaymentsTab";
import { DealActivityTab } from "@/components/deals/DealActivityTab";
import { DealCashTab } from "@/components/deals/DealCashTab";
import { DealPortfolioTab } from "@/components/deals/DealPortfolioTab";
import { DealCloseTab } from "@/components/deals/DealCloseTab";

interface Deal {
  id: string;
  name: string;
  deal_type: string | null;
  status: string;
  total_consideration: number;
  currency: string | null;
  expected_close_date: string | null;
  actual_close_date: string | null;
  created_at: string;
}

const statusColors: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  active: "bg-primary/10 text-primary",
  pending_close: "bg-warning/10 text-warning",
  closed: "bg-success/10 text-success",
  cancelled: "bg-destructive/10 text-destructive",
};

const dealTypeLabels: Record<string, string> = {
  ma_acquisition: "M&A Acquisition",
  ma_merger: "M&A Merger",
  spac: "SPAC",
  fund_liquidation: "Fund Liquidation",
  secondary: "Secondary",
  earnout: "Earnout",
};

export default function DealDetail() {
  const { id } = useParams<{ id: string }>();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    const fetchDeal = async () => {
      if (!id) return;

      try {
        const { data, error: fetchError } = await supabase
          .from("deals")
          .select("*")
          .eq("id", id)
          .single();

        if (fetchError) throw fetchError;
        setDeal(data);
      } catch (err) {
        console.error("Error fetching deal:", err);
        setError("Failed to load deal");
      } finally {
        setLoading(false);
      }
    };

    fetchDeal();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-12 w-full max-w-md" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !deal) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
          <h2 className="text-xl font-semibold">{error || "Deal not found"}</h2>
          <Link to="/deals">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Deals
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const formatCurrency = (value: number, currency = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b-2 border-black bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4 mb-4">
            <Link to="/deals">
              <Button variant="ghost" size="sm" className="font-bold">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Deals
              </Button>
            </Link>
          </div>
          
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-black text-black">{deal.name}</h1>
                <Badge className={statusColors[deal.status] || "bg-muted"}>
                  {deal.status.replace("_", " ")}
                </Badge>
                {deal.deal_type && (
                  <Badge variant="outline" className="border-2 border-black font-bold">
                    {dealTypeLabels[deal.deal_type] || deal.deal_type}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-6 text-sm text-muted-foreground font-medium">
                <span className="flex items-center gap-1">
                  <DollarSign className="h-4 w-4" />
                  {formatCurrency(deal.total_consideration, deal.currency || "USD")}
                </span>
                {deal.expected_close_date && (
                  <span>
                    Expected Close: {new Date(deal.expected_close_date).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="border-2 border-black font-bold">
                <Plus className="h-4 w-4 mr-2" />
                Add Party
              </Button>
              <Button variant="outline" size="sm" className="border-2 border-black font-bold">
                <Upload className="h-4 w-4 mr-2" />
                Upload Doc
              </Button>
              <Button size="sm" className="bg-black hover:bg-gray-800 font-bold">
                <Calculator className="h-4 w-4 mr-2" />
                Calculate Waterfall
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-gray-100 border-2 border-black p-1 h-auto flex-wrap">
            <TabsTrigger value="overview" className="gap-2 font-bold data-[state=active]:bg-black data-[state=active]:text-white">
              <PieChart className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="portfolio" className="gap-2 font-bold data-[state=active]:bg-black data-[state=active]:text-white">
              <Network className="h-4 w-4" />
              Portfolio
            </TabsTrigger>
            <TabsTrigger value="cash" className="gap-2 font-bold data-[state=active]:bg-black data-[state=active]:text-white">
              <Banknote className="h-4 w-4" />
              Cash
            </TabsTrigger>
            <TabsTrigger value="close" className="gap-2 font-bold data-[state=active]:bg-black data-[state=active]:text-white">
              <CheckSquare className="h-4 w-4" />
              Close
            </TabsTrigger>
            <TabsTrigger value="parties" className="gap-2 font-bold data-[state=active]:bg-black data-[state=active]:text-white">
              <Users className="h-4 w-4" />
              Parties
            </TabsTrigger>
            <TabsTrigger value="documents" className="gap-2 font-bold data-[state=active]:bg-black data-[state=active]:text-white">
              <FileText className="h-4 w-4" />
              Documents
            </TabsTrigger>
            <TabsTrigger value="captable" className="gap-2 font-bold data-[state=active]:bg-black data-[state=active]:text-white">
              <Layers className="h-4 w-4" />
              Cap Table
            </TabsTrigger>
            <TabsTrigger value="waterfall" className="gap-2 font-bold data-[state=active]:bg-black data-[state=active]:text-white">
              <Calculator className="h-4 w-4" />
              Waterfall
            </TabsTrigger>
            <TabsTrigger value="payments" className="gap-2 font-bold data-[state=active]:bg-black data-[state=active]:text-white">
              <CreditCard className="h-4 w-4" />
              Payments
            </TabsTrigger>
            <TabsTrigger value="activity" className="gap-2 font-bold data-[state=active]:bg-black data-[state=active]:text-white">
              <Activity className="h-4 w-4" />
              Activity
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <DealOverviewTab dealId={deal.id} deal={deal} onTabChange={setActiveTab} />
          </TabsContent>

          <TabsContent value="portfolio">
            <DealPortfolioTab dealId={deal.id} />
          </TabsContent>

          <TabsContent value="cash">
            <DealCashTab dealId={deal.id} />
          </TabsContent>

          <TabsContent value="close">
            <DealCloseTab dealId={deal.id} />
          </TabsContent>
          
          <TabsContent value="parties">
            <DealPartiesTab dealId={deal.id} />
          </TabsContent>
          
          <TabsContent value="documents">
            <DealDocumentsTab dealId={deal.id} />
          </TabsContent>
          
          <TabsContent value="captable">
            <DealCapTableTab dealId={deal.id} />
          </TabsContent>
          
          <TabsContent value="waterfall">
            <DealWaterfallTab dealId={deal.id} />
          </TabsContent>
          
          <TabsContent value="payments">
            <DealPaymentsTab dealId={deal.id} />
          </TabsContent>
          
          <TabsContent value="activity">
            <DealActivityTab dealId={deal.id} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
