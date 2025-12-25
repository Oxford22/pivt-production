// /src/pages/credit/import/CreditImportWizard.tsx
// Multi-step import wizard for Private Credit data

import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Upload, FileSpreadsheet, CheckCircle, AlertCircle, 
  ArrowRight, ArrowLeft, Download, Loader2, X,
  Building2, TrendingUp, Calculator, DollarSign
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';

type ImportType = 'portfolio' | 'financials' | 'covenants' | 'borrowing_base';

interface ImportTypeOption {
  id: ImportType;
  title: string;
  description: string;
  icon: React.ReactNode;
  templateFile: string;
}

const IMPORT_TYPES: ImportTypeOption[] = [
  {
    id: 'portfolio',
    title: 'Import Portfolio',
    description: 'Bulk import multiple credit facilities from Excel/CSV',
    icon: <Building2 className="h-8 w-8" />,
    templateFile: 'portfolio_template.csv',
  },
  {
    id: 'financials',
    title: 'Import Historical Financials',
    description: 'Upload multiple quarters of financial statements for a facility',
    icon: <TrendingUp className="h-8 w-8" />,
    templateFile: 'financials_template.csv',
  },
  {
    id: 'covenants',
    title: 'Import Covenant History',
    description: 'Import historical covenant test results',
    icon: <Calculator className="h-8 w-8" />,
    templateFile: 'covenant_history_template.csv',
  },
  {
    id: 'borrowing_base',
    title: 'Import Borrowing Base History',
    description: 'Import historical borrowing base calculations for ABL facilities',
    icon: <DollarSign className="h-8 w-8" />,
    templateFile: 'borrowing_base_template.csv',
  },
];

interface ColumnMapping {
  [key: string]: string;
}

interface ParsedData {
  headers: string[];
  rows: Record<string, any>[];
  preview: Record<string, any>[];
}

interface ImportResult {
  success: boolean;
  import_id: string;
  total_records: number;
  success_records: number;
  failed_records: number;
  errors: Array<{ row: number; field: string; message: string }>;
  warnings: Array<{ row: number; field: string; message: string }>;
  discrepancies?: Array<{ period: string; covenant: string; imported: number; calculated: number }>;
}

