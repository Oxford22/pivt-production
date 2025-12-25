import { useState, useRef, useMemo } from "react";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Shield,
  FileText,
  User,
  Building2,
  Eye,
  X,
  Check,
  Upload,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Checkbox } from "@/components/ui/checkbox";
import { BulkActionsBar } from "@/components/BulkActionsBar";
import { toast } from "sonner";
import { useDeal } from "@/contexts/DealContext";
import { getDemoRecipientsByDealId, getDealStats } from "@/data/realMnADemoData";

// Mock KYC data
const kpiData = {
  kycCompletion: 91.2,
  avgReviewTime: 4.5,
  pendingReviews: 18,
  failedExpired: 7,
  sanctionsFlags: 2,
};

// Mock KYC data - Generate extensive entries
const generateMockIndividuals = () => {
  const firstNames = ["Sarah", "John", "Maria", "David", "Emily", "Michael", "Jennifer", "Robert", 
    "Lisa", "James", "Patricia", "William", "Linda", "Richard", "Barbara", "Joseph", "Susan", 
    "Thomas", "Jessica", "Charles", "Karen", "Daniel", "Nancy", "Matthew", "Betty"];
  const lastNames = ["Johnson", "Smith", "Rodriguez", "Chen", "Davis", "Martinez", "Brown", "Wilson",
    "Anderson", "Taylor", "Thomas", "Moore", "Jackson", "Martin", "Lee", "Thompson", "White", 
    "Harris", "Clark", "Lewis", "Robinson", "Walker", "Young", "Allen", "King"];
  const deals = ["Acme Corp Acquisition", "Tech Merger Q4", "Healthcare Consolidation", 
    "Energy Sector Deal", "Financial Services Merger", "Manufacturing Corp", "Real Estate Portfolio"];
  const statuses = ["approved", "in_review", "pending", "flagged", "rejected"];
  const reviewers = ["Michael Ross", "Sarah Chen", "David Kim", "Emily Rodriguez", "Compliance Team", "-"];
  const nationalities = ["United States", "United Kingdom", "Canada", "Germany", "France", "Singapore", "Australia"];
  const idTypes = ["Passport", "Driver's License", "National ID"];
  
  return Array.from({ length: 60 }, (_, i) => {
    const firstName = firstNames[i % firstNames.length];
    const lastName = lastNames[Math.floor(i / 2) % lastNames.length];
    const status = statuses[i % statuses.length];
    const isPep = i % 15 === 0;
    
    return {
      id: String(i + 1),
      name: `${firstName} ${lastName}`,
      type: "individual" as const,
      deal: deals[i % deals.length],
      status,
      reviewer: status === "pending" ? "-" : reviewers[i % reviewers.length],
      lastAction: `Nov ${14 - Math.floor(i / 10)}, ${10 - (i % 10)}:${30 + (i % 30)} AM`,
      documents: {
        idFront: "/placeholder-id-front.jpg",
        idBack: "/placeholder-id-back.jpg",
        selfie: "/placeholder-selfie.jpg",
      },
      data: {
        fullName: `${firstName} Middle ${lastName}`,
        dateOfBirth: `19${65 + (i % 30)}-0${(i % 11) + 1}-${10 + (i % 18)}`,
        nationality: nationalities[i % nationalities.length],
        idType: idTypes[i % idTypes.length],
        idNumber: `ID${123456789 + i}`,
        issueDate: `20${15 + (i % 8)}-0${(i % 11) + 1}-10`,
        expiryDate: `20${28 + (i % 7)}-0${(i % 11) + 1}-10`,
        address: `${100 + i} Main St, City ${i}, State ${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + ((i + 1) % 26))} ${10000 + i}`,
        pepStatus: isPep,
        sanctionsCheck: isPep ? "flagged" : (i % 7 === 0 ? "pending" : "clear"),
      },
    };
  });
};

