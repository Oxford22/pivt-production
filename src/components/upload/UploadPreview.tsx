// /src/components/upload/UploadPreview.tsx
// Preview and column mapping UI for uploaded files

import React, { useState, useMemo } from 'react';
import { 
  Check, X, AlertTriangle, ChevronDown, ChevronRight, 
  FileSpreadsheet, FileText, ArrowRight, RefreshCw,
  Download, Upload, Eye, EyeOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { ParsedExcelResult, ParsedSheet, ColumnMapping } from '@/lib/parsers/excelParser';
import type { ParsedPDFResult } from '@/lib/parsers/pdfParser';

// ============================================================================
// TYPES
// ============================================================================

interface UploadPreviewProps {
  result: ParsedExcelResult | ParsedPDFResult;
  onConfirm: (mappings: FinalMapping[]) => void;
  onCancel: () => void;
}

interface FinalMapping {
  sourceColumn: string;
  targetField: string;
  transform?: string;
}

// Available target fields for mapping
const TARGET_FIELDS = {
  // Credit
  borrower_name: 'Borrower Name',
  facility_type: 'Facility Type',
  commitment_amount: 'Commitment Amount',
  funded_amount: 'Funded Amount',
  available_amount: 'Available Amount',
  interest_rate: 'Interest Rate',
  maturity_date: 'Maturity Date',
  effective_date: 'Effective Date',
  
  // Financial
  revenue: 'Revenue',
  ebitda: 'EBITDA',
  net_income: 'Net Income',
  total_debt: 'Total Debt',
  interest_expense: 'Interest Expense',
  
  // LP/Treasury
  lp_name: 'LP Name',
  commitment: 'Commitment',
  contributed: 'Contributed',
  distributed: 'Distributed',
  
  // Cap Table
  shareholder_name: 'Shareholder Name',
  shares: 'Shares',
  ownership_percentage: 'Ownership %',
  share_class: 'Share Class',
  
  // Payout
  payment_amount: 'Payment Amount',
  bank_name: 'Bank Name',
  account_number: 'Account Number',
  routing_number: 'Routing Number',
  
  // Common
  status: 'Status',
  notes: 'Notes',
  email: 'Email',
  phone: 'Phone',
  
  // Skip
  _skip: '(Skip this column)',
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function isExcelResult(result: ParsedExcelResult | ParsedPDFResult): result is ParsedExcelResult {
  return 'sheets' in result;
}

function formatValue(value: any): string {
  if (value === null || value === undefined) return '—';
  if (value instanceof Date) return value.toLocaleDateString();
  if (typeof value === 'number') {
    if (Math.abs(value) >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    if (Math.abs(value) >= 1000) {
      return value.toLocaleString();
    }
    return value.toString();
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function getConfidenceBadge(confidence: number) {
  if (confidence >= 0.9) return <Badge className="bg-green-100 text-green-800">High</Badge>;
  if (confidence >= 0.7) return <Badge className="bg-yellow-100 text-yellow-800">Medium</Badge>;
  if (confidence >= 0.5) return <Badge className="bg-orange-100 text-orange-800">Low</Badge>;
  return <Badge variant="outline">Manual</Badge>;
}

function getQualityColor(score: number): string {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-yellow-600';
  return 'text-red-600';
}

// ============================================================================
// EXCEL PREVIEW COMPONENT
// ============================================================================

function ExcelPreview({ 
  result, 
  onConfirm, 
  onCancel 
}: { 
  result: ParsedExcelResult; 
  onConfirm: (mappings: FinalMapping[]) => void;
  onCancel: () => void;
}) {
  const [selectedSheet, setSelectedSheet] = useState(0);
  const [columnMappings, setColumnMappings] = useState<Record<string, string>>(() => {
    // Initialize with detected mappings
    const mappings: Record<string, string> = {};
    result.sheets.forEach(sheet => {
      sheet.columns.forEach(col => {
        mappings[`${sheet.sheetIndex}-${col.sourceColumn}`] = col.targetField;
      });
      sheet.unmappedColumns.forEach(col => {
        mappings[`${sheet.sheetIndex}-${col}`] = '_skip';
      });
    });
    return mappings;
  });
  const [showAllRows, setShowAllRows] = useState(false);
  
  const currentSheet = result.sheets[selectedSheet];
  
  const handleMappingChange = (sourceColumn: string, targetField: string) => {
    setColumnMappings(prev => ({
      ...prev,
      [`${selectedSheet}-${sourceColumn}`]: targetField
    }));
  };
  
  const handleConfirm = () => {
    const mappings: FinalMapping[] = [];
    
    Object.entries(columnMappings).forEach(([key, targetField]) => {
      if (targetField !== '_skip') {
        const [sheetIndex, ...sourceColumnParts] = key.split('-');
        const sourceColumn = sourceColumnParts.join('-');
        mappings.push({ sourceColumn, targetField });
      }
    });
    
    onConfirm(mappings);
  };
  
  const allColumns = currentSheet ? [
    ...currentSheet.columns.map(c => ({ ...c, isMapped: true })),
    ...currentSheet.unmappedColumns.map(c => ({ 
      sourceColumn: c, 
      sourceIndex: -1,
      targetField: '_skip',
      confidence: 0,
      sampleValues: [],
      detectedType: 'unknown' as const,
      transformations: [],
      isMapped: false 
    }))
  ] : [];
  
  const displayRows = currentSheet ? (showAllRows ? currentSheet.rows : currentSheet.rows.slice(0, 10)) : [];
  
  return (
    <div className="space-y-6">
      {/* File Summary */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileSpreadsheet className="h-8 w-8 text-green-600" />
          <div>
            <h3 className="font-semibold">{result.filename}</h3>
            <p className="text-sm text-muted-foreground">
              {result.sheets.length} sheet{result.sheets.length !== 1 ? 's' : ''} • 
              {(result.fileSize / 1024).toFixed(1)} KB • 
              Parsed in {result.parseTime}ms
            </p>
          </div>
        </div>
        
        {result.warnings.length > 0 && (
          <Badge variant="outline" className="gap-1 text-yellow-600">
            <AlertTriangle className="h-3 w-3" />
            {result.warnings.length} warning{result.warnings.length !== 1 ? 's' : ''}
          </Badge>
        )}
      </div>
      
      {/* Sheet Tabs */}
      {result.sheets.length > 1 && (
        <Tabs value={String(selectedSheet)} onValueChange={v => setSelectedSheet(Number(v))}>
          <TabsList>
            {result.sheets.map((sheet, idx) => (
              <TabsTrigger key={idx} value={String(idx)} className="gap-2">
                {sheet.sheetName}
                <Badge variant="secondary" className="text-xs">
                  {sheet.rowCount} rows
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
      
      {currentSheet && (
        <>
          {/* Sheet Info */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">
                    {currentSheet.sheetName}
                    {currentSheet.detectedType !== 'unknown' && (
                      <Badge className="ml-2" variant="secondary">
                        {currentSheet.detectedType.replace(/_/g, ' ')}
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    {currentSheet.rowCount} rows • {currentSheet.columns.length} mapped columns • 
                    {currentSheet.unmappedColumns.length} unmapped
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className={cn('text-2xl font-bold', getQualityColor(currentSheet.qualityScore))}>
                    {currentSheet.qualityScore.toFixed(0)}%
                  </div>
                  <div className="text-xs text-muted-foreground">Quality Score</div>
                </div>
              </div>
            </CardHeader>
          </Card>
          
          {/* Column Mapping */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Column Mapping</CardTitle>
              <CardDescription>
                Review and adjust how columns are mapped to PIVT fields
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {allColumns.map((col, idx) => {
                  const currentMapping = columnMappings[`${selectedSheet}-${col.sourceColumn}`] || col.targetField;
                  
                  return (
                    <div 
                      key={idx} 
                      className={cn(
                        'flex items-center gap-4 p-3 rounded-lg border',
                        col.isMapped ? 'bg-green-50 border-green-200' : 'bg-gray-50'
                      )}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{col.sourceColumn}</span>
                          {col.isMapped && getConfidenceBadge(col.confidence)}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Type: {col.detectedType} • 
                          Sample: {col.sampleValues.slice(0, 3).map(v => formatValue(v)).join(', ')}
                        </div>
                      </div>
                      
                      <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      
                      <Select
                        value={currentMapping}
                        onValueChange={(value) => handleMappingChange(col.sourceColumn, value)}
                      >
                        <SelectTrigger className="w-48">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(TARGET_FIELDS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
          
          {/* Data Preview */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Data Preview</CardTitle>
                  <CardDescription>
                    Showing {displayRows.length} of {currentSheet.rowCount} rows
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAllRows(!showAllRows)}
                >
                  {showAllRows ? (
                    <>
                      <EyeOff className="h-4 w-4 mr-2" />
                      Show Less
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 mr-2" />
                      Show All
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-80">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">#</TableHead>
                      {currentSheet.columns.map((col, idx) => (
                        <TableHead key={idx} className="min-w-32">
                          <div className="font-medium">{col.sourceColumn}</div>
                          <div className="text-xs font-normal text-muted-foreground">
                            → {TARGET_FIELDS[col.targetField as keyof typeof TARGET_FIELDS] || col.targetField}
                          </div>
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayRows.map((row, rowIdx) => (
                      <TableRow key={rowIdx}>
                        <TableCell className="text-muted-foreground">{row._rowIndex || rowIdx + 1}</TableCell>
                        {currentSheet.columns.map((col, colIdx) => (
                          <TableCell key={colIdx}>
                            {formatValue(row[col.targetField])}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </>
      )}
      
      {/* Warnings */}
      {result.warnings.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-yellow-800">
              <AlertTriangle className="h-5 w-5" />
              Warnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm text-yellow-800">
              {result.warnings.map((warning, idx) => (
                <li key={idx}>• {warning.message}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      
      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleConfirm}>
          <Check className="h-4 w-4 mr-2" />
          Confirm & Import
        </Button>
      </div>
    </div>
  );
}

// ============================================================================
// PDF PREVIEW COMPONENT
// ============================================================================

function PDFPreview({ 
  result, 
  onConfirm, 
  onCancel 
}: { 
  result: ParsedPDFResult; 
  onConfirm: (mappings: FinalMapping[]) => void;
  onCancel: () => void;
}) {
  const [expandedSections, setExpandedSections] = useState<string[]>(['extracted']);
  
  const toggleSection = (section: string) => {
    setExpandedSections(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };
  
  const extractedFields = Object.entries(result.extractedData)
    .filter(([key]) => !key.startsWith('_') && key !== 'rawFields' && key !== 'confidence')
    .filter(([, value]) => value !== null && value !== undefined);
  
  return (
    <div className="space-y-6">
      {/* File Summary */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="h-8 w-8 text-red-600" />
          <div>
            <h3 className="font-semibold">{result.filename}</h3>
            <p className="text-sm text-muted-foreground">
              {result.pageCount} page{result.pageCount !== 1 ? 's' : ''} • 
              {(result.fileSize / 1024).toFixed(1)} KB • 
              Parsed in {result.parseTime}ms
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {result.documentType !== 'unknown' && (
            <Badge variant="secondary">
              {result.documentType.replace(/_/g, ' ')}
            </Badge>
          )}
          <Badge 
            className={cn(
              result.typeConfidence >= 0.7 ? 'bg-green-100 text-green-800' :
              result.typeConfidence >= 0.5 ? 'bg-yellow-100 text-yellow-800' :
              'bg-gray-100 text-gray-800'
            )}
          >
            {(result.typeConfidence * 100).toFixed(0)}% confidence
          </Badge>
        </div>
      </div>
      
      {/* Extracted Data */}
      <Collapsible 
        open={expandedSections.includes('extracted')}
        onOpenChange={() => toggleSection('extracted')}
      >
        <Card>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-muted/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  {expandedSections.includes('extracted') ? (
                    <ChevronDown className="h-5 w-5" />
                  ) : (
                    <ChevronRight className="h-5 w-5" />
                  )}
                  Extracted Data
                </CardTitle>
                <Badge variant="outline">{extractedFields.length} fields</Badge>
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent>
              {extractedFields.length > 0 ? (
                <div className="grid grid-cols-2 gap-4">
                  {extractedFields.map(([key, value]) => {
                    const confidence = result.extractedData.confidence?.[key] || 0;
                    return (
                      <div key={key} className="p-3 rounded-lg bg-muted/50">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-muted-foreground">
                            {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </span>
                          {confidence > 0 && (
                            <Badge variant="outline" className="text-xs">
                              {(confidence * 100).toFixed(0)}%
                            </Badge>
                          )}
                        </div>
                        <div className="font-medium">
                          {formatValue(value)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-4">
                  No structured data could be extracted from this document.
                </p>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
      
      {/* Tables */}
      {result.tables.length > 0 && (
        <Collapsible 
          open={expandedSections.includes('tables')}
          onOpenChange={() => toggleSection('tables')}
        >
          <Card>
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer hover:bg-muted/50">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {expandedSections.includes('tables') ? (
                      <ChevronDown className="h-5 w-5" />
                    ) : (
                      <ChevronRight className="h-5 w-5" />
                    )}
                    Extracted Tables
                  </CardTitle>
                  <Badge variant="outline">{result.tables.length} table{result.tables.length !== 1 ? 's' : ''}</Badge>
                </div>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="space-y-4">
                {result.tables.map((table, idx) => (
                  <div key={idx} className="border rounded-lg overflow-hidden">
                    <div className="bg-muted px-3 py-2 text-sm font-medium">
                      Table {idx + 1} (Page {table.pageNumber})
                    </div>
                    <ScrollArea className="max-h-60">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            {table.headers.map((header, hIdx) => (
                              <TableHead key={hIdx}>{header}</TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {table.rows.slice(0, 10).map((row, rIdx) => (
                            <TableRow key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <TableCell key={cIdx}>{cell}</TableCell>
                              ))}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                    {table.rows.length > 10 && (
                      <div className="bg-muted px-3 py-2 text-sm text-muted-foreground text-center">
                        +{table.rows.length - 10} more rows
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      )}
      
      {/* Text Preview */}
      <Collapsible 
        open={expandedSections.includes('text')}
        onOpenChange={() => toggleSection('text')}
      >
        <Card>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-muted/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  {expandedSections.includes('text') ? (
                    <ChevronDown className="h-5 w-5" />
                  ) : (
                    <ChevronRight className="h-5 w-5" />
                  )}
                  Text Content
                </CardTitle>
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent>
              <ScrollArea className="h-60">
                <pre className="text-xs whitespace-pre-wrap font-mono bg-muted p-4 rounded-lg">
                  {result.textContent || 'No text content extracted'}
                </pre>
              </ScrollArea>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
      
      {/* Warnings */}
      {result.warnings.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-yellow-800">
              <AlertTriangle className="h-5 w-5" />
              Warnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm text-yellow-800">
              {result.warnings.map((warning, idx) => (
                <li key={idx}>• {warning.message}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      
      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={() => onConfirm([])}>
          <Check className="h-4 w-4 mr-2" />
          Confirm & Import
        </Button>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function UploadPreview({ result, onConfirm, onCancel }: UploadPreviewProps) {
  if (isExcelResult(result)) {
    return <ExcelPreview result={result} onConfirm={onConfirm} onCancel={onCancel} />;
  } else {
    return <PDFPreview result={result} onConfirm={onConfirm} onCancel={onCancel} />;
  }
}

export default UploadPreview;
