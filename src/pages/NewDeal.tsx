import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Upload, FileText, X, CheckCircle2, Loader2, Building2, AlertTriangle, Brain, Users, DollarSign, Calendar, TrendingUp, FileCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { DealAssistant } from "@/components/chat/DealAssistant";
import { ExtractionResultsPanel } from "@/components/deals/ExtractionResultsPanel";
import { formatCurrency } from "@/lib/formatters";
import { useOntologyStore } from "@/lib/pivt-ontology/ontology-store";
import { ExtractionResult } from "@/lib/pivt-ontology/types";

type DocumentStatus = 'queued' | 'processing' | 'completed' | 'error';

interface UploadedDoc {
  id: string;
  file: File;
  status: DocumentStatus;
  progress: number;
  error?: string;
  extractedData?: any;
  documentType?: string;
  confidence?: number;
  fieldsExtracted?: number;
  partyCount?: number;
  recipientCount?: number;
}

interface Party {
  name: string;
  role: string;
  confidence?: number;
}

interface Recipient {
  name: string;
  netPayment: number;
  ownershipPercentage: number;
  entityType?: string;
  confidence?: number;
}

interface WaterfallTier {
  tierNumber: number;
  category: string;
  totalAmount: number;
  description?: string;
}

interface ExtractedDealData {
  dealName?: string;
  projectName?: string;
  buyerName?: string;
  targetCompany?: string;
  sponsorName?: string;
  purchasePrice?: number;
  enterpriseValue?: number;
  equityValue?: number;
  revenue?: number;
  ebitda?: number;
  closingDate?: string;
  signingDate?: string;
  dealStructure?: string;
  parties?: Party[];
  recipients?: Recipient[];
  waterfallTiers?: WaterfallTier[];
  metrics?: any[];
}

interface DocumentConfidence {
  fileName: string;
  documentType: string;
  confidence: number;
  metricsExtracted: number;
}

interface Discrepancy {
  id: string;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  field: string;
  description: string;
  source1: { document: string; value: string };
  source2: { document: string; value: string };
  recommendation: string;
}

