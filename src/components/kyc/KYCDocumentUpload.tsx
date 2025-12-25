import { useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  Eye,
  Trash2,
  Sparkles
} from "lucide-react";
import { useDropzone } from "react-dropzone";
import { format } from "date-fns";

interface Document {
  id: string;
  name: string;
  type: string;
  uploadedAt: string;
  status: "uploaded" | "processing" | "approved" | "rejected";
  extractedData?: Record<string, string>;
  confidence?: number;
}

const mockDocuments: Document[] = [
  {
    id: "1",
    name: "passport_john_smith.pdf",
    type: "id",
    uploadedAt: "2024-01-15T10:30:00Z",
    status: "approved",
    extractedData: {
      "Full Name": "John Smith",
      "Date of Birth": "1985-03-15",
      "Document Number": "***456",
      "Expiry Date": "2028-03-14",
    },
    confidence: 0.95,
  },
  {
    id: "2",
    name: "w9_form.pdf",
    type: "tax_form",
    uploadedAt: "2024-01-14T15:45:00Z",
    status: "approved",
    extractedData: {
      "Name": "John Smith",
      "SSN (last 4)": "***1234",
      "Address": "123 Main St, New York, NY",
    },
    confidence: 0.92,
  },
  {
    id: "3",
    name: "bank_statement.pdf",
    type: "proof_address",
    uploadedAt: "2024-01-13T09:00:00Z",
    status: "processing",
  },
];

interface KYCDocumentUploadProps {
  recipientId: string;
  recipientType: string;
}

const statusConfig = {
  uploaded: { color: "bg-blue-500/10 text-blue-500", label: "Uploaded" },
  processing: { color: "bg-amber-500/10 text-amber-500", label: "Processing" },
  approved: { color: "bg-emerald-500/10 text-emerald-500", label: "Approved" },
  rejected: { color: "bg-destructive/10 text-destructive", label: "Rejected" },
};

export function KYCDocumentUpload({ recipientId, recipientType }: KYCDocumentUploadProps) {
  const [documents, setDocuments] = useState<Document[]>(mockDocuments);
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newDocs = acceptedFiles.map((file) => ({
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      type: "other",
      uploadedAt: new Date().toISOString(),
      status: "processing" as const,
    }));
    setDocuments((prev) => [...prev, ...newDocs]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
    },
  });

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-foreground mb-1">Documents</h3>
        <p className="text-sm text-muted-foreground">
          Upload identity, tax, and verification documents
        </p>
      </div>

      {/* Upload Zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
          ${isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
      >
        <input {...getInputProps()} />
        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
        <p className="text-foreground font-medium">
          {isDragActive ? "Drop files here..." : "Drag & drop files here"}
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          or click to select (PDF, JPG, PNG)
        </p>
      </div>

      {/* Document List */}
      <div className="space-y-3">
        {documents.map((doc) => (
          <Card key={doc.id} className="p-4 bg-card border-border">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-muted">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-medium text-foreground text-sm">{doc.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Uploaded {format(new Date(doc.uploadedAt), "MMM d 'at' h:mm a")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className={statusConfig[doc.status].color}>
                  {doc.status === "processing" && <Clock className="h-3 w-3 mr-1" />}
                  {doc.status === "approved" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                  {doc.status === "rejected" && <AlertTriangle className="h-3 w-3 mr-1" />}
                  {statusConfig[doc.status].label}
                </Badge>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Eye className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* AI Extracted Data */}
            {doc.extractedData && (
              <div className="mt-3 pt-3 border-t border-border">
                <button
                  onClick={() => setExpandedDoc(expandedDoc === doc.id ? null : doc.id)}
                  className="flex items-center gap-2 text-sm text-primary hover:underline"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Extracted Data
                  {doc.confidence && (
                    <span className="text-muted-foreground">
                      ({Math.round(doc.confidence * 100)}% confidence)
                    </span>
                  )}
                </button>
                {expandedDoc === doc.id && (
                  <div className="mt-2 p-3 rounded-lg bg-muted/50 space-y-1">
                    {Object.entries(doc.extractedData).map(([key, value]) => (
                      <div key={key} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{key}:</span>
                        <span className="text-foreground font-medium">{value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}