/**
 * PIVT Document Sync Component
 * Replaces Palantir/Foundry sync with native document processing
 * Enhanced with localStorage fallback and automatic ontology building
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  FileText,
  Upload,
  Brain,
  AlertTriangle,
  ChevronDown,
  Zap,
  Clock,
  BarChart3,
  TrendingUp,
  DollarSign,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { useOntologyStore } from '@/lib/pivt-ontology/ontology-store';
import { ExtractionResult } from '@/lib/pivt-ontology/types';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface PIVTDocumentSyncProps {
  dealId?: string;
  dealName?: string;
  onSyncComplete?: () => void;
}

interface LocalExtraction {
  fileName: string;
  documentType: string;
  confidence: number;
  fieldsExtracted: number;
  extractedData: any;
  timestamp: string;
}

export function PIVTDocumentSync({ dealId, dealName, onSyncComplete }: PIVTDocumentSyncProps) {
  const {
    currentGraph,
    loadGraphForDeal,
    buildOntology,
    extractionResults,
    isProcessing,
    processingProgress,
    processingStatus,
    setProcessing,
  } = useOntologyStore();

  const [historyOpen, setHistoryOpen] = useState(true);
  const [statsOpen, setStatsOpen] = useState(true);
  const [metricsOpen, setMetricsOpen] = useState(true);
  const [localExtractions, setLocalExtractions] = useState<LocalExtraction[]>([]);
  const [localDealName, setLocalDealName] = useState<string>('');
  const [financialMetrics, setFinancialMetrics] = useState<{
    revenue?: number;
    ebitda?: number;
    purchasePrice?: number;
    metrics?: any[];
  }>({});

  // Load extractions from localStorage and build ontology if needed
  useEffect(() => {
    const loadLocalExtractions = () => {
      try {
        const latestExtraction = localStorage.getItem('pivt_extraction_latest');
        const latestDealName = localStorage.getItem('pivt_deal_name_latest');
        
        if (latestExtraction) {
          const parsed = JSON.parse(latestExtraction);
          const extractions = Array.isArray(parsed) ? parsed : [];
          setLocalExtractions(extractions);
          
          if (latestDealName) {
            setLocalDealName(latestDealName);
          }
          
          // Extract financial metrics from the extractions
          let revenue = 0;
          let ebitda = 0;
          let purchasePrice = 0;
          let allMetrics: any[] = [];
          
          extractions.forEach((doc: LocalExtraction) => {
            const data = doc.extractedData || {};
            if (data.revenue && data.revenue > revenue) revenue = data.revenue;
            if (data.ebitda && data.ebitda > ebitda) ebitda = data.ebitda;
            if (data.purchasePrice && data.purchasePrice > purchasePrice) purchasePrice = data.purchasePrice;
            if (data.metrics && Array.isArray(data.metrics)) {
              allMetrics = [...allMetrics, ...data.metrics];
            }
          });
          
          setFinancialMetrics({ revenue, ebitda, purchasePrice, metrics: allMetrics });
          
          // Build ontology from localStorage if not already built
          if (!currentGraph && extractions.length > 0) {
            const ontologyDealId = dealId || crypto.randomUUID();
            const ontologyDealName = latestDealName || dealName || 'Imported Deal';
            
            const ontologyExtractions: ExtractionResult[] = extractions.map((doc: LocalExtraction, idx: number) => ({
              documentId: `doc-${idx}`,
              fileName: doc.fileName,
              documentType: doc.documentType || 'unknown',
              confidence: (doc.confidence || 0) / 100,
              extractedData: {
                dealMetadata: {
                  dealName: doc.extractedData?.dealName || ontologyDealName,
                  targetName: doc.extractedData?.targetCompany,
                  buyerName: doc.extractedData?.buyerName,
                  sponsorName: doc.extractedData?.sponsorName,
                  closingDate: doc.extractedData?.closingDate,
                  signingDate: doc.extractedData?.signingDate,
                  dealType: doc.extractedData?.dealStructure,
                },
                financials: {
                  purchasePrice: doc.extractedData?.purchasePrice,
                  enterpriseValue: doc.extractedData?.enterpriseValue,
                  equityValue: doc.extractedData?.equityValue,
                  revenue: doc.extractedData?.revenue,
                  ebitda: doc.extractedData?.ebitda,
                },
                parties: doc.extractedData?.parties || [],
                recipients: doc.extractedData?.recipients || [],
              },
              rawExtraction: {
                metrics: doc.extractedData?.metrics || [],
              },
            }));
            
            try {
              const graph = buildOntology(ontologyDealId, ontologyDealName, ontologyExtractions);
              console.log('Built ontology from localStorage:', { 
                dealId: ontologyDealId, 
                nodes: graph.nodes.length, 
                edges: graph.edges.length 
              });
              toast.success(`Ontology built with ${graph.nodes.length} nodes`);
            } catch (e) {
              console.error('Error building ontology from localStorage:', e);
            }
          }
        }
      } catch (e) {
        console.error('Error loading local extractions:', e);
      }
    };
    
    loadLocalExtractions();
    
    // Listen for storage changes
    window.addEventListener('storage', loadLocalExtractions);
    return () => window.removeEventListener('storage', loadLocalExtractions);
  }, [currentGraph, dealId, dealName, buildOntology]);

  // Load graph for deal on mount
  useEffect(() => {
    if (dealId) {
      loadGraphForDeal(dealId);
    }
  }, [dealId, loadGraphForDeal]);

  const stats = currentGraph ? {
    totalNodes: currentGraph.nodes.length,
    documents: currentGraph.nodes.filter(n => n.type === 'document').length,
    parties: currentGraph.nodes.filter(n => n.type === 'party').length,
    recipients: currentGraph.nodes.filter(n => n.type === 'recipient').length,
    metrics: currentGraph.nodes.filter(n => n.type === 'metric').length,
    discrepancies: currentGraph.nodes.filter(n => n.type === 'discrepancy').length,
    lastUpdated: currentGraph.metadata.updatedAt,
  } : null;

  const handleRefresh = useCallback(() => {
    if (dealId) {
      loadGraphForDeal(dealId);
      toast.success('Ontology refreshed');
      onSyncComplete?.();
    }
  }, [dealId, loadGraphForDeal, onSyncComplete]);

  const handleBuildFromLocal = useCallback(() => {
    if (localExtractions.length === 0) {
      toast.error('No extraction data found. Process documents first.');
      return;
    }
    
    const ontologyDealId = dealId || crypto.randomUUID();
    const ontologyDealName = localDealName || dealName || 'Imported Deal';
    
    const ontologyExtractions: ExtractionResult[] = localExtractions.map((doc, idx) => ({
      documentId: `doc-${idx}`,
      fileName: doc.fileName,
      documentType: doc.documentType || 'unknown',
      confidence: (doc.confidence || 0) / 100,
      extractedData: {
        dealMetadata: {
          dealName: doc.extractedData?.dealName || ontologyDealName,
          targetName: doc.extractedData?.targetCompany,
          buyerName: doc.extractedData?.buyerName,
          sponsorName: doc.extractedData?.sponsorName,
          closingDate: doc.extractedData?.closingDate,
          signingDate: doc.extractedData?.signingDate,
          dealType: doc.extractedData?.dealStructure,
        },
        financials: {
          purchasePrice: doc.extractedData?.purchasePrice,
          enterpriseValue: doc.extractedData?.enterpriseValue,
          equityValue: doc.extractedData?.equityValue,
          revenue: doc.extractedData?.revenue,
          ebitda: doc.extractedData?.ebitda,
        },
        parties: doc.extractedData?.parties || [],
        recipients: doc.extractedData?.recipients || [],
      },
      rawExtraction: {
        metrics: doc.extractedData?.metrics || [],
      },
    }));
    
    try {
      const graph = buildOntology(ontologyDealId, ontologyDealName, ontologyExtractions);
      toast.success(`Ontology built with ${graph.nodes.length} nodes`);
      onSyncComplete?.();
    } catch (e) {
      console.error('Error building ontology:', e);
      toast.error('Failed to build ontology');
    }
  }, [localExtractions, localDealName, dealId, dealName, buildOntology, onSyncComplete]);

  const criticalDiscrepancies = currentGraph?.nodes.filter(
    n => n.type === 'discrepancy' && (n as any).properties?.severity === 'critical'
  ).length || 0;

  const highDiscrepancies = currentGraph?.nodes.filter(
    n => n.type === 'discrepancy' && (n as any).properties?.severity === 'high'
  ).length || 0;

  const formatCurrency = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    if (value >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  };

  return (
    <div className="space-y-4">
      {/* Status Card */}
      <Card className="border border-border/50 bg-background/60 backdrop-blur-sm shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {currentGraph ? (
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-success/10">
                  <Brain className="h-4 w-4 text-success" />
                </div>
              ) : localExtractions.length > 0 ? (
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-amber-500/10">
                  <FileText className="h-4 w-4 text-amber-500" />
                </div>
              ) : (
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {currentGraph 
                      ? 'PIVT Ontology Active' 
                      : localExtractions.length > 0 
                        ? 'Extraction Data Available'
                        : 'No Ontology Data'}
                  </p>
                  {currentGraph && (
                    <Badge variant="outline" className="text-xs bg-success/10 text-success border-success/30">
                      {stats?.totalNodes} nodes
                    </Badge>
                  )}
                  {!currentGraph && localExtractions.length > 0 && (
                    <Badge variant="outline" className="text-xs bg-amber-500/10 text-amber-500 border-amber-500/30">
                      {localExtractions.length} docs
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {currentGraph
                    ? `Last updated ${formatDistanceToNow(new Date(stats?.lastUpdated || ''), { addSuffix: true })}`
                    : localExtractions.length > 0
                      ? 'Click "Build Ontology" to visualize'
                      : 'Upload documents to build ontology'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {(criticalDiscrepancies > 0 || highDiscrepancies > 0) && (
                <Badge variant="destructive" className="gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  {criticalDiscrepancies + highDiscrepancies} Issues
                </Badge>
              )}
              {!currentGraph && localExtractions.length > 0 && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleBuildFromLocal}
                  className="gap-2"
                >
                  <Brain className="h-4 w-4" />
                  Build Ontology
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isProcessing || !currentGraph}
                className="gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${isProcessing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          {/* Processing Progress */}
          {isProcessing && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{processingStatus}</span>
                <span className="text-muted-foreground">{processingProgress}%</span>
              </div>
              <Progress value={processingProgress} className="h-1.5" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Key Financial Metrics */}
      {(financialMetrics.revenue || financialMetrics.ebitda || financialMetrics.purchasePrice) && (
        <Collapsible open={metricsOpen} onOpenChange={setMetricsOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-full justify-between px-2 py-1.5 h-auto">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Key Financial Metrics</span>
              </div>
              <ChevronDown className={`h-4 w-4 transition-transform ${metricsOpen ? 'rotate-180' : ''}`} />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2">
            <div className="grid grid-cols-3 gap-3">
              {financialMetrics.revenue && financialMetrics.revenue > 0 && (
                <Card className="border border-border/30 bg-emerald-500/5">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2 text-emerald-600 mb-1">
                      <DollarSign className="h-4 w-4" />
                      <span className="text-xs font-medium">Revenue</span>
                    </div>
                    <p className="text-lg font-bold text-foreground">
                      {formatCurrency(financialMetrics.revenue)}
                    </p>
                  </CardContent>
                </Card>
              )}
              {financialMetrics.ebitda && financialMetrics.ebitda > 0 && (
                <Card className="border border-border/30 bg-blue-500/5">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2 text-blue-600 mb-1">
                      <TrendingUp className="h-4 w-4" />
                      <span className="text-xs font-medium">EBITDA</span>
                    </div>
                    <p className="text-lg font-bold text-foreground">
                      {formatCurrency(financialMetrics.ebitda)}
                    </p>
                  </CardContent>
                </Card>
              )}
              {financialMetrics.purchasePrice && financialMetrics.purchasePrice > 0 && (
                <Card className="border border-border/30 bg-purple-500/5">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2 text-purple-600 mb-1">
                      <DollarSign className="h-4 w-4" />
                      <span className="text-xs font-medium">Purchase Price</span>
                    </div>
                    <p className="text-lg font-bold text-foreground">
                      {formatCurrency(financialMetrics.purchasePrice)}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}

      {/* Stats Section */}
      {stats && (
        <Collapsible open={statsOpen} onOpenChange={setStatsOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-full justify-between px-2 py-1.5 h-auto">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Ontology Statistics</span>
              </div>
              <ChevronDown className={`h-4 w-4 transition-transform ${statsOpen ? 'rotate-180' : ''}`} />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
              <StatCard
                label="Documents"
                value={stats.documents}
                icon={<FileText className="h-4 w-4" />}
                color="amber"
              />
              <StatCard
                label="Parties"
                value={stats.parties}
                icon={<Zap className="h-4 w-4" />}
                color="purple"
              />
              <StatCard
                label="Recipients"
                value={stats.recipients}
                icon={<CheckCircle2 className="h-4 w-4" />}
                color="green"
              />
              <StatCard
                label="Metrics"
                value={stats.metrics}
                icon={<TrendingUp className="h-4 w-4" />}
                color="blue"
              />
              <StatCard
                label="Discrepancies"
                value={stats.discrepancies}
                icon={<AlertCircle className="h-4 w-4" />}
                color={stats.discrepancies > 0 ? 'red' : 'green'}
              />
              <StatCard
                label="Total Nodes"
                value={stats.totalNodes}
                icon={<Brain className="h-4 w-4" />}
                color="cyan"
              />
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}

      {/* Extraction History */}
      <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="w-full justify-between px-2 py-1.5 h-auto">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Extraction History</span>
              {localExtractions.length > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {localExtractions.length}
                </Badge>
              )}
            </div>
            <ChevronDown className={`h-4 w-4 transition-transform ${historyOpen ? 'rotate-180' : ''}`} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2">
          <Card className="border border-border/30">
            <ScrollArea className="h-[200px]">
              <div className="p-3 space-y-2">
                {(Object.entries(extractionResults).length > 0 || localExtractions.length > 0) ? (
                  <>
                    {/* Show ontology store extractions */}
                    {Object.entries(extractionResults).map(([docId, result]) => (
                      <div
                        key={docId}
                        className="flex items-center justify-between p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-amber-500" />
                          <div>
                            <p className="text-sm font-medium">{result.fileName}</p>
                            <p className="text-xs text-muted-foreground">
                              {result.fieldsExtracted} fields • {result.documentType}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            result.confidence >= 0.9
                              ? 'bg-success/10 text-success border-success/30'
                              : result.confidence >= 0.7
                              ? 'bg-warning/10 text-warning border-warning/30'
                              : 'bg-destructive/10 text-destructive border-destructive/30'
                          }
                        >
                          {Math.round(result.confidence * 100)}%
                        </Badge>
                      </div>
                    ))}
                    {/* Show localStorage extractions */}
                    {Object.entries(extractionResults).length === 0 && localExtractions.map((doc, idx) => (
                      <div
                        key={`local-${idx}`}
                        className="flex items-center justify-between p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-emerald-500" />
                          <div>
                            <p className="text-sm font-medium">{doc.fileName}</p>
                            <p className="text-xs text-muted-foreground">
                              {doc.fieldsExtracted || 0} fields • {doc.documentType || 'unknown'}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            doc.confidence >= 90
                              ? 'bg-success/10 text-success border-success/30'
                              : doc.confidence >= 70
                              ? 'bg-warning/10 text-warning border-warning/30'
                              : 'bg-destructive/10 text-destructive border-destructive/30'
                          }
                        >
                          {doc.confidence || 0}%
                        </Badge>
                      </div>
                    ))}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Upload className="h-8 w-8 text-muted-foreground/50 mb-2" />
                    <p className="text-sm text-muted-foreground">No extractions yet</p>
                    <p className="text-xs text-muted-foreground/70">Upload documents to see extraction history</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </Card>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: 'amber' | 'purple' | 'green' | 'blue' | 'red' | 'cyan';
}

function StatCard({ label, value, icon, color }: StatCardProps) {
  const colorClasses = {
    amber: 'bg-amber-500/10 text-amber-600',
    purple: 'bg-purple-500/10 text-purple-600',
    green: 'bg-green-500/10 text-green-600',
    blue: 'bg-blue-500/10 text-blue-600',
    red: 'bg-red-500/10 text-red-600',
    cyan: 'bg-cyan-500/10 text-cyan-600',
  };

  return (
    <Card className="border border-border/30">
      <CardContent className="p-3">
        <div className={`flex items-center gap-2 ${colorClasses[color]} rounded-md px-2 py-1 w-fit mb-2`}>
          {icon}
          <span className="text-xs font-medium">{label}</span>
        </div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}
