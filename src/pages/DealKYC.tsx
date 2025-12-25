import { useState, useMemo } from "react";
import { useParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Search, 
  Filter, 
  Send, 
  RefreshCw,
  Download,
  Shield,
  FileText,
  Building2,
  Users,
  Sparkles
} from "lucide-react";
import { useDeal } from "@/contexts/DealContext";
import { DealKYCSummaryCard } from "@/components/kyc/DealKYCSummaryCard";
import { KYCApprovalCard } from "@/components/kyc/KYCApprovalCard";
import { KYCStatusBanner } from "@/components/kyc/KYCStatusBanner";
import { RecipientKYCTable } from "@/components/kyc/RecipientKYCTable";
import { RecipientKYCDrawer } from "@/components/kyc/RecipientKYCDrawer";
import { KYCAICopilot } from "@/components/kyc/KYCAICopilot";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Mock data for demo
const generateMockRecipients = () => [
  {
    id: "1",
    name: "John Smith",
    type: "individual" as const,
    payoutAmount: 2500000,
    payoutPercent: 5.2,
    status: "verified" as const,
    risk: "low" as const,
    blockers: [],
    lastUpdated: "2024-01-15T10:30:00Z",
  },
  {
    id: "2",
    name: "Acme Holdings LLC",
    type: "entity" as const,
    payoutAmount: 15000000,
    payoutPercent: 31.25,
    status: "in_review" as const,
    risk: "medium" as const,
    blockers: ["UBO verification pending"],
    lastUpdated: "2024-01-14T15:45:00Z",
  },
  {
    id: "3",
    name: "Sarah Chen",
    type: "individual" as const,
    payoutAmount: 1200000,
    payoutPercent: 2.5,
    status: "docs_received" as const,
    risk: "low" as const,
    blockers: ["Tax form missing"],
    lastUpdated: "2024-01-13T09:00:00Z",
  },
  {
    id: "4",
    name: "Pacific Trust",
    type: "trust" as const,
    payoutAmount: 8500000,
    payoutPercent: 17.7,
    status: "invited" as const,
    risk: "high" as const,
    blockers: ["Sanctions match", "Bank unverified"],
    lastUpdated: "2024-01-12T14:20:00Z",
  },
  {
    id: "5",
    name: "Michael Rodriguez",
    type: "employee" as const,
    payoutAmount: 450000,
    payoutPercent: 0.94,
    status: "verified" as const,
    risk: "low" as const,
    blockers: [],
    lastUpdated: "2024-01-11T11:10:00Z",
  },
  {
    id: "6",
    name: "Global Ventures Inc",
    type: "entity" as const,
    payoutAmount: 12000000,
    payoutPercent: 25.0,
    status: "failed" as const,
    risk: "high" as const,
    blockers: ["Name mismatch", "Formation docs rejected"],
    lastUpdated: "2024-01-10T16:30:00Z",
  },
  {
    id: "7",
    name: "Emily Watson",
    type: "individual" as const,
    payoutAmount: 800000,
    payoutPercent: 1.67,
    status: "not_started" as const,
    risk: "low" as const,
    blockers: ["Not invited"],
    lastUpdated: "2024-01-09T08:45:00Z",
  },
];

const mockApprovals = [
  {
    type: "compliance" as const,
    title: "Compliance Review",
    status: "approved" as const,
    approvedBy: "Emily Zhang",
    timestamp: "2024-01-15T10:30:00Z",
  },
  {
    type: "sanctions" as const,
    title: "Sanctions/PEP Screening",
    status: "pending" as const,
    details: "1 potential match requires review",
    lastRun: "2024-01-15T09:00:00Z",
  },
  {
    type: "tax" as const,
    title: "Tax Documentation",
    status: "needs_review" as const,
    details: "38/47 forms received",
    w9Count: 32,
    w8Count: 6,
  },
  {
    type: "bank" as const,
    title: "Bank Details Verification",
    status: "pending" as const,
    details: "40/47 accounts verified",
  },
];

