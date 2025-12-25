// /src/lib/parsers/pdfParser.ts
// PDF parser with AI extraction for financial documents

import { supabase } from '@/integrations/supabase/client';

// ============================================================================
// TYPES
// ============================================================================

export interface ParsedPDFResult {
  filename: string;
  fileSize: number;
  parseTime: number;
  pageCount: number;
  documentType: PDFDocumentType;
  typeConfidence: number;
  extractedData: ExtractedData;
  tables: ExtractedTable[];
  textContent: string;
  warnings: ParseWarning[];
  errors: ParseError[];
}

export type PDFDocumentType = 
  | 'credit_agreement'
  | 'financial_statement'
  | 'compliance_certificate'
  | 'borrowing_base_certificate'
  | 'lpa'
  | 'capital_call_notice'
  | 'distribution_notice'
  | 'wire_instructions'
  | 'w9'
  | 'kyc_document'
  | 'cap_table'
  | 'payout_schedule'
  | 'unknown';

export interface ExtractedData {
  // Common fields
  documentDate?: Date;
  effectiveDate?: Date;
  
  // Credit Agreement
  borrowerName?: string;
  lenderNames?: string[];
  facilityType?: string;
  commitmentAmount?: number;
  interestRate?: string;
  maturityDate?: Date;
  covenants?: ExtractedCovenant[];
  
  // Financial Statement
  periodEndDate?: Date;
  periodType?: 'monthly' | 'quarterly' | 'annual';
  revenue?: number;
  ebitda?: number;
  netIncome?: number;
  totalDebt?: number;
  totalAssets?: number;
  
  // LP Documents
  fundName?: string;
  lpName?: string;
  commitmentAmount_lp?: number;
  callAmount?: number;
  distributionAmount?: number;
  
  // Wire Instructions
  beneficiaryName?: string;
  bankName?: string;
  accountNumber?: string;
  routingNumber?: string;
  swiftCode?: string;
  
  // Raw extraction
  rawFields: Record<string, any>;
  confidence: Record<string, number>;
}

export interface ExtractedCovenant {
  name: string;
  type: 'minimum' | 'maximum';
  threshold: number;
  unit: string;
  frequency: string;
  definition?: string;
}

export interface ExtractedTable {
  pageNumber: number;
  headers: string[];
  rows: string[][];
  confidence: number;
  tableType?: string;
}

export interface ParseWarning {
  type: string;
  message: string;
  page?: number;
}

export interface ParseError {
  type: string;
  message: string;
  page?: number;
  fatal: boolean;
}

// ============================================================================
// DOCUMENT TYPE DETECTION
// ============================================================================

const DOCUMENT_TYPE_KEYWORDS: Record<PDFDocumentType, string[]> = {
  credit_agreement: [
    'credit agreement', 'loan agreement', 'facility agreement',
    'revolving credit', 'term loan', 'borrower', 'lender', 'agent',
    'commitment', 'maturity date', 'interest rate', 'libor', 'sofr'
  ],
  financial_statement: [
    'financial statement', 'balance sheet', 'income statement',
    'statement of operations', 'cash flow', 'assets', 'liabilities',
    'revenue', 'ebitda', 'net income', 'fiscal year', 'quarter ended'
  ],
  compliance_certificate: [
    'compliance certificate', 'officer certificate', 'covenant compliance',
    'hereby certify', 'no default', 'financial covenant', 'leverage ratio',
    'interest coverage', 'fixed charge'
  ],
  borrowing_base_certificate: [
    'borrowing base', 'eligible receivables', 'eligible inventory',
    'advance rate', 'availability', 'concentration limit', 'ineligible'
  ],
  lpa: [
    'limited partnership agreement', 'lpa', 'limited partner',
    'general partner', 'capital commitment', 'management fee',
    'carried interest', 'distribution waterfall', 'clawback'
  ],
  capital_call_notice: [
    'capital call', 'drawdown notice', 'capital contribution',
    'funding notice', 'commitment percentage', 'due date'
  ],
  distribution_notice: [
    'distribution notice', 'distribution', 'return of capital',
    'profit distribution', 'carried interest distribution'
  ],
  wire_instructions: [
    'wire instructions', 'wire transfer', 'bank details',
    'beneficiary', 'account number', 'routing number', 'aba',
    'swift', 'iban', 'intermediary bank'
  ],
  w9: [
    'w-9', 'w9', 'request for taxpayer', 'taxpayer identification',
    'tin', 'ein', 'ssn', 'backup withholding'
  ],
  kyc_document: [
    'know your customer', 'kyc', 'beneficial owner',
    'anti-money laundering', 'aml', 'customer identification'
  ],
  cap_table: [
    'cap table', 'capitalization table', 'stockholder', 'shareholder',
    'shares outstanding', 'ownership percentage', 'share class', 'series'
  ],
  payout_schedule: [
    'payout schedule', 'payment schedule', 'proceeds allocation',
    'consideration', 'merger consideration', 'closing payment'
  ],
  unknown: []
};