const NewDeal = () => {
  const navigate = useNavigate();
  const [dealName, setDealName] = useState('');
  const [documents, setDocuments] = useState<UploadedDoc[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([]);
  const [showDiscrepancies, setShowDiscrepancies] = useState(false);
  const [extractionResults, setExtractionResults] = useState<Record<string, ExtractedDealData>>({});
  const [showResults, setShowResults] = useState(false);
  const [dealSummary, setDealSummary] = useState<ExtractedDealData | null>(null);
  const [documentConfidences, setDocumentConfidences] = useState<DocumentConfidence[]>([]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    addFiles(files);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      addFiles(files);
    }
  }, []);

  const addFiles = (files: File[]) => {
    const newDocs: UploadedDoc[] = files.map(file => ({
      id: crypto.randomUUID(),
      file,
      status: 'queued',
      progress: 0
    }));
    setDocuments(prev => [...prev, ...newDocs]);
  };

  const removeDocument = (id: string) => {
    setDocuments(prev => prev.filter(d => d.id !== id));
  };

  // Normalize extraction data from various response formats
  const normalizeExtractedData = (data: any): ExtractedDealData => {
    if (!data) return {};
    
    // Handle nested extractedData structure
    const extracted = data.extractedData || data;
    const metadata = extracted.dealMetadata || extracted;
    const financials = extracted.financials || {};
    const timeline = extracted.timeline || {};
    
    return {
      dealName: metadata.dealName || metadata.deal_name || extracted.dealName,
      projectName: metadata.projectName || metadata.project_name,
      buyerName: metadata.buyerName || metadata.buyer_name || metadata.buyer,
      targetCompany: metadata.targetCompany || metadata.target_company || metadata.target || metadata.targetName,
      sponsorName: metadata.sponsorName || metadata.sponsor_name || metadata.sponsor,
      purchasePrice: financials.purchasePrice || metadata.purchasePrice || financials.purchase_price || metadata.purchase_price,
      enterpriseValue: financials.enterpriseValue || metadata.enterpriseValue || financials.enterprise_value,
      revenue: financials.revenue || metadata.revenue,
      ebitda: financials.ebitda || metadata.ebitda || financials.adjusted_ebitda,
      closingDate: timeline.expectedClosingDate || metadata.closingDate || timeline.closing_date || metadata.closing_date,
      signingDate: timeline.signingDate || metadata.signingDate || timeline.signing_date,
      dealStructure: metadata.dealStructure || metadata.deal_structure || metadata.transactionType,
      parties: extracted.parties || metadata.parties || [],
      recipients: extracted.recipients || [],
      waterfallTiers: extracted.waterfallTiers || [],
      metrics: data.metrics || extracted.metrics || []
    };
  };

  // Detect discrepancies between documents
  const detectDiscrepancies = (results: Record<string, ExtractedDealData>): Discrepancy[] => {
    const docs = Object.entries(results);
    if (docs.length < 2) return [];
    
    const discrepancies: Discrepancy[] = [];
    const docNames = documents.reduce((acc, d) => ({ ...acc, [d.id]: d.file.name }), {} as Record<string, string>);
    
    // Compare EBITDA across documents
    const ebitdaValues = docs.filter(([_, d]) => d.ebitda).map(([id, d]) => ({ id, value: d.ebitda!, name: docNames[id] }));
    if (ebitdaValues.length >= 2) {
      const [first, second] = ebitdaValues;
      const variance = Math.abs(first.value - second.value) / Math.max(first.value, second.value);
      if (variance > 0.05) {
        discrepancies.push({
          id: crypto.randomUUID(),
          type: 'financial_mismatch',
          severity: variance > 0.2 ? 'critical' : variance > 0.1 ? 'high' : 'medium',
          field: 'EBITDA',
          description: `EBITDA values differ by ${(variance * 100).toFixed(1)}% between documents`,
          source1: { document: first.name, value: `$${(first.value / 1000000).toFixed(1)}M` },
          source2: { document: second.name, value: `$${(second.value / 1000000).toFixed(1)}M` },
          recommendation: 'Reconcile EBITDA definitions. Check for adjustments, one-time items, or different time periods.'
        });
      }
    }
    
    // Compare purchase price
    const priceValues = docs.filter(([_, d]) => d.purchasePrice).map(([id, d]) => ({ id, value: d.purchasePrice!, name: docNames[id] }));
    if (priceValues.length >= 2) {
      const [first, second] = priceValues;
      if (first.value !== second.value) {
        const variance = Math.abs(first.value - second.value) / Math.max(first.value, second.value);
        discrepancies.push({
          id: crypto.randomUUID(),
          type: 'amount_mismatch',
          severity: variance > 0.01 ? 'high' : 'medium',
          field: 'Purchase Price',
          description: `Purchase price differs between documents`,
          source1: { document: first.name, value: `$${(first.value / 1000000).toFixed(1)}M` },
          source2: { document: second.name, value: `$${(second.value / 1000000).toFixed(1)}M` },
          recommendation: 'Verify which document contains the authoritative purchase price.'
        });
      }
    }
    
    // Compare target company names
    const targetNames = docs.filter(([_, d]) => d.targetCompany).map(([id, d]) => ({ id, value: d.targetCompany!, name: docNames[id] }));
    if (targetNames.length >= 2) {
      const [first, second] = targetNames;
      if (first.value.toLowerCase() !== second.value.toLowerCase()) {
        discrepancies.push({
          id: crypto.randomUUID(),
          type: 'name_mismatch',
          severity: 'medium',
          field: 'Target Company',
          description: `Target company name varies between documents`,
          source1: { document: first.name, value: first.value },
          source2: { document: second.name, value: second.value },
          recommendation: 'Verify legal entity name matches across all documents.'
        });
      }
    }
    
    return discrepancies;
  };

  const processDocuments = async () => {
    if (documents.length === 0) {
      toast({
        title: "No documents",
        description: "Please upload at least one document to process.",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setDiscrepancies([]);
    setShowResults(false);
    setDealSummary(null);
    
    const finalDealName = dealName.trim() || `Deal ${new Date().toLocaleDateString()}`;
    const allResults: Record<string, ExtractedDealData> = {};
    const documentMetadata: Record<string, { documentType: string; confidence: number; fieldsExtracted: number }> = {};

    try {
      // Process each document
      for (const doc of documents) {
        setDocuments(prev => prev.map(d => 
          d.id === doc.id ? { ...d, status: 'processing', progress: 30 } : d
        ));

        try {
          // Read file as base64
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const result = reader.result as string;
              const base64Data = result.split(',')[1] || result;
              resolve(base64Data);
            };
            reader.onerror = reject;
            reader.readAsDataURL(doc.file);
          });

          setDocuments(prev => prev.map(d => 
            d.id === doc.id ? { ...d, progress: 50 } : d
          ));

          // Call edge function for AI extraction
          const { data, error } = await supabase.functions.invoke('extract-document-data', {
            body: {
              dealId: crypto.randomUUID(),
              fileContent: base64,
              fileName: doc.file.name,
              fileType: doc.file.type || 'application/octet-stream'
            }
          });

          if (error) throw error;

          console.log('Extraction response:', data);

          const normalizedData = normalizeExtractedData(data);
          const documentType = data?.documentType || data?.document_type || detectDocumentType(doc.file.name);
          const confidence = data?.confidence || data?.classification_confidence || 0.85;
          const confidencePercent = typeof confidence === 'number' && confidence <= 1 ? Math.round(confidence * 100) : confidence;
          const fieldsExtracted = data?.fieldsExtracted || data?.metrics_count || (data?.extractedData?.metrics?.length || 0);
          const partyCount = data?.partyCount || normalizedData.parties?.length || 0;
          const recipientCount = data?.recipientCount || normalizedData.recipients?.length || 0;

          const updatedDoc: UploadedDoc = {
            ...doc,
            status: 'completed',
            progress: 100,
            extractedData: normalizedData,
            documentType,
            confidence: confidencePercent,
            fieldsExtracted,
            partyCount,
            recipientCount
          };

          setDocuments(prev => prev.map(d => 
            d.id === doc.id ? updatedDoc : d
          ));

          // Add document confidence entry
          setDocumentConfidences(prev => [...prev, {
            fileName: doc.file.name,
            documentType: documentType || 'unknown',
            confidence: confidencePercent,
            metricsExtracted: fieldsExtracted
          }]);

          allResults[doc.id] = normalizedData;
          documentMetadata[doc.id] = {
            documentType,
            confidence: confidencePercent,
            fieldsExtracted
          };
          setExtractionResults(prev => ({ ...prev, [doc.id]: normalizedData }));

        } catch (err) {
          console.error('Error processing document:', err);
          setDocuments(prev => prev.map(d => 
            d.id === doc.id ? { ...d, status: 'error', error: 'Processing failed' } : d
          ));
        }
      }

      // Create deal summary from all extracted data
      const summary = Object.values(allResults).reduce((acc, data) => ({
        dealName: acc.dealName || data.dealName,
        projectName: acc.projectName || data.projectName,
        buyerName: acc.buyerName || data.buyerName,
        targetCompany: acc.targetCompany || data.targetCompany,
        sponsorName: acc.sponsorName || data.sponsorName,
        purchasePrice: acc.purchasePrice || data.purchasePrice,
        enterpriseValue: acc.enterpriseValue || data.enterpriseValue,
        revenue: acc.revenue || data.revenue,
        ebitda: acc.ebitda || data.ebitda,
        closingDate: acc.closingDate || data.closingDate,
        signingDate: acc.signingDate || data.signingDate,
        dealStructure: acc.dealStructure || data.dealStructure,
        parties: [...(acc.parties || []), ...(data.parties || [])],
        recipients: [...(acc.recipients || []), ...(data.recipients || [])],
        waterfallTiers: data.waterfallTiers?.length ? data.waterfallTiers : acc.waterfallTiers
      }), {} as ExtractedDealData);
      
      setDealSummary(summary);

      // Detect discrepancies
      const detectedDiscrepancies = detectDiscrepancies(allResults);
      if (detectedDiscrepancies.length > 0) {
        setDiscrepancies(detectedDiscrepancies);
        setShowDiscrepancies(true);
        
        toast({
          title: `${detectedDiscrepancies.length} Discrepancies Detected`,
          description: `Found ${detectedDiscrepancies.filter(d => d.severity === 'critical').length} critical, ${detectedDiscrepancies.filter(d => d.severity === 'high').length} high priority issues.`,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Documents processed successfully",
          description: `Extracted data from ${Object.keys(allResults).length} document(s). No discrepancies found.`
        });
      }

      setShowResults(true);

      // Save results to localStorage for the ExtractionResults page
      const dealId = crypto.randomUUID();
      const extractionResultsForStorage = documents.map(doc => {
        const metadata = documentMetadata[doc.id] || {};
        return {
          fileName: doc.file.name,
          documentType: metadata.documentType || 'unknown',
          confidence: metadata.confidence || 0,
          fieldsExtracted: metadata.fieldsExtracted || 0,
          extractedData: allResults[doc.id] || {},
          timestamp: new Date().toISOString()
        };
      });
      
      localStorage.setItem('pivt_extraction_latest', JSON.stringify(extractionResultsForStorage));
      localStorage.setItem('pivt_discrepancies_latest', JSON.stringify(detectedDiscrepancies));
      localStorage.setItem('pivt_deal_name_latest', summary.dealName || finalDealName);
      localStorage.setItem(`pivt_extraction_${dealId}`, JSON.stringify(extractionResultsForStorage));
      localStorage.setItem(`pivt_discrepancies_${dealId}`, JSON.stringify(detectedDiscrepancies));
      localStorage.setItem(`pivt_deal_name_${dealId}`, summary.dealName || finalDealName);
      
      console.log('Saved extraction results to localStorage:', { dealId, results: extractionResultsForStorage.length, discrepancies: detectedDiscrepancies.length });

      // Build ontology graph from extraction results
      try {
        const ontologyExtractions: ExtractionResult[] = documents.map(doc => {
          const metadata = documentMetadata[doc.id] || {};
          const extractedData = allResults[doc.id] || {};
          return {
            documentId: doc.id,
            fileName: doc.file.name,
            documentType: metadata.documentType || 'unknown',
            confidence: (metadata.confidence || 0) / 100, // Convert to 0-1 scale
            extractedData: {
              dealMetadata: {
                dealName: extractedData.dealName || summary.dealName || finalDealName,
                targetName: extractedData.targetCompany,
                buyerName: extractedData.buyerName,
                sponsorName: extractedData.sponsorName,
                closingDate: extractedData.closingDate,
                signingDate: extractedData.signingDate,
                dealType: extractedData.dealStructure,
              },
              financials: {
                purchasePrice: extractedData.purchasePrice,
                enterpriseValue: extractedData.enterpriseValue,
                equityValue: extractedData.equityValue,
                revenue: extractedData.revenue,
                ebitda: extractedData.ebitda,
              },
              parties: extractedData.parties || [],
              recipients: extractedData.recipients || [],
            },
            rawExtraction: {
              metrics: extractedData.metrics || [],
            },
          };
        });

        const { buildOntology, addDiscrepancies } = useOntologyStore.getState();
        const graph = buildOntology(dealId, summary.dealName || finalDealName, ontologyExtractions);
        
        // Add discrepancies if any
        if (detectedDiscrepancies.length > 0) {
          addDiscrepancies(dealId, {
            dealId,
            discrepancies: detectedDiscrepancies.map(d => ({
              id: d.id,
              type: 'value_mismatch',
              severity: d.severity,
              field: d.field,
              sourceDocument: d.sourceDoc,
              targetDocument: d.targetDoc,
              sourceValue: d.sourceValue,
              targetValue: d.targetValue,
              description: d.description,
              recommendation: d.recommendation || 'Review and reconcile the discrepancy',
            })),
          });
        }
        
        console.log('Built ontology graph:', { dealId, nodes: graph.nodes.length, edges: graph.edges.length });
      } catch (ontologyError) {
        console.error('Error building ontology:', ontologyError);
      }

    } catch (err) {
      console.error('Error:', err);
      toast({
        title: "Error",
        description: "Failed to process documents. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const detectDocumentType = (fileName: string): string => {
    const lower = fileName.toLowerCase();
    if (lower.includes('deal_memo') || lower.includes('ic_memo') || lower.includes('memo')) return 'deal_memo';
    if (lower.includes('dealpack') || lower.includes('model')) return 'financial_model';
    if (lower.includes('term_sheet') || lower.includes('termsheet')) return 'term_sheet';
    if (lower.includes('loi') || lower.includes('letter_of_intent')) return 'loi';
    if (lower.includes('cap_table') || lower.includes('captable')) return 'cap_table';
    if (lower.includes('wire') || lower.includes('bank')) return 'wire_instructions';
    if (lower.includes('closing')) return 'closing_statement';
    if (lower.includes('spa') || lower.includes('purchase_agreement')) return 'spa';
    return 'other';
  };

  const formatCurrency = (value: number | undefined): string => {
    if (!value) return 'N/A';
    if (value >= 1000000000) return `$${(value / 1000000000).toFixed(2)}B`;
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const completedCount = documents.filter(d => d.status === 'completed').length;
  const criticalCount = discrepancies.filter(d => d.severity === 'critical').length;
  const highCount = discrepancies.filter(d => d.severity === 'high').length;

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'high': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'medium': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'low': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  return (
    <AppLayout>
      <div className="min-h-screen bg-background">
        {/* Back Button */}
        <div className="max-w-5xl mx-auto px-6 pt-6">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate("/deals")}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>

        {/* Main Content */}
        <div className="max-w-5xl mx-auto px-6 py-8">
          <div className="space-y-6">
            {/* Deal Name (Optional) */}
            <Card className="border border-border shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-medium flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  Deal Name
                  <Badge variant="secondary" className="text-xs font-normal">Optional</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Input
                  value={dealName}
                  onChange={(e) => setDealName(e.target.value)}
                  placeholder="Enter deal name or leave blank to auto-generate"
                  className="max-w-md"
                />
              </CardContent>
            </Card>

            {/* Document Upload */}
            <Card className="border border-border shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-medium flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  Documents
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Drop Zone */}
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  className={cn(
                    "border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer",
                    "hover:border-primary/50 hover:bg-primary/5",
                    "border-border bg-muted/30"
                  )}
                  onClick={() => document.getElementById('file-input')?.click()}
                >
                  <input
                    id="file-input"
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.csv"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Upload className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-medium text-foreground mb-1">
                    Drop files here or click to browse
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Supports PDF, Word, Excel, and CSV files
                  </p>
                </div>

                {/* Document List */}
                {documents.length > 0 && (
                  <div className="space-y-2">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border/50"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className={cn(
                            "h-8 w-8 rounded flex items-center justify-center",
                            doc.status === 'completed' && "bg-green-100 text-green-600",
                            doc.status === 'processing' && "bg-blue-100 text-blue-600",
                            doc.status === 'error' && "bg-red-100 text-red-600",
                            doc.status === 'queued' && "bg-gray-100 text-gray-600"
                          )}>
                            {doc.status === 'completed' && <CheckCircle2 className="h-4 w-4" />}
                            {doc.status === 'processing' && <Loader2 className="h-4 w-4 animate-spin" />}
                            {doc.status === 'error' && <X className="h-4 w-4" />}
                            {doc.status === 'queued' && <FileText className="h-4 w-4" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">
                              {doc.file.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {(doc.file.size / 1024 / 1024).toFixed(2)} MB
                              {doc.status === 'processing' && ` • ${doc.progress}%`}
                              {doc.status === 'completed' && doc.documentType && ` • ${doc.documentType}`}
                              {doc.status === 'completed' && doc.confidence && ` • ${doc.confidence}% confidence`}
                              {doc.status === 'completed' && doc.fieldsExtracted && ` • ${doc.fieldsExtracted} fields`}
                              {doc.error && ` • ${doc.error}`}
                            </p>
                          </div>
                        </div>
                        {doc.status === 'queued' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeDocument(doc.id)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Extraction Results Panel */}
            {showResults && dealSummary && (
              <ExtractionResultsPanel
                dealInfo={{
                  dealName: dealSummary.dealName,
                  targetCompany: dealSummary.targetCompany,
                  buyerName: dealSummary.buyerName,
                  sponsorName: dealSummary.sponsorName,
                  purchasePrice: dealSummary.purchasePrice,
                  closingDate: dealSummary.closingDate,
                  signingDate: dealSummary.signingDate,
                  dealStructure: dealSummary.dealStructure,
                  revenue: dealSummary.revenue,
                  ebitda: dealSummary.ebitda,
                  enterpriseValue: dealSummary.enterpriseValue,
                  equityValue: dealSummary.equityValue,
                }}
                recipients={dealSummary.recipients || []}
                parties={dealSummary.parties || []}
                waterfallTiers={dealSummary.waterfallTiers || []}
                documentConfidences={documentConfidences}
                metrics={dealSummary.metrics || []}
              />
            )}

            {/* Discrepancies Panel */}
            {showDiscrepancies && discrepancies.length > 0 && (
              <Card className="border border-red-500/30 shadow-sm bg-red-500/5">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base font-medium flex items-center gap-2 text-red-400">
                    <AlertTriangle className="h-4 w-4" />
                    Discrepancies Detected
                    <Badge variant="destructive" className="ml-2">
                      {discrepancies.length} Issues
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {discrepancies.map((disc) => (
                    <div
                      key={disc.id}
                      className={cn(
                        "p-4 rounded-lg border",
                        getSeverityColor(disc.severity)
                      )}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge className={getSeverityColor(disc.severity)}>
                            {disc.severity.toUpperCase()}
                          </Badge>
                          <span className="font-medium">{disc.field}</span>
                        </div>
                      </div>
                      <p className="text-sm mb-3">{disc.description}</p>
                      <div className="grid grid-cols-2 gap-4 text-xs mb-3">
                        <div className="p-2 bg-black/20 rounded">
                          <div className="text-muted-foreground mb-1">{disc.source1.document}</div>
                          <div className="font-mono">{disc.source1.value}</div>
                        </div>
                        <div className="p-2 bg-black/20 rounded">
                          <div className="text-muted-foreground mb-1">{disc.source2.document}</div>
                          <div className="font-mono">{disc.source2.value}</div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 text-xs">
                        <Brain className="h-3 w-3 mt-0.5 text-blue-400" />
                        <span className="text-muted-foreground">{disc.recommendation}</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Action Bar */}
            <div className="flex items-center justify-between pt-4">
              <p className="text-sm text-muted-foreground">
                {documents.length === 0 
                  ? 'Upload documents to get started'
                  : `${documents.length} document${documents.length !== 1 ? 's' : ''} ready`
                }
                {completedCount > 0 && ` • ${completedCount} processed`}
                {discrepancies.length > 0 && (
                  <span className="text-red-400 ml-2">
                    • {criticalCount} critical, {highCount} high priority issues
                  </span>
                )}
              </p>
              <div className="flex gap-2">
                <Button
                  onClick={processDocuments}
                  disabled={documents.length === 0 || isProcessing}
                  size="lg"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      Process Documents
                      <ArrowLeft className="h-4 w-4 ml-2 rotate-180" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Deal Assistant */}
      <DealAssistant currentView="new-deal" />
    </AppLayout>
  );
};

export default NewDeal;
