import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, FileCheck, Building2, DollarSign, Users, Calendar, AlertTriangle, CheckCircle2, XCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AppLayout } from "@/components/AppLayout";
import { cn } from "@/lib/utils";

interface ExtractionResult {
  fileName: string;
  documentType: string;
  confidence: number;
  fieldsExtracted: number;
  extractedData: any;
  timestamp: string;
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

const formatCurrency = (value: number) => {
  if (value >= 1000000000) return `$${(value / 1000000000).toFixed(1)}B`;
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
};

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'critical': return 'bg-red-500/20 text-red-400 border-red-500/30';
    case 'high': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
    case 'medium': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    case 'low': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    default: return 'bg-muted text-muted-foreground';
  }
};

const ExtractionResults = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dealId = searchParams.get('dealId') || 'latest';
  
  const [results, setResults] = useState<ExtractionResult[]>([]);
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([]);
  const [dealName, setDealName] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadResults();
  }, [dealId]);

  const loadResults = () => {
    setLoading(true);
    try {
      // Load from localStorage
      const storedResults = localStorage.getItem(`pivt_extraction_${dealId}`);
      const storedDiscrepancies = localStorage.getItem(`pivt_discrepancies_${dealId}`);
      const storedDealName = localStorage.getItem(`pivt_deal_name_${dealId}`);

      if (storedResults) {
        setResults(JSON.parse(storedResults));
      }
      if (storedDiscrepancies) {
        setDiscrepancies(JSON.parse(storedDiscrepancies));
      }
      if (storedDealName) {
        setDealName(storedDealName);
      }

      // Also check for 'latest' results
      if (!storedResults) {
        const latestResults = localStorage.getItem('pivt_extraction_latest');
        const latestDiscrepancies = localStorage.getItem('pivt_discrepancies_latest');
        const latestDealName = localStorage.getItem('pivt_deal_name_latest');
        
        if (latestResults) setResults(JSON.parse(latestResults));
        if (latestDiscrepancies) setDiscrepancies(JSON.parse(latestDiscrepancies));
        if (latestDealName) setDealName(latestDealName);
      }
    } catch (error) {
      console.error('Error loading results:', error);
    }
    setLoading(false);
  };

  const getDealSummary = () => {
    let summary = {
      dealName: dealName || 'Unknown Deal',
      targetCompany: '',
      buyerName: '',
      purchasePrice: 0,
      closingDate: '',
      totalRecipients: 0,
      totalParties: 0,
    };

    results.forEach(result => {
      const data = result.extractedData;
      if (data?.dealMetadata) {
        if (data.dealMetadata.dealName) summary.dealName = data.dealMetadata.dealName;
        if (data.dealMetadata.targetCompany) summary.targetCompany = data.dealMetadata.targetCompany;
        if (data.dealMetadata.buyerName) summary.buyerName = data.dealMetadata.buyerName;
        if (data.dealMetadata.purchasePrice) summary.purchasePrice = data.dealMetadata.purchasePrice;
        if (data.dealMetadata.closingDate) summary.closingDate = data.dealMetadata.closingDate;
      }
      if (data?.recipients) summary.totalRecipients += data.recipients.length;
      if (data?.parties) summary.totalParties += data.parties.length;
    });

    return summary;
  };

  const summary = getDealSummary();
  const criticalCount = discrepancies.filter(d => d.severity === 'critical').length;
  const highCount = discrepancies.filter(d => d.severity === 'high').length;

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-96">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (results.length === 0) {
    return (
      <AppLayout>
        <div className="max-w-5xl mx-auto px-6 py-8">
          <Button variant="ghost" size="sm" onClick={() => navigate("/new-deal")} className="mb-6">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to New Deal
          </Button>
          
          <Card className="border-muted">
            <CardContent className="py-12 text-center">
              <FileCheck className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h2 className="text-xl font-semibold mb-2">No Extraction Results</h2>
              <p className="text-muted-foreground mb-4">
                Upload and process documents to see extraction results here.
              </p>
              <Button onClick={() => navigate("/new-deal")}>
                Upload Documents
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/new-deal")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold">{summary.dealName}</h1>
              <p className="text-muted-foreground">AI Extraction Results</p>
            </div>
          </div>
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            {results.length} Documents Processed
          </Badge>
        </div>

        {/* Discrepancy Alert */}
        {discrepancies.length > 0 && (
          <Card className={cn(
            "border-l-4",
            criticalCount > 0 ? "border-l-red-500 bg-red-500/5" : 
            highCount > 0 ? "border-l-orange-500 bg-orange-500/5" : 
            "border-l-yellow-500 bg-yellow-500/5"
          )}>
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className={cn(
                  "h-5 w-5",
                  criticalCount > 0 ? "text-red-400" : 
                  highCount > 0 ? "text-orange-400" : "text-yellow-400"
                )} />
                <div>
                  <p className="font-medium">
                    {discrepancies.length} Discrepancies Detected
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {criticalCount > 0 && `${criticalCount} critical`}
                    {criticalCount > 0 && highCount > 0 && ', '}
                    {highCount > 0 && `${highCount} high priority`}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Deal Summary */}
        <Card className="border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 to-transparent">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 text-emerald-400">
              <Building2 className="h-5 w-5" />
              Deal Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {summary.purchasePrice > 0 && (
                <div className="p-4 bg-background/50 rounded-lg border border-emerald-500/20">
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <DollarSign className="h-4 w-4" />
                    <span className="text-xs font-medium">Purchase Price</span>
                  </div>
                  <p className="text-xl font-bold">{formatCurrency(summary.purchasePrice)}</p>
                </div>
              )}
              {summary.closingDate && (
                <div className="p-4 bg-background/50 rounded-lg border border-emerald-500/20">
                  <div className="flex items-center gap-2 text-emerald-400 mb-1">
                    <Calendar className="h-4 w-4" />
                    <span className="text-xs font-medium">Closing Date</span>
                  </div>
                  <p className="text-lg font-bold">{summary.closingDate}</p>
                </div>
              )}
              <div className="p-4 bg-background/50 rounded-lg border border-emerald-500/20">
                <div className="flex items-center gap-2 text-emerald-400 mb-1">
                  <Users className="h-4 w-4" />
                  <span className="text-xs font-medium">Recipients</span>
                </div>
                <p className="text-xl font-bold">{summary.totalRecipients}</p>
              </div>
              <div className="p-4 bg-background/50 rounded-lg border border-emerald-500/20">
                <div className="flex items-center gap-2 text-emerald-400 mb-1">
                  <Users className="h-4 w-4" />
                  <span className="text-xs font-medium">Parties</span>
                </div>
                <p className="text-xl font-bold">{summary.totalParties}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
              {summary.targetCompany && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Target:</span>
                  <span className="font-medium">{summary.targetCompany}</span>
                </div>
              )}
              {summary.buyerName && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Buyer:</span>
                  <span className="font-medium">{summary.buyerName}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Document Results */}
        <div className="grid gap-4">
          <h2 className="text-lg font-semibold">Document Extractions</h2>
          {results.map((result, index) => (
            <Card key={index} className="border-border">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-medium flex items-center gap-2">
                    <FileCheck className="h-4 w-4 text-emerald-400" />
                    {result.fileName}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {result.documentType}
                    </Badge>
                    <Badge className={cn(
                      "text-xs",
                      result.confidence >= 90 ? "bg-emerald-500/20 text-emerald-400" :
                      result.confidence >= 70 ? "bg-yellow-500/20 text-yellow-400" :
                      "bg-red-500/20 text-red-400"
                    )}>
                      {result.confidence}% confidence
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">
                  {result.fieldsExtracted} fields extracted
                </div>
                
                {/* Show extracted data preview */}
                {result.extractedData && (
                  <div className="mt-3 p-3 bg-muted/30 rounded-lg text-sm">
                    <pre className="overflow-auto max-h-48 text-xs">
                      {JSON.stringify(result.extractedData, null, 2)}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Discrepancies */}
        {discrepancies.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-400" />
              Discrepancies ({discrepancies.length})
            </h2>
            {discrepancies.map((discrepancy) => (
              <Card key={discrepancy.id} className={cn(
                "border-l-4",
                discrepancy.severity === 'critical' ? "border-l-red-500" :
                discrepancy.severity === 'high' ? "border-l-orange-500" :
                discrepancy.severity === 'medium' ? "border-l-yellow-500" :
                "border-l-blue-500"
              )}>
                <CardContent className="py-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge className={getSeverityColor(discrepancy.severity)}>
                        {discrepancy.severity.toUpperCase()}
                      </Badge>
                      <span className="font-medium">{discrepancy.field}</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{discrepancy.description}</p>
                  <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                    <div className="p-2 bg-muted/30 rounded">
                      <p className="text-xs text-muted-foreground">{discrepancy.source1.document}</p>
                      <p className="font-mono">{discrepancy.source1.value}</p>
                    </div>
                    <div className="p-2 bg-muted/30 rounded">
                      <p className="text-xs text-muted-foreground">{discrepancy.source2.document}</p>
                      <p className="font-mono">{discrepancy.source2.value}</p>
                    </div>
                  </div>
                  <p className="text-xs text-emerald-400">
                    💡 {discrepancy.recommendation}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default ExtractionResults;