function detectDocumentType(text: string): { type: PDFDocumentType; confidence: number } {
  const textLower = text.toLowerCase();
  const scores: Record<PDFDocumentType, number> = {} as any;
  
  for (const [docType, keywords] of Object.entries(DOCUMENT_TYPE_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      const regex = new RegExp(keyword, 'gi');
      const matches = textLower.match(regex);
      if (matches) {
        score += matches.length;
      }
    }
    scores[docType as PDFDocumentType] = score;
  }
  
  const maxScore = Math.max(...Object.values(scores));
  const bestType = Object.entries(scores).find(([, score]) => score === maxScore)?.[0] as PDFDocumentType || 'unknown';
  
  return {
    type: maxScore > 0 ? bestType : 'unknown',
    confidence: maxScore > 0 ? Math.min(maxScore / 20, 1) : 0
  };
}

// ============================================================================
// AI EXTRACTION
// ============================================================================

async function extractWithAI(
  text: string, 
  documentType: PDFDocumentType
): Promise<ExtractedData> {
  // Build extraction prompt based on document type
  const prompts: Record<PDFDocumentType, string> = {
    credit_agreement: `Extract the following from this credit agreement:
- Borrower name and entity type
- Lender names
- Facility type (Revolver, Term Loan, etc.)
- Total commitment amount
- Interest rate (base rate + spread)
- Maturity date
- Financial covenants (name, type, threshold, frequency)
- Reporting requirements`,

    financial_statement: `Extract the following from this financial statement:
- Period end date
- Period type (monthly, quarterly, annual)
- Revenue/Sales
- EBITDA or Adjusted EBITDA
- Net Income
- Total Debt
- Total Assets
- Cash and equivalents
- Any adjustments or add-backs`,

    compliance_certificate: `Extract the following from this compliance certificate:
- Borrower name
- Certification date
- Period end date
- For each covenant tested:
  - Covenant name
  - Required threshold
  - Actual value
  - In compliance (yes/no)
- Any defaults or events of default mentioned`,

    borrowing_base_certificate: `Extract the following from this borrowing base certificate:
- Borrower name
- Certificate date
- Gross receivables
- Eligible receivables
- AR advance rate
- Gross inventory
- Eligible inventory
- Inventory advance rate
- Total availability
- Outstanding loans
- Excess availability`,

    lpa: `Extract the following from this LPA:
- Fund name
- General partner name
- Target fund size
- Management fee percentage
- Carried interest percentage
- Preferred return
- Investment period
- Fund term`,

    capital_call_notice: `Extract the following from this capital call notice:
- Fund name
- Call date
- Due date
- Total call amount
- Purpose of call
- For each LP (if listed):
  - LP name
  - Commitment amount
  - Call percentage
  - Amount due`,

    distribution_notice: `Extract the following from this distribution notice:
- Fund name
- Distribution date
- Total distribution amount
- Distribution type (return of capital, profit, etc.)
- For each LP (if listed):
  - LP name
  - Distribution amount`,

    wire_instructions: `Extract the following wire instructions:
- Beneficiary name
- Beneficiary address
- Bank name
- Bank address
- Account number
- Routing/ABA number
- SWIFT code (if international)
- Reference/memo instructions`,

    w9: `Extract the following from this W-9:
- Name
- Business name (if different)
- Entity type
- Tax ID (EIN or SSN - last 4 digits only)
- Address
- Certification date`,

    kyc_document: `Extract the following KYC information:
- Entity name
- Entity type
- Formation jurisdiction
- Principal place of business
- Beneficial owners (name, title, ownership %)
- Authorized signers`,

    cap_table: `Extract the following from this cap table:
- Company name
- As-of date
- For each shareholder:
  - Name
  - Share class
  - Number of shares
  - Ownership percentage
- Total shares outstanding by class`,

    payout_schedule: `Extract the following from this payout schedule:
- Transaction name
- Total consideration
- For each recipient:
  - Name
  - Payment amount
  - Payment type (cash, stock, etc.)
  - Any holdbacks or escrow amounts`,

    unknown: `Extract any relevant financial or legal information from this document.`
  };

  const prompt = prompts[documentType] || prompts.unknown;

  try {
    // Call the document-process Edge Function
    const { data, error } = await supabase.functions.invoke('document-process', {
      body: {
        text: text.substring(0, 50000), // Limit text length
        documentType,
        extractionPrompt: prompt
      }
    });

    if (error) throw error;

    return {
      ...data.extractedData,
      rawFields: data.rawFields || {},
      confidence: data.confidence || {}
    };
  } catch (error) {
    console.error('AI extraction failed:', error);
    
    // Return basic extraction from text patterns
    return extractWithPatterns(text, documentType);
  }
}

