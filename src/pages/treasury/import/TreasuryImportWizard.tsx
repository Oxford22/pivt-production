// /src/pages/treasury/import/TreasuryImportWizard.tsx
// Multi-step import wizard for Treasury/Fund Admin data

import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Upload, FileSpreadsheet, CheckCircle, AlertCircle, 
  ArrowRight, ArrowLeft, Download, Loader2, X,
  Users, Wallet, ArrowUpCircle, ArrowDownCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';

type ImportType = 'lps' | 'commitments' | 'contributions' | 'distributions';

interface ImportTypeOption {
  id: ImportType;
  title: string;
  description: string;
  icon: React.ReactNode;
  templateFile: string;
  requiresFund: boolean;
}

const IMPORT_TYPES: ImportTypeOption[] = [
  {
    id: 'lps',
    title: 'Import LPs',
    description: 'Bulk import Limited Partner profiles',
    icon: <Users className="h-8 w-8" />,
    templateFile: 'lp_template.csv',
    requiresFund: false,
  },
  {
    id: 'commitments',
    title: 'Import Commitments',
    description: 'Import LP commitments for a fund',
    icon: <Wallet className="h-8 w-8" />,
    templateFile: 'commitments_template.csv',
    requiresFund: true,
  },
  {
    id: 'contributions',
    title: 'Import Contribution History',
    description: 'Import historical capital contributions',
    icon: <ArrowUpCircle className="h-8 w-8" />,
    templateFile: 'contributions_template.csv',
    requiresFund: true,
  },
  {
    id: 'distributions',
    title: 'Import Distribution History',
    description: 'Import historical distributions to LPs',
    icon: <ArrowDownCircle className="h-8 w-8" />,
    templateFile: 'distributions_template.csv',
    requiresFund: true,
  },
];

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
}

export default function TreasuryImportWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [importType, setImportType] = useState<ImportType | null>(null);
  const [selectedFund, setSelectedFund] = useState<string>('');
  const [funds, setFunds] = useState<Array<{ id: string; fund_name: string }>>([]);
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load funds for selection - use mock data as table doesn't exist
  React.useEffect(() => {
    // Mock funds data  
    setFunds([
      { id: 'fund-001', fund_name: 'Alpha Growth Fund I' },
      { id: 'fund-002', fund_name: 'Beta Opportunity Fund II' },
      { id: 'fund-003', fund_name: 'Delta Credit Fund III' },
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
    if (!file || !parsedData || !importType) return;

    setIsProcessing(true);
    setError(null);

    try {
      const fileContent = await file.text();

      const { data, error: invokeError } = await supabase.functions.invoke('import-lp-data', {
        body: {
          import_type: importType,
          fund_id: selectedFund || undefined,
          file_content: fileContent,
          import_name: `${importType} Import - ${new Date().toLocaleDateString()}`,
        },
      });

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
      'lp_template.csv': 'LP Name,Investor Type,Contact Name,Contact Email,Address,City,State,Country\nCalPERS,pension,John Smith,jsmith@calpers.gov,400 Q Street,Sacramento,CA,USA\nHarvard Endowment,endowment,Jane Doe,jdoe@harvard.edu,600 Atlantic Ave,Boston,MA,USA',
      'commitments_template.csv': 'LP Name,Commitment Amount,Commitment Date\nCalPERS,50000000,2023-01-15\nHarvard Endowment,75000000,2023-01-20',
      'contributions_template.csv': 'LP Name,Amount,Date,Call Number\nCalPERS,12500000,2023-03-01,1\nHarvard Endowment,18750000,2023-03-01,1\nCalPERS,10000000,2023-06-15,2',
      'distributions_template.csv': 'LP Name,Amount,Date,Distribution Number,Type\nCalPERS,5000000,2024-06-30,1,return_of_capital\nHarvard Endowment,7500000,2024-06-30,1,return_of_capital',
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

  // Get current import type config
  const currentTypeConfig = importType ? IMPORT_TYPES.find(t => t.id === importType) : null;

  // Render step content
  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Select Import Type</h2>
              <p className="text-muted-foreground">Choose what type of Treasury data you want to import</p>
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
                {currentTypeConfig?.requiresFund 
                  ? 'Select a fund and upload your data file'
                  : 'Upload your LP data file'}
              </p>
            </div>

            {currentTypeConfig?.requiresFund && (
              <div className="space-y-2">
                <Label>Select Fund</Label>
                <Select value={selectedFund} onValueChange={setSelectedFund}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a fund..." />
                  </SelectTrigger>
                  <SelectContent>
                    {funds.map((f) => (
                      <SelectItem key={f.id} value={f.id}>{f.fund_name}</SelectItem>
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
              <p className="text-muted-foreground">Review the data preview before importing</p>
            </div>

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
                {parsedData?.rows.length} records will be imported. Duplicates will be skipped or updated.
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
      case 2: return file !== null && parsedData !== null && (!currentTypeConfig?.requiresFund || selectedFund !== '');
      case 3: return true;
      default: return false;
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button variant="ghost" onClick={() => navigate('/treasury/lp-portal')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Treasury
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
            <Button onClick={() => navigate('/treasury/lp-portal')}>
              Go to Treasury
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
