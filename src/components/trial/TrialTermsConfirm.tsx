import { useState, useMemo } from "react";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, ArrowLeft, FileText, Upload } from "lucide-react";
import type { CapTableEntry, ShareClassTerms } from "@/pages/trial/TrialWizard";

interface TrialTermsConfirmProps {
  capTable: CapTableEntry[];
  initialTerms: ShareClassTerms[];
  onComplete: (terms: ShareClassTerms[]) => void;
  onBack: () => void;
  loading: boolean;
}

export function TrialTermsConfirm({
  capTable,
  initialTerms,
  onComplete,
  onBack,
  loading,
}: TrialTermsConfirmProps) {
  const [terms, setTerms] = useState<ShareClassTerms[]>(initialTerms);

  // Get unique share classes from cap table
  const shareClasses = useMemo(() => {
    const classes = [...new Set(capTable.map(e => e.shareClass))];
    return classes;
  }, [capTable]);

  // Ensure we have terms for all share classes
  useMemo(() => {
    const existingNames = terms.map(t => t.name);
    const missingClasses = shareClasses.filter(c => !existingNames.includes(c));
    
    if (missingClasses.length > 0) {
      setTerms([
        ...terms,
        ...missingClasses.map((cls, i) => ({
          id: `auto-${cls}`,
          name: cls,
          originalInvestment: 0,
          liquidationPreference: cls.toLowerCase().includes("series") ? 1 : 0,
          participation: "none" as const,
          participationCap: 0,
          seniority: terms.length + i + 1,
          hasSpecialTerms: false,
        })),
      ]);
    }
  }, [shareClasses]);

  const updateTerm = (id: string, field: keyof ShareClassTerms, value: any) => {
    setTerms(terms.map(t => t.id === id ? { ...t, [field]: value } : t));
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

  const isPreferred = (className: string) => {
    const lower = className.toLowerCase();
    return lower.includes("series") || lower.includes("preferred");
  };

  const handleSubmit = () => {
    onComplete(terms);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Confirm investment terms</h2>
        <p className="text-muted-foreground mt-1">
          These terms determine payout order and amounts.
        </p>
      </div>

      <div className="space-y-4">
        {terms.map((term) => {
          const preferred = isPreferred(term.name);
          const classEntries = capTable.filter(e => e.shareClass === term.name);
          const totalShares = classEntries.reduce((sum, e) => sum + e.shares, 0);
          
          return (
            <Card key={term.id}>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center justify-between">
                  {term.name}
                  <span className="text-sm font-normal text-muted-foreground">
                    {classEntries.length} holder{classEntries.length !== 1 ? "s" : ""} • {totalShares.toLocaleString()} shares
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {preferred ? (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Original investment amount</Label>
                        <Input
                          value={term.originalInvestment ? formatCurrency(term.originalInvestment) : ""}
                          onChange={(e) => updateTerm(term.id, "originalInvestment", parseCurrency(e.target.value))}
                          placeholder="$5,000,000"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Liquidation preference</Label>
                        <Select
                          value={term.liquidationPreference.toString()}
                          onValueChange={(value) => updateTerm(term.id, "liquidationPreference", parseFloat(value))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">1x</SelectItem>
                            <SelectItem value="1.5">1.5x</SelectItem>
                            <SelectItem value="2">2x</SelectItem>
                            <SelectItem value="3">3x</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Participation</Label>
                        <Select
                          value={term.participation}
                          onValueChange={(value) => updateTerm(term.id, "participation", value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Non-participating</SelectItem>
                            <SelectItem value="full">Participating</SelectItem>
                            <SelectItem value="capped">Participating w/ cap</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {term.participation === "capped" && (
                        <div className="space-y-2">
                          <Label>Participation cap (multiple)</Label>
                          <Input
                            type="number"
                            step="0.5"
                            min="1"
                            value={term.participationCap || ""}
                            onChange={(e) => updateTerm(term.id, "participationCap", parseFloat(e.target.value) || 0)}
                            placeholder="3"
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Seniority</Label>
                      <Select
                        value={term.seniority.toString()}
                        onValueChange={(value) => updateTerm(term.id, "seniority", parseInt(value))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5].map(n => (
                            <SelectItem key={n} value={n.toString()}>
                              {n === 1 ? "Senior (pays first)" : n === 5 ? "Junior (pays last)" : `Level ${n}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div>
                        <Label>Has special terms / side letter</Label>
                        <p className="text-xs text-muted-foreground">Flags for manual review</p>
                      </div>
                      <Switch
                        checked={term.hasSpecialTerms}
                        onCheckedChange={(checked) => updateTerm(term.id, "hasSpecialTerms", checked)}
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No preference; receives pro-rata after preferred
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="bg-muted/30 rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-muted-foreground" />
          <span className="font-medium">Upload supporting docs (optional)</span>
        </div>
        <p className="text-sm text-muted-foreground">
          Upload COI, charter, SPA, or side letters to verify terms
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Upload className="w-4 h-4 mr-2" />
            Upload documents
          </Button>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button className="flex-1" onClick={handleSubmit} disabled={loading}>
          {loading ? "Calculating..." : "Calculate Waterfall"}
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
