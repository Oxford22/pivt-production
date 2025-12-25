import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertCircle, CheckCircle, FileText, Mail, Copy, Sparkles, Check } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

interface DemoOCRUploadProps {
  deal: any; // Replace with your deal type
  onDiscrepancyCreated?: () => void;
}

type ValidationResult = {
  field: string;
  expected: string | number;
  provided: string | number;
  passed: boolean;
  severity?: 'High' | 'Med' | 'Low';
};

type OCRValidationResults = {
  docType: string;
  fileName: string;
  party: string;
  validations: ValidationResult[];
  passed: boolean;
  confidence: Record<string, number>;
};

type ProcessingStep = 'upload' | 'extract' | 'validate' | 'results';

// Helper functions
const safeCurrency = (value: string | number): string => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(num);
};

const toNumber = (value: string | number | null | undefined): number => {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  const cleaned = value.toString().replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

// Sample OCR data - different document types
const ocrSamples = {
  wireLetter_Correct: {
    doc_type: 'Wire Letter',
    file_name: 'Wire_Letter_Correct.pdf',
    party_name: 'Acme Corp',
    amount: 50000000,
    routing: '021000021',
    account_number_masked: '****1234',
    bank_name: 'JPMorgan Chase',
    signature_present: true,
    date: '2025-11-20',
    confidence: {
      party_name: 0.98,
      amount: 0.96,
      routing: 0.99,
      bank_name: 0.97,
      signature_present: 0.95,
      date: 0.94
    }
  },
  wireLetter_AmountMismatch: {
    doc_type: 'Wire Letter',
    file_name: 'Wire_Letter_Amount_Issue.pdf',
    party_name: 'Acme Corp',
    amount: 45000000,
    routing: '021000021',
    account_number_masked: '****1234',
    bank_name: 'JPMorgan Chase',
    signature_present: true,
    date: '2025-11-20',
    confidence: {
      party_name: 0.98,
      amount: 0.92,
      routing: 0.99,
      bank_name: 0.97,
      signature_present: 0.95,
      date: 0.94
    }
  },
  bankStatement_Correct: {
    doc_type: 'Bank Statement',
    file_name: 'Bank_Statement_Q3_2025.pdf',
    party_name: 'Tech Merger LLC',
    account_number_masked: '****5678',
    bank_name: 'Bank of America',
    statement_date: '2025-09-30',
    ending_balance: 75500000,
    account_type: 'Business Checking',
    confidence: {
      party_name: 0.96,
      account_number_masked: 0.98,
      bank_name: 0.99,
      ending_balance: 0.94,
      statement_date: 0.97
    }
  },
  contract_Correct: {
    doc_type: 'Purchase Agreement',
    file_name: 'Purchase_Agreement_Final.pdf',
    party_buyer: 'Retail Acquisition Partners',
    party_seller: 'Legacy Retail Corp',
    contract_date: '2026-01-10',
    purchase_price: 25000000,
    closing_date: '2026-01-10',
    signatures_present: true,
    pages: 47,
    confidence: {
      party_buyer: 0.97,
      party_seller: 0.96,
      purchase_price: 0.95,
      closing_date: 0.98,
      signatures_present: 0.93
    }
  },
  taxForm_W9: {
    doc_type: 'Tax Form W-9',
    file_name: 'W9_Vendor_2025.pdf',
    party_name: 'Acme Corp',
    tax_id: '***-**-1234',
    business_name: 'Acme Corporation',
    entity_type: 'Corporation',
    address: '123 Main St, New York, NY 10001',
    signature_present: true,
    date: '2025-10-15',
    confidence: {
      party_name: 0.98,
      tax_id: 0.96,
      business_name: 0.99,
      entity_type: 0.97,
      signature_present: 0.94
    }
  },
  taxForm_K1: {
    doc_type: 'Tax Form K-1',
    file_name: 'K1_Partnership_2024.pdf',
    party_name: 'Tech Merger LLC',
    tax_year: 2024,
    partner_share_percentage: 15.5,
    ordinary_income: 2500000,
    capital_gains: 1200000,
    confidence: {
      party_name: 0.95,
      tax_year: 0.99,
      partner_share_percentage: 0.93,
      ordinary_income: 0.91
    }
  }
};

export function DemoOCRUpload({ deal, onDiscrepancyCreated }: DemoOCRUploadProps) {
  const navigate = useNavigate();
  const [selectedSample, setSelectedSample] = useState<string>('');
  const [processing, setProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState<ProcessingStep | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Set<ProcessingStep>>(new Set());
  const [results, setResults] = useState<OCRValidationResults | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [outreachDraft, setOutreachDraft] = useState<string>('');
  const [showOutreach, setShowOutreach] = useState(false);
  const [createdDiscrepancyIds, setCreatedDiscrepancyIds] = useState<string[]>([]);

  const validateOCRSample = (sample: any, deal: any): OCRValidationResults => {
    const validations: ValidationResult[] = [];
    const docType = sample.doc_type;

    // Wire Letter Validation
    if (docType === 'Wire Letter') {
      const sampleAmount = toNumber(sample.amount);
      const dealAmount = toNumber(deal.total_consideration || deal.transaction_value || 50000000);
      const amountDiff = Math.abs(sampleAmount - dealAmount);
      const amountTolerance = dealAmount * 0.05;
      
      validations.push({
        field: 'Wire Amount',
        expected: dealAmount,
        provided: sampleAmount,
        passed: amountDiff <= amountTolerance,
        severity: 'High'
      });

      if (!sample.signature_present) {
        validations.push({
          field: 'Authorized Signature',
          expected: 'Present',
          provided: 'Missing',
          passed: false,
          severity: 'High'
        });
      }

      if (!sample.routing || sample.routing.length < 9) {
        validations.push({
          field: 'Routing Number',
          expected: '9 digits',
          provided: sample.routing || 'Missing',
          passed: false,
          severity: 'High'
        });
      }

      if (!sample.bank_name) {
        validations.push({
          field: 'Bank Name',
          expected: 'Present',
          provided: 'Missing',
          passed: false,
          severity: 'Med'
        });
      }
    }

    // Bank Statement Validation
    if (docType === 'Bank Statement') {
      if (!sample.ending_balance) {
        validations.push({
          field: 'Ending Balance',
          expected: 'Present',
          provided: 'Missing',
          passed: false,
          severity: 'High'
        });
      }

      if (!sample.statement_date) {
        validations.push({
          field: 'Statement Date',
          expected: 'Present',
          provided: 'Missing',
          passed: false,
          severity: 'Med'
        });
      }

      if (!sample.account_number_masked) {
        validations.push({
          field: 'Account Number',
          expected: 'Present',
          provided: 'Missing',
          passed: false,
          severity: 'High'
        });
      }

      if (!sample.bank_name) {
        validations.push({
          field: 'Bank Name',
          expected: 'Present',
          provided: 'Missing',
          passed: false,
          severity: 'Med'
        });
      }
    }

    // Purchase Agreement Validation
    if (docType === 'Purchase Agreement') {
      const sampleAmount = toNumber(sample.purchase_price);
      const dealAmount = toNumber(deal.total_consideration || 25000000);
      const amountDiff = Math.abs(sampleAmount - dealAmount);
      const amountTolerance = dealAmount * 0.02; // Tighter tolerance for contracts
      
      validations.push({
        field: 'Purchase Price',
        expected: dealAmount,
        provided: sampleAmount,
        passed: amountDiff <= amountTolerance,
        severity: 'High'
      });

      if (!sample.signatures_present) {
        validations.push({
          field: 'Party Signatures',
          expected: 'All parties signed',
          provided: 'Missing signatures',
          passed: false,
          severity: 'High'
        });
      }

      // Validate closing date matches
      const dealClosingDate = deal.closing_date || '2026-01-10';
      if (sample.closing_date !== dealClosingDate) {
        validations.push({
          field: 'Closing Date',
          expected: dealClosingDate,
          provided: sample.closing_date,
          passed: false,
          severity: 'High'
        });
      }

      if (!sample.party_buyer || !sample.party_seller) {
        validations.push({
          field: 'Party Names',
          expected: 'Buyer and Seller identified',
          provided: 'Missing party information',
          passed: false,
          severity: 'High'
        });
      }
    }

    // Tax Form W-9 Validation
    if (docType === 'Tax Form W-9') {
      if (!sample.tax_id) {
        validations.push({
          field: 'Tax ID (EIN/SSN)',
          expected: 'Present',
          provided: 'Missing',
          passed: false,
          severity: 'High'
        });
      }

      if (!sample.business_name) {
        validations.push({
          field: 'Business Name',
          expected: 'Present',
          provided: 'Missing',
          passed: false,
          severity: 'High'
        });
      }

      if (!sample.signature_present) {
        validations.push({
          field: 'Signature',
          expected: 'Signed under penalties of perjury',
          provided: 'Missing',
          passed: false,
          severity: 'High'
        });
      }

      if (!sample.entity_type) {
        validations.push({
          field: 'Entity Classification',
          expected: 'Selected',
          provided: 'Not specified',
          passed: false,
          severity: 'Med'
        });
      }
    }

    // Tax Form K-1 Validation
    if (docType === 'Tax Form K-1') {
      if (!sample.tax_year) {
        validations.push({
          field: 'Tax Year',
          expected: 'Present',
          provided: 'Missing',
          passed: false,
          severity: 'High'
        });
      }

      if (!sample.partner_share_percentage) {
        validations.push({
          field: 'Partner Share %',
          expected: 'Present',
          provided: 'Missing',
          passed: false,
          severity: 'High'
        });
      }

      if (sample.ordinary_income === undefined && sample.capital_gains === undefined) {
        validations.push({
          field: 'Income Information',
          expected: 'Ordinary income or capital gains',
          provided: 'Missing',
          passed: false,
          severity: 'High'
        });
      }
    }

    return {
      docType: sample.doc_type,
      fileName: sample.file_name,
      party: sample.party_name || sample.party_buyer || 'Unknown',
      validations,
      passed: validations.every(v => v.passed),
      confidence: sample.confidence
    };
  };

  const handleProcessOCR = async () => {
    if (!selectedSample) {
      toast.error('Please select an OCR sample');
      return;
    }

    setProcessing(true);
    setResults(null);
    setCompletedSteps(new Set());
    setCreatedDiscrepancyIds([]);

    const steps: ProcessingStep[] = ['upload', 'extract', 'validate', 'results'];
    
    for (const step of steps) {
      setCurrentStep(step);
      await new Promise(resolve => setTimeout(resolve, 400));
      setCompletedSteps(prev => new Set([...prev, step]));
    }

    const sample = ocrSamples[selectedSample as keyof typeof ocrSamples];
    const validationResults = validateOCRSample(sample, deal);

    setResults(validationResults);
    setShowResults(true);
    setProcessing(false);

    // Save validation to database
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && deal.id) {
        const { error } = await supabase.from('document_validations').insert({
          deal_id: deal.id,
          document_type: validationResults.docType,
          file_name: validationResults.fileName,
          uploaded_by: user.id,
          validation_passed: validationResults.passed,
          total_checks: validationResults.validations.length,
          failed_checks: validationResults.validations.filter(v => !v.passed).length,
          validation_results: {
            validations: validationResults.validations,
            party: validationResults.party
          },
          confidence_scores: validationResults.confidence,
          resolution_status: validationResults.passed ? 'resolved' : 'pending'
        });

        if (error) {
          console.error('Failed to save validation:', error);
        }
      }
    } catch (error) {
      console.error('Error saving validation:', error);
    }

    if (!validationResults.passed) {
      toast.error('Document validation failed - discrepancies detected');
      onDiscrepancyCreated?.();
    } else {
      toast.success('Document validated successfully!');
    }
  };

  const getConfidenceBadge = (score: number) => {
    if (score >= 0.95) return <Badge variant="outline" className="bg-success/10 text-success border-success/20">High</Badge>;
    if (score >= 0.80) return <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20">Med</Badge>;
    return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">Low</Badge>;
  };

  const generateOutreach = () => {
    if (!results) return;
    const failures = results.validations.filter(v => !v.passed);
    let body = `Dear ${results.party},\n\nWe've reviewed your submitted ${results.docType} and found the following discrepancies:\n\n`;
    failures.forEach((f, idx) => {
      body += `${idx + 1}. ${f.field}: Expected ${safeCurrency(f.expected)}, but received ${safeCurrency(f.provided)}\n`;
    });
    body += `\nPlease submit a corrected document at your earliest convenience.\n\nThank you,\nYour Team`;
    setOutreachDraft(body);
    setShowOutreach(true);
  };

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <CardTitle>Demo OCR Upload</CardTitle>
        </div>
        <CardDescription>Test the Document AI pipeline with sample documents</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Select value={selectedSample} onValueChange={setSelectedSample}>
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="Choose a demo document..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="wireLetter_Correct">✅ Wire Letter — $50M (Valid)</SelectItem>
              <SelectItem value="wireLetter_AmountMismatch">⚠️ Wire Letter — $45M (Amount Issue)</SelectItem>
              <SelectItem value="bankStatement_Correct">✅ Bank Statement — Tech Merger LLC</SelectItem>
              <SelectItem value="contract_Correct">✅ Purchase Agreement — $25M</SelectItem>
              <SelectItem value="taxForm_W9">✅ Tax Form W-9 — Acme Corp</SelectItem>
              <SelectItem value="taxForm_K1">✅ Tax Form K-1 — 2024</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleProcessOCR} disabled={!selectedSample || processing}>
            {processing ? 'Processing...' : 'Run OCR'}
          </Button>
        </div>

        {processing && (
          <div className="space-y-3 pt-4">
            {['upload', 'extract', 'validate', 'results'].map((step, idx) => (
              <div key={step} className="flex items-center gap-3">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all",
                  completedSteps.has(step as ProcessingStep) 
                    ? "bg-success/20 border-success" 
                    : currentStep === step 
                    ? "bg-primary/20 border-primary animate-pulse" 
                    : "bg-muted border-muted-foreground/20"
                )}>
                  {completedSteps.has(step as ProcessingStep) && <Check className="w-4 h-4 text-success" />}
                  {!completedSteps.has(step as ProcessingStep) && currentStep !== step && <span className="text-xs">{idx + 1}</span>}
                </div>
                <span className="capitalize font-medium">{step}</span>
              </div>
            ))}
          </div>
        )}

        {showResults && results && (
          <div className="space-y-4 pt-4 border-t">
            {/* Document Type Badge */}
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                {results.docType}
              </Badge>
              <span className="text-sm text-muted-foreground">•</span>
              <span className="text-sm text-muted-foreground">{results.party}</span>
            </div>

            {results.passed ? (
              <div className="flex items-center gap-2 p-3 bg-success/10 border border-success/20 rounded">
                <CheckCircle className="w-5 h-5 text-success" />
                <span className="text-success font-medium">All good — no issues found</span>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded">
                  <AlertCircle className="w-5 h-5 text-destructive" />
                  <span className="text-destructive font-medium">
                    Mismatches found ({results.validations.filter(v => !v.passed).length})
                  </span>
                </div>
                {results.validations.filter(v => !v.passed).map((v, idx) => (
                  <div key={idx} className="p-3 border rounded space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{v.field}</div>
                      {v.severity && (
                        <Badge 
                          variant="outline" 
                          className={cn(
                            v.severity === 'High' && "bg-destructive/10 text-destructive border-destructive/20",
                            v.severity === 'Med' && "bg-warning/10 text-warning border-warning/20",
                            v.severity === 'Low' && "bg-muted text-muted-foreground border-border"
                          )}
                        >
                          {v.severity}
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Expected: {typeof v.expected === 'number' ? safeCurrency(v.expected) : v.expected}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Provided: {typeof v.provided === 'number' ? safeCurrency(v.provided) : v.provided}
                    </div>
                  </div>
                ))}
                <Button onClick={generateOutreach} variant="outline">
                  <Mail className="w-4 w-4 mr-2" />
                  Generate Outreach
                </Button>
              </div>
            )}

            {/* Confidence Scores */}
            <div className="pt-4 border-t">
              <div className="text-sm font-medium mb-3">Field Confidence Scores</div>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(results.confidence).map(([field, score]) => (
                  <div key={field} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                    <span className="text-sm capitalize">{field.replace(/_/g, ' ')}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{(score * 100).toFixed(0)}%</span>
                      {getConfidenceBadge(score)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <Dialog open={showOutreach} onOpenChange={setShowOutreach}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Draft Outreach Email</DialogTitle>
              <DialogDescription>Copy this draft to send to the party</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <pre className="p-4 bg-muted rounded text-sm whitespace-pre-wrap">{outreachDraft}</pre>
              <Button onClick={() => { navigator.clipboard.writeText(outreachDraft); toast.success('Copied to clipboard'); }}>
                <Copy className="w-4 h-4 mr-2" />
                Copy to Clipboard
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
