import { useState, useEffect } from "react";
import { Search, Loader2, Building2, Trash2, Archive, RotateCcw, MoreHorizontal, Calendar, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { motion, AnimatePresence } from "framer-motion";

interface Deal {
  id: string;
  name: string;
  total_consideration: number;
  closing_date: string;
  status: string;
  created_at: string;
  archived_at: string | null;
  buyer_name?: string;
  target_company?: string;
}

interface DealManagementProps {
  module?: 'manda' | 'credit' | 'treasury';
}

export default function DealManagement({ module = 'manda' }: DealManagementProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"active" | "archived" | "all">("active");
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    fetchDeals();
  }, []);

  const fetchDeals = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: dealsData, error } = await supabase
        .from('deals')
        .select('id, name, total_consideration, closing_date, status, created_at, archived_at, buyer_name, target_company')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDeals(dealsData || []);
    } catch (error) {
      console.error('Error fetching deals:', error);
      toast.error('Failed to load deals');
    } finally {
      setLoading(false);
    }
  };

  const handleArchiveDeal = async () => {
    if (!selectedDeal) return;
    setIsProcessing(true);
    try {
      const { error } = await supabase
        .from('deals')
        .update({ archived_at: new Date().toISOString() })
        .eq('id', selectedDeal.id);

      if (error) throw error;

      setDeals(prev => prev.map(d => 
        d.id === selectedDeal.id ? { ...d, archived_at: new Date().toISOString() } : d
      ));
      toast.success(`Deal "${selectedDeal.name}" archived`);
      setArchiveDialogOpen(false);
      setSelectedDeal(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to archive deal');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestoreDeal = async (deal: Deal) => {
    setIsProcessing(true);
    try {
      const { error } = await supabase
        .from('deals')
        .update({ archived_at: null })
        .eq('id', deal.id);

      if (error) throw error;

      setDeals(prev => prev.map(d => 
        d.id === deal.id ? { ...d, archived_at: null } : d
      ));
      toast.success(`Deal "${deal.name}" restored`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to restore deal');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteDeal = async () => {
    if (!selectedDeal) return;
    setIsProcessing(true);
    try {
      const { error } = await supabase
        .from('deals')
        .delete()
        .eq('id', selectedDeal.id);

      if (error) throw error;

      setDeals(prev => prev.filter(d => d.id !== selectedDeal.id));
      toast.success(`Deal "${selectedDeal.name}" permanently deleted`);
      setDeleteDialogOpen(false);
      setSelectedDeal(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete deal');
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredDeals = deals.filter(deal => {
    const matchesSearch = deal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.buyer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.target_company?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeTab === "active") return matchesSearch && !deal.archived_at;
    if (activeTab === "archived") return matchesSearch && deal.archived_at;
    return matchesSearch;
  });

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000000) return `$${(amount / 1000000000).toFixed(1)}B`;
    if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
    if (amount >= 1000) return `$${(amount / 1000).toFixed(0)}K`;
    return `$${amount.toFixed(0)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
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

  const activeCount = deals.filter(d => !d.archived_at).length;
  const archivedCount = deals.filter(d => d.archived_at).length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border/40">
        <div className="max-w-6xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Deal Management</h1>
              <p className="text-sm text-muted-foreground mt-1">Archive or delete deals across your portfolio</p>
            </div>
          </div>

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
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
          <TabsList className="mb-6 bg-muted/50 p-1 rounded-xl">
            <TabsTrigger value="active" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
              Active ({activeCount})
            </TabsTrigger>
            <TabsTrigger value="archived" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
              Archived ({archivedCount})
            </TabsTrigger>
            <TabsTrigger value="all" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
              All ({deals.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-0">
            {loading && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}

            {!loading && filteredDeals.length === 0 && (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                  <Building2 className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">
                  {activeTab === "archived" ? "No archived deals" : "No deals found"}
                </h3>
                <p className="text-muted-foreground">
                  {activeTab === "archived" 
                    ? "Archived deals will appear here" 
                    : "Try adjusting your search query"}
                </p>
              </div>
            )}

            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {filteredDeals.map((deal, index) => (
                  <motion.div
                    key={deal.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <Card className="bg-background/60 backdrop-blur-sm border-0 shadow-lg shadow-black/5 rounded-2xl overflow-hidden">
                      <CardContent className="p-5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center">
                              <Building2 className="h-6 w-6 text-muted-foreground" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold">{deal.name}</h3>
                                {deal.archived_at && (
                                  <Badge variant="secondary" className="text-xs">Archived</Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1.5">
                                  <DollarSign className="h-3.5 w-3.5" />
                                  {formatCurrency(deal.total_consideration)}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <Calendar className="h-3.5 w-3.5" />
                                  {formatDate(deal.closing_date)}
                                </span>
                                <Badge className={`${getStatusStyles(deal.status)} border-0 text-xs`}>
                                  {deal.status}
                                </Badge>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {deal.archived_at ? (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="gap-2 rounded-xl"
                                  onClick={() => handleRestoreDeal(deal)}
                                  disabled={isProcessing}
                                >
                                  <RotateCcw className="h-4 w-4" />
                                  Restore
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="gap-2 rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10"
                                  onClick={() => {
                                    setSelectedDeal(deal);
                                    setDeleteDialogOpen(true);
                                  }}
                                  disabled={isProcessing}
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Delete
                                </Button>
                              </>
                            ) : (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl">
                                    <MoreHorizontal className="h-5 w-5" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedDeal(deal);
                                      setArchiveDialogOpen(true);
                                    }}
                                    className="gap-2"
                                  >
                                    <Archive className="h-4 w-4" />
                                    Archive Deal
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedDeal(deal);
                                      setDeleteDialogOpen(true);
                                    }}
                                    className="gap-2 text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Delete Permanently
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Archive Confirmation Dialog */}
      <AlertDialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Deal</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to archive "{selectedDeal?.name}"? Archived deals won't appear in active listings but can be restored later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleArchiveDeal}
              disabled={isProcessing}
              className="rounded-xl"
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Archive className="h-4 w-4 mr-2" />}
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Deal Permanently</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete "{selectedDeal?.name}"? This action cannot be undone and all associated data will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDeal}
              disabled={isProcessing}
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
