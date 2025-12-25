/**
 * ExtractionResultsPanel Component
 * 
 * Displays extracted data from documents with confidence indicators
 * and the ability to view/edit extracted fields.
 */

import React, { useState } from 'react';
import { 
  FileText, 
  Building2, 
  DollarSign, 
  Calendar,
  Users,
  TrendingUp,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

interface ExtractedData {
  dealName?: string;
  dealId?: string;
  dealType?: string;
  documentType?: string;
  confidence?: number;
  extractionNotes?: string;
  buyer?: string;
  target?: string;
  seller?: string;
  sponsor?: string;
  purchasePrice?: number;
  targetClose?: string;
  financials?: {
    revenue?: number;
    revenueLTM?: number;
    arr?: number;
    ebitda?: number;
    ebitdaLTM?: number;
    ebitdaMargin?: number;
    grossMargin?: number;
  };
  valuation?: {
    evRevenue?: number;
    evEbitda?: number;
    dcfValue?: number;
    wacc?: number;
    terminalGrowth?: number;
  };
  projections?: Array<{
    year: string;
    revenue?: number;
    ebitda?: number;
    fcf?: number;
  }>;
  synergies?: {
    totalRunRate?: number;
    totalNPV?: number;
    costSynergies?: number;
    revenueSynergies?: number;
  };
  parties?: Array<{
    name: string;
    role: string;
  }>;
  facility?: {
    type?: string;
    amount?: number;
    interestRate?: string;
    maturityDate?: string;
  };
  risks?: string[];
  keyTerms?: string[];
}

interface DocumentExtraction {
  documentId: string;
  fileName: string;
  documentType: string;
  extractedData: ExtractedData;
  confidence: number;
  processingTimeMs?: number;
  status: 'completed' | 'processing' | 'error';
}

interface ExtractionResultsPanelProps {
  extractions: DocumentExtraction[];
  className?: string;
}

function formatCurrency(amount: number | undefined): string {
  if (!amount) return '-';
  if (amount >= 1000000000) {
    return `$${(amount / 1000000000).toFixed(2)}B`;
  } else if (amount >= 1000000) {
    return `$${(amount / 1000000).toFixed(2)}M`;
  } else if (amount >= 1000) {
    return `$${(amount / 1000).toFixed(1)}K`;
  }
  return `$${amount.toFixed(2)}`;
}

function formatPercent(value: number | undefined): string {
  if (!value) return '-';
  return `${(value * 100).toFixed(1)}%`;
}

function formatMultiple(value: number | undefined): string {
  if (!value) return '-';
  return `${value.toFixed(1)}x`;
}

function getConfidenceColor(confidence: number): string {
  if (confidence >= 0.8) return 'text-green-600';
  if (confidence >= 0.6) return 'text-yellow-600';
  return 'text-red-600';
}

function getConfidenceBg(confidence: number): string {
  if (confidence >= 0.8) return 'bg-green-100';
  if (confidence >= 0.6) return 'bg-yellow-100';
  return 'bg-red-100';
}

const documentTypeLabels: Record<string, string> = {
  deal_memo: 'Deal Memo',
  ic_memo: 'IC Memo',
  financial_model: 'Financial Model',
  term_sheet: 'Term Sheet',
  loi: 'Letter of Intent',
  spa: 'Stock Purchase Agreement',
  credit_agreement: 'Credit Agreement',
  cap_table: 'Cap Table',
  payout_schedule: 'Payout Schedule',
  wire_instructions: 'Wire Instructions',
  cim: 'CIM',
  qoe_report: 'QoE Report',
  other: 'Other'
};

export function ExtractionResultsPanel({ extractions, className }: ExtractionResultsPanelProps) {
  const [expandedDocs, setExpandedDocs] = useState<Set<string>>(new Set(extractions.map(e => e.documentId)));

  const toggleExpanded = (id: string) => {
    setExpandedDocs(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  if (extractions.length === 0) {
    return (
      <Card className={cn("border-gray-200", className)}>
        <CardContent className="flex items-center gap-3 py-6 text-gray-500">
          <FileText className="h-6 w-6" />
          <p>No documents have been processed yet. Upload documents to see extraction results.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {extractions.map((extraction) => {
        const { extractedData, confidence, fileName, documentType, status } = extraction;
        const isExpanded = expandedDocs.has(extraction.documentId);

        return (
          <Card key={extraction.documentId} className="border-gray-200">
            <Collapsible open={isExpanded} onOpenChange={() => toggleExpanded(extraction.documentId)}>
              <CardHeader className="pb-2">
                <CollapsibleTrigger className="w-full">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-gray-400" />
                      <div className="text-left">
                        <CardTitle className="text-base">{fileName}</CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {documentTypeLabels[documentType] || documentType}
                          </Badge>
                          {status === 'completed' && (
                            <div className={cn(
                              "flex items-center gap-1 px-2 py-0.5 rounded-full text-xs",
                              getConfidenceBg(confidence)
                            )}>
                              <Sparkles className="h-3 w-3" />
                              <span className={getConfidenceColor(confidence)}>
                                {Math.round(confidence * 100)}% confidence
                              </span>
                            </div>
                          )}
                          {status === 'processing' && (
                            <Badge variant="secondary" className="text-xs">
                              Processing...
                            </Badge>
                          )}
                          {status === 'error' && (
                            <Badge variant="destructive" className="text-xs">
                              Error
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                </CollapsibleTrigger>
              </CardHeader>

              <CollapsibleContent>
                <CardContent className="pt-0">
                  {/* Deal Info */}
                  {(extractedData.dealName || extractedData.buyer || extractedData.target) && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-1">
                        <Building2 className="h-4 w-4" />
                        Deal Information
                      </h4>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        {extractedData.dealName && (
                          <div>
                            <span className="text-gray-500">Deal Name:</span>
                            <span className="ml-2 font-medium">{extractedData.dealName}</span>
                          </div>
                        )}
                        {extractedData.dealId && (
                          <div>
                            <span className="text-gray-500">Deal ID:</span>
                            <span className="ml-2 font-mono">{extractedData.dealId}</span>
                          </div>
                        )}
                        {extractedData.buyer && (
                          <div>
                            <span className="text-gray-500">Buyer:</span>
                            <span className="ml-2 font-medium">{extractedData.buyer}</span>
                          </div>
                        )}
                        {extractedData.target && (
                          <div>
                            <span className="text-gray-500">Target:</span>
                            <span className="ml-2 font-medium">{extractedData.target}</span>
                          </div>
                        )}
                        {extractedData.sponsor && (
                          <div>
                            <span className="text-gray-500">Sponsor:</span>
                            <span className="ml-2 font-medium">{extractedData.sponsor}</span>
                          </div>
                        )}
                        {extractedData.targetClose && (
                          <div>
                            <span className="text-gray-500">Target Close:</span>
                            <span className="ml-2">{extractedData.targetClose}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Financials */}
                  {(extractedData.purchasePrice || extractedData.financials) && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-1">
                        <DollarSign className="h-4 w-4" />
                        Financial Metrics
                      </h4>
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        {extractedData.purchasePrice && (
                          <div className="bg-gray-50 rounded p-2">
                            <div className="text-gray-500 text-xs">Purchase Price</div>
                            <div className="font-medium text-lg">{formatCurrency(extractedData.purchasePrice)}</div>
                          </div>
                        )}
                        {extractedData.financials?.revenueLTM && (
                          <div className="bg-gray-50 rounded p-2">
                            <div className="text-gray-500 text-xs">Revenue LTM</div>
                            <div className="font-medium text-lg">{formatCurrency(extractedData.financials.revenueLTM)}</div>
                          </div>
                        )}
                        {extractedData.financials?.ebitdaLTM && (
                          <div className="bg-gray-50 rounded p-2">
                            <div className="text-gray-500 text-xs">EBITDA LTM</div>
                            <div className="font-medium text-lg">{formatCurrency(extractedData.financials.ebitdaLTM)}</div>
                          </div>
                        )}
                        {extractedData.financials?.arr && (
                          <div className="bg-gray-50 rounded p-2">
                            <div className="text-gray-500 text-xs">ARR</div>
                            <div className="font-medium text-lg">{formatCurrency(extractedData.financials.arr)}</div>
                          </div>
                        )}
                        {extractedData.financials?.ebitdaMargin && (
                          <div className="bg-gray-50 rounded p-2">
                            <div className="text-gray-500 text-xs">EBITDA Margin</div>
                            <div className="font-medium text-lg">{formatPercent(extractedData.financials.ebitdaMargin)}</div>
                          </div>
                        )}
                        {extractedData.financials?.grossMargin && (
                          <div className="bg-gray-50 rounded p-2">
                            <div className="text-gray-500 text-xs">Gross Margin</div>
                            <div className="font-medium text-lg">{formatPercent(extractedData.financials.grossMargin)}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Valuation */}
                  {extractedData.valuation && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-1">
                        <TrendingUp className="h-4 w-4" />
                        Valuation
                      </h4>
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        {extractedData.valuation.evRevenue && (
                          <div className="bg-blue-50 rounded p-2">
                            <div className="text-gray-500 text-xs">EV/Revenue</div>
                            <div className="font-medium text-lg text-blue-700">{formatMultiple(extractedData.valuation.evRevenue)}</div>
                          </div>
                        )}
                        {extractedData.valuation.evEbitda && (
                          <div className="bg-blue-50 rounded p-2">
                            <div className="text-gray-500 text-xs">EV/EBITDA</div>
                            <div className="font-medium text-lg text-blue-700">{formatMultiple(extractedData.valuation.evEbitda)}</div>
                          </div>
                        )}
                        {extractedData.valuation.dcfValue && (
                          <div className="bg-blue-50 rounded p-2">
                            <div className="text-gray-500 text-xs">DCF Value</div>
                            <div className="font-medium text-lg text-blue-700">{formatCurrency(extractedData.valuation.dcfValue)}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Credit Facility */}
                  {extractedData.facility && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-1">
                        <Building2 className="h-4 w-4" />
                        Credit Facility
                      </h4>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        {extractedData.facility.type && (
                          <div>
                            <span className="text-gray-500">Type:</span>
                            <span className="ml-2 font-medium">{extractedData.facility.type}</span>
                          </div>
                        )}
                        {extractedData.facility.amount && (
                          <div>
                            <span className="text-gray-500">Amount:</span>
                            <span className="ml-2 font-medium">{formatCurrency(extractedData.facility.amount)}</span>
                          </div>
                        )}
                        {extractedData.facility.interestRate && (
                          <div>
                            <span className="text-gray-500">Rate:</span>
                            <span className="ml-2 font-medium">{extractedData.facility.interestRate}</span>
                          </div>
                        )}
                        {extractedData.facility.maturityDate && (
                          <div>
                            <span className="text-gray-500">Maturity:</span>
                            <span className="ml-2">{extractedData.facility.maturityDate}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Synergies */}
                  {extractedData.synergies && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-1">
                        <TrendingUp className="h-4 w-4" />
                        Synergies
                      </h4>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        {extractedData.synergies.totalRunRate && (
                          <div className="bg-green-50 rounded p-2">
                            <div className="text-gray-500 text-xs">Run-Rate</div>
                            <div className="font-medium text-lg text-green-700">{formatCurrency(extractedData.synergies.totalRunRate)}</div>
                          </div>
                        )}
                        {extractedData.synergies.totalNPV && (
                          <div className="bg-green-50 rounded p-2">
                            <div className="text-gray-500 text-xs">NPV</div>
                            <div className="font-medium text-lg text-green-700">{formatCurrency(extractedData.synergies.totalNPV)}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Parties */}
                  {extractedData.parties && extractedData.parties.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        Key Parties
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {extractedData.parties.map((party, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {party.name} ({party.role})
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Risks */}
                  {extractedData.risks && extractedData.risks.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-1">
                        <AlertCircle className="h-4 w-4" />
                        Key Risks
                      </h4>
                      <ul className="text-sm space-y-1">
                        {extractedData.risks.map((risk, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-amber-500 mt-1">•</span>
                            <span>{risk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Extraction Notes */}
                  {extractedData.extractionNotes && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded p-2 text-sm">
                      <div className="text-yellow-800 font-medium text-xs mb-1">Extraction Notes</div>
                      <div className="text-yellow-700">{extractedData.extractionNotes}</div>
                    </div>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        );
      })}
    </div>
  );
}

export default ExtractionResultsPanel;