const generateMockEntities = () => {
  const entityNames = ["Atlas Capital Fund", "Venture Partners LLC", "Growth Equity Group", 
    "Investment Holdings Corp", "Strategic Capital", "Equity Partners", "Fund Management LLC",
    "Capital Investments", "Asset Management Group", "Financial Holdings", "Investment Corp"];
  const deals = ["Acme Corp Acquisition", "Tech Merger Q4", "Healthcare Consolidation", 
    "Energy Sector Deal", "Financial Services Merger", "Manufacturing Corp"];
  const statuses = ["approved", "in_review", "pending", "flagged"];
  const jurisdictions = ["Delaware", "California", "New York", "Nevada", "Texas"];
  
  return Array.from({ length: 30 }, (_, i) => ({
    id: String(100 + i),
    name: `${entityNames[i % entityNames.length]} ${i > 10 ? 'II' : ''}`,
    type: "entity" as const,
    deal: deals[i % deals.length],
    status: statuses[i % statuses.length],
    reviewer: i % 3 === 0 ? "-" : ["Sarah Chen", "Michael Ross", "David Kim"][i % 3],
    lastAction: `Nov ${14 - Math.floor(i / 5)}, ${9 + (i % 3)}:${15 + (i % 45)} AM`,
    documents: {
      registrationCert: "/placeholder-cert.pdf",
      ownershipDocs: "/placeholder-ownership.pdf",
    },
    data: {
      legalName: `${entityNames[i % entityNames.length]} LLC`,
      registrationNumber: `${jurisdictions[i % jurisdictions.length].substring(0, 2).toUpperCase()}-20${20 + (i % 5)}-${123456 + i}`,
      jurisdiction: jurisdictions[i % jurisdictions.length],
      registrationDate: `20${18 + (i % 7)}-0${(i % 11) + 1}-15`,
      businessAddress: `${500 + (i * 10)} Business Ave, City ${i}, State ${10000 + (i * 5)}`,
      beneficialOwners: [
        `Owner ${i} (${35 + (i % 20)}%)`,
        `Partner ${i} (${25 + (i % 15)}%)`,
        `Holdings ${i} (${40 - (i % 20)}%)`
      ],
      pepStatus: i % 12 === 0,
      sanctionsCheck: i % 8 === 0 ? "flagged" : "clear",
    },
  }));
};

const mockIndividuals = generateMockIndividuals();
const mockEntities = generateMockEntities();

const idTypeData = [
  { name: "Passport", value: 145, color: "#3b82f6" },
  { name: "Driver's License", value: 78, color: "#10b981" },
  { name: "National ID", value: 52, color: "#f59e0b" },
  { name: "Other", value: 12, color: "#6b7280" },
];

const verificationSourceData = [
  { source: "OCR Auto", count: 234 },
  { source: "Manual Review", count: 45 },
  { source: "Third Party API", count: 8 },
];

const exceptionsData = [
  {
    id: "1",
    name: "Michael Brown",
    issue: "Expired document",
    severity: "medium",
    deal: "Retail Acquisition",
    flaggedAt: "Nov 12, 2025",
  },
  {
    id: "2",
    name: "Vertex Investments LLC",
    issue: "Missing beneficial owner docs",
    severity: "high",
    deal: "Healthcare Consolidation",
    flaggedAt: "Nov 11, 2025",
  },
  {
    id: "3",
    name: "Anna Kowalski",
    issue: "PEP status requires dual review",
    severity: "high",
    deal: "Tech Merger Q4",
    flaggedAt: "Nov 10, 2025",
  },
];

