import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { 
  Upload, 
  FileText, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  FileSearch,
  ArrowRight,
  X,
  Building2,
  DollarSign,
  Calendar,
  Users,
  Pencil,
  ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ExtractionEditor } from "./ExtractionEditor";
import { MissingDataAlert, getValidationSummary } from "./MissingDataAlert";

interface ExtractedData {
  dealName?: string;
  totalConsideration?: number;
  closingDate?: string;
  signingDate?: string;
  escrowAmount?: number;
  escrowPeriodMonths?: number;
  dealStructure?: string;
  paymentMethod?: string;
  earnoutAmount?: number;
  earnoutTerms?: string;
  parties?: {
    name: string;
    role: string;
    email?: string;
    address?: string;
    jurisdiction?: string;
  }[];
  waterfallTiers?: {
    name: string;
    type: string;
    amount: number;
    description?: string;
    priority?: number;
  }[];
  recipients?: {
    name: string;
    email?: string;
    amount?: number;
    percentage?: number;
    shares?: number;
    shareClass?: string;
    vestingStatus?: string;
    type?: string;
    taxWithholding?: number;
  }[];
  keyTerms?: string[];
  documentType?: string;
  documentCategory?: 'deal_terms' | 'ownership_data' | 'payment_info' | 'compliance' | 'supporting';
  referencedDocuments?: string[];
  confidence?: number;
  extractionNotes?: string;
}

interface UploadedDocument {
  id: string;
  name: string;
  type: string;
  size: number;
  status: 'uploading' | 'processing' | 'extracted' | 'error';
  extractedData?: ExtractedData;
  error?: string;
}

interface DocumentIntelligenceProps {
  onDataExtracted?: (data: ExtractedData) => void;
  onCreateDeal?: (data: ExtractedData) => void;
}

const ACCEPTED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'text/plain',
  'text/csv',
  'application/json',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif'
];

const DOCUMENT_CATEGORIES = {
  deal_terms: { label: 'Deal Terms', icon: FileText, color: 'text-blue-500' },
  ownership_data: { label: 'Ownership Data', icon: Users, color: 'text-green-500' },
  payment_info: { label: 'Payment Info', icon: DollarSign, color: 'text-amber-500' },
  compliance: { label: 'Compliance', icon: Building2, color: 'text-purple-500' },
  supporting: { label: 'Supporting', icon: FileSearch, color: 'text-muted-foreground' },
};

const ACCEPTED_CATEGORIES = [
  { label: 'Merger Agreement', icon: FileText },
  { label: 'Letter of Intent', icon: FileText },
  { label: 'Cap Table', icon: Users },
  { label: 'Waterfall Schedule', icon: DollarSign },
  { label: 'KYC Documents', icon: Building2 },
  { label: 'Scanned Docs', icon: FileSearch },
];

