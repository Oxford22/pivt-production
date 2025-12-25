import { useState, useCallback } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  Upload, FileText, CheckCircle2, AlertTriangle, 
  AlertCircle, Loader2, ArrowRight, FileSpreadsheet,
  FileType, Trash2, Eye, Bot, Play
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DiscrepancyDashboard } from "@/components/document-ingestion/DiscrepancyDashboard";
import { ExtractionPreview } from "@/components/document-ingestion/ExtractionPreview";
import { DemoAnimation } from "@/components/document-ingestion/DemoAnimation";
import { ProactiveNewton } from "@/components/document-ingestion/ProactiveNewton";
import { cn } from "@/lib/utils";

interface UploadedDocument {
  id: string;
  file: File;
  name: string;
  type: 'spa' | 'payout_schedule' | 'wire_instructions' | 'unknown';
  status: 'pending' | 'uploading' | 'processing' | 'extracted' | 'error';
  progress: number;
  statusText?: string;
  extraction?: any;
  confidence?: number;
  fieldsExtracted?: number;
  recipientCount?: number;
  error?: string;
}

interface Discrepancy {
  type: string;
  severity: 'critical' | 'warning' | 'info';
  field: string;
  description: string;
  sourceALabel: string;
  sourceAValue: string;
  sourceBLabel: string;
  sourceBValue: string;
  variance?: number;
  varianceDescription?: string;
  recipientName?: string;
  status?: 'pending' | 'resolved' | 'ignored';
}

const DOCUMENT_TYPES = [
  { id: 'spa', label: 'Stock Purchase Agreement', icon: FileText, description: 'Deal terms, purchase price, escrow details' },
  { id: 'payout_schedule', label: 'Payout Schedule / Funds Flow', icon: FileSpreadsheet, description: 'Recipient list, payment amounts' },
  { id: 'wire_instructions', label: 'Wire Instructions', icon: FileType, description: 'Bank details for each recipient' },
];

