import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
  Sparkles
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { useDocumentProcessing, ProcessingStatus } from "@/hooks/useDocumentProcessing";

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

interface DealDocumentsProps {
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

export default function DealDocuments({ dealId }: DealDocumentsProps) {
  const [documents, setDocuments] = useState<DealDocument[]>([]);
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

  // Document processing hook
  const { 
    state: processingState, 
    processAndValidate, 
    reset: resetProcessing 
  } = useDocumentProcessing(dealId);

  useEffect(() => {
    fetchDocuments();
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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (max 20MB)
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

      // Create unique file path
      const fileExt = selectedFile.name.split(".").pop();
      const fileName = `${Date.now()}_${selectedFile.name}`;
      const filePath = `${dealId}/${fileName}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from("deal-documents")
        .upload(filePath, selectedFile);

      if (uploadError) throw uploadError;

      // Save metadata to database
      const { data: docData, error: dbError } = await supabase
        .from("deal_documents")
        .insert({
          deal_id: dealId,
          file_name: selectedFile.name,
          file_path: filePath,
          file_size: selectedFile.size,
          file_type: selectedFile.type || "application/octet-stream",
          uploaded_by: user.id,
          description: description || null,
          category: category,
          extraction_status: autoProcess ? 'processing' : 'pending',
        })
        .select()
        .single();

      if (dbError) throw dbError;

      toast.success("Document uploaded successfully");
      
      // Refresh document list
      await fetchDocuments();

      // Close dialog
      setUploadDialogOpen(false);
      setSelectedFile(null);
      setDescription("");
      setCategory("Other");

      // Trigger AI processing if enabled
      if (autoProcess && docData) {
        toast.info("Starting AI document processing...", {
          description: "Extracting data and detecting discrepancies",
        });

        // Process the document
        await processAndValidate(selectedFile, docData.id, filePath);
        
        // Refresh to show updated status
        await fetchDocuments();
      }

    } catch (error: any) {
      toast.error("Failed to upload document: " + error.message);
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleReprocess = async (doc: DealDocument) => {
    try {
      // Download the file from storage
      const { data: fileData, error: downloadError } = await supabase.storage
        .from("deal-documents")
        .download(doc.file_path);

      if (downloadError) throw downloadError;

      // Convert to File object
      const file = new File([fileData], doc.file_name, { type: doc.file_type });

      // Update status to processing
      await supabase
        .from("deal_documents")
        .update({ extraction_status: 'processing' })
        .eq("id", doc.id);

      await fetchDocuments();

      toast.info("Reprocessing document...");

      // Process the document
      await processAndValidate(file, doc.id, doc.file_path);
      
      // Refresh to show updated status
      await fetchDocuments();

    } catch (error: any) {
      toast.error("Failed to reprocess document: " + error.message);
      console.error("Reprocess error:", error);
    }
  };

  const handleDownload = async (document: DealDocument) => {
    try {
      const { data, error } = await supabase.storage
        .from("deal-documents")
        .download(document.file_path);

      if (error) throw error;

      // Create download link
      const url = URL.createObjectURL(data);
      const a = window.document.createElement("a");
      a.href = url;
      a.download = document.file_name;
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Download started");
    } catch (error: any) {
      toast.error("Failed to download document");
      console.error("Download error:", error);
    }
  };

  const handleDelete = async (document: DealDocument) => {
    if (!confirm(`Are you sure you want to delete "${document.file_name}"?`)) {
      return;
    }

    try {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from("deal-documents")
        .remove([document.file_path]);

      if (storageError) throw storageError;

      // Delete from database
      const { error: dbError } = await supabase
        .from("deal_documents")
        .delete()
        .eq("id", document.id);

      if (dbError) throw dbError;

      toast.success("Document deleted");
      fetchDocuments();
    } catch (error: any) {
      toast.error("Failed to delete document");
      console.error("Delete error:", error);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  const canPreview = (fileType: string, fileName: string) => {
    const ext = fileName.split(".").pop()?.toLowerCase();
    return (
      fileType.startsWith("image/") ||
      fileType === "application/pdf" ||
      ext === "pdf" ||
      fileType === "text/plain" ||
      ext === "txt"
    );
  };

  const handlePreview = async (document: DealDocument) => {
    setPreviewDocument(document);
    setPreviewDialogOpen(true);
    setPreviewLoading(true);
    setPreviewUrl(null);

    try {
      const { data, error } = await supabase.storage
        .from("deal-documents")
        .download(document.file_path);

      if (error) throw error;

      // Create object URL for preview
      const url = URL.createObjectURL(data);
      setPreviewUrl(url);
    } catch (error: any) {
      toast.error("Failed to load preview");
      console.error("Preview error:", error);
      setPreviewDialogOpen(false);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handlePreviewClose = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewDialogOpen(false);
    setPreviewDocument(null);
    setPreviewUrl(null);
  };

  const getPreviewComponent = () => {
    if (!previewDocument || !previewUrl) return null;

    const fileType = previewDocument.file_type;
    const fileName = previewDocument.file_name;
    const ext = fileName.split(".").pop()?.toLowerCase();

    // PDF preview
    if (fileType === "application/pdf" || ext === "pdf") {
      return (
        <iframe
          src={previewUrl}
          className="w-full h-[calc(80vh-120px)] border-0"
          title="PDF Preview"
        />
      );
    }

    // Image preview
    if (fileType.startsWith("image/")) {
      return (
        <div className="flex items-center justify-center h-[calc(80vh-120px)] bg-muted/20">
          <img
            src={previewUrl}
            alt={fileName}
            className="max-w-full max-h-full object-contain"
          />
        </div>
      );
    }

    // Text file preview
    if (fileType === "text/plain" || ext === "txt") {
      return (
        <iframe
          src={previewUrl}
          className="w-full h-[calc(80vh-120px)] border border-border rounded-md"
          title="Text Preview"
        />
      );
    }

    return (
      <div className="flex items-center justify-center h-[calc(80vh-120px)] text-muted-foreground">
        <div className="text-center">
          <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
          <p>Preview not available for this file type</p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => previewDocument && handleDownload(previewDocument)}
          >
            <Download className="h-4 w-4 mr-2" />
            Download to view
          </Button>
        </div>
      </div>
    );
  };

  const getDocumentTypeLabel = (docType?: string) => {
    const labels: Record<string, string> = {
      'merger_agreement': 'Merger Agreement',
      'letter_of_intent': 'LOI',
      'cap_table': 'Cap Table',
      'waterfall_schedule': 'Waterfall',
      'stock_purchase_agreement': 'SPA',
      'asset_purchase_agreement': 'APA',
      'term_sheet': 'Term Sheet',
      'kyc_document': 'KYC',
      'w9_form': 'W-9',
      'banking_info': 'Banking',
      'credit_agreement': 'Credit Agreement',
      'ic_memo': 'IC Memo',
      'other': 'Other',
    };
    return labels[docType || 'other'] || docType || 'Other';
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
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              Deal Documents
              {processingState.totalDiscrepancies > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {processingState.criticalDiscrepancies} issues
                </Badge>
              )}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Upload documents for automatic AI extraction and validation
            </p>
          </div>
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
      </CardHeader>
      <CardContent>
        {/* Processing Progress */}
        <ProcessingProgress 
          status={processingState.status}
          progress={processingState.progress}
          currentStep={processingState.currentStep}
        />

        {documents.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No documents uploaded yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Upload contracts, financials, and other deal-related documents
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
                      {getDocumentTypeLabel(doc.document_type)}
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
                      {canPreview(doc.file_type, doc.file_name) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePreview(doc)}
                          title="Preview"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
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

      {/* Preview Dialog */}
      <Dialog open={previewDialogOpen} onOpenChange={handlePreviewClose}>
        <DialogContent className="max-w-6xl h-[90vh] flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b">
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {previewDocument?.file_name}
            </DialogTitle>
            <DialogDescription>
              {previewDocument && (
                <div className="flex items-center gap-4 mt-2">
                  <span>{previewDocument.category || "Other"}</span>
                  <span>•</span>
                  <span>{formatFileSize(previewDocument.file_size)}</span>
                  <span>•</span>
                  <span>
                    {format(new Date(previewDocument.uploaded_at), "MMM d, yyyy")}
                  </span>
                  {previewDocument.extraction_status === 'completed' && (
                    <>
                      <span>•</span>
                      <Badge variant="outline" className="text-green-600">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Processed
                      </Badge>
                    </>
                  )}
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-hidden px-6 pb-6">
            {previewLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              getPreviewComponent()
            )}
          </div>
          <div className="px-6 pb-6 border-t pt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => previewDocument && handleDownload(previewDocument)}
            >
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
            <Button variant="outline" onClick={handlePreviewClose}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
