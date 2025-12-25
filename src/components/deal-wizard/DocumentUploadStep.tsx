import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Upload, 
  FileText, 
  FileSpreadsheet,
  FileCheck,
  X,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  AlertCircle,
  Table2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { DealSetupData, UploadedDocument, DocumentType } from "./types";

interface DocumentUploadStepProps {
  dealSetup: DealSetupData;
  documents: UploadedDocument[];
  onAddDocuments: (files: File[]) => void;
  onRemoveDocument: (id: string) => void;
  onUpdateDocumentType: (id: string, type: DocumentType) => void;
  onNext: () => void;
  onBack: () => void;
}

const DOCUMENT_TYPE_INFO: Record<DocumentType, { label: string; icon: typeof FileText; description: string }> = {
  loi: { label: "Letter of Intent", icon: FileText, description: "LOI, preliminary terms" },
  term_sheet: { label: "Term Sheet", icon: FileText, description: "Deal terms, conditions" },
  spa: { label: "Stock Purchase Agreement", icon: FileText, description: "Merger agreement, asset purchase" },
  payout_schedule: { label: "Payout Schedule", icon: FileSpreadsheet, description: "Funds flow memo, distribution" },
  wire_instructions: { label: "Wire Instructions", icon: FileCheck, description: "Bank details, payment info" },
  cap_table: { label: "Cap Table", icon: Table2, description: "Capitalization, shareholders" },
  closing_statement: { label: "Closing Statement", icon: FileSpreadsheet, description: "Final settlement, net amounts" },
  tax_schedule: { label: "Tax Schedule", icon: FileSpreadsheet, description: "W-9, withholding details" },
  escrow_agreement: { label: "Escrow Agreement", icon: FileText, description: "Escrow terms, release conditions" },
  indemnification: { label: "Indemnification Schedule", icon: FileText, description: "Caps, baskets, survival periods" },
  side_letter: { label: "Side Letter", icon: FileText, description: "Management carve-outs, special terms" },
  other: { label: "Other Document", icon: FileText, description: "Supporting documentation" }
};

// At minimum, need either LOI/Term Sheet OR SPA to proceed
const REQUIRED_DOCS: DocumentType[] = ['loi', 'term_sheet', 'spa'];

export const DocumentUploadStep = ({ 
  dealSetup, 
  documents, 
  onAddDocuments, 
  onRemoveDocument,
  onUpdateDocumentType,
  onNext, 
  onBack 
}: DocumentUploadStepProps) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    onAddDocuments(files);
  }, [onAddDocuments]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      onAddDocuments(files);
    }
  }, [onAddDocuments]);

  // Check which required docs are uploaded
  const uploadedTypes = new Set(documents.map(d => d.documentType));
  const hasRequiredDocs = REQUIRED_DOCS.filter(t => t !== 'wire_instructions').every(t => uploadedTypes.has(t));
  const canProceed = documents.length > 0;

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(num);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      {/* Deal Context Badge */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex items-center gap-3 px-4 py-2 bg-muted/50 border border-border/50 rounded-full text-sm">
          <span className="font-medium text-foreground">{dealSetup.dealName}</span>
          <span className="h-1 w-1 rounded-full bg-border" />
          <span className="text-muted-foreground">{formatCurrency(dealSetup.purchasePrice)}</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-8">
        {/* Main Upload Area - 3 columns */}
        <div className="lg:col-span-3 space-y-6">
          {/* Upload Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "relative border-2 border-dashed rounded-2xl transition-all duration-300",
              isDragging 
                ? "border-primary bg-primary/5 scale-[1.01]" 
                : "border-border hover:border-border/80 bg-card/50",
              documents.length > 0 ? "p-8" : "p-16"
            )}
          >
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.csv"
              onChange={handleFileSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            
            <div className="flex flex-col items-center text-center">
              <div className={cn(
                "h-16 w-16 rounded-2xl flex items-center justify-center mb-4 transition-all",
                isDragging ? "bg-primary/20" : "bg-muted"
              )}>
                <Upload className={cn(
                  "h-8 w-8 transition-colors",
                  isDragging ? "text-primary" : "text-muted-foreground"
                )} />
              </div>
              
              <h3 className="text-lg font-medium text-foreground mb-1">
                {isDragging ? "Drop files here" : "Drag & drop your deal documents"}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                PDF, XLSX, XLS, CSV • Max 50MB per file
              </p>
              
              <Button variant="outline" className="pointer-events-none">
                Browse Files
              </Button>
            </div>
          </div>

          {/* Document Cards */}
          <AnimatePresence mode="popLayout">
            {documents.map((doc, index) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: index * 0.05 }}
                className="bg-card border border-border/50 rounded-xl p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <FileText className="h-6 w-6 text-primary" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {doc.file.name}
                      </p>
                      <p className="text-sm text-muted-foreground mb-3">
                        {(doc.file.size / 1024 / 1024).toFixed(2)} MB • Ready for processing
                      </p>
                      
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground">Document Type:</span>
                        <Select 
                          value={doc.documentType}
                          onValueChange={(value: DocumentType) => onUpdateDocumentType(doc.id, value)}
                        >
                          <SelectTrigger className="w-[240px] h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(DOCUMENT_TYPE_INFO).map(([key, info]) => (
                              <SelectItem key={key} value={key}>
                                {info.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onRemoveDocument(doc.id)}
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4">
            <Button variant="ghost" onClick={onBack} className="h-12 px-6">
              <ChevronLeft className="mr-2 h-5 w-5" />
              Back
            </Button>
            
            <Button 
              onClick={onNext}
              disabled={!canProceed}
              className="h-12 px-8 text-base font-medium"
            >
              Process Documents
              <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Sidebar - 1 column */}
        <div className="space-y-6">
          {/* Required Documents Checklist */}
          <div className="bg-card border border-border/50 rounded-xl p-5">
            <h4 className="text-sm font-medium text-foreground uppercase tracking-wider mb-4">
              Required Documents
            </h4>
            
            <div className="space-y-3">
              {Object.entries(DOCUMENT_TYPE_INFO).slice(0, 4).map(([key, info]) => {
                const isUploaded = uploadedTypes.has(key as DocumentType);
                const isRequired = REQUIRED_DOCS.includes(key as DocumentType);
                const Icon = info.icon;
                
                return (
                  <div 
                    key={key}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg transition-colors",
                      isUploaded ? "bg-success/10" : "bg-muted/30"
                    )}
                  >
                    {isUploaded ? (
                      <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0" />
                    ) : isRequired ? (
                      <AlertCircle className="h-5 w-5 text-warning flex-shrink-0" />
                    ) : (
                      <div className="h-5 w-5 rounded-full border-2 border-muted-foreground/30 flex-shrink-0" />
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "text-sm font-medium truncate",
                        isUploaded ? "text-success" : "text-foreground"
                      )}>
                        {info.label}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isRequired && !isUploaded ? "Required" : isUploaded ? "Uploaded" : "Optional"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Supported Formats */}
          <div className="bg-muted/30 border border-border/50 rounded-xl p-5">
            <h4 className="text-sm font-medium text-foreground mb-3">
              Supported Formats
            </h4>
            <div className="flex flex-wrap gap-2">
              {['PDF', 'XLSX', 'XLS', 'CSV', 'DOCX'].map(format => (
                <span 
                  key={format}
                  className="px-2 py-1 text-xs font-medium bg-background border border-border rounded-md text-muted-foreground"
                >
                  {format}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
