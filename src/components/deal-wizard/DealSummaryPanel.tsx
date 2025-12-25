import { motion } from "framer-motion";
import { 
  Building2, 
  Calendar, 
  DollarSign, 
  Users, 
  FileText, 
  Landmark,
  Clock,
  Scale,
  TrendingUp,
  Percent,
  Briefcase,
  MapPin
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { DealSetupData, ExtractionResult, DealMetadata, DealFinancials, DealTimeline, Party, WaterfallTier, DealConditions } from "./types";

interface DealSummaryPanelProps {
  dealSetup: DealSetupData;
  extractions: ExtractionResult[];
}

export const DealSummaryPanel = ({ dealSetup, extractions }: DealSummaryPanelProps) => {
  // Consolidate extracted data from all documents
  const consolidatedData = consolidateExtractions(extractions);
  
  const formatCurrency = (num: number | undefined) => {
    if (!num) return '-';
    if (num >= 1000000000) return `$${(num / 1000000000).toFixed(2)}B`;
    if (num >= 1000000) return `$${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `$${(num / 1000).toFixed(1)}K`;
    return `$${num.toLocaleString()}`;
  };

  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch {
      return dateStr;
    }
  };

  const formatPercent = (num: number | undefined) => {
    if (!num) return '-';
    return `${num}%`;
  };

  return (
    <div className="space-y-6">
      {/* Deal Overview */}
      <SummarySection title="Deal Overview" icon={Briefcase}>
        <div className="grid grid-cols-2 gap-4">
          <DataField 
            label="Deal Name" 
            value={consolidatedData.metadata?.dealName || dealSetup.dealName} 
          />
          <DataField 
            label="Transaction Type" 
            value={dealSetup.transactionType?.replace('_', ' ')} 
            capitalize
          />
          <DataField 
            label="Target Company" 
            value={consolidatedData.metadata?.targetCompany || dealSetup.targetName} 
          />
          <DataField 
            label="Buyer" 
            value={consolidatedData.metadata?.buyerName || dealSetup.buyerName} 
          />
          <DataField 
            label="Seller" 
            value={consolidatedData.metadata?.sellerName} 
          />
          <DataField 
            label="Deal Structure" 
            value={consolidatedData.metadata?.dealStructure} 
          />
        </div>
      </SummarySection>

      {/* Financial Summary */}
      <SummarySection title="Financial Summary" icon={DollarSign}>
        <div className="grid grid-cols-2 gap-4">
          <DataField 
            label="Purchase Price" 
            value={formatCurrency(consolidatedData.financials?.purchasePrice || dealSetup.purchasePrice)} 
            highlight
          />
          <DataField 
            label="Per Share Price" 
            value={formatCurrency(consolidatedData.metadata?.perSharePrice)} 
          />
          <DataField 
            label="Total Shares" 
            value={consolidatedData.metadata?.totalShares?.toLocaleString()} 
          />
          <DataField 
            label="Escrow Amount" 
            value={formatCurrency(consolidatedData.financials?.escrowAmount)} 
          />
          <DataField 
            label="Escrow %" 
            value={formatPercent(consolidatedData.financials?.escrowPercentage || dealSetup.escrowPercentage)} 
          />
          <DataField 
            label="Escrow Period" 
            value={consolidatedData.financials?.escrowPeriodMonths ? `${consolidatedData.financials.escrowPeriodMonths} months` : '-'} 
          />
        </div>
        
        {/* Fees & Expenses */}
        {(consolidatedData.financials?.legalFees || consolidatedData.financials?.advisoryFees || consolidatedData.financials?.transactionExpenses) && (
          <>
            <Separator className="my-4" />
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">Fees & Expenses</p>
            <div className="grid grid-cols-2 gap-4">
              <DataField label="Legal Fees" value={formatCurrency(consolidatedData.financials?.legalFees)} />
              <DataField label="Advisory Fees" value={formatCurrency(consolidatedData.financials?.advisoryFees)} />
              <DataField label="Accounting Fees" value={formatCurrency(consolidatedData.financials?.accountingFees)} />
              <DataField label="Transaction Expenses" value={formatCurrency(consolidatedData.financials?.transactionExpenses)} />
            </div>
          </>
        )}

        {/* Earnout */}
        {consolidatedData.financials?.earnoutAmount && (
          <>
            <Separator className="my-4" />
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">Earnout</p>
            <div className="grid grid-cols-2 gap-4">
              <DataField label="Earnout Amount" value={formatCurrency(consolidatedData.financials?.earnoutAmount)} />
              <DataField label="Earnout Terms" value={consolidatedData.metadata?.earnoutTerms} />
            </div>
          </>
        )}

        {/* Indemnification */}
        {consolidatedData.financials?.indemnificationCap && (
          <>
            <Separator className="my-4" />
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">Indemnification</p>
            <div className="grid grid-cols-2 gap-4">
              <DataField label="Cap" value={formatCurrency(consolidatedData.financials?.indemnificationCap)} />
              <DataField label="Basket" value={formatCurrency(consolidatedData.financials?.indemnificationBasket)} />
              <DataField label="Deductible" value={formatCurrency(consolidatedData.financials?.indemnificationDeductible)} />
              <DataField label="R&W Insurance" value={formatCurrency(consolidatedData.financials?.rwInsurancePremium)} />
            </div>
          </>
        )}
      </SummarySection>

      {/* Timeline */}
      <SummarySection title="Key Dates" icon={Calendar}>
        <div className="grid grid-cols-2 gap-4">
          <DataField 
            label="Signing Date" 
            value={formatDate(consolidatedData.timeline?.signingDate)} 
          />
          <DataField 
            label="Expected Closing" 
            value={formatDate(consolidatedData.timeline?.expectedClosingDate || dealSetup.expectedCloseDate)} 
            highlight
          />
          <DataField 
            label="Due Diligence Start" 
            value={formatDate(consolidatedData.timeline?.dueDiligenceStart)} 
          />
          <DataField 
            label="Due Diligence End" 
            value={formatDate(consolidatedData.timeline?.dueDiligenceEnd)} 
          />
          <DataField 
            label="Exclusivity Start" 
            value={formatDate(consolidatedData.timeline?.exclusivityStart)} 
          />
          <DataField 
            label="Exclusivity End" 
            value={formatDate(consolidatedData.timeline?.exclusivityEnd)} 
          />
          <DataField 
            label="Escrow Release" 
            value={formatDate(consolidatedData.timeline?.escrowReleaseDate)} 
          />
          <DataField 
            label="Shareholder Approval" 
            value={formatDate(consolidatedData.timeline?.shareholderApprovalDate)} 
          />
        </div>
      </SummarySection>

      {/* Parties */}
      {consolidatedData.parties.length > 0 && (
        <SummarySection title="Parties" icon={Users}>
          <div className="space-y-3">
            {consolidatedData.parties.map((party, idx) => (
              <PartyCard key={party.id || idx} party={party} />
            ))}
          </div>
        </SummarySection>
      )}

      {/* Waterfall Tiers */}
      {consolidatedData.waterfallTiers.length > 0 && (
        <SummarySection title="Waterfall Structure" icon={TrendingUp}>
          <div className="space-y-3">
            {consolidatedData.waterfallTiers.map((tier, idx) => (
              <WaterfallTierCard key={idx} tier={tier} formatCurrency={formatCurrency} />
            ))}
          </div>
        </SummarySection>
      )}

      {/* Conditions */}
      {consolidatedData.conditions?.keyConditions?.length && (
        <SummarySection title="Key Conditions" icon={Scale}>
          <div className="space-y-2">
            {consolidatedData.conditions.keyConditions.map((condition, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm">
                <span className="text-primary">•</span>
                <span className="text-muted-foreground">{condition}</span>
              </div>
            ))}
          </div>
          
          {consolidatedData.conditions.governingLaw && (
            <div className="mt-4 pt-4 border-t border-border/50">
              <DataField label="Governing Law" value={consolidatedData.conditions.governingLaw} />
            </div>
          )}
        </SummarySection>
      )}

      {/* Document Sources */}
      <SummarySection title="Source Documents" icon={FileText}>
        <div className="flex flex-wrap gap-2">
          {extractions.map((ext, idx) => (
            <Badge 
              key={idx} 
              variant="outline" 
              className={cn(
                "capitalize",
                ext.confidence >= 0.9 && "border-success/50 bg-success/10",
                ext.confidence >= 0.7 && ext.confidence < 0.9 && "border-warning/50 bg-warning/10",
                ext.confidence < 0.7 && "border-destructive/50 bg-destructive/10"
              )}
            >
              {ext.documentType.replace('_', ' ')} ({Math.round(ext.confidence * 100)}%)
            </Badge>
          ))}
        </div>
      </SummarySection>
    </div>
  );
};

// Helper Components
interface SummarySectionProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}

const SummarySection = ({ title, icon: Icon, children }: SummarySectionProps) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-card border border-border/50 rounded-xl p-4"
  >
    <div className="flex items-center gap-2 mb-4">
      <Icon className="h-4 w-4 text-primary" />
      <h3 className="font-medium text-foreground">{title}</h3>
    </div>
    {children}
  </motion.div>
);

interface DataFieldProps {
  label: string;
  value: string | number | undefined;
  highlight?: boolean;
  capitalize?: boolean;
}

const DataField = ({ label, value, highlight, capitalize }: DataFieldProps) => (
  <div>
    <p className="text-xs text-muted-foreground mb-1">{label}</p>
    <p className={cn(
      "text-sm font-medium",
      highlight ? "text-primary" : "text-foreground",
      capitalize && "capitalize",
      (!value || value === '-') && "text-muted-foreground"
    )}>
      {value || '-'}
    </p>
  </div>
);

const PartyCard = ({ party }: { party: Party }) => (
  <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
    <div>
      <p className="font-medium text-foreground text-sm">{party.name}</p>
      {party.contactEmail && (
        <p className="text-xs text-muted-foreground">{party.contactEmail}</p>
      )}
    </div>
    <Badge variant="outline" className="capitalize">
      {party.role.replace('_', ' ')}
    </Badge>
  </div>
);

const WaterfallTierCard = ({ tier, formatCurrency }: { tier: WaterfallTier; formatCurrency: (n: number | undefined) => string }) => (
  <div className="p-3 bg-muted/30 rounded-lg">
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="text-xs">Tier {tier.tierNumber}</Badge>
        <span className="font-medium text-foreground text-sm">{tier.category}</span>
      </div>
      <span className="text-sm font-mono text-primary">{formatCurrency(tier.totalAmount)}</span>
    </div>
    {tier.items.length > 0 && (
      <div className="space-y-1 mt-2 pl-2 border-l-2 border-border/50">
        {tier.items.slice(0, 3).map((item, idx) => (
          <div key={idx} className="flex justify-between text-xs text-muted-foreground">
            <span>{item.recipient || item.description}</span>
            <span className="font-mono">{formatCurrency(item.amount)}</span>
          </div>
        ))}
        {tier.items.length > 3 && (
          <p className="text-xs text-muted-foreground">+{tier.items.length - 3} more...</p>
        )}
      </div>
    )}
  </div>
);

// Consolidation Helper
interface ConsolidatedData {
  metadata?: DealMetadata;
  financials?: DealFinancials;
  timeline?: DealTimeline;
  conditions?: DealConditions;
  parties: Party[];
  waterfallTiers: WaterfallTier[];
}

function consolidateExtractions(extractions: ExtractionResult[]): ConsolidatedData {
  const result: ConsolidatedData = {
    parties: [],
    waterfallTiers: []
  };

  for (const extraction of extractions) {
    const data = extraction.extractedData;
    
    // Merge metadata (later documents override earlier)
    if (data.dealMetadata) {
      result.metadata = { ...result.metadata, ...data.dealMetadata };
    }
    
    // Merge financials
    if (data.financials) {
      result.financials = { ...result.financials, ...data.financials };
    }
    
    // Merge timeline
    if (data.timeline) {
      result.timeline = { ...result.timeline, ...data.timeline };
    }
    
    // Merge conditions
    if (data.conditions) {
      result.conditions = { ...result.conditions, ...data.conditions };
    }
    
    // Collect parties (dedupe by name)
    if (data.parties) {
      for (const party of data.parties) {
        if (!result.parties.find(p => p.name.toLowerCase() === party.name.toLowerCase())) {
          result.parties.push(party);
        }
      }
    }
    
    // Collect waterfall tiers (dedupe by tier number)
    if (data.waterfallTiers) {
      for (const tier of data.waterfallTiers) {
        const existing = result.waterfallTiers.find(t => t.tierNumber === tier.tierNumber);
        if (!existing) {
          result.waterfallTiers.push(tier);
        }
      }
    }
  }

  // Sort tiers
  result.waterfallTiers.sort((a, b) => a.tierNumber - b.tierNumber);

  return result;
}
