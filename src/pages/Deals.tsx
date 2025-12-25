import { useState, useEffect } from "react";
import { Search, Plus, Sparkles, Loader2, DollarSign, ArrowUpRight, Building2, Users, CheckCircle2, FileCheck, GitBranch, ChevronRight, MoreHorizontal, Calendar, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DocumentIntelligence } from "@/components/DocumentIntelligence";
import { motion, AnimatePresence } from "framer-motion";
import { DealAssistant } from "@/components/chat/DealAssistant";

interface ExtractedData {
  dealName?: string;
  totalConsideration?: number;
  closingDate?: string;
  parties?: { name: string; role: string; email?: string }[];
  waterfallTiers?: { name: string; type: string; amount: number; description?: string }[];
  recipients?: { name: string; email?: string; amount?: number; percentage?: number; type?: string }[];
  documentType?: string;
  confidence?: number;
}

interface Deal {
  id: string;
  name: string;
  total_consideration: number;
  closing_date: string;
  status: string;
  created_at: string;
  buyer_name?: string;
  target_company?: string;
  recipientCount?: number;
  kycApprovedCount?: number;
  documentCount?: number;
  discrepancyCount?: number;
}

export default function Deals() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<"all" | "setup" | "in_progress" | "ready" | "executed" | "completed">("all");
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newDealDialogOpen, setNewDealDialogOpen] = useState(false);
  const [newDealName, setNewDealName] = useState("");
  const [newDealValue, setNewDealValue] = useState("");
  const [newDealClosingDate, setNewDealClosingDate] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [dealToDelete, setDealToDelete] = useState<Deal | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteDeal = async () => {
    if (!dealToDelete) return;
    
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from('deals')
        .delete()
        .eq('id', dealToDelete.id);

      if (error) throw error;

      setDeals(prev => prev.filter(d => d.id !== dealToDelete.id));
      toast.success(`Deal "${dealToDelete.name}" deleted`);
      setDeleteDialogOpen(false);
      setDealToDelete(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete deal');
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmDeleteDeal = (deal: Deal, e: React.MouseEvent) => {
    e.stopPropagation();
    setDealToDelete(deal);
    setDeleteDialogOpen(true);
  };

  // Fetch all deals from database
  useEffect(() => {
    const fetchDeals = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setLoading(false);
          return;
        }

        const { data: dealsData, error } = await supabase
          .from('deals')
          .select(`
            *,
            recipients(id, kyc_status),
            deal_documents(id),
            deal_discrepancies(id, status)
          `)
          .is('archived_at', null)
          .order('created_at', { ascending: false });

        if (error) throw error;

        const dealsWithCounts = (dealsData || []).map(deal => ({
          id: deal.id,
          name: deal.name,
          total_consideration: deal.total_consideration,
          closing_date: deal.closing_date,
          status: deal.status,
          created_at: deal.created_at,
          buyer_name: deal.buyer_name,
          target_company: deal.target_company,
          recipientCount: deal.recipients?.length || 0,
          kycApprovedCount: deal.recipients?.filter((r: any) => r.kyc_status === 'approved').length || 0,
          documentCount: deal.deal_documents?.length || 0,
          discrepancyCount: deal.deal_discrepancies?.filter((d: any) => d.status === 'pending').length || 0,
        }));

        setDeals(dealsWithCounts);
      } catch (error) {
        console.error('Error fetching deals:', error);
        toast.error('Failed to load deals');
      } finally {
        setLoading(false);
      }
    };

    fetchDeals();
  }, []);

  const filteredDeals = deals.filter((deal) => {
    const matchesSearch = deal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.buyer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.target_company?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStage = stageFilter === "all" || deal.status === stageFilter;
    return matchesSearch && matchesStage;
  });

  // Separate deals by status
  const inProgressDeals = filteredDeals.filter(d => d.status === 'setup' || d.status === 'in_progress');
  const completedDeals = filteredDeals.filter(d => d.status === 'ready' || d.status === 'executed' || d.status === 'completed');

  const handleRowClick = (deal: Deal) => {
    setSelectedDeal(deal);
    setDrawerOpen(true);
  };

  const handleManualCreateDeal = async () => {
    if (!newDealName || !newDealValue) {
      toast.error("Please fill in deal name and value");
      return;
    }

    setIsCreating(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        toast.error('Please sign in to create a deal');
        navigate('/auth');
        return;
      }

      const { data: deal, error: dealError } = await supabase
        .from('deals')
        .insert({
          name: newDealName,
          total_consideration: parseFloat(newDealValue),
          closing_date: newDealClosingDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'setup',
          created_by: user.id
        })
        .select()
        .single();

      if (dealError) throw dealError;

      setDeals(prev => [{ ...deal, recipientCount: 0, kycApprovedCount: 0, documentCount: 0, discrepancyCount: 0 }, ...prev]);
      toast.success(`Deal "${newDealName}" created`);
      setNewDealDialogOpen(false);
      setNewDealName("");
      setNewDealValue("");
      setNewDealClosingDate("");
    } catch (error: any) {
      toast.error(error.message || 'Failed to create deal');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDataExtracted = (data: ExtractedData) => {
    setExtractedData(data);
  };

  const handleCreateDealFromDocs = async (data: ExtractedData) => {
    setIsCreating(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        toast.error('Please sign in to create a deal');
        navigate('/auth');
        return;
      }

      const { data: deal, error: dealError } = await supabase
        .from('deals')
        .insert({
          name: data.dealName || 'Untitled Deal',
          total_consideration: data.totalConsideration || 0,
          closing_date: data.closingDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'setup',
          created_by: user.id
        })
        .select()
        .single();

      if (dealError) throw dealError;

      setDeals(prev => [{ ...deal, recipientCount: data.recipients?.length || 0, kycApprovedCount: 0, documentCount: 1, discrepancyCount: 0 }, ...prev]);
      toast.success('Deal created from documents');
      setNewDealDialogOpen(false);
      setExtractedData(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create deal');
    } finally {
      setIsCreating(false);
    }
  };

  const getStatusStyles = (status: string) => {
    switch (status) {
      case "in_progress": return "bg-blue-500/10 text-blue-600 dark:text-blue-400";
      case "setup": return "bg-slate-500/10 text-slate-600 dark:text-slate-400";
      case "ready": return "bg-amber-500/10 text-amber-600 dark:text-amber-400";
      case "executed": 
      case "completed": return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
      default: return "bg-slate-500/10 text-slate-600";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "setup": return "Setup";
      case "in_progress": return "In Progress";
      case "ready": return "Ready";
      case "executed": return "Executed";
      case "completed": return "Completed";
      default: return status;
    }
  };

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000000) return `$${(amount / 1000000000).toFixed(1)}B`;
    if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
    if (amount >= 1000) return `$${(amount / 1000).toFixed(0)}K`;
    return `$${amount.toFixed(0)}`;
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* iOS-style Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border/40">
        <div className="max-w-6xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold tracking-tight">Deals</h1>
            <Button
              onClick={() => navigate('/new-deal')}
              className="h-10 px-4 rounded-full gap-2 shadow-lg shadow-primary/20"
            >
              <Plus className="h-4 w-4" />
              New Deal
            </Button>
          </div>

          {/* iOS Segment Control Filter */}
          <div className="mt-5 flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search deals..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-11 h-11 rounded-2xl bg-muted/50 border-0 focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </div>
            <div className="flex p-1 bg-muted/50 rounded-xl">
              {[
                { key: "all", label: "All" },
                { key: "setup", label: "Setup" },
                { key: "in_progress", label: "Active" },
                { key: "completed", label: "Closed" }
              ].map((stage) => (
                <button
                  key={stage.key}
                  onClick={() => setStageFilter(stage.key as any)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                    stageFilter === stage.key
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {stage.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6 space-y-8">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {!loading && deals.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Building2 className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">No deals yet</h3>
            <p className="text-muted-foreground mb-6">Upload documents or create a new deal to get started.</p>
            <Button onClick={() => navigate('/new-deal')} className="rounded-full">
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Deal
            </Button>
          </div>
        )}

        {/* In Progress Deals Section */}
        {inProgressDeals.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h2 className="font-semibold">In Progress</h2>
                  <p className="text-xs text-muted-foreground">{inProgressDeals.length} deals active</p>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {inProgressDeals.slice(0, 6).map((deal, index) => {
                const progress = Math.round(
                  ((deal.recipientCount || 0) > 0 ? 30 : 0) + 
                  ((deal.documentCount || 0) > 0 ? 30 : 0) + 
                  (((deal.kycApprovedCount || 0) / Math.max(deal.recipientCount || 1, 1)) * 40)
                );
                
                return (
                  <motion.div
                    key={deal.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card 
                      className="group cursor-pointer bg-background/60 backdrop-blur-sm border-0 shadow-lg shadow-black/5 hover:shadow-xl hover:shadow-black/10 hover:-translate-y-0.5 transition-all duration-300 rounded-3xl overflow-hidden"
                      onClick={() => navigate(`/ontology/${deal.id}`)}
                    >
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center">
                              <Building2 className="h-5 w-5 text-muted-foreground" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-sm group-hover:text-primary transition-colors">
                                {deal.name}
                              </h3>
                              <p className="text-xs text-muted-foreground">
                                {formatCurrency(deal.total_consideration)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              onClick={(e) => confirmDeleteDeal(deal, e)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                            <ChevronRight className="h-5 w-5 text-muted-foreground/50 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </div>

                        {/* Inline Stats */}
                        <div className="flex items-center gap-4 mb-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5" />
                            {deal.kycApprovedCount || 0}/{deal.recipientCount || 0} KYC
                          </span>
                          <span className="flex items-center gap-1.5">
                            <FileCheck className="h-3.5 w-3.5" />
                            {deal.documentCount || 0} docs
                          </span>
                          {(deal.discrepancyCount || 0) > 0 && (
                            <span className="flex items-center gap-1.5 text-amber-500">
                              <GitBranch className="h-3.5 w-3.5" />
                              {deal.discrepancyCount} issues
                            </span>
                          )}
                        </div>

                        {/* Progress */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Setup progress</span>
                            <span className="font-medium">{progress}%</span>
                          </div>
                          <div className="h-1.5 bg-muted/60 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-500"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}

        {/* Completed Deals - iOS List Style */}
        {completedDeals.length > 0 && (
          <section>
            <h2 className="font-semibold mb-4">Completed Deals</h2>
            <div className="bg-background/60 backdrop-blur-sm rounded-3xl shadow-lg shadow-black/5 border-0 overflow-hidden">
              <AnimatePresence>
                {completedDeals.map((deal, index) => (
                  <motion.div
                    key={deal.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.02 }}
                    onClick={() => handleRowClick(deal)}
                    className={`group flex items-center gap-4 p-4 cursor-pointer transition-colors hover:bg-muted/50 ${
                      index !== completedDeals.length - 1 ? 'border-b border-border/30' : ''
                    }`}
                  >
                    {/* Status indicator */}
                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-emerald-500/10">
                      <Building2 className="h-5 w-5 text-emerald-500" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm truncate">{deal.name}</span>
                        <Badge className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${getStatusStyles(deal.status)}`}>
                          {getStatusLabel(deal.status)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{formatCurrency(deal.total_consideration)}</span>
                        <span>•</span>
                        <span>{deal.recipientCount || 0} recipients</span>
                        <span>•</span>
                        <span>{getTimeAgo(deal.created_at)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={(e) => confirmDeleteDeal(deal, e)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <ChevronRight className="h-5 w-5 text-muted-foreground/40 group-hover:text-muted-foreground/60 transition-colors" />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>
        )}

        {/* All Deals - for search/filter results */}
        {filteredDeals.length > 0 && stageFilter !== "all" && (
          <section>
            <h2 className="font-semibold mb-4">Filtered Results ({filteredDeals.length})</h2>
            <div className="bg-background/60 backdrop-blur-sm rounded-3xl shadow-lg shadow-black/5 border-0 overflow-hidden">
              {filteredDeals.map((deal, index) => (
                <div
                  key={deal.id}
                  onClick={() => navigate(`/ontology/${deal.id}`)}
                  className={`group flex items-center gap-4 p-4 cursor-pointer transition-colors hover:bg-muted/50 ${
                    index !== filteredDeals.length - 1 ? 'border-b border-border/30' : ''
                  }`}
                >
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    deal.status === 'setup' ? 'bg-slate-500/10' :
                    deal.status === 'in_progress' ? 'bg-blue-500/10' : 'bg-emerald-500/10'
                  }`}>
                    <Building2 className={`h-5 w-5 ${
                      deal.status === 'setup' ? 'text-slate-500' :
                      deal.status === 'in_progress' ? 'text-blue-500' : 'text-emerald-500'
                    }`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm truncate">{deal.name}</span>
                      <Badge className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${getStatusStyles(deal.status)}`}>
                        {getStatusLabel(deal.status)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{formatCurrency(deal.total_consideration)}</span>
                      <span>•</span>
                      <span>{deal.recipientCount || 0} recipients</span>
                    </div>
                  </div>

                  <ChevronRight className="h-5 w-5 text-muted-foreground/40 group-hover:text-muted-foreground/60 transition-colors" />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Deal Detail Sheet */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle>{selectedDeal?.name}</SheetTitle>
            <SheetDescription>
              {formatCurrency(selectedDeal?.total_consideration || 0)} • {getStatusLabel(selectedDeal?.status || '')}
            </SheetDescription>
          </SheetHeader>
          
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-muted/50">
                <p className="text-xs text-muted-foreground mb-1">Recipients</p>
                <p className="text-2xl font-semibold">{selectedDeal?.recipientCount || 0}</p>
              </div>
              <div className="p-4 rounded-2xl bg-muted/50">
                <p className="text-xs text-muted-foreground mb-1">Documents</p>
                <p className="text-2xl font-semibold">{selectedDeal?.documentCount || 0}</p>
              </div>
              <div className="p-4 rounded-2xl bg-muted/50">
                <p className="text-xs text-muted-foreground mb-1">KYC Complete</p>
                <p className="text-2xl font-semibold">{selectedDeal?.kycApprovedCount || 0}</p>
              </div>
              <div className="p-4 rounded-2xl bg-muted/50">
                <p className="text-xs text-muted-foreground mb-1">Open Issues</p>
                <p className="text-2xl font-semibold">{selectedDeal?.discrepancyCount || 0}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button 
                className="flex-1"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate(`/ontology/${selectedDeal?.id}`);
                }}
              >
                View Ontology
              </Button>
              <Button 
                variant="outline"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate(`/lineage/${selectedDeal?.id}`);
                }}
              >
                Data Lineage
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* New Deal Dialog */}
      <Dialog open={newDealDialogOpen} onOpenChange={setNewDealDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Create New Deal</DialogTitle>
            <DialogDescription>
              Start with document upload for AI extraction, or create manually.
            </DialogDescription>
          </DialogHeader>
          
          <Tabs defaultValue="upload" className="mt-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="upload">Upload Documents</TabsTrigger>
              <TabsTrigger value="manual">Manual Entry</TabsTrigger>
            </TabsList>
            
            <TabsContent value="upload" className="mt-4">
              <DocumentIntelligence 
                onDataExtracted={handleDataExtracted}
                onCreateDeal={handleCreateDealFromDocs}
              />
            </TabsContent>
            
            <TabsContent value="manual" className="mt-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="dealName">Deal Name</Label>
                <Input
                  id="dealName"
                  placeholder="e.g., Acme Corp Acquisition"
                  value={newDealName}
                  onChange={(e) => setNewDealName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dealValue">Total Consideration ($)</Label>
                <Input
                  id="dealValue"
                  type="number"
                  placeholder="e.g., 50000000"
                  value={newDealValue}
                  onChange={(e) => setNewDealValue(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="closingDate">Expected Closing Date</Label>
                <Input
                  id="closingDate"
                  type="date"
                  value={newDealClosingDate}
                  onChange={(e) => setNewDealClosingDate(e.target.value)}
                />
              </div>
              
              <DialogFooter>
                <Button variant="outline" onClick={() => setNewDealDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleManualCreateDeal} disabled={isCreating}>
                  {isCreating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Create Deal
                </Button>
              </DialogFooter>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Deal</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{dealToDelete?.name}"? This action cannot be undone and will remove all associated documents, recipients, and data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDeal}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Delete Deal
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Deal Assistant */}
      <DealAssistant currentView="deals" />
    </div>
  );
}
