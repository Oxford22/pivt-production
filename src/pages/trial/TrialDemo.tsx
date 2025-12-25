import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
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
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import {
  Upload, FileSpreadsheet, CheckCircle2, AlertTriangle,
  AlertCircle, Loader2, ArrowRight, Play, Download,
  Users, DollarSign, Shield, Clock, FileText, Zap,
  Building2, TrendingUp, Eye, RefreshCw, ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { parseFile, type ParseResult } from "@/lib/data-ingestion/excelParser";
import { SAMPLE_DEALS, type SampleDeal, generateCSVFromSampleDeal } from "@/lib/data-ingestion/sampleDeals";
import {
  createInitialDealState,
  addRecipientsToDeal,
  runValidation,
  simulateKYCVerification,
  executePayments,
  getOverallProgress,
  EXECUTION_STEPS,
  type DealState,
} from "@/lib/deal-execution/executionEngine";

type DemoStep = 'select' | 'upload' | 'review' | 'validate' | 'execute' | 'complete';

export default function TrialDemo() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<DemoStep>('select');
  const [selectedSample, setSelectedSample] = useState<SampleDeal | null>(null);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [dealState, setDealState] = useState<DealState | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [autoPlayEnabled, setAutoPlayEnabled] = useState(false);

  // Handle file upload
  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    
    const file = acceptedFiles[0];
    setIsProcessing(true);
    toast.info(`Processing ${file.name}...`);
    
    try {
      const result = await parseFile(file);
      setParseResult(result);
      
      if (result.errors.length > 0) {
        toast.error(result.errors[0]);
      } else if (result.capTable.length > 0 || result.fundsFlow.length > 0) {
        toast.success(`Parsed ${result.metadata.rowsParsed} rows from ${result.metadata.sheetsFound.length} sheet(s)`);
        setCurrentStep('review');
      } else {
        toast.warning('No data could be extracted from the file');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to parse file');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    maxFiles: 1,
  });

  // Load sample deal
  const loadSampleDeal = (deal: SampleDeal) => {
    setSelectedSample(deal);
    
    // Create parse result from sample deal
    const result: ParseResult = {
      capTable: deal.capTable.map((entry, idx) => ({
        id: `cap-${idx}`,
        name: entry.name,
        type: entry.type,
        shareClass: entry.shareClass,
        shares: entry.shares,
        vestedOptions: entry.vestedOptions || 0,
        unvestedOptions: entry.unvestedOptions || 0,
        ownershipPercent: entry.ownershipPercent,
        email: entry.email,
        status: 'verified',
      })),
      fundsFlow: deal.fundsFlow.map((entry, idx) => ({
        id: `flow-${idx}`,
        recipientName: entry.recipientName,
        recipientType: entry.recipientType,
        grossAmount: entry.grossAmount,
        escrowHoldback: entry.escrowHoldback,
        taxWithholding: entry.taxWithholding,
        netAmount: entry.netAmount,
        bankName: entry.bankName,
        status: entry.kycStatus === 'verified' ? 'verified' : 'pending',
      })),
      dealTerms: {
        dealName: deal.name,
        totalConsideration: deal.totalConsideration,
        perSharePrice: deal.perSharePrice,
        closingDate: deal.closingDate,
        escrowPercentage: deal.escrowPercentage,
        escrowPeriodMonths: deal.escrowPeriodMonths,
      },
      warnings: [],
      errors: [],
      metadata: {
        fileName: 'sample_deal.xlsx',
        sheetsFound: ['Cap Table', 'Funds Flow'],
        rowsParsed: deal.capTable.length + deal.fundsFlow.length,
        parseTimestamp: new Date().toISOString(),
      },
    };
    
    setParseResult(result);
    setCurrentStep('review');
    toast.success(`Loaded sample deal: ${deal.name}`);
  };

  // Download sample template
  const downloadSampleTemplate = (deal: SampleDeal) => {
    const { capTableCSV, fundsFlowCSV } = generateCSVFromSampleDeal(deal);
    
    // Create and download cap table CSV
    const capBlob = new Blob([capTableCSV], { type: 'text/csv' });
    const capUrl = URL.createObjectURL(capBlob);
    const capLink = document.createElement('a');
    capLink.href = capUrl;
    capLink.download = `${deal.codeName.replace(/\s+/g, '_')}_cap_table.csv`;
    capLink.click();
    
    // Create and download funds flow CSV
    const flowBlob = new Blob([fundsFlowCSV], { type: 'text/csv' });
    const flowUrl = URL.createObjectURL(flowBlob);
    const flowLink = document.createElement('a');
    flowLink.href = flowUrl;
    flowLink.download = `${deal.codeName.replace(/\s+/g, '_')}_funds_flow.csv`;
    flowLink.click();
    
    toast.success('Sample templates downloaded');
  };

  // Initialize deal from parsed data
  const initializeDeal = () => {
    if (!parseResult) return;
    
    const dealName = parseResult.dealTerms.dealName || selectedSample?.name || 'Trial Deal';
    const totalConsideration = parseResult.dealTerms.totalConsideration || 
      parseResult.fundsFlow.reduce((sum, f) => sum + f.grossAmount, 0);
    const escrowPercentage = parseResult.dealTerms.escrowPercentage || 10;
    const closingDate = parseResult.dealTerms.closingDate || new Date().toISOString().split('T')[0];
    
    let deal = createInitialDealState(dealName, totalConsideration, escrowPercentage, closingDate);
    
    // Add recipients from funds flow
    const recipients = parseResult.fundsFlow.map(f => ({
      name: f.recipientName,
      type: f.recipientType,
      grossAmount: f.grossAmount,
      escrowHoldback: f.escrowHoldback,
      taxWithholding: f.taxWithholding,
      netAmount: f.netAmount,
    }));
    
    deal = addRecipientsToDeal(deal, recipients);
    setDealState(deal);
    setCurrentStep('validate');
    toast.success('Deal initialized successfully');
  };

  // Run validation
  const runDealValidation = () => {
    if (!dealState) return;
    setIsProcessing(true);
    
    setTimeout(() => {
      let updatedDeal = runValidation(dealState);
      updatedDeal = simulateKYCVerification(updatedDeal);
      setDealState(updatedDeal);
      setIsProcessing(false);
      setCurrentStep('execute');
      toast.success('Validation and KYC verification complete');
    }, 1500);
  };

  // Execute deal
  const executeDeal = () => {
    if (!dealState) return;
    setIsProcessing(true);
    
    setTimeout(() => {
      const completedDeal = executePayments(dealState);
      setDealState(completedDeal);
      setIsProcessing(false);
      setCurrentStep('complete');
      toast.success('Deal executed successfully! All payments processed.');
    }, 2000);
  };

  // Auto-play demo
  useEffect(() => {
    if (!autoPlayEnabled) return;
    
    const timer = setTimeout(() => {
      if (currentStep === 'review' && parseResult) {
        initializeDeal();
      } else if (currentStep === 'validate' && dealState) {
        runDealValidation();
      } else if (currentStep === 'execute' && dealState) {
        executeDeal();
      }
    }, 2000);
    
    return () => clearTimeout(timer);
  }, [autoPlayEnabled, currentStep, parseResult, dealState]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                <Zap className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">PIVT Trial Demo</h1>
                <p className="text-sm text-slate-400">Experience the full deal execution workflow</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setCurrentStep('select');
                  setSelectedSample(null);
                  setParseResult(null);
                  setDealState(null);
                }}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Start Over
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => navigate('/trial')}
              >
                Sign Up for Full Access
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="border-b border-slate-800 bg-slate-900/30">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {['select', 'upload', 'review', 'validate', 'execute', 'complete'].map((step, idx) => {
              const stepLabels: Record<string, string> = {
                select: 'Select Data',
                upload: 'Upload',
                review: 'Review',
                validate: 'Validate',
                execute: 'Execute',
                complete: 'Complete',
              };
              const isActive = step === currentStep;
              const isCompleted = ['select', 'upload', 'review', 'validate', 'execute', 'complete'].indexOf(step) < 
                ['select', 'upload', 'review', 'validate', 'execute', 'complete'].indexOf(currentStep);
              
              return (
                <div key={step} className="flex items-center">
                  <div className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg transition-all",
                    isActive && "bg-cyan-500/20 text-cyan-400",
                    isCompleted && "text-green-400",
                    !isActive && !isCompleted && "text-slate-500"
                  )}>
                    <div className={cn(
                      "h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold",
                      isActive && "bg-cyan-500 text-white",
                      isCompleted && "bg-green-500 text-white",
                      !isActive && !isCompleted && "bg-slate-700 text-slate-400"
                    )}>
                      {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                    </div>
                    <span className="text-sm font-medium">{stepLabels[step]}</span>
                  </div>
                  {idx < 5 && <ChevronRight className="h-4 w-4 text-slate-600 mx-2" />}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        {/* Step 1: Select Data Source */}
        {currentStep === 'select' && (
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-white mb-3">Choose Your Data Source</h2>
              <p className="text-slate-400 max-w-2xl mx-auto">
                Upload your own deal data or try one of our sample deals to see PIVT in action.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Upload Option */}
              <Card className="bg-slate-900/50 border-slate-700 hover:border-cyan-500/50 transition-all cursor-pointer group"
                onClick={() => setCurrentStep('upload')}>
                <CardHeader>
                  <div className="h-12 w-12 rounded-lg bg-cyan-500/20 flex items-center justify-center mb-4 group-hover:bg-cyan-500/30 transition-all">
                    <Upload className="h-6 w-6 text-cyan-400" />
                  </div>
                  <CardTitle className="text-white">Upload Your Data</CardTitle>
                  <CardDescription>
                    Import your own cap table, funds flow, or closing documents
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-slate-400">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-400" />
                      Excel (.xlsx, .xls) and CSV files
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-400" />
                      Auto-detection of cap table structure
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-400" />
                      Funds flow parsing
                    </li>
                  </ul>
                </CardContent>
              </Card>

              {/* Sample Deals Option */}
              <Card className="bg-slate-900/50 border-slate-700">
                <CardHeader>
                  <div className="h-12 w-12 rounded-lg bg-purple-500/20 flex items-center justify-center mb-4">
                    <Building2 className="h-6 w-6 text-purple-400" />
                  </div>
                  <CardTitle className="text-white">Try a Sample Deal</CardTitle>
                  <CardDescription>
                    Explore realistic M&A scenarios with pre-loaded data
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {SAMPLE_DEALS.map((deal) => (
                    <div
                      key={deal.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 hover:bg-slate-800 transition-all cursor-pointer group"
                      onClick={() => loadSampleDeal(deal)}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-white text-sm">{deal.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {deal.complexity}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                          <span>{formatCurrency(deal.totalConsideration)}</span>
                          <span>•</span>
                          <span>{deal.capTable.length} shareholders</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            downloadSampleTemplate(deal);
                          }}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Step 2: Upload */}
        {currentStep === 'upload' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-white mb-3">Upload Deal Data</h2>
              <p className="text-slate-400">
                Drag and drop your Excel or CSV file containing cap table or funds flow data
              </p>
            </div>

            <div
              {...getRootProps()}
              className={cn(
                "border-2 border-dashed rounded-xl p-12 text-center transition-all cursor-pointer",
                isDragActive ? "border-cyan-500 bg-cyan-500/10" : "border-slate-700 hover:border-slate-600 bg-slate-900/50"
              )}
            >
              <input {...getInputProps()} />
              <div className="flex flex-col items-center gap-4">
                {isProcessing ? (
                  <>
                    <Loader2 className="h-12 w-12 text-cyan-400 animate-spin" />
                    <p className="text-slate-300">Processing file...</p>
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="h-12 w-12 text-slate-500" />
                    <div>
                      <p className="text-slate-300 font-medium">
                        {isDragActive ? "Drop the file here" : "Drag & drop your file here"}
                      </p>
                      <p className="text-slate-500 text-sm mt-1">or click to browse</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Badge variant="outline">.xlsx</Badge>
                      <Badge variant="outline">.xls</Badge>
                      <Badge variant="outline">.csv</Badge>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex justify-center">
              <Button variant="ghost" onClick={() => setCurrentStep('select')}>
                ← Back to selection
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Review */}
        {currentStep === 'review' && parseResult && (
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">Review Parsed Data</h2>
                <p className="text-slate-400 mt-1">
                  Verify the extracted data before proceeding
                </p>
              </div>
              <Button onClick={initializeDeal} disabled={isProcessing}>
                {isProcessing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
                Initialize Deal
              </Button>
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-4 gap-4">
              <Card className="bg-slate-900/50 border-slate-700">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-cyan-400" />
                    <div>
                      <p className="text-xs text-slate-400">File</p>
                      <p className="text-sm font-medium text-white truncate">{parseResult.metadata.fileName}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-slate-900/50 border-slate-700">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-purple-400" />
                    <div>
                      <p className="text-xs text-slate-400">Cap Table Entries</p>
                      <p className="text-sm font-medium text-white">{parseResult.capTable.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-slate-900/50 border-slate-700">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-3">
                    <DollarSign className="h-5 w-5 text-green-400" />
                    <div>
                      <p className="text-xs text-slate-400">Funds Flow Entries</p>
                      <p className="text-sm font-medium text-white">{parseResult.fundsFlow.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-slate-900/50 border-slate-700">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-5 w-5 text-amber-400" />
                    <div>
                      <p className="text-xs text-slate-400">Total Consideration</p>
                      <p className="text-sm font-medium text-white">
                        {formatCurrency(parseResult.dealTerms.totalConsideration || 
                          parseResult.fundsFlow.reduce((sum, f) => sum + f.grossAmount, 0))}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Warnings */}
            {parseResult.warnings.length > 0 && (
              <Alert className="bg-amber-500/10 border-amber-500/30">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                <AlertTitle className="text-amber-400">Parsing Warnings</AlertTitle>
                <AlertDescription className="text-amber-200/80">
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    {parseResult.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {/* Data Tables */}
            <Tabs defaultValue="funds_flow" className="space-y-4">
              <TabsList className="bg-slate-800">
                <TabsTrigger value="funds_flow">Funds Flow ({parseResult.fundsFlow.length})</TabsTrigger>
                <TabsTrigger value="cap_table">Cap Table ({parseResult.capTable.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="funds_flow">
                <Card className="bg-slate-900/50 border-slate-700">
                  <ScrollArea className="h-[400px]">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-slate-700">
                          <TableHead className="text-slate-400">Recipient</TableHead>
                          <TableHead className="text-slate-400">Type</TableHead>
                          <TableHead className="text-slate-400 text-right">Gross</TableHead>
                          <TableHead className="text-slate-400 text-right">Escrow</TableHead>
                          <TableHead className="text-slate-400 text-right">Tax</TableHead>
                          <TableHead className="text-slate-400 text-right">Net</TableHead>
                          <TableHead className="text-slate-400">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parseResult.fundsFlow.map((entry) => (
                          <TableRow key={entry.id} className="border-slate-800">
                            <TableCell className="font-medium text-white">{entry.recipientName}</TableCell>
                            <TableCell className="text-slate-400">{entry.recipientType}</TableCell>
                            <TableCell className="text-right text-white">{formatCurrency(entry.grossAmount)}</TableCell>
                            <TableCell className="text-right text-amber-400">{formatCurrency(entry.escrowHoldback)}</TableCell>
                            <TableCell className="text-right text-red-400">{formatCurrency(entry.taxWithholding)}</TableCell>
                            <TableCell className="text-right text-green-400">{formatCurrency(entry.netAmount)}</TableCell>
                            <TableCell>
                              <Badge variant={entry.status === 'verified' ? 'default' : 'secondary'}>
                                {entry.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </Card>
              </TabsContent>

              <TabsContent value="cap_table">
                <Card className="bg-slate-900/50 border-slate-700">
                  <ScrollArea className="h-[400px]">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-slate-700">
                          <TableHead className="text-slate-400">Name</TableHead>
                          <TableHead className="text-slate-400">Type</TableHead>
                          <TableHead className="text-slate-400">Share Class</TableHead>
                          <TableHead className="text-slate-400 text-right">Shares</TableHead>
                          <TableHead className="text-slate-400 text-right">Ownership %</TableHead>
                          <TableHead className="text-slate-400">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parseResult.capTable.map((entry) => (
                          <TableRow key={entry.id} className="border-slate-800">
                            <TableCell className="font-medium text-white">{entry.name}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="capitalize">{entry.type}</Badge>
                            </TableCell>
                            <TableCell className="text-slate-400">{entry.shareClass}</TableCell>
                            <TableCell className="text-right text-white">{entry.shares.toLocaleString()}</TableCell>
                            <TableCell className="text-right text-cyan-400">{entry.ownershipPercent.toFixed(2)}%</TableCell>
                            <TableCell>
                              <Badge variant={entry.status === 'verified' ? 'default' : 'secondary'}>
                                {entry.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}

        {/* Step 4: Validate */}
        {currentStep === 'validate' && dealState && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">Validation & KYC</h2>
                <p className="text-slate-400 mt-1">
                  Verifying data integrity and recipient identity
                </p>
              </div>
              <Button onClick={runDealValidation} disabled={isProcessing}>
                {isProcessing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Shield className="h-4 w-4 mr-2" />}
                Run Validation
              </Button>
            </div>

            {/* Deal Summary */}
            <Card className="bg-slate-900/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">{dealState.name}</CardTitle>
                <CardDescription>Deal ID: {dealState.id}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-slate-400">Total Consideration</p>
                    <p className="text-lg font-bold text-white">{formatCurrency(dealState.totalConsideration)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Escrow</p>
                    <p className="text-lg font-bold text-amber-400">{formatCurrency(dealState.escrowAmount)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Recipients</p>
                    <p className="text-lg font-bold text-white">{dealState.recipients.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Status</p>
                    <Badge className="mt-1">{dealState.status}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Validation Results */}
            {dealState.validationResults.length > 0 && (
              <Card className="bg-slate-900/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white text-lg">Validation Results</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {dealState.validationResults.map((result) => (
                    <Alert
                      key={result.id}
                      className={cn(
                        result.type === 'error' && "bg-red-500/10 border-red-500/30",
                        result.type === 'warning' && "bg-amber-500/10 border-amber-500/30",
                        result.type === 'info' && "bg-blue-500/10 border-blue-500/30"
                      )}
                    >
                      {result.type === 'error' && <AlertCircle className="h-4 w-4 text-red-400" />}
                      {result.type === 'warning' && <AlertTriangle className="h-4 w-4 text-amber-400" />}
                      <AlertDescription className={cn(
                        result.type === 'error' && "text-red-200",
                        result.type === 'warning' && "text-amber-200",
                        result.type === 'info' && "text-blue-200"
                      )}>
                        {result.message}
                      </AlertDescription>
                    </Alert>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Step 5: Execute */}
        {currentStep === 'execute' && dealState && (
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">Execute Deal</h2>
                <p className="text-slate-400 mt-1">
                  Ready to process {dealState.recipients.length} payments
                </p>
              </div>
              <Button onClick={executeDeal} disabled={isProcessing} className="bg-green-600 hover:bg-green-700">
                {isProcessing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
                Execute Payments
              </Button>
            </div>

            {/* Funds Flow Summary */}
            <div className="grid grid-cols-4 gap-4">
              <Card className="bg-slate-900/50 border-slate-700">
                <CardContent className="pt-4">
                  <p className="text-xs text-slate-400">Total Gross</p>
                  <p className="text-xl font-bold text-white">{formatCurrency(dealState.fundsFlow.totalGross)}</p>
                </CardContent>
              </Card>
              <Card className="bg-slate-900/50 border-slate-700">
                <CardContent className="pt-4">
                  <p className="text-xs text-slate-400">Escrow Holdback</p>
                  <p className="text-xl font-bold text-amber-400">{formatCurrency(dealState.fundsFlow.totalEscrow)}</p>
                </CardContent>
              </Card>
              <Card className="bg-slate-900/50 border-slate-700">
                <CardContent className="pt-4">
                  <p className="text-xs text-slate-400">Tax Withholding</p>
                  <p className="text-xl font-bold text-red-400">{formatCurrency(dealState.fundsFlow.totalTax)}</p>
                </CardContent>
              </Card>
              <Card className="bg-slate-900/50 border-slate-700">
                <CardContent className="pt-4">
                  <p className="text-xs text-slate-400">Net to Disburse</p>
                  <p className="text-xl font-bold text-green-400">{formatCurrency(dealState.fundsFlow.totalNet)}</p>
                </CardContent>
              </Card>
            </div>

            {/* Recipients Table */}
            <Card className="bg-slate-900/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-lg">Payment Queue</CardTitle>
              </CardHeader>
              <ScrollArea className="h-[350px]">
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-700">
                      <TableHead className="text-slate-400">Recipient</TableHead>
                      <TableHead className="text-slate-400">KYC</TableHead>
                      <TableHead className="text-slate-400">Bank</TableHead>
                      <TableHead className="text-slate-400 text-right">Net Amount</TableHead>
                      <TableHead className="text-slate-400">Payment Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dealState.recipients.map((recipient) => (
                      <TableRow key={recipient.id} className="border-slate-800">
                        <TableCell className="font-medium text-white">{recipient.name}</TableCell>
                        <TableCell>
                          <Badge variant={recipient.kycStatus === 'verified' ? 'default' : 'secondary'}>
                            {recipient.kycStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {recipient.bankVerified ? (
                            <CheckCircle2 className="h-4 w-4 text-green-400" />
                          ) : (
                            <AlertCircle className="h-4 w-4 text-amber-400" />
                          )}
                        </TableCell>
                        <TableCell className="text-right text-green-400">{formatCurrency(recipient.netAmount)}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{recipient.paymentStatus}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </Card>
          </div>
        )}

        {/* Step 6: Complete */}
        {currentStep === 'complete' && dealState && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="text-center py-8">
              <div className="h-20 w-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="h-10 w-10 text-green-400" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-3">Deal Completed Successfully!</h2>
              <p className="text-slate-400 max-w-xl mx-auto">
                All {dealState.recipients.length} payments have been processed. 
                Total disbursed: {formatCurrency(dealState.fundsFlow.totalNet)}
              </p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-4">
              <Card className="bg-green-500/10 border-green-500/30">
                <CardContent className="pt-6 text-center">
                  <DollarSign className="h-8 w-8 text-green-400 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-white">{formatCurrency(dealState.fundsFlow.totalNet)}</p>
                  <p className="text-sm text-green-400">Total Disbursed</p>
                </CardContent>
              </Card>
              <Card className="bg-cyan-500/10 border-cyan-500/30">
                <CardContent className="pt-6 text-center">
                  <Users className="h-8 w-8 text-cyan-400 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-white">{dealState.recipients.length}</p>
                  <p className="text-sm text-cyan-400">Recipients Paid</p>
                </CardContent>
              </Card>
              <Card className="bg-purple-500/10 border-purple-500/30">
                <CardContent className="pt-6 text-center">
                  <Clock className="h-8 w-8 text-purple-400 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-white">
                    {Math.round((new Date().getTime() - new Date(dealState.createdAt).getTime()) / 1000)}s
                  </p>
                  <p className="text-sm text-purple-400">Time to Complete</p>
                </CardContent>
              </Card>
            </div>

            {/* Audit Log */}
            <Card className="bg-slate-900/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-lg">Audit Trail</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[200px]">
                  <div className="space-y-3">
                    {dealState.auditLog.map((entry) => (
                      <div key={entry.id} className="flex items-start gap-3 text-sm">
                        <div className="h-2 w-2 rounded-full bg-cyan-400 mt-2" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-white">{entry.action}</span>
                            <span className="text-xs text-slate-500">
                              {new Date(entry.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-slate-400">{entry.details}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* CTA */}
            <div className="flex justify-center gap-4 pt-4">
              <Button variant="outline" onClick={() => {
                setCurrentStep('select');
                setSelectedSample(null);
                setParseResult(null);
                setDealState(null);
              }}>
                Try Another Deal
              </Button>
              <Button onClick={() => navigate('/trial')}>
                Sign Up for Full Access
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
