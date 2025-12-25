/**
 * DealDocumentsWithAnalysis Component
 * 
 * Enhanced document management with AI extraction results and discrepancy detection panels.
 * Combines document upload/management with analysis visualization.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { 
  Upload, 
  FileText, 
  Download, 
  Trash2, 
  Loader2, 
  Eye,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Brain,
  Sparkles,
  BarChart3,
  FileWarning
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { useDocumentProcessing, ProcessingStatus } from "@/hooks/useDocumentProcessing";
import { DiscrepancyPanel, Discrepancy } from "./DiscrepancyPanel";
import { ExtractionResultsPanel } from "./ExtractionResultsPanel";
import { cn } from "@/lib/utils";

interface DealDocument {
  id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  file_type: string;
  uploaded_at: string;
  description: string | null;
  category: string | null;
  extraction_status?: string;
  extraction_confidence?: number;
  extracted_data?: any;
  document_type?: string;
}

interface DealDocumentsWithAnalysisProps {
  dealId: string;
}

const DOCUMENT_CATEGORIES = [
  "Contract",
  "Financial",
  "Legal",
  "Compliance",
  "Technical",
  "Other",
];

const ACCEPTED_FILE_TYPES = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".txt",
  ".csv",
  ".json",
];

// Processing status badge component
function ProcessingStatusBadge({ status, confidence }: { status?: string; confidence?: number }) {
  if (!status || status === 'pending') {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        <RefreshCw className="h-3 w-3 mr-1" />
        Pending
      </Badge>
    );
  }

  if (status === 'processing' || status === 'extracting') {
    return (
      <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50">
        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
        Processing
      </Badge>
    );
  }

  if (status === 'completed') {
    const confidencePercent = Math.round((confidence || 0) * 100);
    const variant = confidencePercent >= 80 ? 'default' : confidencePercent >= 60 ? 'secondary' : 'outline';
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant={variant} className={confidencePercent >= 80 ? 'bg-green-600' : ''}>
              <CheckCircle2 className="h-3 w-3 mr-1" />
              {confidencePercent}%
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>Extraction confidence: {confidencePercent}%</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  if (status === 'needs_review') {
    return (
      <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">
        <AlertTriangle className="h-3 w-3 mr-1" />
        Review
      </Badge>
    );
  }

  if (status === 'error') {
    return (
      <Badge variant="destructive">
        <XCircle className="h-3 w-3 mr-1" />
        Error
      </Badge>
    );
  }

  return null;
}

// Processing progress component
function ProcessingProgress({ 
  status, 
  progress, 
  currentStep 
}: { 
  status: ProcessingStatus; 
  progress: number; 
  currentStep: string;
}) {
  if (status === 'idle' || status === 'completed' || status === 'error') {
    return null;
  }

  return (
    <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-center gap-2 mb-2">
        <Brain className="h-5 w-5 text-blue-600 animate-pulse" />
        <span className="font-medium text-blue-900">AI Processing</span>
        <Sparkles className="h-4 w-4 text-blue-500" />
      </div>
      <Progress value={progress} className="h-2 mb-2" />
      <p className="text-sm text-blue-700">{currentStep}</p>
    </div>
  );
}

export default function DealDocumentsWithAnalysis({ dealId }: DealDocumentsWithAnalysisProps) {
  const [documents, setDocuments] = useState<DealDocument[]>([]);
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("Other");
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewDocument, setPreviewDocument] = useState<DealDocument | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [autoProcess, setAutoProcess] = useState(true);
  const [activeTab, setActiveTab] = useState("documents");

  // Document processing hook
  const { 
    state: processingState, 
    processAndValidate, 
    processMultipleDocuments,
    detectDiscrepancies,
    reset: resetProcessing 
  } = useDocumentProcessing(dealId);

  useEffect(() => {
    fetchDocuments();
    fetchDiscrepancies();
  }, [dealId]);

  const fetchDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from("deal_documents")
        .select("*")
        .eq("deal_id", dealId)
        .order("uploaded_at", { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error: any) {
      toast.error("Failed to load documents");
      console.error("Error fetching documents:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDiscrepancies = async () => {
    try {
      const { data, error } = await supabase
        .from("deal_discrepancies")
        .select("*")
        .eq("deal_id", dealId)
        .order("created_at", { ascending: false });

      if (error) {
        console.log("Discrepancies table may not exist:", error);
        return;
      }

      // Transform to Discrepancy interface
      const transformed: Discrepancy[] = (data || []).map((d: any) => ({
        id: d.discrepancy_id || d.id,
        type: d.type,
        severity: d.severity,
        field: d.field,
        description: d.description,
        sourceALabel: d.source_a_label,
        sourceAValue: d.source_a_value,
        sourceBLabel: d.source_b_label,
        sourceBValue: d.source_b_value,
        variance: d.variance,
        variancePercent: d.variance_percent,
        recommendation: d.recommendation,
        status: d.status,
      }));

      setDiscrepancies(transformed);
    } catch (error) {
      console.error("Error fetching discrepancies:", error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 20 * 1024 * 1024) {
        toast.error("File size must be less than 20MB");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a file");
      return;
    }

    setUploading(true);
    resetProcessing();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload to storage
      const fileExt = selectedFile.name.split(".").pop();
      const filePath = `${user.id}/${dealId}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("deal-documents")
        .upload(filePath, selectedFile);

      if (uploadError) throw uploadError;

      // Create database record
      const docInsert = {
        deal_id: dealId,
        file_name: selectedFile.name,
        file_path: filePath,
        file_size: selectedFile.size,
        file_type: selectedFile.type,
        uploaded_by: (await supabase.auth.getUser()).data.user?.id || '',
        description: description || null,
        category: category,
        extraction_status: autoProcess ? 'processing' : 'pending',
      };
      
      const { data: docData, error: dbError } = await supabase
        .from("deal_documents")
        .insert(docInsert)
        .select()
        .single();

      if (dbError) throw dbError;

      toast.success("Document uploaded successfully");
      setUploadDialogOpen(false);
      setSelectedFile(null);
      setDescription("");
      setCategory("Other");
      fetchDocuments();

      // Process the document if auto-process is enabled
      if (autoProcess && docData) {
        await processAndValidate(selectedFile, docData.id, filePath);
        fetchDocuments();
        fetchDiscrepancies();
        
        // Switch to analysis tab if discrepancies found
        if (processingState.totalDiscrepancies > 0) {
          setActiveTab("analysis");
        }
      }

    } catch (error: any) {
      toast.error("Failed to upload document");
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleReprocess = async (doc: DealDocument) => {
    try {
      // Download the file
      const { data: fileData, error: downloadError } = await supabase.storage
        .from("deal-documents")
        .download(doc.file_path);

      if (downloadError) throw downloadError;

      // Create File object
      const file = new File([fileData], doc.file_name, { type: doc.file_type });

      // Update status to processing
      await supabase
        .from("deal_documents")
        .update({ extraction_status: 'processing' })
        .eq("id", doc.id);

      fetchDocuments();

      // Process the document
      await processAndValidate(file, doc.id, doc.file_path);
      
      fetchDocuments();
      fetchDiscrepancies();
      
      toast.success("Document reprocessed");
    } catch (error: any) {
      toast.error("Failed to reprocess document");
      console.error("Reprocess error:", error);
    }
  };

  const handleRunAllAnalysis = async () => {
    const processedDocs = documents.filter(d => d.extraction_status === 'completed' && d.extracted_data);
    
    if (processedDocs.length < 2) {
      toast.error("Need at least 2 processed documents to detect discrepancies");
      return;
    }

    try {
      const extractions = processedDocs.map(d => ({
        documentType: d.document_type || d.extracted_data?.documentType || 'other',
        extractedData: d.extracted_data,
      }));

      const results = await detectDiscrepancies(extractions);
      fetchDiscrepancies();
      
      if (results.length > 0) {
        toast.warning(`Found ${results.length} discrepancies`, {
          description: "Review the Analysis tab for details"
        });
        setActiveTab("analysis");
      } else {
        toast.success("No discrepancies detected");
      }
    } catch (error) {
      toast.error("Failed to run analysis");
      console.error("Analysis error:", error);
    }
  };

  const handleResolveDiscrepancy = async (id: string) => {
    try {
      const { error } = await supabase
        .from("deal_discrepancies")
        .update({ status: 'resolved' as const })
        .eq("id", id);
      
      if (error) throw error;
      
      setDiscrepancies(prev => 
        prev.map(d => d.id === id ? { ...d, status: 'resolved' } : d)
      );
      
      toast.success("Discrepancy marked as resolved");
    } catch (error) {
      toast.error("Failed to update discrepancy");
    }
  };

  const handleAcknowledgeDiscrepancy = async (id: string) => {
    try {
      // Use 'ignored' for acknowledged in database since schema doesn't have 'acknowledged'
      const { error } = await supabase
        .from("deal_discrepancies")
        .update({ status: 'ignored' as const })
        .eq("id", id);
      
      if (error) throw error;
      
      // But keep 'acknowledged' in local state for UI
      setDiscrepancies(prev => 
        prev.map(d => d.id === id ? { ...d, status: 'acknowledged' as const } : d)
      );
      
      toast.success("Discrepancy acknowledged");
    } catch (error) {
      toast.error("Failed to update discrepancy");
    }
  };

  const handleDownload = async (document: DealDocument) => {
    try {
      const { data, error } = await supabase.storage
        .from("deal-documents")
        .download(document.file_path);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = window.document.createElement("a");
      a.href = url;
      a.download = document.file_name;
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Download started");
    } catch (error: any) {
      toast.error("Failed to download document");
    }
  };

  const handleDelete = async (document: DealDocument) => {
    if (!confirm(`Are you sure you want to delete "${document.file_name}"?`)) {
      return;
    }

    try {
      await supabase.storage.from("deal-documents").remove([document.file_path]);
      await supabase.from("deal_documents").delete().eq("id", document.id);

      toast.success("Document deleted");
      fetchDocuments();
    } catch (error: any) {
      toast.error("Failed to delete document");
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  const getDocumentTypeLabel = (docType?: string) => {
    const labels: Record<string, string> = {
      'deal_memo': 'Deal Memo',
      'ic_memo': 'IC Memo',
      'financial_model': 'Financial Model',
      'term_sheet': 'Term Sheet',
      'loi': 'LOI',
      'spa': 'SPA',
      'credit_agreement': 'Credit Agreement',
      'cap_table': 'Cap Table',
      'payout_schedule': 'Payout Schedule',
      'wire_instructions': 'Wire Instructions',
      'cim': 'CIM',
      'qoe_report': 'QoE Report',
      'other': 'Other',
    };
    return labels[docType || 'other'] || docType || 'Other';
  };

  // Prepare extraction results for the panel
  const extractionResults = documents
    .filter(d => d.extraction_status === 'completed' && d.extracted_data)
    .map(d => ({
      documentId: d.id,
      fileName: d.file_name,
      documentType: d.document_type || d.extracted_data?.documentType || 'other',
      extractedData: d.extracted_data,
      confidence: d.extraction_confidence || 0.5,
      status: 'completed' as const,
    }));

  // Count stats
  const processedCount = documents.filter(d => d.extraction_status === 'completed').length;
  const pendingCount = documents.filter(d => !d.extraction_status || d.extraction_status === 'pending').length;
  const criticalDiscrepancies = discrepancies.filter(d => d.severity === 'critical' && d.status !== 'resolved').length;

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
    <div className="space-y-4">
      {/* Header Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                Deal Documents & Analysis
                {criticalDiscrepancies > 0 && (
                  <Badge variant="destructive" className="ml-2">
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    {criticalDiscrepancies} Critical
                  </Badge>
                )}
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Upload documents for automatic AI extraction and cross-document validation
              </p>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={handleRunAllAnalysis}
                disabled={processedCount < 2}
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Run Analysis
              </Button>
              <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Document
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-blue-500" />
                      Upload Document
                    </DialogTitle>
                    <DialogDescription>
                      Upload documents for automatic AI extraction and discrepancy detection
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label htmlFor="file">File</Label>
                      <Input
                        id="file"
                        type="file"
                        accept={ACCEPTED_FILE_TYPES.join(",")}
                        onChange={handleFileSelect}
                        disabled={uploading}
                      />
                      {selectedFile && (
                        <p className="text-sm text-muted-foreground">
                          Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="category">Category</Label>
                      <Select value={category} onValueChange={setCategory} disabled={uploading}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {DOCUMENT_CATEGORIES.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Description (Optional)</Label>
                      <Input
                        id="description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Brief description of the document"
                        disabled={uploading}
                      />
                    </div>

                    <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <Brain className="h-5 w-5 text-blue-600" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-blue-900">AI Processing</p>
                        <p className="text-xs text-blue-700">
                          Automatically extract data and detect discrepancies
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={autoProcess}
                        onChange={(e) => setAutoProcess(e.target.checked)}
                        className="h-4 w-4"
                        disabled={uploading}
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={handleUpload}
                        disabled={!selectedFile || uploading}
                        className="flex-1"
                      >
                        {uploading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 mr-2" />
                            Upload {autoProcess && '& Process'}
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setUploadDialogOpen(false)}
                        disabled={uploading}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Processing Progress */}
          <ProcessingProgress 
            status={processingState.status}
            progress={processingState.progress}
            currentStep={processingState.currentStep}
          />

          {/* Stats Row */}
          <div className="grid grid-cols-4 gap-4 mb-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-2xl font-bold">{documents.length}</div>
              <div className="text-sm text-muted-foreground">Total Documents</div>
            </div>
            <div className="bg-green-50 rounded-lg p-3">
              <div className="text-2xl font-bold text-green-700">{processedCount}</div>
              <div className="text-sm text-green-600">Processed</div>
            </div>
            <div className="bg-yellow-50 rounded-lg p-3">
              <div className="text-2xl font-bold text-yellow-700">{pendingCount}</div>
              <div className="text-sm text-yellow-600">Pending</div>
            </div>
            <div className={cn(
              "rounded-lg p-3",
              criticalDiscrepancies > 0 ? "bg-red-50" : "bg-blue-50"
            )}>
              <div className={cn(
                "text-2xl font-bold",
                criticalDiscrepancies > 0 ? "text-red-700" : "text-blue-700"
              )}>
                {discrepancies.filter(d => d.status !== 'resolved').length}
              </div>
              <div className={cn(
                "text-sm",
                criticalDiscrepancies > 0 ? "text-red-600" : "text-blue-600"
              )}>
                Open Issues
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for Documents and Analysis */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="documents" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Documents ({documents.length})
          </TabsTrigger>
          <TabsTrigger value="analysis" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Analysis
            {criticalDiscrepancies > 0 && (
              <Badge variant="destructive" className="ml-1 h-5 w-5 p-0 flex items-center justify-center">
                {criticalDiscrepancies}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              {documents.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No documents uploaded yet</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Upload Deal Memo, Financial Model, or other documents to start analysis
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>File Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Uploaded</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <span className="truncate max-w-[200px]">{doc.file_name}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {getDocumentTypeLabel(doc.document_type || doc.extracted_data?.documentType)}
                          </Badge>
                        </TableCell>
                        <TableCell>{doc.category || "Other"}</TableCell>
                        <TableCell>
                          <ProcessingStatusBadge 
                            status={doc.extraction_status} 
                            confidence={doc.extraction_confidence}
                          />
                        </TableCell>
                        <TableCell>{formatFileSize(doc.file_size)}</TableCell>
                        <TableCell>
                          {format(new Date(doc.uploaded_at), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-1 justify-end">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleReprocess(doc)}
                                    title="Reprocess with AI"
                                  >
                                    <Brain className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Reprocess with AI</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownload(doc)}
                              title="Download"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(doc)}
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analysis" className="mt-4 space-y-4">
          {/* Discrepancies Panel */}
          <DiscrepancyPanel
            discrepancies={discrepancies}
            onResolve={handleResolveDiscrepancy}
            onAcknowledge={handleAcknowledgeDiscrepancy}
            onRefresh={() => {
              fetchDiscrepancies();
              handleRunAllAnalysis();
            }}
            isLoading={processingState.status === 'detecting_discrepancies'}
          />

          {/* Extraction Results */}
          {extractionResults.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-500" />
                Extracted Data
              </h3>
              <ExtractionResultsPanel extractions={extractionResults} />
            </div>
          )}

          {extractionResults.length === 0 && discrepancies.length === 0 && (
            <Card className="border-gray-200">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <FileWarning className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-2">No analysis results yet</p>
                <p className="text-sm text-muted-foreground mb-4">
                  Upload and process documents to see extraction results and discrepancy detection
                </p>
                <Button variant="outline" onClick={() => setUploadDialogOpen(true)}>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Documents
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