// ============================================================================
// PATTERN-BASED EXTRACTION (Fallback)
// ============================================================================

function extractWithPatterns(text: string, documentType: PDFDocumentType): ExtractedData {
  const result: ExtractedData = {
    rawFields: {},
    confidence: {}
  };

  // Extract dates
  const datePatterns = [
    /(?:dated|as of|effective)\s*:?\s*([A-Za-z]+\s+\d{1,2},?\s+\d{4})/gi,
    /(?:dated|as of|effective)\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/gi,
  ];
  
  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      result.documentDate = new Date(match[1]);
      result.confidence['documentDate'] = 0.7;
      break;
    }
  }

  // Extract amounts
  const amountPattern = /\$\s*([\d,]+(?:\.\d{2})?)\s*(?:million|M|MM)?/gi;
  const amounts: number[] = [];
  let match;
  while ((match = amountPattern.exec(text)) !== null) {
    let amount = parseFloat(match[1].replace(/,/g, ''));
    if (match[0].toLowerCase().includes('million') || match[0].includes('M')) {
      amount *= 1000000;
    }
    amounts.push(amount);
  }
  
  if (amounts.length > 0) {
    // Largest amount is likely the commitment/total
    result.commitmentAmount = Math.max(...amounts);
    result.confidence['commitmentAmount'] = 0.5;
  }

  // Extract entity names (look for "LLC", "Inc.", "Corp.", etc.)
  const entityPattern = /([A-Z][A-Za-z\s&]+(?:LLC|Inc\.?|Corp\.?|L\.P\.|LP|Ltd\.?))/g;
  const entities: string[] = [];
  while ((match = entityPattern.exec(text)) !== null) {
    entities.push(match[1].trim());
  }
  
  if (entities.length > 0) {
    result.borrowerName = entities[0];
    result.confidence['borrowerName'] = 0.5;
  }

  // Extract interest rates
  const ratePattern = /(?:SOFR|LIBOR|L)\s*\+\s*(\d+(?:\.\d+)?)\s*(?:bps|%|basis points)?/gi;
  const rateMatch = text.match(ratePattern);
  if (rateMatch) {
    result.interestRate = rateMatch[0];
    result.confidence['interestRate'] = 0.6;
  }

  return result;
}

