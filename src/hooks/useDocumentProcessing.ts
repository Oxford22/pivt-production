/**
 * useDocumentProcessing Hook
 * 
 * Manages document processing state and triggers the AI extraction pipeline.
 * Handles: upload → extraction → cross-validation → discrepancy detection
 */

import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type ProcessingStatus = 
  | 'idle'
  | 'uploading'
  | 'extracting'
  | 'validating'
  | 'detecting_discrepancies'
  | 'completed'
  | 'error';

export interface ProcessingResult {
  documentId: string;
  fileName: string;
  status: ProcessingStatus;
  extractedData?: any;
  discrepancies?: any[];
  confidence?: number;
  error?: string;
  processingTimeMs?: number;
}

export interface DocumentProcessingState {
  status: ProcessingStatus;
  progress: number;
  currentStep: string;
  results: ProcessingResult[];
  totalDiscrepancies: number;
  criticalDiscrepancies: number;
}

const initialState: DocumentProcessingState = {
  status: 'idle',
  progress: 0,
  currentStep: '',
  results: [],
  totalDiscrepancies: 0,
  criticalDiscrepancies: 0,
};

export function useDocumentProcessing(dealId: string) {
  const [state, setState] = useState<DocumentProcessingState>(initialState);

  const updateState = useCallback((updates: Partial<DocumentProcessingState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  /**
   * Convert file to base64 for API transmission
   */
  const fileToBase64 = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove the data URL prefix (e.g., "data:application/pdf;base64,")
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  }, []);

  /**
   * Process a single document through the AI extraction pipeline
   */
  const processDocument = useCallback(async (
    file: File,
    documentId: string,
    filePath: string
  ): Promise<ProcessingResult> => {
    const startTime = Date.now();
    const result: ProcessingResult = {
      documentId,
      fileName: file.name,
      status: 'extracting',
    };

    try {
      // Step 1: Convert file to base64
      updateState({ 
        status: 'extracting', 
        progress: 25, 
        currentStep: `Extracting data from ${file.name}...` 
      });

      const base64Content = await fileToBase64(file);

      // Step 2: Call extract-document-data edge function
      const { data: extractionResult, error: extractionError } = await supabase.functions.invoke(
        'extract-document-data',
        {
          body: {
            fileName: file.name,
            fileType: file.type,
            fileContent: base64Content,
            dealId,
            documentId,
          },
        }
      );

      if (extractionError) {
        throw new Error(extractionError.message || 'Extraction failed');
      }

      if (!extractionResult?.success) {
        throw new Error(extractionResult?.error || 'Extraction returned no data');
      }

      result.extractedData = extractionResult.extractedData;
      result.confidence = extractionResult.extractedData?.confidence || 0.5;

      // Step 3: Update document record with extracted data
      const { error: updateError } = await supabase
        .from('deal_documents')
        .update({
          extracted_data: extractionResult.extractedData,
          extraction_confidence: result.confidence,
          extraction_status: 'completed',
          document_type: extractionResult.extractedData?.documentType || 'other',
        })
        .eq('id', documentId);

      if (updateError) {
        console.error('Failed to update document record:', updateError);
      }

      result.status = 'completed';
      result.processingTimeMs = Date.now() - startTime;

      return result;

    } catch (error) {
      console.error('Document processing error:', error);
      result.status = 'error';
      result.error = error instanceof Error ? error.message : 'Unknown error';
      result.processingTimeMs = Date.now() - startTime;

      // Update document status to error
      await supabase
        .from('deal_documents')
        .update({
          extraction_status: 'error',
          extraction_error: result.error,
        })
        .eq('id', documentId);

      return result;
    }
  }, [dealId, fileToBase64, updateState]);

  /**
   * Run cross-validation across all documents for a deal
   */
  const runCrossValidation = useCallback(async (): Promise<any[]> => {
    updateState({ 
      status: 'validating', 
      progress: 60, 
      currentStep: 'Cross-validating documents...' 
    });

    try {
      const { data, error } = await supabase.functions.invoke('cross-validate', {
        body: { deal_id: dealId },
      });

      if (error) {
        console.error('Cross-validation error:', error);
        return [];
      }

      return data?.discrepancies || [];
    } catch (error) {
      console.error('Cross-validation failed:', error);
      return [];
    }
  }, [dealId, updateState]);

  /**
   * Detect discrepancies using the detect-discrepancies function
   */
  const detectDiscrepancies = useCallback(async (extractions: any[]): Promise<any[]> => {
    updateState({ 
      status: 'detecting_discrepancies', 
      progress: 80, 
      currentStep: 'Detecting discrepancies...' 
    });

    try {
      const { data, error } = await supabase.functions.invoke('detect-discrepancies', {
        body: { 
          dealId,
          extractions: extractions.map(e => ({
            documentType: e.extractedData?.documentType || 'other',
            extractedData: e.extractedData,
          })),
        },
      });

      if (error) {
        console.error('Discrepancy detection error:', error);
        return [];
      }

      return data?.discrepancies || [];
    } catch (error) {
      console.error('Discrepancy detection failed:', error);
      return [];
    }
  }, [dealId, updateState]);

  /**
   * Process a document and run the full pipeline
   */
  const processAndValidate = useCallback(async (
    file: File,
    documentId: string,
    filePath: string
  ): Promise<ProcessingResult> => {
    updateState({ 
      status: 'uploading', 
      progress: 10, 
      currentStep: 'Starting document processing...' 
    });

    // Process the document
    const result = await processDocument(file, documentId, filePath);

    if (result.status === 'completed' && result.extractedData) {
      // Run cross-validation
      const crossValidationResults = await runCrossValidation();
      
      // Detect discrepancies
      const discrepancies = await detectDiscrepancies([result]);
      
      // Combine all discrepancies
      const allDiscrepancies = [...crossValidationResults, ...discrepancies];
      result.discrepancies = allDiscrepancies;

      // Count critical discrepancies
      const criticalCount = allDiscrepancies.filter(
        d => d.severity === 'critical' || d.severity === 'high'
      ).length;

      updateState({
        status: 'completed',
        progress: 100,
        currentStep: 'Processing complete',
        results: [result],
        totalDiscrepancies: allDiscrepancies.length,
        criticalDiscrepancies: criticalCount,
      });

      // Show toast with results
      if (allDiscrepancies.length > 0) {
        toast.warning(
          `Document processed with ${allDiscrepancies.length} discrepancies detected`,
          {
            description: criticalCount > 0 
              ? `${criticalCount} critical issues require attention`
              : 'Review discrepancies in the dashboard',
          }
        );
      } else {
        toast.success('Document processed successfully', {
          description: `Extraction confidence: ${Math.round((result.confidence || 0) * 100)}%`,
        });
      }
    } else if (result.status === 'error') {
      updateState({
        status: 'error',
        progress: 0,
        currentStep: result.error || 'Processing failed',
        results: [result],
      });

      toast.error('Document processing failed', {
        description: result.error,
      });
    }

    return result;
  }, [processDocument, runCrossValidation, detectDiscrepancies, updateState]);

  /**
   * Process multiple documents in sequence
   */
  const processMultipleDocuments = useCallback(async (
    documents: Array<{ file: File; documentId: string; filePath: string }>
  ): Promise<ProcessingResult[]> => {
    const results: ProcessingResult[] = [];

    for (let i = 0; i < documents.length; i++) {
      const { file, documentId, filePath } = documents[i];
      
      updateState({
        currentStep: `Processing ${file.name} (${i + 1}/${documents.length})...`,
        progress: Math.round((i / documents.length) * 100),
      });

      const result = await processDocument(file, documentId, filePath);
      results.push(result);
    }

    // Run cross-validation after all documents are processed
    const crossValidationResults = await runCrossValidation();
    
    // Detect discrepancies across all extractions
    const allExtractions = results.filter(r => r.status === 'completed');
    const discrepancies = await detectDiscrepancies(allExtractions);
    
    const allDiscrepancies = [...crossValidationResults, ...discrepancies];
    const criticalCount = allDiscrepancies.filter(
      d => d.severity === 'critical' || d.severity === 'high'
    ).length;

    updateState({
      status: 'completed',
      progress: 100,
      currentStep: 'All documents processed',
      results,
      totalDiscrepancies: allDiscrepancies.length,
      criticalDiscrepancies: criticalCount,
    });

    return results;
  }, [processDocument, runCrossValidation, detectDiscrepancies, updateState]);

  /**
   * Reset processing state
   */
  const reset = useCallback(() => {
    setState(initialState);
  }, []);

  return {
    state,
    processDocument,
    processAndValidate,
    processMultipleDocuments,
    runCrossValidation,
    detectDiscrepancies,
    reset,
  };
}

export default useDocumentProcessing;
