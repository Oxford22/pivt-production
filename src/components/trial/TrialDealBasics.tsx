import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown, ArrowRight } from "lucide-react";
import type { DealBasics } from "@/pages/trial/TrialWizard";

const DEAL_TYPES = [
  { value: "ma_acquisition", label: "M&A Acquisition" },
  { value: "merger", label: "Merger" },
  { value: "spac", label: "SPAC" },
  { value: "asset_sale", label: "Asset Sale" },
  { value: "secondary", label: "Secondary" },
  { value: "fund_liquidation", label: "Fund Liquidation" },
  { value: "recap", label: "Recap" },
  { value: "other", label: "Other" },
];

const TRANSACTION_STRUCTURES = [
  { value: "stock_purchase", label: "Stock Purchase" },
  { value: "asset_purchase", label: "Asset Purchase" },
  { value: "merger", label: "Merger" },
  { value: "other", label: "Other" },
];

const ROLES = [
  { value: "seller", label: "Seller side" },
  { value: "buyer", label: "Buyer side" },
  { value: "neutral", label: "Neutral (escrow/paying agent)" },
];

interface TrialDealBasicsProps {
  initialData: DealBasics;
  onComplete: (data: DealBasics) => void;
  loading: boolean;
}

export function TrialDealBasics({ initialData, onComplete, loading }: TrialDealBasicsProps) {
  const [data, setData] = useState<DealBasics>(initialData);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(data);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const parseCurrency = (value: string) => {
    return parseInt(value.replace(/[^0-9]/g, "")) || 0;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Tell us about your deal</h2>
        <p className="text-muted-foreground mt-1">
          We'll use this to calculate your waterfall.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Deal name *</Label>
          <Input
            id="name"
            placeholder="Acme Corp Acquisition"
            value={data.name}
            onChange={(e) => setData({ ...data, name: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="dealType">Deal type *</Label>
          <Select
            value={data.dealType}
            onValueChange={(value) => setData({ ...data, dealType: value })}
            required
          >
            <SelectTrigger>
              <SelectValue placeholder="Select deal type" />
            </SelectTrigger>
            <SelectContent>
              {DEAL_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="consideration">Total consideration *</Label>
          <Input
            id="consideration"
            placeholder="$50,000,000"
            value={data.totalConsideration ? formatCurrency(data.totalConsideration) : ""}
            onChange={(e) => setData({ ...data, totalConsideration: parseCurrency(e.target.value) })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="closingDate">Expected closing date</Label>
          <Input
            id="closingDate"
            type="date"
            value={data.closingDate}
            onChange={(e) => setData({ ...data, closingDate: e.target.value })}
          />
        </div>

        <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" type="button" className="w-full justify-between">
              Advanced options
              <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? "rotate-180" : ""}`} />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-5 pt-4">
            <div className="space-y-2">
              <Label htmlFor="structure">Transaction structure</Label>
              <Select
                value={data.transactionStructure}
                onValueChange={(value) => setData({ ...data, transactionStructure: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRANSACTION_STRUCTURES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div>
                <Label>Escrow holdback</Label>
                <p className="text-sm text-muted-foreground">Include escrow in calculations</p>
              </div>
              <Switch
                checked={data.escrowEnabled}
                onCheckedChange={(checked) => setData({ ...data, escrowEnabled: checked })}
              />
            </div>

            {data.escrowEnabled && (
              <div className="grid grid-cols-2 gap-4 pl-4">
                <div className="space-y-2">
                  <Label>Escrow percentage</Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={data.escrowPercentage}
                    onChange={(e) => setData({ ...data, escrowPercentage: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Escrow period (months)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={data.escrowPeriodMonths}
                    onChange={(e) => setData({ ...data, escrowPeriodMonths: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div>
                <Label>Earnouts</Label>
                <p className="text-sm text-muted-foreground">We'll track earnouts after setup</p>
              </div>
              <Switch
                checked={data.earnoutsEnabled}
                onCheckedChange={(checked) => setData({ ...data, earnoutsEnabled: checked })}
              />
            </div>

            <div className="space-y-2">
              <Label>Your role</Label>
              <Select
                value={data.role}
                onValueChange={(value) => setData({ ...data, role: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CollapsibleContent>
        </Collapsible>

        <div className="flex gap-3 pt-4">
          <Button type="submit" className="flex-1" disabled={loading || !data.name || !data.dealType || !data.totalConsideration}>
            {loading ? "Saving..." : "Continue to Cap Table"}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </form>
    </div>
  );
}
