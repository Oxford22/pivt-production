import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Slider } from "@/components/ui/slider";
import { Download, Share2, ChevronDown, Check, Lock, ArrowRight, Calculator } from "lucide-react";
import { toast } from "sonner";
import type { DealBasics, CapTableEntry, ShareClassTerms, WaterfallResult } from "@/pages/trial/TrialWizard";

interface TrialResultsProps {
  dealBasics: DealBasics;
  capTable: CapTableEntry[];
  terms: ShareClassTerms[];
  result: WaterfallResult;
  onRecalculate: (newProceeds: number) => void;
  onConvert: () => void;
  loading: boolean;
}

export function TrialResults({
  dealBasics,
  capTable,
  terms,
  result,
  onRecalculate,
  onConvert,
  loading,
}: TrialResultsProps) {
  const [showWorkings, setShowWorkings] = useState(false);
  const [scenarioValue, setScenarioValue] = useState(dealBasics.totalConsideration);
  const [showScenarios, setShowScenarios] = useState(false);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handleExportPDF = () => {
    toast.info("PDF export will be watermarked with 'Trial'");
    // In production, generate actual PDF
  };

  const handleShare = () => {
    toast.info("Share link will expire in 7 days");
    // In production, generate share link
  };

  const scenarioValues = [
    dealBasics.totalConsideration * 0.5,
    dealBasics.totalConsideration * 0.75,
    dealBasics.totalConsideration,
    dealBasics.totalConsideration * 1.25,
    dealBasics.totalConsideration * 1.5,
  ];

  // Calculate waterfall tier percentages
  const tierColors = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))"];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold">Your Waterfall Analysis</h2>
        <p className="text-muted-foreground mt-1">
          Here's how {formatCurrency(result.metadata.totalProceeds)} distributes across stakeholders.
        </p>
      </div>

      {/* Visual Waterfall Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Distribution Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Stacked bar */}
            <div className="h-12 rounded-lg overflow-hidden flex">
              {result.tiers.map((tier, i) => {
                const percent = (tier.amount / result.metadata.totalProceeds) * 100;
                if (percent < 0.5) return null;
                return (
                  <div
                    key={tier.name}
                    className="h-full flex items-center justify-center text-primary-foreground text-sm font-medium transition-all"
                    style={{
                      width: `${percent}%`,
                      backgroundColor: tierColors[i % tierColors.length],
                    }}
                  >
                    {percent > 10 && tier.name}
                  </div>
                );
              })}
            </div>
            
            {/* Legend */}
            <div className="flex flex-wrap gap-4">
              {result.tiers.map((tier, i) => (
                <div key={tier.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: tierColors[i % tierColors.length] }}
                  />
                  <span className="text-sm">
                    {tier.name}: {formatCurrency(tier.amount)} ({((tier.amount / result.metadata.totalProceeds) * 100).toFixed(1)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Breakdown Table */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shareholder</TableHead>
                <TableHead>Class</TableHead>
                <TableHead className="text-right">Preference</TableHead>
                <TableHead className="text-right">Participation</TableHead>
                <TableHead className="text-right">Pro-Rata</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">% of Proceeds</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium">{entry.name}</TableCell>
                  <TableCell>{entry.shareClass}</TableCell>
                  <TableCell className="text-right font-mono">{formatCurrency(entry.preference)}</TableCell>
                  <TableCell className="text-right font-mono">{formatCurrency(entry.participation)}</TableCell>
                  <TableCell className="text-right font-mono">{formatCurrency(entry.proRata)}</TableCell>
                  <TableCell className="text-right font-mono font-semibold">{formatCurrency(entry.total)}</TableCell>
                  <TableCell className="text-right font-mono">{entry.percentOfProceeds.toFixed(2)}%</TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-muted/50 font-semibold">
                <TableCell colSpan={5}>Total Distributed</TableCell>
                <TableCell className="text-right font-mono">{formatCurrency(result.metadata.totalDistributed)}</TableCell>
                <TableCell className="text-right font-mono">100%</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Show My Work */}
      <Collapsible open={showWorkings} onOpenChange={setShowWorkings}>
        <Card>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-muted/30 transition-colors">
              <CardTitle className="flex items-center justify-between">
                Show my work
                <ChevronDown className={`w-5 h-5 transition-transform ${showWorkings ? "rotate-180" : ""}`} />
              </CardTitle>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="space-y-4 border-t">
              <p className="text-sm text-muted-foreground">
                Step-by-step calculation breakdown:
              </p>
              
              <div className="space-y-3 text-sm">
                <div className="p-3 bg-muted/30 rounded-lg">
                  <p className="font-medium">Step 1: Liquidation Preferences</p>
                  <p className="text-muted-foreground mt-1">
                    Preferred shareholders receive their preference amounts first, in order of seniority.
                  </p>
                  {terms.filter(t => t.liquidationPreference > 0).map(term => (
                    <p key={term.id} className="mt-2">
                      • {term.name}: {term.liquidationPreference}x on {formatCurrency(term.originalInvestment)} = {formatCurrency(term.originalInvestment * term.liquidationPreference)}
                    </p>
                  ))}
                </div>

                <div className="p-3 bg-muted/30 rounded-lg">
                  <p className="font-medium">Step 2: Participation</p>
                  <p className="text-muted-foreground mt-1">
                    Participating preferred receives their share of remaining proceeds.
                  </p>
                  {terms.filter(t => t.participation !== "none").map(term => (
                    <p key={term.id} className="mt-2">
                      • {term.name}: {term.participation === "full" ? "Full participation" : `Capped at ${term.participationCap}x`}
                    </p>
                  ))}
                </div>

                <div className="p-3 bg-muted/30 rounded-lg">
                  <p className="font-medium">Step 3: Pro-Rata Distribution</p>
                  <p className="text-muted-foreground mt-1">
                    Remaining proceeds distributed pro-rata based on share ownership.
                  </p>
                  <p className="mt-2">
                    Remaining: {formatCurrency(result.tiers.find(t => t.name === "Pro-rata")?.amount || 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Scenario Modeling */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            Scenario Modeling
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Exit value</Label>
            <div className="flex gap-4 items-center">
              <Input
                value={formatCurrency(scenarioValue)}
                onChange={(e) => setScenarioValue(parseInt(e.target.value.replace(/[^0-9]/g, "")) || 0)}
                className="w-48"
              />
              <Button
                onClick={() => onRecalculate(scenarioValue)}
                disabled={loading || scenarioValue === dealBasics.totalConsideration}
              >
                {loading ? "Calculating..." : "Update Results"}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Slider
              value={[scenarioValue]}
              onValueChange={([value]) => setScenarioValue(value)}
              min={dealBasics.totalConsideration * 0.25}
              max={dealBasics.totalConsideration * 2}
              step={1000000}
              className="py-4"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{formatCurrency(dealBasics.totalConsideration * 0.25)}</span>
              <span>{formatCurrency(dealBasics.totalConsideration * 2)}</span>
            </div>
          </div>

          <Collapsible open={showScenarios} onOpenChange={setShowScenarios}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between">
                Quick scenarios
                <ChevronDown className={`w-4 h-4 transition-transform ${showScenarios ? "rotate-180" : ""}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Exit Value</TableHead>
                    {result.entries.slice(0, 4).map(e => (
                      <TableHead key={e.id} className="text-right">{e.name}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scenarioValues.map((val) => (
                    <TableRow
                      key={val}
                      className={val === dealBasics.totalConsideration ? "bg-primary/5" : "cursor-pointer hover:bg-muted/50"}
                      onClick={() => {
                        setScenarioValue(val);
                        if (val !== dealBasics.totalConsideration) {
                          onRecalculate(val);
                        }
                      }}
                    >
                      <TableCell className="font-medium">
                        {formatCurrency(val)}
                        {val === dealBasics.totalConsideration && (
                          <span className="text-xs text-muted-foreground ml-2">(current)</span>
                        )}
                      </TableCell>
                      {result.entries.slice(0, 4).map(e => {
                        const ratio = val / dealBasics.totalConsideration;
                        const estimated = e.total * ratio; // Simplified estimation
                        return (
                          <TableCell key={e.id} className="text-right font-mono text-sm">
                            {formatCurrency(estimated)}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>

      {/* Export Actions */}
      <div className="flex gap-3">
        <Button variant="outline" onClick={handleExportPDF}>
          <Download className="w-4 h-4 mr-2" />
          Download PDF
        </Button>
        <Button variant="outline" onClick={handleShare}>
          <Share2 className="w-4 h-4 mr-2" />
          Share (7 days)
        </Button>
      </div>

      {/* Conversion CTA */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="py-6">
          <h3 className="text-lg font-semibold">Ready to operationalize this deal?</h3>
          <ul className="mt-4 space-y-2 text-sm">
            {[
              { text: "Collect shareholder details & documents", available: true },
              { text: "Track approvals and version history", available: true },
              { text: "Run payout packages for escrow releases & post-close", available: true },
              { text: "Initiate payments & KYC workflows", available: false },
            ].map((item, i) => (
              <li key={i} className="flex items-center gap-2">
                {item.available ? (
                  <Check className="w-4 h-4 text-primary" />
                ) : (
                  <Lock className="w-4 h-4 text-muted-foreground" />
                )}
                <span className={!item.available ? "text-muted-foreground" : ""}>
                  {item.text}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex gap-3 mt-6">
            <Button onClick={onConvert} className="flex-1">
              Continue with this deal
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button variant="outline">
              Schedule a demo
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
