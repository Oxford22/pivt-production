import { Plus, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useDeal } from "@/contexts/DealContext";
import { getDemoRecipientsByDealId, getDealStats } from "@/data/realMnADemoData";

const formatCurrency = (amount: number) => {
  if (amount >= 1000000000) return `$${(amount / 1000000000).toFixed(1)}B`;
  if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
  return `$${amount.toLocaleString()}`;
};

export default function Waterfall() {
  const { selectedDeal } = useDeal();
  const recipients = selectedDeal ? getDemoRecipientsByDealId(selectedDeal.id) : [];
  const stats = selectedDeal ? getDealStats(selectedDeal.id) : null;

  // Generate waterfall tiers from deal data
  const escrowAmount = selectedDeal ? selectedDeal.consideration * (selectedDeal.escrowPercentage / 100) : 0;
  const netConsideration = selectedDeal ? selectedDeal.consideration - escrowAmount : 0;
  
  // Group recipients by role for tiers
  const investorRecipients = recipients.filter(r => r.role === 'investor');
  const founderRecipients = recipients.filter(r => r.role === 'founder');
  const employeeRecipients = recipients.filter(r => r.role === 'employee' || r.role === 'executive');
  const entityRecipients = recipients.filter(r => r.role === 'entity');

  const investorTotal = investorRecipients.reduce((sum, r) => sum + r.grossAmount, 0);
  const founderTotal = founderRecipients.reduce((sum, r) => sum + r.grossAmount, 0);
  const employeeTotal = employeeRecipients.reduce((sum, r) => sum + r.grossAmount, 0);
  const entityTotal = entityRecipients.reduce((sum, r) => sum + r.grossAmount, 0);

  if (!selectedDeal) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">No deal selected</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Page header */}
      <div className="border-b border-border/40">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-light tracking-tight text-foreground">
              Waterfall
            </h1>
            <Badge variant="outline" className="text-xs">{selectedDeal.name}</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Payment distribution structure for {selectedDeal.targetCompany}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-6 space-y-6">
        {/* Deal info banner */}
        <Card className="border-border/40">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex-1 grid grid-cols-3 gap-6">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Deal Name</p>
                <p className="text-sm font-semibold text-foreground">{selectedDeal.name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Total Consideration</p>
                <p className="text-sm font-semibold text-foreground">{formatCurrency(selectedDeal.consideration)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Waterfall Total</p>
                <p className="text-sm font-semibold text-success">{formatCurrency(selectedDeal.consideration)}</p>
              </div>
            </div>
            <CheckCircle2 className="h-5 w-5 text-success ml-6" />
          </div>
        </CardContent>
      </Card>

        {/* Approval status */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="border-border/40">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-success" />
              Buyer Counsel
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Status</span>
                <Badge className="bg-success/10 text-success border-success/20">Approved</Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Approved by</span>
                <span className="font-medium text-foreground">Emily Zhang</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Timestamp</span>
                <span className="font-medium text-foreground">Nov 12, 2:15 PM</span>
              </div>
            </div>
          </CardContent>
        </Card>

          <Card className="border-border/40">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-success" />
              Seller Counsel
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Status</span>
                <Badge className="bg-success/10 text-success border-success/20">Approved</Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Approved by</span>
                <span className="font-medium text-foreground">David Martinez</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Timestamp</span>
                <span className="font-medium text-foreground">Nov 12, 3:42 PM</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Success banner */}
      <div className="bg-success/10 border border-success/20 rounded-lg p-4 mb-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-success">Waterfall legally approved</p>
            <p className="text-sm text-success/80 mt-1">Both counsel have approved this payout structure. Finance may execute payouts.</p>
          </div>
        </div>
        </div>

        {/* Waterfall tiers */}
        <div className="space-y-4">
        {/* Tier 1 - Escrow Holdback */}
          <Card className="border-border/40">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold">Tier 1 — Escrow Holdback</CardTitle>
                <CardDescription className="mt-1">{selectedDeal.escrowPercentage}% held for {selectedDeal.escrowPeriodMonths} months</CardDescription>
              </div>
              <span className="text-lg font-semibold text-foreground">{formatCurrency(escrowAmount)}</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">Escrow Agent</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{selectedDeal.advisors.find(a => a.role === 'escrow_agent')?.firmName || 'TBD'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-foreground">{formatCurrency(escrowAmount)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{selectedDeal.escrowPercentage}%</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tier 2 - Investors */}
        {investorRecipients.length > 0 && (
        <Card className="border-border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold">Tier 2 — Preferred Equity</CardTitle>
                <CardDescription className="mt-1">{investorRecipients.length} investors</CardDescription>
              </div>
              <span className="text-lg font-semibold text-foreground">{formatCurrency(investorTotal)}</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {investorRecipients.slice(0, 3).map((r, i) => (
              <div key={r.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">{r.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{r.company || 'Investor'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-foreground">{formatCurrency(r.grossAmount)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{r.ownershipPercent.toFixed(2)}%</p>
                </div>
              </div>
              ))}
              {investorRecipients.length > 3 && (
                <p className="text-xs text-muted-foreground">+{investorRecipients.length - 3} more investors</p>
              )}
            </div>
          </CardContent>
        </Card>
        )}

        {/* Tier 3 - Founders & Executives */}
        {(founderRecipients.length > 0 || employeeRecipients.length > 0) && (
        <Card className="border-border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold">Tier 3 — Common Equity</CardTitle>
                <CardDescription className="mt-1">{founderRecipients.length + employeeRecipients.length} shareholders</CardDescription>
              </div>
              <span className="text-lg font-semibold text-foreground">{formatCurrency(founderTotal + employeeTotal)}</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {founderRecipients.slice(0, 2).map((r) => (
              <div key={r.id} className="flex items-center justify-between py-3 border-b border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">{r.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Founder</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-foreground">{formatCurrency(r.grossAmount)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{r.ownershipPercent.toFixed(2)}%</p>
                </div>
              </div>
              ))}
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">{employeeRecipients.length} employees</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Pro rata distribution</p>
                </div>
                <Button variant="outline" size="sm">View List</Button>
              </div>
            </div>
          </CardContent>
        </Card>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex justify-end gap-3 mt-8">
        <Button variant="outline">View History</Button>
        <Button variant="outline">Export Waterfall</Button>
        </div>
      </div>
    </div>
  );
}
