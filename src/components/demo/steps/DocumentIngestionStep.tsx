/**
 * Document Ingestion Step
 * Step 1: Upload and process documents with AI extraction
 */

import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  Download,
} from 'lucide-react';
import { useDemoStore, type DemoDocument, type ExtractedData } from '@/lib/demo/demoStore';
import { OPENAI_DOCUMENTS } from '@/lib/demo/sampleData/openaiDeal';
import { cn } from '@/lib/utils';

interface DocumentIngestionStepProps {
  onComplete?: () => void;
}

export function DocumentIngestionStep({ onComplete }: DocumentIngestionStepProps) {
  const { documents, addDocument, updateDocumentStatus } = useDemoStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DemoDocument | null>(null);

  // Simulate document processing
  const processDocument = useCallback(async (doc: DemoDocument) => {
    setIsProcessing(true);
    
    // Add document with pending status
    addDocument({ ...doc, processingStatus: 'processing' });
    
    // Simulate processing time
    await new Promise((resolve) => setTimeout(resolve, 2000 + Math.random() * 1000));
    
    // Find matching sample data
    const sampleDoc = OPENAI_DOCUMENTS.find((d) => d.filename === doc.filename);
    
    // Update with extracted data
    updateDocumentStatus(
      doc.id,
      'completed',
      sampleDoc?.extractedData || {
        fields: [
          { fieldName: 'Document Type', value: doc.type, confidence: 0.95, sourceLocation: 'Header', needsReview: false },
        ],
        recipients: [],
        amounts: [],
        processingTimeMs: 2500,
      }
    );
    
    setIsProcessing(false);
  }, [addDocument, updateDocumentStatus]);

  // Load sample documents
  const loadSampleDocuments = useCallback(async () => {
    setIsProcessing(true);
    
    for (const doc of OPENAI_DOCUMENTS) {
      const newDoc: DemoDocument = {
        ...doc,
        id: `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        uploadedAt: new Date(),
        processingStatus: 'processing',
      };
      
      addDocument(newDoc);
      
      // Simulate processing time
      await new Promise((resolve) => setTimeout(resolve, 1500));
      
      updateDocumentStatus(newDoc.id, 'completed', doc.extractedData);
    }
    
    setIsProcessing(false);
    if (onComplete) onComplete();
  }, [addDocument, updateDocumentStatus, onComplete]);

  // Handle file drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    
    files.forEach((file) => {
      const doc: DemoDocument = {
        id: `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        filename: file.name,
        type: file.name.includes('cap') ? 'cap_table' : 
              file.name.includes('payout') ? 'payout_schedule' : 
              file.name.includes('spa') ? 'spa' : 'other',
        uploadedAt: new Date(),
        processingStatus: 'pending',
        extractionConfidence: 0,
      };
      processDocument(doc);
    });
  }, [processDocument]);

  const getDocumentIcon = (type: string) => {
    switch (type) {
      case 'cap_table':
        return <FileSpreadsheet className="w-5 h-5 text-green-400" />;
      case 'payout_schedule':
        return <FileText className="w-5 h-5 text-blue-400" />;
      case 'spa':
        return <FileText className="w-5 h-5 text-purple-400" />;
      default:
        return <FileText className="w-5 h-5 text-slate-400" />;
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.9) return 'text-green-400';
    if (confidence >= 0.7) return 'text-yellow-400';
    return 'text-red-400';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left: Upload Area */}
      <div className="space-y-6">
        {/* Drop Zone */}
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className={cn(
            'border-2 border-dashed rounded-xl p-8 text-center transition-colors',
            'border-slate-600 hover:border-blue-500 hover:bg-slate-700/30',
            isProcessing && 'opacity-50 pointer-events-none'
          )}
        >
          <Upload className="w-12 h-12 mx-auto text-slate-400 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">
            Drag and drop your documents
          </h3>
          <p className="text-slate-400 mb-4">
            Supports Excel (.xlsx, .xls) and PDF files
          </p>
          <div className="flex items-center justify-center space-x-4">
            <Button variant="outline" className="border-slate-600 text-slate-300">
              Browse Files
            </Button>
            <span className="text-slate-500">or</span>
            <Button
              onClick={loadSampleDocuments}
              disabled={isProcessing || documents.length > 0}
              className="bg-blue-500 hover:bg-blue-600"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                'Use Sample Documents'
              )}
            </Button>
          </div>
        </div>

        {/* Document List */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">
            Uploaded Documents ({documents.length})
          </h3>
          {documents.length === 0 ? (
            <p className="text-slate-500 text-sm">No documents uploaded yet</p>
          ) : (
            documents.map((doc) => (
              <Card
                key={doc.id}
                className={cn(
                  'bg-slate-700/50 border-slate-600 cursor-pointer transition-colors',
                  selectedDoc?.id === doc.id && 'border-blue-500 bg-slate-700'
                )}
                onClick={() => setSelectedDoc(doc)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getDocumentIcon(doc.type)}
                      <div>
                        <p className="text-white font-medium">{doc.filename}</p>
                        <p className="text-slate-400 text-sm capitalize">
                          {doc.type.replace('_', ' ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {doc.processingStatus === 'processing' && (
                        <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
                      )}
                      {doc.processingStatus === 'completed' && (
                        <>
                          <span className={cn('text-sm font-medium', getConfidenceColor(doc.extractionConfidence))}>
                            {Math.round(doc.extractionConfidence * 100)}%
                          </span>
                          <CheckCircle2 className="w-5 h-5 text-green-400" />
                        </>
                      )}
                      {doc.processingStatus === 'failed' && (
                        <AlertCircle className="w-5 h-5 text-red-400" />
                      )}
                    </div>
                  </div>
                  {doc.processingStatus === 'processing' && (
                    <Progress value={66} className="mt-3 h-1" />
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Right: Extraction Preview */}
      <div className="space-y-6">
        <Card className="bg-slate-700/50 border-slate-600 h-full">
          <CardHeader>
            <CardTitle className="text-white flex items-center justify-between">
              <span>Extraction Preview</span>
              {selectedDoc && (
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" size="sm" className="text-slate-400">
                    <Eye className="w-4 h-4 mr-1" />
                    View Original
                  </Button>
                </div>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedDoc ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 mx-auto text-slate-500 mb-4" />
                <p className="text-slate-400">
                  Select a document to view extracted data
                </p>
              </div>
            ) : selectedDoc.processingStatus === 'processing' ? (
              <div className="text-center py-12">
                <Loader2 className="w-12 h-12 mx-auto text-blue-400 animate-spin mb-4" />
                <p className="text-slate-400">Extracting data...</p>
                <p className="text-slate-500 text-sm mt-2">
                  AI is analyzing document structure and content
                </p>
              </div>
            ) : selectedDoc.extractedData ? (
              <div className="space-y-6">
                {/* Processing Stats */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">
                    Processed in {selectedDoc.extractedData.processingTimeMs}ms
                  </span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      'font-medium',
                      selectedDoc.extractionConfidence >= 0.9
                        ? 'bg-green-500/20 text-green-300'
                        : selectedDoc.extractionConfidence >= 0.7
                        ? 'bg-yellow-500/20 text-yellow-300'
                        : 'bg-red-500/20 text-red-300'
                    )}
                  >
                    {Math.round(selectedDoc.extractionConfidence * 100)}% Confidence
                  </Badge>
                </div>

                {/* Extracted Fields */}
                <div>
                  <h4 className="text-sm font-medium text-slate-400 mb-3">
                    Extracted Fields
                  </h4>
                  <div className="space-y-2">
                    {selectedDoc.extractedData.fields.map((field, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg"
                      >
                        <div>
                          <p className="text-slate-400 text-sm">{field.fieldName}</p>
                          <p className="text-white font-medium">
                            {typeof field.value === 'number'
                              ? field.value.toLocaleString()
                              : field.value}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={cn('text-sm font-medium', getConfidenceColor(field.confidence))}>
                            {Math.round(field.confidence * 100)}%
                          </p>
                          <p className="text-slate-500 text-xs">{field.sourceLocation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Extracted Amounts */}
                {selectedDoc.extractedData.amounts.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-slate-400 mb-3">
                      Financial Data
                    </h4>
                    <div className="space-y-2">
                      {selectedDoc.extractedData.amounts.map((amount, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg"
                        >
                          <p className="text-slate-300">{amount.description}</p>
                          <p className="text-white font-medium">
                            ${amount.value.toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Warnings */}
                {selectedDoc.extractedData.fields.some((f) => f.needsReview) && (
                  <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <div className="flex items-start space-x-3">
                      <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5" />
                      <div>
                        <p className="text-yellow-300 font-medium">Review Required</p>
                        <p className="text-yellow-400/80 text-sm">
                          Some fields have low confidence and may need manual verification
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <AlertCircle className="w-12 h-12 mx-auto text-red-400 mb-4" />
                <p className="text-slate-400">No extraction data available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default DocumentIngestionStep;
