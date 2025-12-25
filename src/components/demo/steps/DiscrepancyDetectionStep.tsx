/**
 * Discrepancy Detection Step
 * Step 2: The "Money Shot" - Show cross-document validation and detected issues
 */

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertTriangle,
  AlertCircle,
  AlertOctagon,
  Info,
  FileText,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { useDemoStore, type DemoDiscrepancy, getSeverityColor } from '@/lib/demo/demoStore';
import { OPENAI_DISCREPANCIES } from '@/lib/demo/sampleData/openaiDeal';
import { cn } from '@/lib/utils';

interface DiscrepancyDetectionStepProps {
  onResolve?: (discrepancyId: string) => void;
}

export function DiscrepancyDetectionStep({ onResolve }: DiscrepancyDetectionStepProps) {
  const { discrepancies, setDiscrepancies, documents } = useDemoStore();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [selectedDiscrepancy, setSelectedDiscrepancy] = useState<DemoDiscrepancy | null>(null);

  // Run analysis on mount if documents exist but no discrepancies
  useEffect(() => {
    if (documents.length > 0 && discrepancies.length === 0 && !analysisComplete) {
      runAnalysis();
    } else if (discrepancies.length > 0) {
      setAnalysisComplete(true);
    }
  }, [documents.length, discrepancies.length, analysisComplete]);

  const runAnalysis = async () => {
    setIsAnalyzing(true);
    
    // Simulate analysis time
    await new Promise((resolve) => setTimeout(resolve, 3000));
    
    // Load sample discrepancies
    setDiscrepancies(OPENAI_DISCREPANCIES);
    setIsAnalyzing(false);
    setAnalysisComplete(true);
  };

  const getSeverityIcon = (severity: DemoDiscrepancy['severity']) => {
    switch (severity) {
      case 'critical':
        return <AlertOctagon className="w-5 h-5" />;
      case 'high':
        return <AlertTriangle className="w-5 h-5" />;
      case 'medium':
        return <AlertCircle className="w-5 h-5" />;
      case 'low':
        return <Info className="w-5 h-5" />;
    }
  };

  const getSeverityLabel = (severity: DemoDiscrepancy['severity']) => {
    switch (severity) {
      case 'critical':
        return 'Critical';
      case 'high':
        return 'High';
      case 'medium':
        return 'Medium';
      case 'low':
        return 'Low';
    }
  };

  const getTypeLabel = (type: DemoDiscrepancy['type']) => {
    switch (type) {
      case 'name_mismatch':
        return 'Name Mismatch';
      case 'amount_variance':
        return 'Amount Variance';
      case 'missing_recipient':
        return 'Missing Recipient';
      case 'bank_mismatch':
        return 'Bank Account Mismatch';
      case 'missing_document':
        return 'Missing Document';
    }
  };

  const criticalCount = discrepancies.filter((d) => d.severity === 'critical' && !d.isResolved).length;
  const highCount = discrepancies.filter((d) => d.severity === 'high' && !d.isResolved).length;
  const resolvedCount = discrepancies.filter((d) => d.isResolved).length;

  if (isAnalyzing) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="relative">
          <div className="w-24 h-24 rounded-full border-4 border-slate-600 border-t-blue-500 animate-spin" />
          <FileText className="w-10 h-10 text-blue-400 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
        </div>
        <h3 className="text-xl font-semibold text-white mt-6 mb-2">
          Analyzing Documents
        </h3>
        <p className="text-slate-400 text-center max-w-md">
          Cross-validating {documents.length} documents and checking for discrepancies...
        </p>
        <div className="mt-6 space-y-2 text-sm text-slate-500">
          <p className="flex items-center">
            <CheckCircle2 className="w-4 h-4 text-green-400 mr-2" />
            Parsing document structure
          </p>
          <p className="flex items-center">
            <Loader2 className="w-4 h-4 text-blue-400 mr-2 animate-spin" />
            Matching recipients across documents
          </p>
          <p className="flex items-center text-slate-600">
            <Clock className="w-4 h-4 mr-2" />
            Validating amounts and calculations
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Banner */}
      <div className="bg-gradient-to-r from-red-500/10 via-orange-500/10 to-yellow-500/10 border border-red-500/30 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h3 className="text-2xl font-bold text-white mb-2">
              {discrepancies.length - resolvedCount} Discrepancies Found
            </h3>
            <p className="text-slate-300">
              Cross-validation detected issues that would cause wire failures or compliance problems
            </p>
          </div>
          <div className="flex items-center space-x-4">
            {criticalCount > 0 && (
              <div className="flex items-center space-x-2 bg-red-500/20 px-3 py-2 rounded-lg">
                <AlertOctagon className="w-5 h-5 text-red-400" />
                <span className="text-red-300 font-medium">{criticalCount} Critical</span>
              </div>
            )}
            {highCount > 0 && (
              <div className="flex items-center space-x-2 bg-orange-500/20 px-3 py-2 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-orange-400" />
                <span className="text-orange-300 font-medium">{highCount} High</span>
              </div>
            )}
            {resolvedCount > 0 && (
              <div className="flex items-center space-x-2 bg-green-500/20 px-3 py-2 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-green-400" />
                <span className="text-green-300 font-medium">{resolvedCount} Resolved</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Processing Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-700/50 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-white">{documents.length}</p>
          <p className="text-slate-400 text-sm">Documents Analyzed</p>
        </div>
        <div className="bg-slate-700/50 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-white">23</p>
          <p className="text-slate-400 text-sm">Recipients Matched</p>
        </div>
        <div className="bg-slate-700/50 rounded-lg p-4 text-center">
          <p className="text-3xl font-bold text-white">4.2s</p>
          <p className="text-slate-400 text-sm">Processing Time</p>
        </div>
      </div>

      {/* Discrepancy Cards */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">
          Detected Issues
        </h3>
        {discrepancies
          .sort((a, b) => {
            const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
            if (a.isResolved !== b.isResolved) return a.isResolved ? 1 : -1;
            return severityOrder[a.severity] - severityOrder[b.severity];
          })
          .map((discrepancy) => (
            <Card
              key={discrepancy.id}
              className={cn(
                'border-l-4 transition-all cursor-pointer',
                discrepancy.isResolved
                  ? 'bg-slate-800/30 border-l-green-500 border-slate-700 opacity-60'
                  : cn(
                      'bg-slate-700/50 border-slate-600 hover:bg-slate-700',
                      discrepancy.severity === 'critical' && 'border-l-red-500',
                      discrepancy.severity === 'high' && 'border-l-orange-500',
                      discrepancy.severity === 'medium' && 'border-l-yellow-500',
                      discrepancy.severity === 'low' && 'border-l-blue-500'
                    )
              )}
              onClick={() => setSelectedDiscrepancy(discrepancy)}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div
                      className={cn(
                        'p-2 rounded-lg',
                        discrepancy.isResolved
                          ? 'bg-green-500/20 text-green-400'
                          : discrepancy.severity === 'critical'
                          ? 'bg-red-500/20 text-red-400'
                          : discrepancy.severity === 'high'
                          ? 'bg-orange-500/20 text-orange-400'
                          : discrepancy.severity === 'medium'
                          ? 'bg-yellow-500/20 text-yellow-400'
                          : 'bg-blue-500/20 text-blue-400'
                      )}
                    >
                      {discrepancy.isResolved ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        getSeverityIcon(discrepancy.severity)
                      )}
                    </div>
                    <div>
                      <h4 className="text-white font-semibold">
                        {getTypeLabel(discrepancy.type)}
                      </h4>
                      <Badge
                        variant="secondary"
                        className={cn(
                          'mt-1',
                          discrepancy.isResolved
                            ? 'bg-green-500/20 text-green-300'
                            : getSeverityColor(discrepancy.severity)
                        )}
                      >
                        {discrepancy.isResolved ? 'Resolved' : getSeverityLabel(discrepancy.severity)}
                      </Badge>
                    </div>
                  </div>
                  {!discrepancy.isResolved && (
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onResolve) onResolve(discrepancy.id);
                      }}
                      className="bg-blue-500 hover:bg-blue-600"
                    >
                      Resolve
                    </Button>
                  )}
                </div>

                {/* Side-by-side comparison */}
                <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4 mb-4">
                  {/* Source 1 */}
                  <div className="bg-slate-800/50 rounded-lg p-4">
                    <p className="text-slate-400 text-xs mb-1">{discrepancy.source1.documentType}</p>
                    <p className="text-slate-500 text-xs mb-2">{discrepancy.source1.documentName}</p>
                    <p className="text-slate-400 text-sm">{discrepancy.source1.field}</p>
                    <p className="text-white font-semibold text-lg">
                      {typeof discrepancy.source1.value === 'number'
                        ? `$${discrepancy.source1.value.toLocaleString()}`
                        : discrepancy.source1.value}
                    </p>
                    <p className="text-slate-500 text-xs mt-1">{discrepancy.source1.location}</p>
                  </div>

                  {/* Conflict Indicator */}
                  <div className="flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                      <span className="text-red-400 font-bold">≠</span>
                    </div>
                  </div>

                  {/* Source 2 */}
                  <div className="bg-slate-800/50 rounded-lg p-4">
                    <p className="text-slate-400 text-xs mb-1">{discrepancy.source2.documentType}</p>
                    <p className="text-slate-500 text-xs mb-2">{discrepancy.source2.documentName}</p>
                    <p className="text-slate-400 text-sm">{discrepancy.source2.field}</p>
                    <p className={cn(
                      'font-semibold text-lg',
                      discrepancy.source2.value === null ? 'text-red-400 italic' : 'text-white'
                    )}>
                      {discrepancy.source2.value === null
                        ? 'NOT FOUND'
                        : typeof discrepancy.source2.value === 'number'
                        ? `$${discrepancy.source2.value.toLocaleString()}`
                        : discrepancy.source2.value}
                    </p>
                    <p className="text-slate-500 text-xs mt-1">{discrepancy.source2.location}</p>
                  </div>
                </div>

                {/* Impact Description */}
                <div className="bg-slate-800/30 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-slate-300 text-sm mb-1">
                        <strong>Impact:</strong> {discrepancy.impactDescription}
                      </p>
                      <p className="text-slate-400 text-sm">
                        <strong>Consequence:</strong> {discrepancy.potentialConsequence}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Resolution (if resolved) */}
                {discrepancy.isResolved && discrepancy.resolution && (
                  <div className="mt-4 bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-green-400 mt-0.5" />
                      <div>
                        <p className="text-green-300 font-medium">Resolved</p>
                        <p className="text-green-400/80 text-sm">
                          {discrepancy.resolution.justification}
                        </p>
                        <p className="text-green-500/60 text-xs mt-1">
                          By {discrepancy.resolution.resolvedBy} • {new Date(discrepancy.resolution.resolvedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
      </div>
    </div>
  );
}

export default DiscrepancyDetectionStep;