// ============================================================================
// TABLE EXTRACTION
// ============================================================================

function extractTables(text: string): ExtractedTable[] {
  const tables: ExtractedTable[] = [];
  
  // Look for table-like structures in text
  // This is a simplified version - real implementation would use PDF structure
  const lines = text.split('\n');
  let currentTable: { headers: string[]; rows: string[][] } | null = null;
  let tableStartLine = 0;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Detect potential table headers (multiple columns separated by spaces/tabs)
    const columns = line.split(/\s{2,}|\t/).filter(c => c.trim());
    
    if (columns.length >= 3) {
      if (!currentTable) {
        // Start new table
        currentTable = { headers: columns, rows: [] };
        tableStartLine = i;
      } else {
        // Add row to current table
        if (columns.length === currentTable.headers.length) {
          currentTable.rows.push(columns);
        } else if (currentTable.rows.length > 0) {
          // End current table and start new one
          tables.push({
            pageNumber: Math.floor(tableStartLine / 50) + 1, // Estimate page
            headers: currentTable.headers,
            rows: currentTable.rows,
            confidence: 0.6
          });
          currentTable = { headers: columns, rows: [] };
          tableStartLine = i;
        }
      }
    } else if (currentTable && currentTable.rows.length > 0 && line === '') {
      // Empty line might end table
      tables.push({
        pageNumber: Math.floor(tableStartLine / 50) + 1,
        headers: currentTable.headers,
        rows: currentTable.rows,
        confidence: 0.6
      });
      currentTable = null;
    }
  }
  
  // Don't forget last table
  if (currentTable && currentTable.rows.length > 0) {
    tables.push({
      pageNumber: Math.floor(tableStartLine / 50) + 1,
      headers: currentTable.headers,
      rows: currentTable.rows,
      confidence: 0.6
    });
  }
  
  return tables;
}

// ============================================================================
// MAIN PARSER
// ============================================================================

export async function parsePDFFile(file: File): Promise<ParsedPDFResult> {
  const startTime = Date.now();
  const warnings: ParseWarning[] = [];
  const errors: ParseError[] = [];
  
  try {
    // Read file as base64
    const arrayBuffer = await file.arrayBuffer();
    const base64 = btoa(
      new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );
    
    // Call Edge Function for PDF processing
    let textContent = '';
    let pageCount = 0;
    
    try {
      const { data, error } = await supabase.functions.invoke('document-classify', {
        body: {
          fileBase64: base64,
          filename: file.name,
          mimeType: file.type
        }
      });
      
      if (error) throw error;
      
      textContent = data.textContent || '';
      pageCount = data.pageCount || 1;
    } catch (e) {
      // Fallback: try to extract text client-side
      warnings.push({
        type: 'extraction_fallback',
        message: 'Using fallback text extraction'
      });
      
      // For demo purposes, we'll use a placeholder
      textContent = `[PDF content from ${file.name}]`;
      pageCount = 1;
    }
    
    // Detect document type
    const { type: documentType, confidence: typeConfidence } = detectDocumentType(textContent);
    
    // Extract data using AI
    const extractedData = await extractWithAI(textContent, documentType);
    
    // Extract tables
    const tables = extractTables(textContent);
    
    return {
      filename: file.name,
      fileSize: file.size,
      parseTime: Date.now() - startTime,
      pageCount,
      documentType,
      typeConfidence,
      extractedData,
      tables,
      textContent: textContent.substring(0, 10000), // Truncate for storage
      warnings,
      errors
    };
    
  } catch (error) {
    errors.push({
      type: 'parse_error',
      message: error instanceof Error ? error.message : 'Failed to parse PDF file',
      fatal: true
    });
    
    return {
      filename: file.name,
      fileSize: file.size,
      parseTime: Date.now() - startTime,
      pageCount: 0,
      documentType: 'unknown',
      typeConfidence: 0,
      extractedData: { rawFields: {}, confidence: {} },
      tables: [],
      textContent: '',
      warnings,
      errors
    };
  }
}

export default parsePDFFile;