export default function DocumentIngestion() {
  const navigate = useNavigate();
  const { dealId } = useParams();
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [activeTab, setActiveTab] = useState('upload');
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([]);
  const [discrepancySummary, setDiscrepancySummary] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedExtraction, setSelectedExtraction] = useState<any>(null);
  const [showDemo, setShowDemo] = useState(searchParams.get('demo') === 'true');

  const handleDemoComplete = (mockData: { discrepancies: any[]; summary: any }) => {
    setShowDemo(false);
    setDiscrepancies(mockData.discrepancies);
    setDiscrepancySummary(mockData.summary);
    setActiveTab('discrepancies');
    toast.success('Demo complete! Review the detected discrepancies.');
  };

  const handleFileDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      processFiles(files);
    }
  }, []);

  const processFiles = (files: File[]) => {
    const newDocs = files.map((file) => {
      // Guess document type from filename
      let guessedType: UploadedDocument['type'] = 'unknown';
      const lowerName = file.name.toLowerCase();
      if (lowerName.includes('spa') || lowerName.includes('agreement') || lowerName.includes('merger')) {
        guessedType = 'spa';
      } else if (lowerName.includes('payout') || lowerName.includes('flow') || lowerName.includes('schedule')) {
        guessedType = 'payout_schedule';
      } else if (lowerName.includes('wire') || lowerName.includes('bank') || lowerName.includes('instructions')) {
        guessedType = 'wire_instructions';
      }

      return {
        id: crypto.randomUUID(),
        file,
        name: file.name,
        type: guessedType,
        status: 'pending' as const,
        progress: 0,
      };
    });

    setDocuments(prev => [...prev, ...newDocs]);
  };

  const setDocumentType = (docId: string, type: UploadedDocument['type']) => {
    setDocuments(prev => prev.map(doc => 
      doc.id === docId ? { ...doc, type } : doc
    ));
  };

  const removeDocument = (docId: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== docId));
  };

  const readFileAsBase64 = async (file: File): Promise<{ content: string; isBase64: boolean; fileType: string }> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
        // For PDF and images, send as base64 for vision processing
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve({ content: base64, isBase64: true, fileType: file.type });
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv')) {
        // For spreadsheets, read as text
        reader.onload = () => {
          resolve({ content: reader.result as string, isBase64: false, fileType: file.type });
        };
        reader.onerror = reject;
        reader.readAsText(file);
      } else {
        // For text-based files
        reader.onload = () => resolve({ content: reader.result as string, isBase64: false, fileType: file.type });
        reader.onerror = reject;
        reader.readAsText(file);
      }
    });
  };

  const extractDocument = async (doc: UploadedDocument) => {
    // Update status to uploading
    setDocuments(prev => prev.map(d => 
      d.id === doc.id ? { ...d, status: 'uploading', progress: 10, statusText: 'Reading file...' } : d
    ));

    try {
      // Read file content
      const { content, isBase64, fileType } = await readFileAsBase64(doc.file);
      
      setDocuments(prev => prev.map(d => 
        d.id === doc.id ? { ...d, status: 'processing', progress: 30, statusText: `Extracting data from ${getDocTypeName(doc.type)}...` } : d
      ));

      // Simulate progress updates during processing
      const progressInterval = setInterval(() => {
        setDocuments(prev => prev.map(d => {
          if (d.id === doc.id && d.status === 'processing' && d.progress < 85) {
            const newProgress = d.progress + Math.random() * 10;
            const statusMessages = [
              'Analyzing document structure...',
              'Extracting recipient data...',
              'Parsing payment amounts...',
              'Validating bank details...',
              'Cross-referencing fields...',
            ];
            return { 
              ...d, 
              progress: Math.min(newProgress, 85),
              statusText: statusMessages[Math.floor(Math.random() * statusMessages.length)]
            };
          }
          return d;
        }));
      }, 800);

      // Call extraction API
      const { data, error } = await supabase.functions.invoke('process-deal-documents', {
        body: {
          documentContent: content,
          documentType: doc.type !== 'unknown' ? doc.type : undefined,
          fileName: doc.name,
          dealId: dealId || 'demo',
          fileType,
          isBase64,
        }
      });

      clearInterval(progressInterval);

      if (error) throw error;

      if (data.error) {
        throw new Error(data.error);
      }

      setDocuments(prev => prev.map(d => 
        d.id === doc.id ? { 
          ...d, 
          status: 'extracted', 
          progress: 100,
          statusText: 'Extraction complete',
          extraction: data.extraction,
          confidence: data.confidence,
          fieldsExtracted: data.fieldsExtracted,
          recipientCount: data.recipientCount,
          type: data.documentType || d.type
        } : d
      ));

      toast.success(`Extracted data from ${doc.name}`, {
        description: `${data.confidence}% confidence • ${data.fieldsExtracted} fields • ${data.recipientCount || 0} recipients`
      });

    } catch (error) {
      console.error('Extraction error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Extraction failed';
      const isParseError = errorMessage.includes('unreadable') || errorMessage.includes('unsupported') || errorMessage.includes('scanned');
      
      setDocuments(prev => prev.map(d => 
        d.id === doc.id ? { 
          ...d, 
          status: 'error', 
          progress: 0,
          statusText: isParseError 
            ? 'Unable to extract data. This may be a scanned PDF.'
            : 'Extraction failed',
          error: errorMessage
        } : d
      ));
      
      toast.error(`Failed to extract ${doc.name}`, {
        description: isParseError 
          ? 'Please ensure this is a text-based PDF, not a scanned image.'
          : errorMessage
      });
    }
  };

  const getDocTypeName = (type: string) => {
    const names: Record<string, string> = {
      spa: 'Stock Purchase Agreement',
      payout_schedule: 'Payout Schedule',
      wire_instructions: 'Wire Instructions',
      unknown: 'Document'
    };
    return names[type] || 'Document';
  };

  const extractAllDocuments = async () => {
    const pendingDocs = documents.filter(d => d.status === 'pending');
    for (const doc of pendingDocs) {
      await extractDocument(doc);
    }
  };

  const runDiscrepancyAnalysis = async () => {
    const extractedDocs = documents.filter(d => d.status === 'extracted' && d.extraction);
    
    if (extractedDocs.length < 2) {
      toast.warning('Please extract at least 2 documents before analyzing discrepancies');
      return;
    }

    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke('detect-discrepancies', {
        body: {
          dealId: dealId || 'demo',
          extractions: extractedDocs.map(d => ({
            documentType: d.type,
            extractedData: d.extraction?.extractedData || d.extraction
          }))
        }
      });

      if (error) throw error;

      setDiscrepancies(data.discrepancies.map((d: any) => ({ ...d, status: 'pending' })));
      setDiscrepancySummary(data.summary);
      setActiveTab('discrepancies');
      
      toast.success(`Analysis complete: ${data.summary.total} discrepancies found`);

    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Failed to analyze discrepancies');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const extractedCount = documents.filter(d => d.status === 'extracted').length;
  const processingCount = documents.filter(d => d.status === 'processing' || d.status === 'uploading').length;
  const hasExtractions = extractedCount > 0;

  return (
    <>
      {/* Demo Animation Overlay */}
      {showDemo && (
        <DemoAnimation 
          onComplete={handleDemoComplete}
          onSkip={() => setShowDemo(false)}
        />
      )}

      <div className="container mx-auto py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Document Ingestion</h1>
            <p className="text-muted-foreground">
              Upload M&A closing documents for AI-powered extraction and verification
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              onClick={() => setShowDemo(true)}
              className="gap-2"
            >
              <Play className="h-4 w-4" />
              Run Demo
            </Button>
            {hasExtractions && (
              <Button onClick={runDiscrepancyAnalysis} disabled={isAnalyzing}>
                {isAnalyzing ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</>
                ) : (
                  <><Bot className="mr-2 h-4 w-4" /> Run Verification</>
                )}
              </Button>
            )}
          </div>
        </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="upload">
            <Upload className="mr-2 h-4 w-4" />
            Upload & Extract
            {documents.length > 0 && (
              <Badge variant="secondary" className="ml-2">{documents.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="discrepancies" disabled={discrepancies.length === 0}>
            <AlertTriangle className="mr-2 h-4 w-4" />
            Discrepancies
            {discrepancies.length > 0 && (
              <Badge variant={discrepancySummary?.critical > 0 ? "destructive" : "secondary"} className="ml-2">
                {discrepancies.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6">
          {/* Document Type Legend */}
          <div className="grid grid-cols-3 gap-4">
            {DOCUMENT_TYPES.map(docType => {
              const Icon = docType.icon;
              const uploadedOfType = documents.filter(d => d.type === docType.id);
              const hasDoc = uploadedOfType.length > 0;
              const isExtracted = uploadedOfType.some(d => d.status === 'extracted');
              
              return (
                <Card key={docType.id} className={cn(
                  "transition-colors",
                  isExtracted && "border-green-500/50 bg-green-500/5",
                  hasDoc && !isExtracted && "border-primary/50"
                )}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <Icon className="h-5 w-5 text-muted-foreground" />
                      {isExtracted && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                    </div>
                    <CardTitle className="text-sm">{docType.label}</CardTitle>
                    <CardDescription className="text-xs">{docType.description}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>

          {/* Upload Zone */}
          <Card>
            <CardContent className="pt-6">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
                className="border-2 border-dashed rounded-lg p-12 text-center hover:border-primary/50 transition-colors cursor-pointer"
                onClick={() => document.getElementById('file-input')?.click()}
              >
                <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Drop documents here</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  or click to browse. Accepts PDF, Excel, CSV, Word
                </p>
                <input
                  id="file-input"
                  type="file"
                  multiple
                  accept=".pdf,.xlsx,.xls,.csv,.doc,.docx,.txt"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </div>
            </CardContent>
          </Card>

          {/* Document List */}
          {documents.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Uploaded Documents</CardTitle>
                  {documents.some(d => d.status === 'pending') && (
                    <Button onClick={extractAllDocuments} disabled={processingCount > 0}>
                      {processingCount > 0 ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</>
                      ) : (
                        <>Extract All<ArrowRight className="ml-2 h-4 w-4" /></>
                      )}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {documents.map(doc => (
                  <div 
                    key={doc.id} 
                    className={cn(
                      "flex items-center gap-4 p-4 border rounded-lg transition-all",
                      doc.status === 'extracted' && "border-green-500/50 bg-green-500/5",
                      doc.status === 'error' && "border-destructive/50 bg-destructive/5",
                      (doc.status === 'processing' || doc.status === 'uploading') && "border-primary/50 bg-primary/5"
                    )}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium truncate">{doc.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {getDocTypeName(doc.type).split(' ')[0]}
                        </Badge>
                      </div>
                      
                      {/* Processing status with animated progress */}
                      {(doc.status === 'processing' || doc.status === 'uploading') && (
                        <div className="space-y-2 mt-2">
                          <div className="flex items-center gap-2">
                            <Loader2 className="h-3 w-3 animate-spin text-primary" />
                            <span className="text-sm text-primary">{doc.statusText || 'Processing...'}</span>
                          </div>
                          <Progress value={doc.progress} className="h-2" />
                        </div>
                      )}
                      
                      {/* Error state */}
                      {doc.status === 'error' && (
                        <div className="mt-2 space-y-2">
                          <p className="text-sm text-destructive">{doc.statusText || doc.error}</p>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => extractDocument(doc)}
                            className="h-7 text-xs"
                          >
                            Retry Extraction
                          </Button>
                        </div>
                      )}

                      {/* Extracted state with stats */}
                      {doc.status === 'extracted' && (
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3 text-green-500" />
                            {doc.confidence}% confident
                          </span>
                          {doc.fieldsExtracted && (
                            <span>{doc.fieldsExtracted} fields extracted</span>
                          )}
                          {doc.recipientCount && doc.recipientCount > 0 && (
                            <span>{doc.recipientCount} recipients</span>
                          )}
                        </div>
                      )}

                      {/* Document type selector for pending */}
                      {doc.status === 'pending' && (
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs text-muted-foreground">Document type:</span>
                          {DOCUMENT_TYPES.map(type => (
                            <Button
                              key={type.id}
                              variant={doc.type === type.id ? "default" : "outline"}
                              size="sm"
                              className="h-6 text-xs"
                              onClick={() => setDocumentType(doc.id, type.id as any)}
                            >
                              {type.label.split(' ')[0]}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {doc.status === 'extracted' && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setSelectedExtraction(doc.extraction)}
                        >
                          <Eye className="h-4 w-4 mr-1" /> View
                        </Button>
                      )}
                      
                      {doc.status === 'pending' && (
                        <Button 
                          size="sm" 
                          onClick={() => extractDocument(doc)}
                        >
                          Extract
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeDocument(doc.id)}
                        disabled={doc.status === 'processing'}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>

                      {doc.status === 'extracted' && (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      )}
                      {doc.status === 'error' && (
                        <AlertCircle className="h-5 w-5 text-destructive" />
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Next Steps Alert */}
          {extractedCount >= 2 && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertTitle>Ready for Verification</AlertTitle>
              <AlertDescription>
                {extractedCount} documents extracted. Click "Run Verification" to detect discrepancies between documents.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        <TabsContent value="discrepancies">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main discrepancy dashboard */}
            <div className="lg:col-span-2">
              <DiscrepancyDashboard
                discrepancies={discrepancies}
                summary={discrepancySummary}
                onUpdateDiscrepancy={(id, updates) => {
                  setDiscrepancies(prev => prev.map((d, i) => 
                    i === parseInt(id) ? { ...d, ...updates } : d
                  ));
                }}
                extractions={documents.filter(d => d.extraction).map(d => ({
                  type: d.type,
                  name: d.name,
                  data: d.extraction
                }))}
              />
            </div>

            {/* Proactive Newton AI Panel */}
            <div className="lg:col-span-1">
              <ProactiveNewton
                context={{
                  dealName: "TechFlow Acquisition",
                  totalValue: 24500000,
                  recipientCount: documents.filter(d => d.extraction).length > 0 ? 47 : 0,
                  discrepancies: discrepancies,
                  summary: discrepancySummary,
                }}
                onVerificationComplete={discrepancies.length > 0}
              />
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Extraction Preview Modal */}
      {selectedExtraction && (
        <ExtractionPreview
          extraction={selectedExtraction}
          onClose={() => setSelectedExtraction(null)}
        />
      )}
    </div>
    </>
  );
}
