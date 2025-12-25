/**
 * PIVT Document Intelligence Service - Stubbed implementation
 * OCR, extraction, validation, and intelligent document processing
 */

export type DocumentType = 
  | 'cap_table'
  | 'funds_flow'
  | 'spa'
  | 'merger_agreement'
  | 'closing_statement'
  | 'tax_form'
  | 'w9'
  | 'w8ben'
  | 'kyc_document'
  | 'bank_letter'
  | 'wire_instructions'
  | 'board_resolution'
  | 'legal_opinion'
  | 'kyc'
  | 'other';

export type ExtractionStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'needs_review';

export interface DocumentUpload {
  file: File;
  dealId: string;
  type?: DocumentType;
  metadata?: Record<string, any>;
}

export interface ExtractedData {
  documentId: string;
  documentType: DocumentType;
  confidence: number;
  fields: ExtractedField[];
  tables: ExtractedTable[];
  entities: ExtractedEntity[];
  signatures: ExtractedSignature[];
  rawText?: string;
  metadata: Record<string, any>;
}

export interface ExtractedField {
  name: string;
  value: any;
  confidence: number;
  boundingBox?: BoundingBox;
  pageNumber?: number;
}

export interface ExtractedTable {
  name: string;
  headers: string[];
  rows: string[][];
  confidence: number;
  pageNumber?: number;
}

export interface ExtractedEntity {
  type: 'person' | 'organization' | 'date' | 'money' | 'percentage' | 'address';
  value: string;
  normalizedValue?: any;
  confidence: number;
  context?: string;
}

export interface ExtractedSignature {
  signerName?: string;
  signedDate?: string;
  pageNumber: number;
  position: BoundingBox;
  verified: boolean;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ValidationResult {
  documentId: string;
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  suggestions: string[];
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'critical' | 'error';
  expectedValue?: any;
  actualValue?: any;
}

export interface ValidationWarning {
  field: string;
  message: string;
  suggestion?: string;
}

export interface DocumentComparison {
  documentIds: string[];
  discrepancies: Discrepancy[];
  matchPercentage: number;
  recommendations: string[];
}

export interface Discrepancy {
  field: string;
  values: { documentId: string; value: any }[];
  severity: 'critical' | 'warning' | 'info';
  resolution?: string;
}

// Stubbed Document Intelligence Service
class DocumentIntelligenceService {
  async uploadDocument(upload: DocumentUpload): Promise<{ success: boolean; document?: any; error?: string }> {
    return {
      success: true,
      document: {
        id: `doc-${Date.now()}`,
        dealId: upload.dealId,
        name: upload.file.name,
        type: upload.type || 'other',
        status: 'uploaded',
        fileSize: upload.file.size,
      },
    };
  }

  async classifyDocument(documentId: string): Promise<{ documentType: DocumentType; confidence: number }> {
    return { documentType: 'other', confidence: 0.85 };
  }

  async extractData(documentId: string): Promise<ExtractedData> {
    return {
      documentId,
      documentType: 'other',
      confidence: 0.9,
      fields: [],
      tables: [],
      entities: [],
      signatures: [],
      metadata: {},
    };
  }

  async validateDocument(documentId: string): Promise<ValidationResult> {
    return {
      documentId,
      isValid: true,
      errors: [],
      warnings: [],
      suggestions: [],
    };
  }

  async compareDocuments(documentIds: string[]): Promise<DocumentComparison> {
    return {
      documentIds,
      discrepancies: [],
      matchPercentage: 100,
      recommendations: [],
    };
  }

  async processDocument(documentId: string): Promise<void> {
    console.log('Processing document:', documentId);
  }
}

export const documentIntelligenceService = new DocumentIntelligenceService();
export default documentIntelligenceService;
