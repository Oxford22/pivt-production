import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  FileText,
  Search,
  Filter,
  ChevronDown,
  Mail,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface ValidationRecord {
  id: string;
  deal_id: string;
  document_type: string;
  file_name: string;
  uploaded_by: string;
  uploaded_at: string;
  validation_passed: boolean;
  total_checks: number;
  failed_checks: number;
  validation_results: any;
  confidence_scores: any;
  resolution_status: string;
  resolved_by: string | null;
  resolved_at: string | null;
  resolution_notes: string | null;
  outreach_sent: boolean;
  outreach_sent_at: string | null;
}

interface DocumentValidationAuditProps {
  dealId?: string;
}

export default function DocumentValidationAudit({ dealId }: DocumentValidationAuditProps) {
  const [validations, setValidations] = useState<ValidationRecord[]>([]);
  const [filteredValidations, setFilteredValidations] = useState<ValidationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [resultFilter, setResultFilter] = useState<string>("all");
  const [selectedValidation, setSelectedValidation] = useState<ValidationRecord | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [resolutionDialogOpen, setResolutionDialogOpen] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [resolutionStatus, setResolutionStatus] = useState("resolved");
  const [updating, setUpdating] = useState(false);

  // Mock data for demonstration
  const mockValidations: ValidationRecord[] = [
    {
      id: "val-1",
      deal_id: "550e8400-e29b-41d4-a716-446655440000",
      document_type: "Wire Letter",
      file_name: "acme_wire_letter_001.pdf",
      uploaded_by: "john.smith@example.com",
      uploaded_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      validation_passed: true,
      total_checks: 8,
      failed_checks: 0,
      validation_results: [
        { field: "Sender Bank", status: "valid", value: "Chase Manhattan", confidence: 0.98 },
        { field: "Amount", status: "valid", value: "$50,000,000", confidence: 0.99 }
      ],
      confidence_scores: { overall: 0.97 },
      resolution_status: "resolved",
      resolved_by: "admin@example.com",
      resolved_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      resolution_notes: "All checks passed successfully",
      outreach_sent: false,
      outreach_sent_at: null,
    },
    {
      id: "val-2",
      deal_id: "550e8400-e29b-41d4-a716-446655440000",
      document_type: "Bank Statement",
      file_name: "acme_bank_statement_oct.pdf",
      uploaded_by: "sarah.jones@example.com",
      uploaded_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      validation_passed: false,
      total_checks: 12,
      failed_checks: 3,
      validation_results: [
        { field: "Account Number", status: "error", value: "Mismatch", issue: "Does not match records", confidence: 0.42 },
        { field: "Balance", status: "warning", value: "$45M", issue: "Lower than expected", confidence: 0.88 }
      ],
      confidence_scores: { overall: 0.71 },
      resolution_status: "in_review",
      resolved_by: null,
      resolved_at: null,
      resolution_notes: null,
      outreach_sent: true,
      outreach_sent_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "val-3",
      deal_id: "550e8400-e29b-41d4-a716-446655440001",
      document_type: "Purchase Agreement",
      file_name: "tech_merger_agreement.pdf",
      uploaded_by: "mike.chen@example.com",
      uploaded_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
      validation_passed: true,
      total_checks: 15,
      failed_checks: 0,
      validation_results: [
        { field: "Purchase Price", status: "valid", value: "$75,000,000", confidence: 0.99 },
        { field: "Signatures", status: "valid", value: "All parties signed", confidence: 0.94 }
      ],
      confidence_scores: { overall: 0.97 },
      resolution_status: "resolved",
      resolved_by: "admin@example.com",
      resolved_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      resolution_notes: "Document validated successfully",
      outreach_sent: false,
      outreach_sent_at: null,
    },
    {
      id: "val-4",
      deal_id: "550e8400-e29b-41d4-a716-446655440001",
      document_type: "Tax Form W-9",
      file_name: "innovation_labs_w9.pdf",
      uploaded_by: "mike.chen@example.com",
      uploaded_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      validation_passed: false,
      total_checks: 10,
      failed_checks: 2,
      validation_results: [
        { field: "Signature", status: "warning", value: "Unclear", issue: "Low image quality", confidence: 0.65 },
        { field: "Date", status: "error", value: "Expired", issue: "Form dated 2023", confidence: 0.91 }
      ],
      confidence_scores: { overall: 0.86 },
      resolution_status: "escalated",
      resolved_by: null,
      resolved_at: null,
      resolution_notes: null,
      outreach_sent: true,
      outreach_sent_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "val-5",
      deal_id: "550e8400-e29b-41d4-a716-446655440002",
      document_type: "Wire Letter",
      file_name: "retail_wire_confirmation.pdf",
      uploaded_by: "lisa.park@example.com",
      uploaded_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      validation_passed: false,
      total_checks: 8,
      failed_checks: 4,
      validation_results: [
        { field: "Sender Bank", status: "error", value: "Unknown", issue: "Bank name not recognized", confidence: 0.45 },
        { field: "Amount", status: "error", value: "Illegible", issue: "Poor scan quality", confidence: 0.38 }
      ],
      confidence_scores: { overall: 0.46 },
      resolution_status: "dismissed",
      resolved_by: "compliance@example.com",
      resolved_at: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
      resolution_notes: "Requested new document from sender",
      outreach_sent: true,
      outreach_sent_at: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    },
  ];

  useEffect(() => {
    fetchValidations();
    
    // Set up realtime subscription
    const channel = supabase
      .channel("document-validations-changes")
      .on(
        "postgres_changes",
        { 
          event: "*", 
          schema: "public", 
          table: "document_validations",
          filter: dealId ? `deal_id=eq.${dealId}` : undefined
        },
        () => {
          fetchValidations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [dealId]);

  useEffect(() => {
    applyFilters();
  }, [validations, searchTerm, statusFilter, resultFilter]);

  const fetchValidations = async () => {
    try {
      let query = supabase
        .from("document_validations")
        .select("*")
        .order("uploaded_at", { ascending: false });

      if (dealId) {
        query = query.eq("deal_id", dealId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching validations:", error);
        // Use mock data as fallback
        setValidations(mockValidations.filter(v => !dealId || v.deal_id === dealId));
      } else if (data && data.length > 0) {
        setValidations(data);
      } else {
        // No data in database, use mock data for demonstration
        setValidations(mockValidations.filter(v => !dealId || v.deal_id === dealId));
      }
    } catch (error: any) {
      console.error("Error fetching validations:", error);
      // Use mock data as fallback
      setValidations(mockValidations.filter(v => !dealId || v.deal_id === dealId));
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...validations];

    // Search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (v) =>
          v.file_name.toLowerCase().includes(search) ||
          v.document_type.toLowerCase().includes(search)
      );
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((v) => v.resolution_status === statusFilter);
    }

    // Result filter
    if (resultFilter !== "all") {
      filtered = filtered.filter((v) =>
        resultFilter === "passed" ? v.validation_passed : !v.validation_passed
      );
    }

    setFilteredValidations(filtered);
  };

  const handleViewDetails = (validation: ValidationRecord) => {
    setSelectedValidation(validation);
    setDetailsDialogOpen(true);
  };

  const handleResolve = (validation: ValidationRecord) => {
    setSelectedValidation(validation);
    setResolutionNotes("");
    setResolutionStatus("resolved");
    setResolutionDialogOpen(true);
  };

  const handleUpdateResolution = async () => {
    if (!selectedValidation) return;

    setUpdating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("document_validations")
        .update({
          resolution_status: resolutionStatus,
          resolved_by: user.id,
          resolved_at: new Date().toISOString(),
          resolution_notes: resolutionNotes || null,
        })
        .eq("id", selectedValidation.id);

      if (error) throw error;

      toast.success("Resolution status updated");
      setResolutionDialogOpen(false);
      fetchValidations();
    } catch (error: any) {
      toast.error("Failed to update resolution");
      console.error("Update error:", error);
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const configs = {
      pending: { label: "Pending", className: "bg-warning/10 text-warning border-warning/20" },
      in_review: { label: "In Review", className: "bg-primary/10 text-primary border-primary/20" },
      resolved: { label: "Resolved", className: "bg-success/10 text-success border-success/20" },
      escalated: { label: "Escalated", className: "bg-destructive/10 text-destructive border-destructive/20" },
      dismissed: { label: "Dismissed", className: "bg-muted text-muted-foreground border-border" },
    };
    const config = configs[status as keyof typeof configs] || configs.pending;
    return <Badge variant="outline" className={config.className}>{config.label}</Badge>;
  };

  const getResultIcon = (passed: boolean) => {
    return passed ? (
      <CheckCircle className="h-5 w-5 text-success" />
    ) : (
      <AlertCircle className="h-5 w-5 text-destructive" />
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Document Validation Audit Trail</CardTitle>
        <p className="text-sm text-muted-foreground">
          Complete history of document validations and their resolution status
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by filename or type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_review">In Review</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="escalated">Escalated</SelectItem>
              <SelectItem value="dismissed">Dismissed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={resultFilter} onValueChange={setResultFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by result" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Results</SelectItem>
              <SelectItem value="passed">Passed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold">{validations.length}</div>
              <div className="text-xs text-muted-foreground">Total Validations</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-destructive">
                {validations.filter((v) => !v.validation_passed).length}
              </div>
              <div className="text-xs text-muted-foreground">Failed</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-warning">
                {validations.filter((v) => v.resolution_status === "pending").length}
              </div>
              <div className="text-xs text-muted-foreground">Pending</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-success">
                {validations.filter((v) => v.resolution_status === "resolved").length}
              </div>
              <div className="text-xs text-muted-foreground">Resolved</div>
            </CardContent>
          </Card>
        </div>

        {/* Validations Table */}
        {filteredValidations.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No validation records found</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Result</TableHead>
                <TableHead>Document</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Issues</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Outreach</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredValidations.map((validation) => (
                <TableRow key={validation.id}>
                  <TableCell>{getResultIcon(validation.validation_passed)}</TableCell>
                  <TableCell className="font-medium max-w-xs truncate">
                    {validation.file_name}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{validation.document_type}</Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {format(new Date(validation.uploaded_at), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell>
                    {validation.failed_checks > 0 ? (
                      <span className="text-destructive font-medium">
                        {validation.failed_checks} / {validation.total_checks}
                      </span>
                    ) : (
                      <span className="text-success">All passed</span>
                    )}
                  </TableCell>
                  <TableCell>{getStatusBadge(validation.resolution_status)}</TableCell>
                  <TableCell>
                    {validation.outreach_sent ? (
                      <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                        <Mail className="h-3 w-3 mr-1" />
                        Sent
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewDetails(validation)}
                      >
                        View
                      </Button>
                      {!validation.validation_passed &&
                        validation.resolution_status === "pending" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleResolve(validation)}
                          >
                            Resolve
                          </Button>
                        )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {/* Details Dialog */}
        <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Validation Details</DialogTitle>
              <DialogDescription>
                {selectedValidation?.file_name}
              </DialogDescription>
            </DialogHeader>
            {selectedValidation && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Document Type</Label>
                    <div className="font-medium">{selectedValidation.document_type}</div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Upload Date</Label>
                    <div className="font-medium">
                      {format(new Date(selectedValidation.uploaded_at), "PPpp")}
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Validation Result</Label>
                    <div className="flex items-center gap-2 mt-1">
                      {getResultIcon(selectedValidation.validation_passed)}
                      <span className="font-medium">
                        {selectedValidation.validation_passed ? "Passed" : "Failed"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Status</Label>
                    <div className="mt-1">{getStatusBadge(selectedValidation.resolution_status)}</div>
                  </div>
                </div>

                <div>
                  <Label className="text-muted-foreground">Validation Checks</Label>
                  <div className="mt-2 space-y-2">
                    {selectedValidation.validation_results?.validations?.map((v: any, idx: number) => (
                      <div
                        key={idx}
                        className={cn(
                          "p-3 border rounded",
                          v.passed ? "bg-success/5 border-success/20" : "bg-destructive/5 border-destructive/20"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{v.field}</span>
                          {v.passed ? (
                            <CheckCircle className="h-4 w-4 text-success" />
                          ) : (
                            <AlertCircle className="h-4 w-4 text-destructive" />
                          )}
                        </div>
                        {!v.passed && (
                          <div className="text-sm text-muted-foreground mt-1">
                            Expected: {v.expected} | Provided: {v.provided}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {selectedValidation.resolution_notes && (
                  <div>
                    <Label className="text-muted-foreground">Resolution Notes</Label>
                    <div className="mt-2 p-3 bg-muted rounded text-sm">
                      {selectedValidation.resolution_notes}
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Resolution Dialog */}
        <Dialog open={resolutionDialogOpen} onOpenChange={setResolutionDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Resolution Status</DialogTitle>
              <DialogDescription>
                Record how this validation issue was resolved
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Resolution Status</Label>
                <Select value={resolutionStatus} onValueChange={setResolutionStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in_review">In Review</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="escalated">Escalated</SelectItem>
                    <SelectItem value="dismissed">Dismissed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Resolution Notes</Label>
                <Textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Describe how the issue was resolved..."
                  rows={4}
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleUpdateResolution} disabled={updating} className="flex-1">
                  {updating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Update Status"
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setResolutionDialogOpen(false)}
                  disabled={updating}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
