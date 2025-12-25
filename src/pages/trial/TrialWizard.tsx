import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TrialWizardProgress } from "@/components/trial/TrialWizardProgress";
import { TrialDealBasics } from "@/components/trial/TrialDealBasics";
import { TrialCapTableUpload } from "@/components/trial/TrialCapTableUpload";
import { TrialTermsConfirm } from "@/components/trial/TrialTermsConfirm";
import { TrialResults } from "@/components/trial/TrialResults";
import { Shield, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { convertTrialToProduction } from "@/services/trialConversionService";

export interface DealBasics {
  name: string;
  dealType: string;
  totalConsideration: number;
  closingDate: string;
  escrowEnabled: boolean;
  escrowPercentage: number;
  escrowPeriodMonths: number;
  earnoutsEnabled: boolean;
  transactionStructure: string;
  role: string;
}

export interface CapTableEntry {
  id: string;
  name: string;
  type: "founder" | "investor" | "employee" | "advisor" | "entity";
  shareClass: string;
  shares: number;
  vestedOptions: number;
  unvestedOptions: number;
  ownershipPercent: number;
  status: "verified" | "needs_review";
}

export interface ShareClassTerms {
  id: string;
  name: string;
  originalInvestment: number;
  liquidationPreference: number;
  participation: "none" | "full" | "capped";
  participationCap: number;
  seniority: number;
  hasSpecialTerms: boolean;
}

export interface WaterfallResult {
  entries: Array<{
    id: string;
    name: string;
    shareClass: string;
    preference: number;
    participation: number;
    proRata: number;
    total: number;
    percentOfProceeds: number;
  }>;
  tiers: Array<{
    name: string;
    amount: number;
    percentage: number;
  }>;
  metadata: {
    totalProceeds: number;
    totalDistributed: number;
    calculationTimestamp: string;
  };
}

const SAMPLE_CAP_TABLE: CapTableEntry[] = [
  { id: "1", name: "Acme Ventures", type: "investor", shareClass: "Series B", shares: 2000000, vestedOptions: 0, unvestedOptions: 0, ownershipPercent: 20, status: "verified" },
  { id: "2", name: "Seed Capital LLC", type: "investor", shareClass: "Series A", shares: 1500000, vestedOptions: 0, unvestedOptions: 0, ownershipPercent: 15, status: "verified" },
  { id: "3", name: "John Founder", type: "founder", shareClass: "Common", shares: 3000000, vestedOptions: 0, unvestedOptions: 0, ownershipPercent: 30, status: "verified" },
  { id: "4", name: "Jane Cofounder", type: "founder", shareClass: "Common", shares: 2000000, vestedOptions: 0, unvestedOptions: 0, ownershipPercent: 20, status: "verified" },
  { id: "5", name: "Employee Pool", type: "employee", shareClass: "Common", shares: 1000000, vestedOptions: 500000, unvestedOptions: 500000, ownershipPercent: 10, status: "verified" },
  { id: "6", name: "Advisor Group", type: "advisor", shareClass: "Common", shares: 500000, vestedOptions: 250000, unvestedOptions: 250000, ownershipPercent: 5, status: "verified" },
];

const SAMPLE_TERMS: ShareClassTerms[] = [
  { id: "1", name: "Series B", originalInvestment: 10000000, liquidationPreference: 1, participation: "full", participationCap: 0, seniority: 1, hasSpecialTerms: false },
  { id: "2", name: "Series A", originalInvestment: 5000000, liquidationPreference: 1, participation: "none", participationCap: 0, seniority: 2, hasSpecialTerms: false },
  { id: "3", name: "Common", originalInvestment: 0, liquidationPreference: 0, participation: "none", participationCap: 0, seniority: 3, hasSpecialTerms: false },
];

export default function TrialWizard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isSample = searchParams.get("sample") === "true";
  
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [dealId, setDealId] = useState<string | null>(null);
  
  const [dealBasics, setDealBasics] = useState<DealBasics>({
    name: isSample ? "Acme Corp Acquisition" : "",
    dealType: isSample ? "ma_acquisition" : "",
    totalConsideration: isSample ? 50000000 : 0,
    closingDate: "",
    escrowEnabled: false,
    escrowPercentage: 10,
    escrowPeriodMonths: 12,
    earnoutsEnabled: false,
    transactionStructure: "stock_purchase",
    role: "seller",
  });
  
  const [capTable, setCapTable] = useState<CapTableEntry[]>(isSample ? SAMPLE_CAP_TABLE : []);
  const [shareClassTerms, setShareClassTerms] = useState<ShareClassTerms[]>(isSample ? SAMPLE_TERMS : []);
  const [waterfallResult, setWaterfallResult] = useState<WaterfallResult | null>(null);

  // Check auth status
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session && !isSample) {
        navigate("/trial");
      }
    };
    checkAuth();
  }, [navigate, isSample]);

  // Track trial events
  const trackEvent = async (eventName: string, meta?: Record<string, any>) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await supabase.from("trial_events").insert({
        user_id: session.user.id,
        deal_id: dealId,
        event_name: eventName,
        meta: meta || {},
      });
    }
  };

  const handleDealBasicsComplete = async (data: DealBasics) => {
    setDealBasics(data);
    setLoading(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        // Create deal in database
        const { data: deal, error } = await supabase.from("deals").insert({
          name: data.name,
          deal_type: data.dealType as any,
          total_consideration: data.totalConsideration,
          closing_date: data.closingDate || new Date().toISOString().split('T')[0],
          escrow_percentage: data.escrowEnabled ? data.escrowPercentage : null,
          escrow_period_months: data.escrowEnabled ? data.escrowPeriodMonths : null,
          created_by: session.user.id,
          trial_status: "trial",
          trial_started_at: new Date().toISOString(),
          trial_expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        }).select().single();

        if (error) throw error;
        setDealId(deal.id);
        await trackEvent("trial_deal_basics_complete", { deal_id: deal.id });
      }
      
      setCurrentStep(2);
    } catch (error: any) {
      toast.error(error.message || "Failed to save deal");
    } finally {
      setLoading(false);
    }
  };

  const handleCapTableComplete = async (entries: CapTableEntry[]) => {
    setCapTable(entries);
    
    // Extract unique share classes and create terms
    const uniqueClasses = [...new Set(entries.map(e => e.shareClass))];
    const existingTermNames = shareClassTerms.map(t => t.name);
    
    const newTerms = uniqueClasses
      .filter(cls => !existingTermNames.includes(cls))
      .map((cls, i) => ({
        id: `new-${i}`,
        name: cls,
        originalInvestment: 0,
        liquidationPreference: cls.toLowerCase().includes("series") ? 1 : 0,
        participation: "none" as const,
        participationCap: 0,
        seniority: i + 1,
        hasSpecialTerms: false,
      }));
    
    setShareClassTerms([...shareClassTerms, ...newTerms]);
    await trackEvent("trial_cap_table_complete", { entry_count: entries.length });
    setCurrentStep(3);
  };

  const handleTermsComplete = async (terms: ShareClassTerms[]) => {
    setShareClassTerms(terms);
    setLoading(true);
    
    try {
      // Calculate waterfall
      const result = await calculateWaterfall(dealBasics.totalConsideration, capTable, terms);
      setWaterfallResult(result);
      
      // Save version
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user && dealId) {
        await supabase.from("deal_versions").insert({
          deal_id: dealId,
          version_number: 1,
          cap_table_snapshot: capTable as any,
          terms_snapshot: terms as any,
          waterfall_snapshot: result as any,
          change_summary: "Initial calculation",
          created_by: session.user.id,
        });
      }
      
      await trackEvent("trial_terms_complete");
      setCurrentStep(4);
    } catch (error: any) {
      toast.error(error.message || "Failed to calculate waterfall");
    } finally {
      setLoading(false);
    }
  };

  const calculateWaterfall = async (
    totalProceeds: number,
    entries: CapTableEntry[],
    terms: ShareClassTerms[]
  ): Promise<WaterfallResult> => {
    // Use the existing waterfall calculation edge function if deal exists
    if (dealId) {
      try {
        const { data, error } = await supabase.functions.invoke("calculate-waterfall", {
          body: {
            deal_id: dealId,
            total_proceeds: totalProceeds,
          },
        });
        
        if (!error && data?.results) {
          // Transform to our format
          return {
            entries: data.results.map((r: any) => ({
              id: r.party_id,
              name: entries.find(e => e.id === r.party_id)?.name || r.party_id,
              shareClass: r.share_class,
              preference: r.preference_paid || 0,
              participation: r.participation_paid || 0,
              proRata: r.common_paid || 0,
              total: r.total_payout,
              percentOfProceeds: (r.total_payout / totalProceeds) * 100,
            })),
            tiers: [
              { name: "Preferences", amount: data.results.reduce((sum: number, r: any) => sum + (r.preference_paid || 0), 0), percentage: 0 },
              { name: "Participation", amount: data.results.reduce((sum: number, r: any) => sum + (r.participation_paid || 0), 0), percentage: 0 },
              { name: "Pro-rata", amount: data.results.reduce((sum: number, r: any) => sum + (r.common_paid || 0), 0), percentage: 0 },
            ],
            metadata: {
              totalProceeds: data.metadata?.total_proceeds || totalProceeds,
              totalDistributed: data.metadata?.total_distributed || totalProceeds,
              calculationTimestamp: data.metadata?.calculation_timestamp || new Date().toISOString(),
            },
          };
        }
      } catch (e) {
        console.log("Edge function not available, using local calculation");
      }
    }
    
    // Local calculation fallback
    let remaining = totalProceeds;
    const results: WaterfallResult["entries"] = [];
    
    // Sort terms by seniority
    const sortedTerms = [...terms].sort((a, b) => a.seniority - b.seniority);
    
    // Calculate total shares
    const totalShares = entries.reduce((sum, e) => sum + e.shares + e.vestedOptions, 0);
    
    // Step 1: Pay preferences
    let preferenceTotal = 0;
    for (const term of sortedTerms) {
      if (term.liquidationPreference > 0 && remaining > 0) {
        const prefAmount = term.originalInvestment * term.liquidationPreference;
        const classEntries = entries.filter(e => e.shareClass === term.name);
        const classShares = classEntries.reduce((sum, e) => sum + e.shares, 0);
        
        for (const entry of classEntries) {
          const share = classShares > 0 ? entry.shares / classShares : 0;
          const pref = Math.min(prefAmount * share, remaining);
          remaining -= pref;
          preferenceTotal += pref;
          
          const existing = results.find(r => r.id === entry.id);
          if (existing) {
            existing.preference += pref;
            existing.total += pref;
          } else {
            results.push({
              id: entry.id,
              name: entry.name,
              shareClass: entry.shareClass,
              preference: pref,
              participation: 0,
              proRata: 0,
              total: pref,
              percentOfProceeds: 0,
            });
          }
        }
      }
    }
    
    // Step 2: Participation
    let participationTotal = 0;
    for (const term of sortedTerms) {
      if (term.participation !== "none" && remaining > 0) {
        const classEntries = entries.filter(e => e.shareClass === term.name);
        const classShares = classEntries.reduce((sum, e) => sum + e.shares, 0);
        
        for (const entry of classEntries) {
          const share = totalShares > 0 ? (entry.shares + entry.vestedOptions) / totalShares : 0;
          let participation = remaining * share;
          
          if (term.participation === "capped" && term.participationCap > 0) {
            const existing = results.find(r => r.id === entry.id);
            const maxParticipation = (term.participationCap * term.originalInvestment * (classShares > 0 ? entry.shares / classShares : 0)) - (existing?.preference || 0);
            participation = Math.min(participation, Math.max(0, maxParticipation));
          }
          
          participationTotal += participation;
          
          const existing = results.find(r => r.id === entry.id);
          if (existing) {
            existing.participation += participation;
            existing.total += participation;
          } else {
            results.push({
              id: entry.id,
              name: entry.name,
              shareClass: entry.shareClass,
              preference: 0,
              participation: participation,
              proRata: 0,
              total: participation,
              percentOfProceeds: 0,
            });
          }
        }
      }
    }
    
    remaining -= participationTotal;
    
    // Step 3: Pro-rata distribution
    let proRataTotal = 0;
    for (const entry of entries) {
      const share = totalShares > 0 ? (entry.shares + entry.vestedOptions) / totalShares : 0;
      const proRata = remaining * share;
      proRataTotal += proRata;
      
      const existing = results.find(r => r.id === entry.id);
      if (existing) {
        existing.proRata += proRata;
        existing.total += proRata;
      } else {
        results.push({
          id: entry.id,
          name: entry.name,
          shareClass: entry.shareClass,
          preference: 0,
          participation: 0,
          proRata: proRata,
          total: proRata,
          percentOfProceeds: 0,
        });
      }
    }
    
    // Calculate percentages
    for (const result of results) {
      result.percentOfProceeds = (result.total / totalProceeds) * 100;
    }
    
    return {
      entries: results.sort((a, b) => b.total - a.total),
      tiers: [
        { name: "Preferences", amount: preferenceTotal, percentage: (preferenceTotal / totalProceeds) * 100 },
        { name: "Participation", amount: participationTotal, percentage: (participationTotal / totalProceeds) * 100 },
        { name: "Pro-rata", amount: proRataTotal, percentage: (proRataTotal / totalProceeds) * 100 },
      ],
      metadata: {
        totalProceeds,
        totalDistributed: results.reduce((sum, r) => sum + r.total, 0),
        calculationTimestamp: new Date().toISOString(),
      },
    };
  };

  const handleRecalculate = async (newTotalProceeds: number) => {
    setLoading(true);
    try {
      const result = await calculateWaterfall(newTotalProceeds, capTable, shareClassTerms);
      setWaterfallResult(result);
      setDealBasics({ ...dealBasics, totalConsideration: newTotalProceeds });
      
      await trackEvent("trial_recalculate", { new_proceeds: newTotalProceeds });
    } catch (error: any) {
      toast.error("Failed to recalculate");
    } finally {
      setLoading(false);
    }
  };

  const handleConvert = async () => {
    if (!dealId || !waterfallResult) {
      navigate("/deals");
      return;
    }
    
    setLoading(true);
    try {
      await trackEvent("trial_convert_clicked");
      
      // Convert trial data to production records
      const result = await convertTrialToProduction(
        dealId,
        capTable,
        shareClassTerms,
        waterfallResult
      );
      
      if (result.success) {
        toast.success(`Deal converted successfully! Created ${result.recipientIds.length} recipients.`);
        navigate(`/deals/${dealId}`);
      } else {
        toast.error(result.error || "Failed to convert deal");
      }
    } catch (error: any) {
      toast.error(error.message || "Conversion failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-4xl mx-auto py-8 px-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="mb-6 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        
        <TrialWizardProgress currentStep={currentStep} />
        
        <div className="mt-8">
          {currentStep === 1 && (
            <TrialDealBasics
              initialData={dealBasics}
              onComplete={handleDealBasicsComplete}
              loading={loading}
            />
          )}
          
          {currentStep === 2 && (
            <TrialCapTableUpload
              initialEntries={capTable}
              onComplete={handleCapTableComplete}
              onBack={() => setCurrentStep(1)}
            />
          )}
          
          {currentStep === 3 && (
            <TrialTermsConfirm
              capTable={capTable}
              initialTerms={shareClassTerms}
              onComplete={handleTermsComplete}
              onBack={() => setCurrentStep(2)}
              loading={loading}
            />
          )}
          
          {currentStep === 4 && waterfallResult && (
            <TrialResults
              dealBasics={dealBasics}
              capTable={capTable}
              terms={shareClassTerms}
              result={waterfallResult}
              onRecalculate={handleRecalculate}
              onConvert={handleConvert}
              loading={loading}
            />
          )}
        </div>
        
        <div className="mt-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Shield className="w-4 h-4" />
          Encrypted in transit and at rest. Never shared.
        </div>
      </div>
    </div>
  );
}