export function DocumentIntelligence({ onDataExtracted, onCreateDeal }: DocumentIntelligenceProps) {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [consolidatedData, setConsolidatedData] = useState<ExtractedData | null>(null);
  const [isConsolidating, setIsConsolidating] = useState(false);
  const [editingDoc, setEditingDoc] = useState<UploadedDocument | null>(null);
  const [partiesOpen, setPartiesOpen] = useState(true);
  const [recipientsOpen, setRecipientsOpen] = useState(true);

  const handleEditSave = (docId: string, newData: ExtractedData) => {
    setDocuments(prev => prev.map(d => 
      d.id === docId ? { ...d, extractedData: newData } : d
    ));
    setEditingDoc(null);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processDocument = async (file: File, docId: string) => {
    try {
      // Update status to processing
      setDocuments(prev => prev.map(d => 
        d.id === docId ? { ...d, status: 'processing' as const } : d
      ));

      // Read file as base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
      });
      reader.readAsDataURL(file);
      const base64Content = await base64Promise;

      // Call the document extraction edge function
      const { data, error } = await supabase.functions.invoke('extract-document-data', {
        body: {
          fileName: file.name,
          fileType: file.type,
          fileContent: base64Content,
        }
      });

      if (error) throw error;

      const extractedData = data.extractedData as ExtractedData;
      const textExtracted = data.textExtracted as boolean;

      // Update document with extracted data
      setDocuments(prev => prev.map(d => 
        d.id === docId ? { ...d, status: 'extracted' as const, extractedData } : d
      ));

      const confidence = extractedData.confidence ? Math.round(extractedData.confidence * 100) : 0;
      const recipientCount = extractedData.recipients?.length || 0;
      const tierCount = extractedData.waterfallTiers?.length || 0;

      if (confidence >= 70) {
        toast.success(`Extracted data from ${file.name} (${confidence}% confidence)`);
      } else if (confidence >= 40) {
        toast.info(`Partially extracted from ${file.name}${!textExtracted ? ' - limited text available' : ''}`);
      } else {
        toast.warning(`Low extraction confidence for ${file.name} - review carefully`);
      }
    } catch (error: any) {
      console.error('Error processing document:', error);
      setDocuments(prev => prev.map(d => 
        d.id === docId ? { ...d, status: 'error' as const, error: error.message } : d
      ));
      toast.error(`Failed to process ${file.name}`);
    }
  };

  const handleFileDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files).filter(
      file => ACCEPTED_TYPES.includes(file.type) || file.name.match(/\.(pdf|doc|docx|txt|csv|json|xlsx|xls|png|jpg|jpeg|webp|gif)$/i)
    );

    if (files.length === 0) {
      toast.error('Please upload PDF, Word, Excel, JSON, text files, or images');
      return;
    }

    // Add documents to state
    const newDocs: UploadedDocument[] = files.map(file => ({
      id: crypto.randomUUID(),
      name: file.name,
      type: file.type,
      size: file.size,
      status: 'uploading' as const
    }));

    setDocuments(prev => [...prev, ...newDocs]);

    // Process documents in parallel (up to 3 concurrent)
    const batchSize = 3;
    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      const batchDocs = newDocs.slice(i, i + batchSize);
      await Promise.all(batch.map((file, idx) => processDocument(file, batchDocs[idx].id)));
    }
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(
      file => ACCEPTED_TYPES.includes(file.type) || file.name.match(/\.(pdf|doc|docx|txt|csv|json|xlsx|xls|png|jpg|jpeg|webp|gif)$/i)
    );

    if (files.length === 0) {
      toast.error('Please upload PDF, Word, Excel, JSON, text files, or images');
      return;
    }

    const newDocs: UploadedDocument[] = files.map(file => ({
      id: crypto.randomUUID(),
      name: file.name,
      type: file.type,
      size: file.size,
      status: 'uploading' as const
    }));

    setDocuments(prev => [...prev, ...newDocs]);

    // Process documents in parallel (up to 3 concurrent)
    const batchSize = 3;
    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      const batchDocs = newDocs.slice(i, i + batchSize);
      await Promise.all(batch.map((file, idx) => processDocument(file, batchDocs[idx].id)));
    }

    e.target.value = '';
  };

  const removeDocument = (id: string) => {
    setDocuments(prev => prev.filter(d => d.id !== id));
  };

  const consolidateData = async () => {
    const extractedDocs = documents.filter(d => d.status === 'extracted' && d.extractedData);
    
    if (extractedDocs.length === 0) {
      toast.error('No extracted data to consolidate');
      return;
    }

    setIsConsolidating(true);

    try {
      // Prioritize by document category for smarter merging
      const dealTermsDocs = extractedDocs.filter(d => d.extractedData?.documentCategory === 'deal_terms');
      const ownershipDocs = extractedDocs.filter(d => d.extractedData?.documentCategory === 'ownership_data');
      const paymentDocs = extractedDocs.filter(d => d.extractedData?.documentCategory === 'payment_info');
      const allDocs = [...dealTermsDocs, ...paymentDocs, ...ownershipDocs, ...extractedDocs.filter(d => 
        !['deal_terms', 'ownership_data', 'payment_info'].includes(d.extractedData?.documentCategory || '')
      )];

      // Merge all extracted data intelligently
      const consolidated: ExtractedData = {
        parties: [],
        waterfallTiers: [],
        recipients: [],
        keyTerms: [],
        confidence: 0
      };

      let totalConfidence = 0;
      let confidenceCount = 0;
      const seenParties = new Set<string>();
      const seenRecipients = new Set<string>();
      const seenTiers = new Set<string>();

      for (const doc of allDocs) {
        const data = doc.extractedData!;
        const docConfidence = data.confidence || 0.5;
        
        // Take deal name from highest confidence deal_terms document
        if (data.dealName && (!consolidated.dealName || 
            (data.documentCategory === 'deal_terms' && docConfidence > 0.7))) {
          consolidated.dealName = data.dealName;
        }
        
        // Take highest consideration amount from deal_terms docs
        if (data.totalConsideration) {
          if (!consolidated.totalConsideration || 
              (data.documentCategory === 'deal_terms' && data.totalConsideration > consolidated.totalConsideration)) {
            consolidated.totalConsideration = data.totalConsideration;
          }
        }
        
        // Take earliest closing date from deal_terms
        if (data.closingDate) {
          if (!consolidated.closingDate || 
              (data.documentCategory === 'deal_terms' && new Date(data.closingDate) < new Date(consolidated.closingDate))) {
            consolidated.closingDate = data.closingDate;
          }
        }

        // Merge escrow info
        if (data.escrowAmount && !consolidated.escrowAmount) {
          consolidated.escrowAmount = data.escrowAmount;
          consolidated.escrowPeriodMonths = data.escrowPeriodMonths;
        }

        // Merge deal structure
        if (data.dealStructure && !consolidated.dealStructure) {
          consolidated.dealStructure = data.dealStructure;
        }
        if (data.paymentMethod && !consolidated.paymentMethod) {
          consolidated.paymentMethod = data.paymentMethod;
        }
        
        // Merge parties - dedupe by name
        if (data.parties) {
          for (const party of data.parties) {
            const key = party.name.toLowerCase().trim();
            if (!seenParties.has(key)) {
              seenParties.add(key);
              consolidated.parties!.push(party);
            }
          }
        }
        
        // Merge waterfall tiers - dedupe and sort by priority
        if (data.waterfallTiers) {
          for (const tier of data.waterfallTiers) {
            const key = `${tier.name}-${tier.type}`.toLowerCase();
            if (!seenTiers.has(key)) {
              seenTiers.add(key);
              consolidated.waterfallTiers!.push(tier);
            }
          }
        }
        
        // Merge recipients - dedupe by name, prefer more complete data
        if (data.recipients) {
          for (const recipient of data.recipients) {
            const key = recipient.name.toLowerCase().trim();
            if (!seenRecipients.has(key)) {
              seenRecipients.add(key);
              consolidated.recipients!.push(recipient);
            } else {
              // Update with more complete data
              const existing = consolidated.recipients!.find(r => r.name.toLowerCase().trim() === key);
              if (existing) {
                if (!existing.email && recipient.email) existing.email = recipient.email;
                if (!existing.amount && recipient.amount) existing.amount = recipient.amount;
                if (!existing.percentage && recipient.percentage) existing.percentage = recipient.percentage;
                if (!existing.shares && recipient.shares) existing.shares = recipient.shares;
                if (!existing.shareClass && recipient.shareClass) existing.shareClass = recipient.shareClass;
              }
            }
          }
        }

        // Merge key terms
        if (data.keyTerms) {
          for (const term of data.keyTerms) {
            if (!consolidated.keyTerms!.includes(term)) {
              consolidated.keyTerms!.push(term);
            }
          }
        }

        if (data.confidence) {
          totalConfidence += data.confidence;
          confidenceCount++;
        }
      }

      // Sort waterfall tiers by priority
      consolidated.waterfallTiers!.sort((a, b) => (a.priority || 999) - (b.priority || 999));

      consolidated.confidence = confidenceCount > 0 ? totalConfidence / confidenceCount : 0.85;

      setConsolidatedData(consolidated);
      onDataExtracted?.(consolidated);
      toast.success(`Consolidated data from ${extractedDocs.length} documents: ${consolidated.recipients?.length || 0} recipients found`);
    } catch (error) {
      toast.error('Failed to consolidate data');
    } finally {
      setIsConsolidating(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const extractedCount = documents.filter(d => d.status === 'extracted').length;
  const processingCount = documents.filter(d => d.status === 'processing' || d.status === 'uploading').length;

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      <Card className="border-dashed border-2 bg-gradient-to-br from-background to-muted/30">
        <CardContent className="p-0">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleFileDrop}
            className={cn(
              "relative p-12 flex flex-col items-center justify-center text-center transition-all duration-300",
              isDragging && "bg-accent/10 border-accent"
            )}
          >
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.txt,.csv,.json,.xlsx,.xls,.png,.jpg,.jpeg,.webp,.gif"
              onChange={handleFileSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            
            <div className={cn(
              "w-20 h-20 rounded-2xl flex items-center justify-center mb-6 transition-all duration-300",
              isDragging 
                ? "bg-accent text-accent-foreground scale-110" 
                : "bg-gradient-to-br from-newton-accent/20 to-newton-primary/20 text-newton-accent"
            )}>
              {isDragging ? (
                <Sparkles className="w-10 h-10 animate-pulse" />
              ) : (
                <Upload className="w-10 h-10" />
              )}
            </div>
            
            <h3 className="text-xl font-semibold text-foreground mb-2">
              {isDragging ? "Drop your documents here" : "Upload Deal Documents"}
            </h3>
            <p className="text-muted-foreground mb-4 max-w-md">
              Upload merger agreements, LOIs, cap tables, scanned documents, or images. 
              Vision AI with OCR extracts deal terms from any document format.
            </p>
            
            <div className="flex flex-wrap gap-2 justify-center">
              {ACCEPTED_CATEGORIES.map((cat) => (
                <Badge key={cat.label} variant="secondary" className="gap-1">
                  <cat.icon className="w-3 h-3" />
                  {cat.label}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Uploaded Documents */}
      {documents.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileSearch className="w-5 h-5 text-newton-accent" />
                  Document Analysis
                </CardTitle>
                <CardDescription>
                  {extractedCount} of {documents.length} documents processed
                </CardDescription>
              </div>
              {processingCount > 0 && (
                <Badge variant="secondary" className="animate-pulse">
                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                  Processing {processingCount}
                </Badge>
              )}
            </div>
            <Progress 
              value={(extractedCount / documents.length) * 100} 
              className="h-2 mt-3"
            />
          </CardHeader>
          <CardContent className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className={cn(
                  "flex items-center gap-4 p-4 rounded-lg border transition-all",
                  doc.status === 'extracted' && "bg-success/5 border-success/30",
                  doc.status === 'error' && "bg-destructive/5 border-destructive/30",
                  (doc.status === 'processing' || doc.status === 'uploading') && "bg-muted/50"
                )}
              >
                <div className={cn(
                  "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
                  doc.status === 'extracted' && "bg-success/10 text-success",
                  doc.status === 'error' && "bg-destructive/10 text-destructive",
                  (doc.status === 'processing' || doc.status === 'uploading') && "bg-newton-accent/10 text-newton-accent"
                )}>
                  {doc.status === 'extracted' && <CheckCircle2 className="w-5 h-5" />}
                  {doc.status === 'error' && <AlertCircle className="w-5 h-5" />}
                  {(doc.status === 'processing' || doc.status === 'uploading') && (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{doc.name}</p>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span>{formatFileSize(doc.size)}</span>
                    {doc.extractedData?.documentCategory && (
                      <Badge variant="outline" className={cn(
                        "text-xs",
                        DOCUMENT_CATEGORIES[doc.extractedData.documentCategory]?.color
                      )}>
                        {DOCUMENT_CATEGORIES[doc.extractedData.documentCategory]?.label || doc.extractedData.documentType}
                      </Badge>
                    )}
                    {doc.extractedData?.confidence && (
                      <span className={cn(
                        doc.extractedData.confidence >= 0.7 ? "text-success" : 
                        doc.extractedData.confidence >= 0.4 ? "text-amber-500" : "text-destructive"
                      )}>
                        {Math.round(doc.extractedData.confidence * 100)}% confidence
                      </span>
                    )}
                    {doc.error && (
                      <span className="text-destructive">{doc.error}</span>
                    )}
                  </div>
                </div>

                {/* Extracted highlights */}
                {doc.status === 'extracted' && doc.extractedData && (
                  <div className="hidden md:flex items-center gap-4 text-sm">
                    {doc.extractedData.dealName && (
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Building2 className="w-4 h-4" />
                        <span className="truncate max-w-32">{doc.extractedData.dealName}</span>
                      </div>
                    )}
                    {doc.extractedData.totalConsideration && (
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <DollarSign className="w-4 h-4" />
                        ${(doc.extractedData.totalConsideration / 1000000).toFixed(1)}M
                      </div>
                    )}
                    {doc.extractedData.recipients && doc.extractedData.recipients.length > 0 && (
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Users className="w-4 h-4" />
                        {doc.extractedData.recipients.length} recipients
                      </div>
                    )}
                  </div>
                )}

                {/* Edit button for extracted documents */}
                {doc.status === 'extracted' && doc.extractedData && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setEditingDoc(doc)}
                    className="shrink-0"
                    title="Edit extraction"
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                )}

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeDocument(doc.id)}
                  className="shrink-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Extraction Editor Dialog */}
      {editingDoc && editingDoc.extractedData && (
        <ExtractionEditor
          open={!!editingDoc}
          onOpenChange={(open) => !open && setEditingDoc(null)}
          originalData={editingDoc.extractedData}
          documentName={editingDoc.name}
          onSave={(newData) => handleEditSave(editingDoc.id, newData)}
        />
      )}

      {/* Data Validation Alert */}
      {consolidatedData && (
        <MissingDataAlert 
          data={consolidatedData}
          onUploadMore={() => {
            // Scroll to upload zone
            document.querySelector('input[type="file"]')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onMergeRecipients={(mergedRecipient, removedNames) => {
            if (!consolidatedData.recipients) return;
            
            // Remove duplicates and add merged recipient
            const updatedRecipients = consolidatedData.recipients.filter(
              r => !removedNames.includes(r.name) && r.name !== mergedRecipient.name
            );
            updatedRecipients.push(mergedRecipient);
            
            const updatedData = {
              ...consolidatedData,
              recipients: updatedRecipients
            };
            
            setConsolidatedData(updatedData);
            onDataExtracted?.(updatedData);
            toast.success(`Merged ${removedNames.length + 1} recipients into "${mergedRecipient.name}"`);
          }}
        />
      )}

      {/* Consolidate & Create Deal */}
      {extractedCount > 0 && (
        <Card className="bg-gradient-to-br from-newton-accent/5 to-newton-primary/5 border-newton-accent/20">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-newton-accent" />
                  Ready to Create Deal
                </h3>
                <p className="text-muted-foreground text-sm mt-1">
                  Merge extracted data from {extractedCount} document{extractedCount > 1 ? 's' : ''} and auto-populate deal fields
                </p>
              </div>
              
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={consolidateData}
                  disabled={isConsolidating || processingCount > 0}
                >
                  {isConsolidating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Consolidating...
                    </>
                  ) : (
                    <>
                      <FileSearch className="w-4 h-4 mr-2" />
                      Preview Data
                    </>
                  )}
                </Button>
                
                {consolidatedData && (
                  <Button
                    onClick={() => {
                      const validation = getValidationSummary(consolidatedData);
                      if (!validation.isValid) {
                        toast.info(`Note: Missing ${validation.criticalMissing} field(s). You can edit them after creation.`);
                      }
                      onCreateDeal?.(consolidatedData);
                    }}
                    className="bg-newton-accent hover:bg-newton-accent/90 text-newton-accent-foreground"
                  >
                    Create Deal
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                )}
              </div>
            </div>

            {/* Consolidated Data Preview - Inline Editable */}
            {consolidatedData && (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className={cn(
                  "p-4 rounded-lg border group cursor-pointer hover:border-newton-accent/50 transition-colors",
                  consolidatedData.dealName ? "bg-background/50" : "bg-destructive/5 border-destructive/30"
                )}>
                  <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                    <Building2 className="w-4 h-4" />
                    Deal Name
                    <Pencil className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <input
                    type="text"
                    value={consolidatedData.dealName || ''}
                    onChange={(e) => {
                      const updated = { ...consolidatedData, dealName: e.target.value };
                      setConsolidatedData(updated);
                      onDataExtracted?.(updated);
                    }}
                    placeholder="Enter deal name"
                    className={cn(
                      "font-semibold bg-transparent border-none outline-none w-full focus:ring-1 focus:ring-newton-accent rounded px-1 -mx-1",
                      consolidatedData.dealName ? "text-foreground" : "text-destructive placeholder:text-destructive/50"
                    )}
                  />
                </div>
                
                <div className={cn(
                  "p-4 rounded-lg border group cursor-pointer hover:border-newton-accent/50 transition-colors",
                  consolidatedData.totalConsideration ? "bg-background/50" : "bg-destructive/5 border-destructive/30"
                )}>
                  <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                    <DollarSign className="w-4 h-4" />
                    Total Consideration
                    <Pencil className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="flex items-center">
                    <span className={cn(
                      "font-semibold",
                      consolidatedData.totalConsideration ? "text-foreground" : "text-destructive"
                    )}>$</span>
                    <input
                      type="number"
                      value={consolidatedData.totalConsideration || ''}
                      onChange={(e) => {
                        const value = e.target.value ? parseFloat(e.target.value) : undefined;
                        const updated = { ...consolidatedData, totalConsideration: value };
                        setConsolidatedData(updated);
                        onDataExtracted?.(updated);
                      }}
                      placeholder="0"
                      className={cn(
                        "font-semibold bg-transparent border-none outline-none w-full focus:ring-1 focus:ring-newton-accent rounded px-1",
                        consolidatedData.totalConsideration ? "text-foreground" : "text-destructive placeholder:text-destructive/50"
                      )}
                    />
                  </div>
                </div>
                
                <div className={cn(
                  "p-4 rounded-lg border group cursor-pointer hover:border-newton-accent/50 transition-colors",
                  consolidatedData.closingDate ? "bg-background/50" : "bg-destructive/5 border-destructive/30"
                )}>
                  <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                    <Calendar className="w-4 h-4" />
                    Closing Date
                    <Pencil className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <input
                    type="date"
                    value={consolidatedData.closingDate || ''}
                    onChange={(e) => {
                      const updated = { ...consolidatedData, closingDate: e.target.value };
                      setConsolidatedData(updated);
                      onDataExtracted?.(updated);
                    }}
                    className={cn(
                      "font-semibold bg-transparent border-none outline-none w-full focus:ring-1 focus:ring-newton-accent rounded px-1 -mx-1",
                      consolidatedData.closingDate ? "text-foreground" : "text-destructive"
                    )}
                  />
                </div>

                {/* Parties Section - Collapsible */}
                <Collapsible open={partiesOpen} onOpenChange={setPartiesOpen} className="col-span-1 md:col-span-2 lg:col-span-4">
                  <div className={cn(
                    "rounded-lg border",
                    consolidatedData.parties?.length ? "bg-background/50" : "bg-muted/30"
                  )}>
                    <CollapsibleTrigger asChild>
                      <div className="flex items-center justify-between gap-2 text-muted-foreground text-sm p-4 cursor-pointer hover:bg-muted/20 transition-colors">
                        <div className="flex items-center gap-2">
                          <ChevronDown className={cn("w-4 h-4 transition-transform", partiesOpen && "rotate-180")} />
                          <Building2 className="w-4 h-4" />
                          Parties ({consolidatedData.parties?.length || 0})
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            const updated = {
                              ...consolidatedData,
                              parties: [
                                ...(consolidatedData.parties || []),
                                { name: '', role: '', email: '' }
                              ]
                            };
                            setConsolidatedData(updated);
                            onDataExtracted?.(updated);
                            setPartiesOpen(true);
                          }}
                          className="h-7 text-xs"
                        >
                          + Add Party
                        </Button>
                      </div>
                    </CollapsibleTrigger>
                    
                    <CollapsibleContent>
                      <div className="px-4 pb-4">
                        {consolidatedData.parties?.length ? (
                          <div className="space-y-2">
                            {consolidatedData.parties.map((party, index) => (
                              <div key={index} className="flex items-center gap-3 p-2 rounded-md border bg-background/30 group hover:border-newton-accent/30 transition-colors">
                                <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2">
                                  <div className="relative">
                                    <input
                                      type="text"
                                      value={party.name || ''}
                                      onChange={(e) => {
                                        const updatedParties = [...(consolidatedData.parties || [])];
                                        updatedParties[index] = { ...updatedParties[index], name: e.target.value };
                                        const updated = { ...consolidatedData, parties: updatedParties };
                                        setConsolidatedData(updated);
                                        onDataExtracted?.(updated);
                                      }}
                                      placeholder="Name"
                                      className="w-full text-sm bg-transparent border-none outline-none focus:ring-1 focus:ring-newton-accent rounded px-2 py-1 text-foreground placeholder:text-muted-foreground/50"
                                    />
                                    <Pencil className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-50 text-muted-foreground transition-opacity" />
                                  </div>
                                  <div className="relative">
                                    <input
                                      type="text"
                                      value={party.role || ''}
                                      onChange={(e) => {
                                        const updatedParties = [...(consolidatedData.parties || [])];
                                        updatedParties[index] = { ...updatedParties[index], role: e.target.value };
                                        const updated = { ...consolidatedData, parties: updatedParties };
                                        setConsolidatedData(updated);
                                        onDataExtracted?.(updated);
                                      }}
                                      placeholder="Role (e.g., Buyer, Seller)"
                                      className="w-full text-sm bg-transparent border-none outline-none focus:ring-1 focus:ring-newton-accent rounded px-2 py-1 text-foreground placeholder:text-muted-foreground/50"
                                    />
                                    <Pencil className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-50 text-muted-foreground transition-opacity" />
                                  </div>
                                  <div className="relative">
                                    <input
                                      type="email"
                                      value={party.email || ''}
                                      onChange={(e) => {
                                        const updatedParties = [...(consolidatedData.parties || [])];
                                        updatedParties[index] = { ...updatedParties[index], email: e.target.value };
                                        const updated = { ...consolidatedData, parties: updatedParties };
                                        setConsolidatedData(updated);
                                        onDataExtracted?.(updated);
                                      }}
                                      placeholder="Email"
                                      className="w-full text-sm bg-transparent border-none outline-none focus:ring-1 focus:ring-newton-accent rounded px-2 py-1 text-foreground placeholder:text-muted-foreground/50"
                                    />
                                    <Pencil className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-50 text-muted-foreground transition-opacity" />
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    const updatedParties = consolidatedData.parties?.filter((_, i) => i !== index) || [];
                                    const updated = { ...consolidatedData, parties: updatedParties };
                                    setConsolidatedData(updated);
                                    onDataExtracted?.(updated);
                                  }}
                                  className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-3 h-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">No parties found - add manually</p>
                        )}
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>

                {/* Recipients Section - Collapsible */}
                <Collapsible open={recipientsOpen} onOpenChange={setRecipientsOpen} className="col-span-1 md:col-span-2 lg:col-span-4">
                  <div className={cn(
                    "rounded-lg border",
                    consolidatedData.recipients?.length ? "bg-background/50" : "bg-destructive/5 border-destructive/30"
                  )}>
                    <CollapsibleTrigger asChild>
                      <div className="flex items-center justify-between gap-2 text-muted-foreground text-sm p-4 cursor-pointer hover:bg-muted/20 transition-colors">
                        <div className="flex items-center gap-2">
                          <ChevronDown className={cn("w-4 h-4 transition-transform", recipientsOpen && "rotate-180")} />
                          <Users className="w-4 h-4" />
                          Recipients ({consolidatedData.recipients?.length || 0})
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            const updated = {
                              ...consolidatedData,
                              recipients: [
                                ...(consolidatedData.recipients || []),
                                { name: '', email: '', amount: undefined }
                              ]
                            };
                            setConsolidatedData(updated);
                            onDataExtracted?.(updated);
                            setRecipientsOpen(true);
                          }}
                          className="h-7 text-xs"
                        >
                          + Add Recipient
                        </Button>
                      </div>
                    </CollapsibleTrigger>
                    
                    <CollapsibleContent>
                      <div className="px-4 pb-4">
                        {consolidatedData.recipients?.length ? (
                          <div className="space-y-2">
                            {consolidatedData.recipients.map((recipient, index) => (
                              <div key={index} className="flex items-center gap-3 p-2 rounded-md border bg-background/30 group hover:border-newton-accent/30 transition-colors">
                                <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2">
                                  <div className="relative">
                                    <input
                                      type="text"
                                      value={recipient.name || ''}
                                      onChange={(e) => {
                                        const updatedRecipients = [...(consolidatedData.recipients || [])];
                                        updatedRecipients[index] = { ...updatedRecipients[index], name: e.target.value };
                                        const updated = { ...consolidatedData, recipients: updatedRecipients };
                                        setConsolidatedData(updated);
                                        onDataExtracted?.(updated);
                                      }}
                                      placeholder="Name"
                                      className="w-full text-sm bg-transparent border-none outline-none focus:ring-1 focus:ring-newton-accent rounded px-2 py-1 text-foreground placeholder:text-muted-foreground/50"
                                    />
                                    <Pencil className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-50 text-muted-foreground transition-opacity" />
                                  </div>
                                  <div className="relative">
                                    <input
                                      type="email"
                                      value={recipient.email || ''}
                                      onChange={(e) => {
                                        const updatedRecipients = [...(consolidatedData.recipients || [])];
                                        updatedRecipients[index] = { ...updatedRecipients[index], email: e.target.value };
                                        const updated = { ...consolidatedData, recipients: updatedRecipients };
                                        setConsolidatedData(updated);
                                        onDataExtracted?.(updated);
                                      }}
                                      placeholder="Email"
                                      className="w-full text-sm bg-transparent border-none outline-none focus:ring-1 focus:ring-newton-accent rounded px-2 py-1 text-foreground placeholder:text-muted-foreground/50"
                                    />
                                    <Pencil className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-50 text-muted-foreground transition-opacity" />
                                  </div>
                                  <div className="relative flex items-center">
                                    <span className="text-sm text-muted-foreground mr-1">$</span>
                                    <input
                                      type="number"
                                      value={recipient.amount || ''}
                                      onChange={(e) => {
                                        const updatedRecipients = [...(consolidatedData.recipients || [])];
                                        updatedRecipients[index] = { ...updatedRecipients[index], amount: e.target.value ? parseFloat(e.target.value) : undefined };
                                        const updated = { ...consolidatedData, recipients: updatedRecipients };
                                        setConsolidatedData(updated);
                                        onDataExtracted?.(updated);
                                      }}
                                      placeholder="Amount"
                                      className="w-full text-sm bg-transparent border-none outline-none focus:ring-1 focus:ring-newton-accent rounded px-2 py-1 text-foreground placeholder:text-muted-foreground/50"
                                    />
                                    <Pencil className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-50 text-muted-foreground transition-opacity" />
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    const updatedRecipients = consolidatedData.recipients?.filter((_, i) => i !== index) || [];
                                    const updated = { ...consolidatedData, recipients: updatedRecipients };
                                    setConsolidatedData(updated);
                                    onDataExtracted?.(updated);
                                  }}
                                  className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X className="w-3 h-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-destructive">No recipients found - add manually or upload cap table</p>
                        )}
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