export default function KYC() {
  const { selectedDeal } = useDeal();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedEntity, setSelectedEntity] = useState<typeof mockIndividuals[0] | null>(null);
  const [reviewPanelOpen, setReviewPanelOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("individuals");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Policy controls state
  const [dualReview, setDualReview] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [pepCheck, setPepCheck] = useState(true);

  // Get deal-specific stats
  const dealStats = selectedDeal ? getDealStats(selectedDeal.id) : null;
  const dealRecipients = selectedDeal ? getDemoRecipientsByDealId(selectedDeal.id) : [];

  // Compute deal-specific KPIs
  const dealKpis = useMemo(() => {
    if (!dealStats) return kpiData;
    const verified = dealStats.byKycStatus.verified || 0;
    const total = dealStats.totalRecipients;
    return {
      kycCompletion: total > 0 ? Math.round((verified / total) * 100 * 10) / 10 : 0,
      avgReviewTime: 4.5,
      pendingReviews: dealStats.byKycStatus.pending || 0,
      failedExpired: dealStats.byKycStatus.blocked || 0,
      sanctionsFlags: dealRecipients.filter(r => r.blockers.some(b => b.type === 'ofac')).length,
    };
  }, [dealStats, dealRecipients]);

  // Image upload state
  const [uploadedDocuments, setUploadedDocuments] = useState<{
    idFront: string | null;
    idBack: string | null;
    selfie: string | null;
  }>({ idFront: null, idBack: null, selfie: null });

  // File input refs
  const idFrontRef = useRef<HTMLInputElement>(null);
  const idBackRef = useRef<HTMLInputElement>(null);
  const selfieRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (type: 'idFront' | 'idBack' | 'selfie', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedDocuments(prev => ({
          ...prev,
          [type]: reader.result as string
        }));
      };
      reader.readAsDataURL(file);
      toast.success(`${type === 'idFront' ? 'ID Front' : type === 'idBack' ? 'ID Back' : 'Selfie'} uploaded`);
    }
  };

  const removeImage = (type: 'idFront' | 'idBack' | 'selfie') => {
    setUploadedDocuments(prev => ({ ...prev, [type]: null }));
    toast.success('Image removed');
  };

  const handleViewDetails = (entity: typeof mockIndividuals[0]) => {
    setSelectedEntity(entity);
    setReviewPanelOpen(true);
  };

  const handleApprove = () => {
    toast.success(`${selectedEntity?.name} has been approved`);
    setReviewPanelOpen(false);
  };

  const handleReject = () => {
    toast.error(`${selectedEntity?.name} has been rejected`);
    setReviewPanelOpen(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved": return "text-emerald-600 bg-emerald-500/10 border-emerald-500/20";
      case "in_review": return "text-blue-600 bg-blue-500/10 border-blue-500/20";
      case "pending": return "text-amber-600 bg-amber-500/10 border-amber-500/20";
      case "flagged": return "text-red-600 bg-red-500/10 border-red-500/20";
      default: return "text-muted-foreground bg-muted border-border";
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high": return "text-red-600 bg-red-500/10 border-red-500/20";
      case "medium": return "text-amber-600 bg-amber-500/10 border-amber-500/20";
      case "low": return "text-blue-600 bg-blue-500/10 border-blue-500/20";
      default: return "text-muted-foreground bg-muted border-border";
    }
  };

  const filteredIndividuals = mockIndividuals.filter((entity) => {
    const matchesSearch = entity.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || entity.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredEntities = mockEntities.filter((entity) => {
    const matchesSearch = entity.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || entity.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(filteredIndividuals.map(item => item.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectItem = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(itemId => itemId !== id));
    }
  };

  const handleBulkApprove = () => {
    toast.success(`${selectedIds.length} KYC submissions approved`);
    setSelectedIds([]);
  };

  const handleBulkReject = () => {
    toast.error(`${selectedIds.length} KYC submissions rejected`);
    setSelectedIds([]);
  };

  const handleBulkExport = () => {
    toast.success(`Exporting ${selectedIds.length} KYC submissions as CSV...`);
  };

  const allSelected = selectedIds.length > 0 && selectedIds.length === filteredIndividuals.length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/40">
        <div className="max-w-[1600px] mx-auto px-8 py-6">
          <h1 className="text-2xl font-light tracking-tight text-foreground">
            KYC & Compliance
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Identity verification and regulatory compliance management
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="border-b border-border/40 bg-muted/20">
        <div className="max-w-[1600px] mx-auto px-8 py-6">
          <div className="grid grid-cols-5 gap-4">
            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  KYC Completion
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-light tabular-nums">
                    {kpiData.kycCompletion}
                  </span>
                  <span className="text-xs text-muted-foreground">%</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span className="text-xs text-emerald-600">287 approved</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Avg Review Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-light tabular-nums">
                    {kpiData.avgReviewTime}
                  </span>
                  <span className="text-xs text-muted-foreground">hours</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <Clock className="w-3 h-3 text-blue-600" />
                  <span className="text-xs text-blue-600">23% faster</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Pending Reviews
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-light tabular-nums">
                    {kpiData.pendingReviews}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <Clock className="w-3 h-3 text-amber-600" />
                  <span className="text-xs text-amber-600">Requires attention</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Failed / Expired
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-light tabular-nums">
                    {kpiData.failedExpired}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                  <span className="text-xs text-amber-600">Needs resubmission</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs text-muted-foreground font-medium">
                  Sanctions Flags
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-light tabular-nums">
                    {kpiData.sanctionsFlags}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <Shield className="w-3 h-3 text-red-600" />
                  <span className="text-xs text-red-600">Under review</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-[1600px] mx-auto px-8 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="individuals">Individuals & Entities</TabsTrigger>
            <TabsTrigger value="verification">Verification Breakdown</TabsTrigger>
            <TabsTrigger value="exceptions">Exceptions</TabsTrigger>
            <TabsTrigger value="policies">Policy Controls</TabsTrigger>
          </TabsList>

          {/* Individuals & Entities Tab */}
          <TabsContent value="individuals" className="space-y-6">
            {/* Bulk Actions Bar */}
            {selectedIds.length > 0 && (
              <BulkActionsBar
                selectedCount={selectedIds.length}
                onClearSelection={() => setSelectedIds([])}
                onApprove={handleBulkApprove}
                onReject={handleBulkReject}
                onExport={handleBulkExport}
              />
            )}

            {/* Filters */}
            <div className="flex items-center gap-3">
              <Input
                placeholder="Search by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-xs h-9 text-xs border-border/40"
              />
              <div className="flex gap-2">
                {["all", "approved", "in_review", "pending", "flagged"].map((status) => (
                  <Button
                    key={status}
                    variant={statusFilter === status ? "default" : "outline"}
                    size="sm"
                    onClick={() => setStatusFilter(status)}
                    className="h-9 text-xs capitalize"
                  >
                    {status.replace("_", " ")}
                  </Button>
                ))}
              </div>
            </div>

            {/* Table */}
            <Card className="border-border/40">
              <CardContent className="p-0">
                <div className="border border-border/40 rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent border-border/40 bg-muted/30">
                        <TableHead className="w-12">
                          <Checkbox
                            checked={allSelected}
                            onCheckedChange={handleSelectAll}
                            aria-label="Select all"
                          />
                        </TableHead>
                        <TableHead className="text-xs font-medium">Name</TableHead>
                        <TableHead className="text-xs font-medium">Type</TableHead>
                        <TableHead className="text-xs font-medium">Deal</TableHead>
                        <TableHead className="text-xs font-medium">Status</TableHead>
                        <TableHead className="text-xs font-medium">Reviewer</TableHead>
                        <TableHead className="text-xs font-medium">Last Action</TableHead>
                        <TableHead className="text-xs font-medium text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredIndividuals.map((entity) => (
                        <TableRow
                          key={entity.id}
                          className="border-border/40 hover:bg-muted/30"
                        >
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              checked={selectedIds.includes(entity.id)}
                              onCheckedChange={(checked) => handleSelectItem(entity.id, checked as boolean)}
                              aria-label={`Select ${entity.name}`}
                            />
                          </TableCell>
                          <TableCell 
                            className="font-medium text-sm cursor-pointer"
                            onClick={() => handleViewDetails(entity)}
                          >
                            {entity.name}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {entity.type === "individual" ? (
                                <User className="w-3 h-3 text-muted-foreground" />
                              ) : (
                                <Building2 className="w-3 h-3 text-muted-foreground" />
                              )}
                              <span className="text-xs text-muted-foreground capitalize">
                                {entity.type}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {entity.deal}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`text-xs ${getStatusColor(entity.status)}`}
                            >
                              {entity.status.replace("_", " ")}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {entity.reviewer}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {entity.lastAction}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewDetails(entity);
                              }}
                              className="h-8 text-xs"
                            >
                              <Eye className="mr-2 h-3 w-3" />
                              Review
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Verification Breakdown Tab */}
          <TabsContent value="verification" className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <Card className="border-border/40">
                <CardHeader>
                  <CardTitle className="text-sm font-medium">ID Types Distribution</CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    Breakdown of verification documents
                  </p>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={idTypeData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) =>
                          `${name}: ${(percent * 100).toFixed(0)}%`
                        }
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {idTypeData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-border/40">
                <CardHeader>
                  <CardTitle className="text-sm font-medium">
                    Verification Sources
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    How verifications are processed
                  </p>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={verificationSourceData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="hsl(var(--border))"
                        opacity={0.3}
                      />
                      <XAxis
                        dataKey="source"
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={10}
                      />
                      <YAxis
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={10}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--background))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "6px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Exceptions Tab */}
          <TabsContent value="exceptions" className="space-y-6">
            <Card className="border-border/40">
              <CardHeader>
                <CardTitle className="text-sm font-medium">
                  Unresolved KYC Issues
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Items requiring manual intervention
                </p>
              </CardHeader>
              <CardContent>
                <div className="border border-border/40 rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent border-border/40 bg-muted/30">
                        <TableHead className="text-xs font-medium">Name</TableHead>
                        <TableHead className="text-xs font-medium">Issue</TableHead>
                        <TableHead className="text-xs font-medium">Severity</TableHead>
                        <TableHead className="text-xs font-medium">Deal</TableHead>
                        <TableHead className="text-xs font-medium">Flagged At</TableHead>
                        <TableHead className="text-xs font-medium text-right">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {exceptionsData.map((exception) => (
                        <TableRow
                          key={exception.id}
                          className="border-border/40"
                        >
                          <TableCell className="font-medium text-sm">
                            {exception.name}
                          </TableCell>
                          <TableCell className="text-sm">
                            {exception.issue}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`text-xs ${getSeverityColor(
                                exception.severity
                              )}`}
                            >
                              {exception.severity}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {exception.deal}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {exception.flaggedAt}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs"
                            >
                              Resolve
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Policy Controls Tab */}
          <TabsContent value="policies" className="space-y-6">
            <Card className="border-border/40">
              <CardHeader>
                <CardTitle className="text-sm font-medium">
                  Compliance Policy Settings
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Configure automated compliance rules
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between py-4 border-b border-border/40">
                  <div className="space-y-1">
                    <Label htmlFor="dual-review" className="text-sm font-medium">
                      Require Dual Review
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      High-risk verifications require approval from two reviewers
                    </p>
                  </div>
                  <Switch
                    id="dual-review"
                    checked={dualReview}
                    onCheckedChange={setDualReview}
                  />
                </div>

                <div className="flex items-center justify-between py-4 border-b border-border/40">
                  <div className="space-y-1">
                    <Label htmlFor="auto-refresh" className="text-sm font-medium">
                      Auto-refresh Every 6 Months
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Automatically request updated documents after 6 months
                    </p>
                  </div>
                  <Switch
                    id="auto-refresh"
                    checked={autoRefresh}
                    onCheckedChange={setAutoRefresh}
                  />
                </div>

                <div className="flex items-center justify-between py-4">
                  <div className="space-y-1">
                    <Label htmlFor="pep-check" className="text-sm font-medium">
                      PEP Check on Upload
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Automatically screen for politically exposed persons
                    </p>
                  </div>
                  <Switch
                    id="pep-check"
                    checked={pepCheck}
                    onCheckedChange={setPepCheck}
                  />
                </div>

                <div className="pt-4 border-t border-border/40">
                  <Button
                    onClick={() => toast.success("Policy settings saved successfully")}
                    className="text-xs"
                  >
                    Save Changes
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Review Panel */}
      <Sheet open={reviewPanelOpen} onOpenChange={setReviewPanelOpen}>
        <SheetContent className="w-[900px] sm:w-[900px] sm:max-w-[900px] overflow-y-auto max-h-screen">
          <div className="h-full overflow-y-auto pb-6">
            <SheetHeader>
              <SheetTitle className="text-xl font-light">
                {selectedEntity?.name}
              </SheetTitle>
              <SheetDescription className="text-xs">
                {selectedEntity?.type === "individual" ? "Individual" : "Entity"} •{" "}
                {selectedEntity?.deal}
              </SheetDescription>
            </SheetHeader>

            {selectedEntity && (
              <div className="mt-6 space-y-6">
                {/* Document Viewer with Upload */}
                {selectedEntity.type === "individual" && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium">Documents</h3>
                    <div className="grid grid-cols-3 gap-3">
                      {/* ID Front */}
                      <div className="border border-border/40 rounded-lg p-3 bg-muted/20">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          ref={idFrontRef}
                          onChange={(e) => handleImageUpload('idFront', e)}
                        />
                        {uploadedDocuments.idFront ? (
                          <div className="relative">
                            <img 
                              src={uploadedDocuments.idFront} 
                              alt="ID Front"
                              className="aspect-[3/2] object-cover rounded w-full mb-2" 
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute top-1 right-1 h-6 w-6 bg-background/80 hover:bg-background"
                              onClick={() => removeImage('idFront')}
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <div 
                            className="aspect-[3/2] bg-muted rounded flex flex-col items-center justify-center mb-2 cursor-pointer hover:bg-muted/80 transition-colors"
                            onClick={() => idFrontRef.current?.click()}
                          >
                            <Upload className="w-6 h-6 text-muted-foreground mb-1" />
                            <span className="text-xs text-muted-foreground">Click to upload</span>
                          </div>
                        )}
                        <p className="text-xs text-center text-muted-foreground">
                          ID Front
                        </p>
                      </div>

                      {/* ID Back */}
                      <div className="border border-border/40 rounded-lg p-3 bg-muted/20">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          ref={idBackRef}
                          onChange={(e) => handleImageUpload('idBack', e)}
                        />
                        {uploadedDocuments.idBack ? (
                          <div className="relative">
                            <img 
                              src={uploadedDocuments.idBack} 
                              alt="ID Back"
                              className="aspect-[3/2] object-cover rounded w-full mb-2" 
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute top-1 right-1 h-6 w-6 bg-background/80 hover:bg-background"
                              onClick={() => removeImage('idBack')}
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <div 
                            className="aspect-[3/2] bg-muted rounded flex flex-col items-center justify-center mb-2 cursor-pointer hover:bg-muted/80 transition-colors"
                            onClick={() => idBackRef.current?.click()}
                          >
                            <Upload className="w-6 h-6 text-muted-foreground mb-1" />
                            <span className="text-xs text-muted-foreground">Click to upload</span>
                          </div>
                        )}
                        <p className="text-xs text-center text-muted-foreground">
                          ID Back
                        </p>
                      </div>

                      {/* Selfie */}
                      <div className="border border-border/40 rounded-lg p-3 bg-muted/20">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          ref={selfieRef}
                          onChange={(e) => handleImageUpload('selfie', e)}
                        />
                        {uploadedDocuments.selfie ? (
                          <div className="relative">
                            <img 
                              src={uploadedDocuments.selfie} 
                              alt="Selfie"
                              className="aspect-[3/2] object-cover rounded w-full mb-2" 
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute top-1 right-1 h-6 w-6 bg-background/80 hover:bg-background"
                              onClick={() => removeImage('selfie')}
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <div 
                            className="aspect-[3/2] bg-muted rounded flex flex-col items-center justify-center mb-2 cursor-pointer hover:bg-muted/80 transition-colors"
                            onClick={() => selfieRef.current?.click()}
                          >
                            <Upload className="w-6 h-6 text-muted-foreground mb-1" />
                            <span className="text-xs text-muted-foreground">Click to upload</span>
                          </div>
                        )}
                        <p className="text-xs text-center text-muted-foreground">
                          Selfie
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Data Fields */}
                <div className="space-y-3">
                  <h3 className="text-sm font-medium">Verification Data</h3>
                  <div className="border border-border/40 rounded-lg p-4 space-y-3 bg-muted/20">
                    {Object.entries(selectedEntity.data).map(([key, value]) => (
                      <div
                        key={key}
                        className="flex items-center justify-between text-sm py-2 border-b border-border/40 last:border-0"
                      >
                        <span className="text-muted-foreground capitalize">
                          {key.replace(/([A-Z])/g, " $1").trim()}
                        </span>
                        <div className="flex items-center gap-2">
                          {typeof value === "boolean" ? (
                            <>
                              <span className="font-medium">
                                {value ? "Yes" : "No"}
                              </span>
                              {value === false && key !== "pepStatus" && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              )}
                            </>
                          ) : Array.isArray(value) ? (
                            <span className="font-medium text-right">
                              {value.join(", ")}
                            </span>
                          ) : (
                            <>
                              <span className="font-medium">{value as string}</span>
                              {key !== "sanctionsCheck" && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t border-border/40">
                  <Button
                    variant="outline"
                    onClick={handleReject}
                    className="flex-1 text-xs"
                  >
                    <X className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                  <Button
                    onClick={handleApprove}
                    className="flex-1 text-xs bg-emerald-600 hover:bg-emerald-700"
                  >
                    <Check className="mr-2 h-4 w-4" />
                    Approve
                  </Button>
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