export default function DealKYC() {
  const { dealId } = useParams();
  const { selectedDeal } = useDeal();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [riskFilter, setRiskFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedRecipient, setSelectedRecipient] = useState<string | null>(null);
  const [showAICopilot, setShowAICopilot] = useState(false);

  const recipients = useMemo(() => generateMockRecipients(), []);

  const filteredRecipients = useMemo(() => {
    return recipients.filter((r) => {
      if (searchQuery && !r.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      if (statusFilter !== "all" && r.status !== statusFilter) {
        return false;
      }
      if (riskFilter !== "all" && r.risk !== riskFilter) {
        return false;
      }
      if (typeFilter !== "all" && r.type !== typeFilter) {
        return false;
      }
      return true;
    });
  }, [recipients, searchQuery, statusFilter, riskFilter, typeFilter]);

  const stats = useMemo(() => {
    const verified = recipients.filter((r) => r.status === "verified").length;
    const total = recipients.length;
    const hasBlockers = recipients.some((r) => r.blockers.length > 0 && r.status !== "verified");
    const topBlockers = recipients
      .flatMap((r) => r.blockers)
      .reduce((acc, b) => {
        acc[b] = (acc[b] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    return {
      verified,
      total,
      isCleared: verified === total,
      hasBlockers,
      topBlockers: Object.entries(topBlockers)
        .sort((a, b) => (b[1] as number) - (a[1] as number))
        .slice(0, 3)
        .map(([name, count]) => ({ name, count: count as number })),
    };
  }, [recipients]);

  const dealName = selectedDeal?.name || "Acme Corp Acquisition";
  const totalConsideration = (selectedDeal as any)?.total_consideration || (selectedDeal as any)?.consideration || 48000000;

  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-semibold text-foreground">KYC</h1>
            <Badge variant="outline" className="bg-card border-border">
              {dealName}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm">
            Identity, tax, and payout verification for all recipients.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowAICopilot(true)}
          className="gap-2"
        >
          <Sparkles className="h-4 w-4" />
          Ask PIVT AI
        </Button>
      </div>

      {/* Summary Card */}
      <DealKYCSummaryCard
        dealName={dealName}
        totalConsideration={totalConsideration}
        verifiedCount={stats.verified}
        totalCount={stats.total}
        isCleared={stats.isCleared}
      />

      {/* Approval Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {mockApprovals.map((approval) => (
          <KYCApprovalCard key={approval.type} {...approval} />
        ))}
      </div>

      {/* Status Banner */}
      <KYCStatusBanner
        isCleared={stats.isCleared}
        blockerCount={recipients.filter((r) => r.blockers.length > 0 && r.status !== "verified").length}
        topBlockers={stats.topBlockers}
      />

      {/* Recipient KYC Queue */}
      <Card className="p-6 bg-card border-border">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-foreground">Recipient KYC Queue</h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <Send className="h-4 w-4" />
              Send Invites
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Re-run Screening
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-4 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search recipients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="not_started">Not Started</SelectItem>
              <SelectItem value="invited">Invited</SelectItem>
              <SelectItem value="docs_received">Docs Received</SelectItem>
              <SelectItem value="in_review">In Review</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={riskFilter} onValueChange={setRiskFilter}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Risk" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Risk</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="individual">Individual</SelectItem>
              <SelectItem value="entity">Entity</SelectItem>
              <SelectItem value="trust">Trust</SelectItem>
              <SelectItem value="employee">Employee</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <RecipientKYCTable
          recipients={filteredRecipients}
          onSelectRecipient={setSelectedRecipient}
        />
      </Card>

      {/* Recipient Detail Drawer */}
      <RecipientKYCDrawer
        recipientId={selectedRecipient}
        onClose={() => setSelectedRecipient(null)}
        recipients={recipients}
      />

      {/* AI Copilot */}
      <KYCAICopilot
        isOpen={showAICopilot}
        onClose={() => setShowAICopilot(false)}
        dealId={dealId}
        recipients={recipients}
      />
    </div>
  );
}