export default function CreditImportWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [importType, setImportType] = useState<ImportType | null>(null);
  const [selectedFacility, setSelectedFacility] = useState<string>('');
  const [facilities, setFacilities] = useState<Array<{ id: string; borrower_name: string }>>([]);
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load facilities for selection - use mock data as table doesn't exist
  React.useEffect(() => {
    // Mock facilities data
    setFacilities([
      { id: 'fac-001', borrower_name: 'Apex Manufacturing Co.' },
      { id: 'fac-002', borrower_name: 'TechFlow Solutions' },
      { id: 'fac-003', borrower_name: 'Healthcare Partners LLC' },
    ]);
  }, []);

  // Parse uploaded file
  const parseFile = useCallback(async (file: File) => {
    const text = await file.text();
    const lines = text.trim().split('\n');
    if (lines.length < 2) {
      setError('File must have at least a header row and one data row');
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const rows: Record<string, any>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const row: Record<string, any> = {};
      headers.forEach((header, index) => {
        row[header] = values[index] || null;
      });
      rows.push(row);
    }

    setParsedData({
      headers,
      rows,
      preview: rows.slice(0, 5),
    });

    // Auto-detect column mapping
    const mapping: ColumnMapping = {};
    const patterns: Record<string, RegExp[]> = {
      borrower_name: [/borrower/i, /company/i, /name/i],
      facility_type: [/type/i, /facility/i],
      commitment_amount: [/commitment/i, /amount/i, /size/i],
      funded_amount: [/funded/i, /outstanding/i],
      maturity_date: [/maturity/i, /expir/i],
      spread_bps: [/spread/i, /margin/i],
    };

    for (const header of headers) {
      for (const [field, regexes] of Object.entries(patterns)) {
        if (regexes.some(r => r.test(header))) {
          mapping[field] = header;
          break;
        }
      }
    }

    setColumnMapping(mapping);
    setError(null);
  }, []);

  // Handle file drop
  const handleFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && (droppedFile.name.endsWith('.csv') || droppedFile.name.endsWith('.xlsx'))) {
      setFile(droppedFile);
      parseFile(droppedFile);
    } else {
      setError('Please upload a CSV or Excel file');
    }
  }, [parseFile]);

  // Handle file input
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      parseFile(selectedFile);
    }
  }, [parseFile]);

  // Execute import
  const executeImport = async () => {
    if (!file || !parsedData) return;

    setIsProcessing(true);
    setError(null);

    try {
      const fileContent = await file.text();
      let endpoint = '';
      let body: Record<string, any> = {};

      switch (importType) {
        case 'portfolio':
          endpoint = 'import-portfolio';
          body = {
            file_content: fileContent,
            column_mapping: columnMapping,
            import_name: `Portfolio Import - ${new Date().toLocaleDateString()}`,
          };
          break;
        case 'financials':
          endpoint = 'import-financials-bulk';
          body = {
            credit_facility_id: selectedFacility,
            files: parsedData.rows.map((row, i) => ({
              filename: `row_${i + 1}`,
              content: fileContent,
              period_end_date: row['Period End'] || row['period_end'] || row['Date'],
            })),
          };
          break;
        case 'covenants':
          endpoint = 'import-covenant-history';
          body = {
            credit_facility_id: selectedFacility,
            file_content: fileContent,
          };
          break;
        default:
          throw new Error('Import type not supported');
      }

      const { data, error: invokeError } = await supabase.functions.invoke(endpoint, { body });

      if (invokeError) throw invokeError;

      setImportResult(data as ImportResult);
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setIsProcessing(false);
    }
  };

  // Download template
  const downloadTemplate = (templateFile: string) => {
    const templates: Record<string, string> = {
      'portfolio_template.csv': 'Borrower Name,Facility Type,Commitment,Outstanding,Interest Rate Type,Base Rate,Spread (bps),Maturity Date,Status\nExample Corp,revolver,25000000,18500000,floating,SOFR,350,2028-06-15,active\nAcme Inc,term_loan,50000000,50000000,floating,SOFR,425,2029-12-31,active',
      'financials_template.csv': 'Period End,Revenue,EBITDA,Total Debt,Interest Expense,Cash,AR,Inventory,CapEx\n2024-03-31,42000000,6800000,21000000,1850000,3500000,8200000,4100000,450000\n2024-06-30,44500000,7200000,20500000,1900000,4200000,8500000,4300000,520000',
      'covenant_history_template.csv': 'Period End,Covenant Name,Threshold,Calculated Value,Pass/Fail\n2024-03-31,Maximum Leverage,3.50,3.09,Pass\n2024-03-31,Interest Coverage,2.50,3.68,Pass\n2024-06-30,Maximum Leverage,3.50,2.85,Pass',
      'borrowing_base_template.csv': 'Date,Gross AR,Eligible AR,AR Availability,Gross Inventory,Eligible Inventory,Inventory Availability,Total Availability,Outstanding,Excess Availability\n2024-03-31,12500000,10200000,8160000,5800000,4200000,2100000,10260000,7500000,2760000',
    };

    const content = templates[templateFile] || '';
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = templateFile;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Render step content
  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Select Import Type</h2>
              <p className="text-muted-foreground">Choose what type of data you want to import</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {IMPORT_TYPES.map((type) => (
                <Card 
                  key={type.id}
                  className={`cursor-pointer transition-all hover:border-primary ${
                    importType === type.id ? 'border-primary bg-primary/5' : ''
                  }`}
                  onClick={() => setImportType(type.id)}
                >
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-lg ${importType === type.id ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                        {type.icon}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{type.title}</CardTitle>
                        <CardDescription>{type.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadTemplate(type.templateFile);
                      }}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Template
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Upload File</h2>
              <p className="text-muted-foreground">
                {importType === 'portfolio' 
                  ? 'Upload your portfolio spreadsheet'
                  : 'Select a facility and upload your data file'}
              </p>
            </div>

            {importType !== 'portfolio' && (
              <div className="space-y-2">
                <Label>Select Credit Facility</Label>
                <Select value={selectedFacility} onValueChange={setSelectedFacility}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a facility..." />
                  </SelectTrigger>
                  <SelectContent>
                    {facilities.map((f) => (
                      <SelectItem key={f.id} value={f.id}>{f.borrower_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div
              className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                file ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'
              }`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleFileDrop}
            >
              {file ? (
                <div className="space-y-4">
                  <FileSpreadsheet className="h-12 w-12 mx-auto text-primary" />
                  <div>
                    <p className="font-medium">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {parsedData ? `${parsedData.rows.length} rows detected` : 'Parsing...'}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => { setFile(null); setParsedData(null); }}>
                    <X className="h-4 w-4 mr-2" />
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <Upload className="h-12 w-12 mx-auto text-muted-foreground" />
                  <div>
                    <p className="font-medium">Drag and drop your file here</p>
                    <p className="text-sm text-muted-foreground">or click to browse</p>
                  </div>
                  <Input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    className="hidden"
                    id="file-input"
                    onChange={handleFileInput}
                  />
                  <Button variant="outline" asChild>
                    <label htmlFor="file-input" className="cursor-pointer">
                      Select File
                    </label>
                  </Button>
                </div>
              )}
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Review & Confirm</h2>
              <p className="text-muted-foreground">Review the data mapping and preview before importing</p>
            </div>

            {importType === 'portfolio' && parsedData && (
              <Card>
                <CardHeader>
                  <CardTitle>Column Mapping</CardTitle>
                  <CardDescription>Map your columns to PIVT fields</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    {['borrower_name', 'facility_type', 'commitment_amount', 'funded_amount', 'maturity_date', 'spread_bps'].map((field) => (
                      <div key={field} className="space-y-1">
                        <Label className="capitalize">{field.replace(/_/g, ' ')}</Label>
                        <Select 
                          value={columnMapping[field] || ''} 
                          onValueChange={(v) => setColumnMapping(prev => ({ ...prev, [field]: v }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select column..." />
                          </SelectTrigger>
                          <SelectContent>
                            {parsedData.headers.map((h) => (
                              <SelectItem key={h} value={h}>{h}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {parsedData && (
              <Card>
                <CardHeader>
                  <CardTitle>Data Preview</CardTitle>
                  <CardDescription>First {parsedData.preview.length} rows of {parsedData.rows.length} total</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          {parsedData.headers.slice(0, 6).map((h) => (
                            <th key={h} className="text-left p-2 font-medium">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {parsedData.preview.map((row, i) => (
                          <tr key={i} className="border-b">
                            {parsedData.headers.slice(0, 6).map((h) => (
                              <td key={h} className="p-2 truncate max-w-[150px]">{row[h]}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Ready to Import</AlertTitle>
              <AlertDescription>
                {parsedData?.rows.length} records will be imported. This action cannot be undone.
              </AlertDescription>
            </Alert>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Import Complete</h2>
              <p className="text-muted-foreground">Your data has been processed</p>
            </div>

            {importResult && (
              <>
                <div className="grid grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-3xl font-bold text-green-600">{importResult.success_records}</p>
                        <p className="text-sm text-muted-foreground">Successful</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-3xl font-bold text-red-600">{importResult.failed_records}</p>
                        <p className="text-sm text-muted-foreground">Failed</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-3xl font-bold">{importResult.total_records}</p>
                        <p className="text-sm text-muted-foreground">Total</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {importResult.errors.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-red-600">Errors</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {importResult.errors.map((err, i) => (
                          <div key={i} className="text-sm p-2 bg-red-50 dark:bg-red-950 rounded">
                            <span className="font-medium">Row {err.row}:</span> {err.message}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {importResult.warnings.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-yellow-600">Warnings</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {importResult.warnings.map((warn, i) => (
                          <div key={i} className="text-sm p-2 bg-yellow-50 dark:bg-yellow-950 rounded">
                            {warn.row > 0 && <span className="font-medium">Row {warn.row}:</span>} {warn.message}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {importResult.discrepancies && importResult.discrepancies.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-orange-600">Discrepancies Found</CardTitle>
                      <CardDescription>Differences between imported values and PIVT calculations</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {importResult.discrepancies.map((disc, i) => (
                          <div key={i} className="text-sm p-2 bg-orange-50 dark:bg-orange-950 rounded">
                            <span className="font-medium">{disc.covenant}</span> ({disc.period}): 
                            Imported {disc.imported.toFixed(2)} vs Calculated {disc.calculated.toFixed(2)}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  // Navigation buttons
  const canProceed = () => {
    switch (step) {
      case 1: return importType !== null;
      case 2: return file !== null && parsedData !== null && (importType === 'portfolio' || selectedFacility !== '');
      case 3: return true;
      default: return false;
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button variant="ghost" onClick={() => navigate('/credit/dashboard')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between mb-2">
            {['Select Type', 'Upload File', 'Review', 'Complete'].map((label, i) => (
              <div 
                key={label}
                className={`text-sm font-medium ${step > i ? 'text-primary' : step === i + 1 ? 'text-foreground' : 'text-muted-foreground'}`}
              >
                {label}
              </div>
            ))}
          </div>
          <Progress value={(step / 4) * 100} />
        </div>

        {/* Content */}
        <Card>
          <CardContent className="pt-6">
            {renderStepContent()}
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          <Button 
            variant="outline" 
            onClick={() => setStep(Math.max(1, step - 1))}
            disabled={step === 1 || step === 4}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>

          {step < 3 && (
            <Button 
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}

          {step === 3 && (
            <Button 
              onClick={executeImport}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Start Import
                </>
              )}
            </Button>
          )}

          {step === 4 && (
            <Button onClick={() => navigate('/credit/dashboard')}>
              Go to Dashboard
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
