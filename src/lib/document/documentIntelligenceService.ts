/**
 * PIVT Document Intelligence Service - Stubbed implementation
 */

export type DocumentType = 'stock_purchase_agreement' | 'merger_agreement' | 'cap_table' | 'payout_schedule' | 'wire_instructions' | 'w9_form' | 'w8_form' | 'government_id' | 'certificate_of_incorporation' | 'operating_agreement' | 'resolution' | 'bank_statement' | 'proof_of_address' | 'other';
export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'requires_review';
export type ValidationStatus = 'pending' | 'valid' | 'warnings' | 'errors';

export interface Document {
  id: string;
  dealId: string;
  filename: string;
  documentType: DocumentType | null;
  processingStatus: ProcessingStatus;
  validationStatus: ValidationStatus;
}

export interface ClassificationResult {
  documentType: DocumentType;
  confidence: number;
  alternativeTypes: Array<{ type: DocumentType; confidence: number }>;
}

export interface ExtractionResult {
  success: boolean;
  data: any | null;
  confidence: number;
  model: string;
  tokensUsed: number;
  error?: string;
}

class DocumentIntelligenceService {
  async uploadDocument(dealId: string, file: File, uploadedBy: string): Promise<{ success: boolean; document?: Document; error?: string }> {
    return {
      success: true,
      document: {
        id: `doc-${Date.now()}`,
        dealId,
        filename: file.name,
        documentType: null,
        processingStatus: 'pending',
        validationStatus: 'pending',
      },
    };
  }

  async classifyDocument(documentId: string): Promise<ClassificationResult> {
    return { documentType: 'other', confidence: 50, alternativeTypes: [] };
  }

  async extractData(documentId: string): Promise<ExtractionResult> {
    return { success: true, data: null, confidence: 0, model: 'stub', tokensUsed: 0 };
  }

  async processDocument(documentId: string): Promise<void> {
    console.log('Processing document:', documentId);
  }
}

export const documentIntelligenceService = new DocumentIntelligenceService();
export default documentIntelligenceService;
