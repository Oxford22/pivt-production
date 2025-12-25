// /src/lib/parsers/excelParser.ts
// Bulletproof Excel parser for financial documents

import * as XLSX from 'xlsx';

// ============================================================================
// TYPES
// ============================================================================

export interface ParsedExcelResult {
  filename: string;
  fileSize: number;
  parseTime: number;
  sheets: ParsedSheet[];
  warnings: ParseWarning[];
  errors: ParseError[];
}

export interface ParsedSheet {
  sheetName: string;
  sheetIndex: number;
  detectedType: DocumentType;
  typeConfidence: number;
  columns: ColumnMapping[];
  unmappedColumns: string[];
  rows: Record<string, any>[];
  rowCount: number;
  headerRowIndex: number;
  qualityScore: number;
  completenessScore: number;
  validityScore: number;
}

export interface ColumnMapping {
  sourceColumn: string;
  sourceIndex: number;
  targetField: string;
  confidence: number;
  sampleValues: any[];
  detectedType: DataType;
  transformations: string[];
}

export interface ParseWarning {
  type: string;
  message: string;
  sheet?: string;
  row?: number;
  column?: string;
}

export interface ParseError {
  type: string;
  message: string;
  sheet?: string;
  row?: number;
  column?: string;
  fatal: boolean;
}

type DocumentType = 
  | 'portfolio' 
  | 'financials' 
  | 'covenants' 
  | 'lp_schedule' 
  | 'ar_aging' 
  | 'inventory' 
  | 'cap_table' 
  | 'payout' 
  | 'borrowing_base'
  | 'unknown';

type DataType = 
  | 'string' 
  | 'number' 
  | 'currency' 
  | 'percentage' 
  | 'date' 
  | 'rate' 
  | 'ratio' 
  | 'boolean' 
  | 'unknown';

// ============================================================================
// COLUMN ALIASES - Maps various column names to standard fields
// ============================================================================

const FIELD_ALIASES: Record<string, string[]> = {
  // Credit Facility Fields
  borrower_name: [
    'borrower', 'company', 'company name', 'obligor', 'counterparty',
    'issuer', 'credit', 'entity', 'entity name', 'debtor', 'customer', 'name'
  ],
  facility_type: [
    'facility type', 'type', 'loan type', 'product', 'product type',
    'facility', 'structure', 'instrument', 'deal type'
  ],
  commitment_amount: [
    'commitment', 'facility size', 'total commitment', 'committed',
    'facility amount', 'size', 'total facility', 'commitment amount', 'commit'
  ],
  funded_amount: [
    'funded', 'outstanding', 'drawn', 'current balance', 'principal',
    'outstanding principal', 'funded amount', 'balance', 'current outstanding',
    'outstanding balance', 'drawn amount'
  ],
  available_amount: [
    'available', 'availability', 'undrawn', 'remaining', 'unused', 'available amount'
  ],
  interest_rate: [
    'rate', 'interest rate', 'spread', 'coupon', 'margin', 'pricing',
    'all-in rate', 'current rate', 'interest'
  ],
  maturity_date: [
    'maturity', 'maturity date', 'due date', 'termination', 'expiration',
    'expiry', 'term end', 'final maturity'
  ],
  effective_date: [
    'effective', 'effective date', 'start date', 'closing date', 'close date',
    'origination', 'origination date'
  ],
  
  // Financial Statement Fields
  revenue: [
    'revenue', 'net revenue', 'total revenue', 'sales', 'net sales',
    'total sales', 'turnover', 'income', 'gross income', 'top line'
  ],
  ebitda: [
    'ebitda', 'adjusted ebitda', 'adj ebitda', 'adj. ebitda',
    'operating income', 'operating profit', 'ebit'
  ],
  total_debt: [
    'total debt', 'debt', 'total indebtedness', 'funded debt',
    'gross debt', 'borrowings', 'loans and borrowings', 'indebtedness'
  ],
  interest_expense: [
    'interest expense', 'interest', 'int expense', 'int exp',
    'finance costs', 'interest cost', 'interest paid'
  ],
  net_income: [
    'net income', 'net profit', 'profit', 'earnings', 'bottom line',
    'net earnings', 'profit after tax'
  ],
  
  // LP/Treasury Fields
  lp_name: [
    'investor', 'lp', 'limited partner', 'lp name', 'investor name',
    'partner', 'client', 'subscriber', 'investor legal name'
  ],
  commitment: [
    'commitment', 'committed', 'subscription', 'commitment amount', 'capital commitment'
  ],
  contributed: [
    'contributed', 'called', 'funded', 'paid in', 'paid-in',
    'capital called', 'contributions', 'total called'
  ],
  distributed: [
    'distributed', 'distributions', 'returned', 'paid out', 'total distributed'
  ],
  
  // Cap Table Fields
  shareholder_name: [
    'shareholder', 'holder', 'owner', 'stockholder', 'investor',
    'name', 'party', 'recipient'
  ],
  shares: [
    'shares', 'share count', 'number of shares', 'units', 'share amount'
  ],
  ownership_percentage: [
    'ownership', 'percentage', 'ownership %', '% ownership', 'percent',
    'stake', 'equity %', 'ownership percentage'
  ],
  share_class: [
    'class', 'share class', 'series', 'security type', 'type'
  ],
  
  // Payout Fields
  payment_amount: [
    'amount', 'payment', 'payment amount', 'payout', 'proceeds',
    'net proceeds', 'gross proceeds', 'consideration'
  ],
  bank_name: [
    'bank', 'bank name', 'financial institution', 'receiving bank'
  ],
  account_number: [
    'account', 'account number', 'acct', 'acct #', 'account #'
  ],
  routing_number: [
    'routing', 'routing number', 'aba', 'aba #', 'routing #', 'aba number'
  ],
  
  // Common Fields
  status: [
    'status', 'state', 'condition', 'current status'
  ],
  notes: [
    'notes', 'comments', 'remarks', 'description', 'memo'
  ],
  email: [
    'email', 'email address', 'e-mail', 'contact email'
  ],
  phone: [
    'phone', 'telephone', 'phone number', 'contact phone', 'tel'
  ],
};

// ============================================================================
// NUMBER PARSING - Handle every format used in finance
// ============================================================================

const NULL_VALUES = ['', '-', '--', 'n/a', 'na', '#n/a', '#ref!', '#value!', 'tbd', 'null', 'undefined', '#div/0!'];

export function parseNumber(value: any): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return isNaN(value) ? null : value;
  
  let str = String(value).trim();
  
  // Handle special values
  if (NULL_VALUES.includes(str.toLowerCase())) return null;
  
  // Detect accounting negative (parentheses)
  const isNegative = str.startsWith('(') && str.endsWith(')');
  if (isNegative) str = str.slice(1, -1);
  
  // Also handle leading minus
  const hasLeadingMinus = str.startsWith('-');
  if (hasLeadingMinus) str = str.slice(1);
  
  // Remove currency symbols and spaces
  str = str.replace(/[$€£¥₹]/g, '').replace(/\s/g, '');
  
  // Handle millions/billions shorthand
  const multipliers: Record<string, number> = { 
    'B': 1e9, 'BN': 1e9, 'BILLION': 1e9,
    'M': 1e6, 'MM': 1e6, 'MN': 1e6, 'MILLION': 1e6, 'MIL': 1e6,
    'K': 1e3, 'THOUSAND': 1e3
  };
  
  for (const [suffix, mult] of Object.entries(multipliers)) {
    if (str.toUpperCase().endsWith(suffix)) {
      str = str.slice(0, -suffix.length);
      const num = parseFloat(str.replace(/,/g, ''));
      if (isNaN(num)) return null;
      return (isNegative || hasLeadingMinus) ? -num * mult : num * mult;
    }
  }
  
  // Handle ratios (3.5x, 3.5:1)
  if (str.toLowerCase().endsWith('x')) str = str.slice(0, -1);
  if (str.includes(':')) str = str.split(':')[0];
  
  // Handle percentages
  const isPercent = str.endsWith('%');
  if (isPercent) str = str.slice(0, -1);
  
  // Handle basis points
  str = str.replace(/bps?$/i, '');
  
  // Detect European vs US number format
  // European: 1.000,00 (dot for thousands, comma for decimal)
  // US: 1,000.00 (comma for thousands, dot for decimal)
  const hasEuropeanFormat = /^\d{1,3}(\.\d{3})*(,\d+)?$/.test(str);
  if (hasEuropeanFormat) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else {
    str = str.replace(/,/g, '');
  }
  
  const num = parseFloat(str);
  if (isNaN(num)) return null;
  
  let result = (isNegative || hasLeadingMinus) ? -num : num;
  if (isPercent) result = result / 100;
  
  return result;
}

// ============================================================================
// DATE PARSING - Handle every date format used in finance
// ============================================================================

export function parseDate(value: any): Date | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  
  // Handle Excel serial dates
  if (typeof value === 'number') {
    // Excel dates are days since 1900-01-01 (with a bug for 1900 leap year)
    if (value > 1 && value < 100000) {
      const excelEpoch = new Date(1899, 11, 30);
      const date = new Date(excelEpoch.getTime() + value * 24 * 60 * 60 * 1000);
      return isNaN(date.getTime()) ? null : date;
    }
    return null;
  }
  
  let str = String(value).trim();
  if (NULL_VALUES.includes(str.toLowerCase())) return null;
  
  // Handle quarter formats (Q4 2024, Q4'24, 4Q24, etc.)
  const quarterMatch = str.match(/^(?:Q(\d)|(\d)Q)['\s-]?(\d{2,4})$/i) ||
                       str.match(/^Q(\d)['\s-]?(\d{2,4})$/i);
  if (quarterMatch) {
    const quarter = parseInt(quarterMatch[1] || quarterMatch[2]);
    let year = parseInt(quarterMatch[3] || quarterMatch[2]);
    if (year < 100) year += 2000;
    const month = quarter * 3; // End of quarter
    return new Date(year, month - 1, new Date(year, month, 0).getDate());
  }
  
  // Handle fiscal year formats (FY2024, FY24)
  const fyMatch = str.match(/^FY['\s-]?(\d{2,4})$/i);
  if (fyMatch) {
    let year = parseInt(fyMatch[1]);
    if (year < 100) year += 2000;
    return new Date(year, 11, 31); // End of fiscal year
  }
  
  // Handle month-year formats (Dec-24, Dec 2024, December 2024, 12/2024)
  const monthYearMatch = str.match(/^([A-Za-z]+)['\s-]?(\d{2,4})$/i) ||
                         str.match(/^(\d{1,2})\/(\d{4})$/);
  if (monthYearMatch) {
    const months: Record<string, number> = {
      jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
      apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
      aug: 7, august: 7, sep: 8, sept: 8, september: 8,
      oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11
    };
    
    let month: number;
    let year: number;
    
    if (/^\d+$/.test(monthYearMatch[1])) {
      month = parseInt(monthYearMatch[1]) - 1;
      year = parseInt(monthYearMatch[2]);
    } else {
      month = months[monthYearMatch[1].toLowerCase()];
      year = parseInt(monthYearMatch[2]);
    }
    
    if (month !== undefined) {
      if (year < 100) year += 2000;
      return new Date(year, month, new Date(year, month + 1, 0).getDate());
    }
  }
  
  // Try standard date parsing
  const formats = [
    // ISO
    /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
    /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/,
    // US
    /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/,
    /^(\d{1,2})-(\d{1,2})-(\d{2,4})$/,
    // European
    /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/,
  ];
  
  for (const format of formats) {
    const match = str.match(format);
    if (match) {
      let year: number, month: number, day: number;
      
      if (format.source.startsWith('^(\\d{4})')) {
        // ISO format: YYYY-MM-DD
        year = parseInt(match[1]);
        month = parseInt(match[2]) - 1;
        day = parseInt(match[3]);
      } else {
        // US/European format
        const first = parseInt(match[1]);
        const second = parseInt(match[2]);
        year = parseInt(match[3]);
        
        if (year < 100) year += 2000;
        
        // Determine if MM/DD or DD/MM
        if (first > 12) {
          // Must be DD/MM
          day = first;
          month = second - 1;
        } else if (second > 12) {
          // Must be MM/DD
          month = first - 1;
          day = second;
        } else {
          // Ambiguous - assume US format (MM/DD)
          month = first - 1;
          day = second;
        }
      }
      
      const date = new Date(year, month, day);
      if (!isNaN(date.getTime())) return date;
    }
  }
  
  // Try written formats
  const writtenMatch = str.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{2,4})$/i) ||
                       str.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{2,4})$/i) ||
                       str.match(/^(\d{1,2})-([A-Za-z]+)-(\d{2,4})$/i);
  if (writtenMatch) {
    const months: Record<string, number> = {
      jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
      apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
      aug: 7, august: 7, sep: 8, sept: 8, september: 8,
      oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11
    };
    
    let month: number, day: number, year: number;
    
    if (/^\d+$/.test(writtenMatch[1])) {
      day = parseInt(writtenMatch[1]);
      month = months[writtenMatch[2].toLowerCase()];
      year = parseInt(writtenMatch[3]);
    } else {
      month = months[writtenMatch[1].toLowerCase()];
      day = parseInt(writtenMatch[2]);
      year = parseInt(writtenMatch[3]);
    }
    
    if (month !== undefined) {
      if (year < 100) year += 2000;
      const date = new Date(year, month, day);
      if (!isNaN(date.getTime())) return date;
    }
  }
  
  // Last resort: try native Date parsing
  const nativeDate = new Date(str);
  return isNaN(nativeDate.getTime()) ? null : nativeDate;
}

// ============================================================================
// INTEREST RATE PARSING
// ============================================================================

export interface ParsedRate {
  rateType: 'fixed' | 'floating';
  baseRate: 'SOFR' | 'LIBOR' | 'Prime' | 'Fixed' | string;
  spreadBps: number | null;
  fixedRate: number | null;
  floorBps: number | null;
  capBps: number | null;
  raw: string;
}

export function parseInterestRate(value: any): ParsedRate {
  const raw = String(value || '').trim();
  const str = raw.toUpperCase();
  
  // Base rate detection
  const basePatterns: Record<string, string> = {
    'SOFR': 'SOFR',
    'TERM SOFR': 'SOFR',
    'S+': 'SOFR',
    'LIBOR': 'LIBOR',
    'L+': 'LIBOR',
    'PRIME': 'Prime',
    'P+': 'Prime',
    'BASE': 'Base',
    'B+': 'Base'
  };
  
  let baseRate = 'Fixed';
  for (const [pattern, rate] of Object.entries(basePatterns)) {
    if (str.includes(pattern)) {
      baseRate = rate;
      break;
    }
  }
  
  // Extract spread
  let spreadBps: number | null = null;
  const spreadMatch = str.match(/[+\s](\d+(?:\.\d+)?)\s*(?:BPS|BP)?/i) ||
                      str.match(/[+\s](\d+(?:\.\d+)?)\s*%/);
  if (spreadMatch) {
    const spreadValue = parseFloat(spreadMatch[1]);
    // If value is small (< 20), assume it's percentage, convert to bps
    spreadBps = spreadValue < 20 ? spreadValue * 100 : spreadValue;
  }
  
  // Extract fixed rate (if no base rate found)
  let fixedRate: number | null = null;
  if (baseRate === 'Fixed') {
    const rateMatch = str.match(/(\d+(?:\.\d+)?)\s*%?/);
    if (rateMatch) {
      const rateValue = parseFloat(rateMatch[1]);
      fixedRate = rateValue > 1 ? rateValue / 100 : rateValue;
    }
  }
  
  // Extract floor
  let floorBps: number | null = null;
  const floorMatch = str.match(/(\d+(?:\.\d+)?)\s*%?\s*FLOOR/i) ||
                     str.match(/FLOOR\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%?/i);
  if (floorMatch) {
    const floorValue = parseFloat(floorMatch[1]);
    floorBps = floorValue < 20 ? floorValue * 100 : floorValue;
  }
  
  return {
    rateType: baseRate === 'Fixed' ? 'fixed' : 'floating',
    baseRate,
    spreadBps,
    fixedRate,
    floorBps,
    capBps: null,
    raw
  };
}

// ============================================================================
// ENTITY NAME NORMALIZATION
// ============================================================================

export function normalizeEntityName(name: string): string {
  let normalized = name.trim().toUpperCase();
  
  // Remove common suffixes
  const suffixes = [
    ', LLC', ' LLC', ', L.L.C.', ' L.L.C.',
    ', INC.', ' INC.', ', INC', ' INC',
    ', INCORPORATED', ' INCORPORATED',
    ', CORP.', ' CORP.', ', CORP', ' CORP',
    ', CORPORATION', ' CORPORATION',
    ', LTD.', ' LTD.', ', LTD', ' LTD',
    ', LIMITED', ' LIMITED',
    ', LP', ' LP', ', L.P.', ' L.P.',
    ', LLP', ' LLP', ', L.L.P.', ' L.L.P.',
    ', CO.', ' CO.', ', CO', ' CO',
    ', COMPANY', ' COMPANY',
    ', PC', ' PC', ', P.C.', ' P.C.',
    ', NA', ' NA', ', N.A.', ' N.A.',
    ', PLC', ' PLC', ', P.L.C.', ' P.L.C.'
  ];
  
  for (const suffix of suffixes) {
    if (normalized.endsWith(suffix.toUpperCase())) {
      normalized = normalized.slice(0, -suffix.length);
      break;
    }
  }
  
  // Remove common prefixes
  if (normalized.startsWith('THE ')) {
    normalized = normalized.slice(4);
  }
  
  // Normalize spacing and punctuation
  normalized = normalized.replace(/\s+/g, ' ').trim();
  normalized = normalized.replace(/[.,'"]/g, '');
  
  return normalized;
}

// ============================================================================
// DATA TYPE DETECTION
// ============================================================================

function inferDataType(values: any[]): DataType {
  const nonNullValues = values.filter(v => v !== null && v !== undefined && v !== '');
  if (nonNullValues.length === 0) return 'unknown';
  
  let dateCount = 0;
  let numberCount = 0;
  let currencyCount = 0;
  let percentCount = 0;
  let rateCount = 0;
  let ratioCount = 0;
  
  for (const value of nonNullValues) {
    const str = String(value).trim();
    
    // Check for currency indicators
    if (/[$€£¥₹]/.test(str) || /^\(?\d[\d,]*\.?\d*\)?$/.test(str.replace(/[$€£¥₹,\s]/g, ''))) {
      currencyCount++;
    }
    
    // Check for percentage
    if (str.endsWith('%')) {
      percentCount++;
    }
    
    // Check for rate (L+350, SOFR+, etc.)
    if (/[LS]\+|SOFR|LIBOR|PRIME/i.test(str)) {
      rateCount++;
    }
    
    // Check for ratio (3.5x, 3.5:1)
    if (/\d+\.?\d*x$/i.test(str) || /\d+\.?\d*\s*:\s*1/.test(str)) {
      ratioCount++;
    }
    
    // Check for date
    if (parseDate(value) !== null) {
      dateCount++;
    }
    
    // Check for number
    if (parseNumber(value) !== null) {
      numberCount++;
    }
  }
  
  const total = nonNullValues.length;
  const threshold = 0.7;
  
  if (rateCount / total >= threshold) return 'rate';
  if (ratioCount / total >= threshold) return 'ratio';
  if (percentCount / total >= threshold) return 'percentage';
  if (currencyCount / total >= threshold) return 'currency';
  if (dateCount / total >= threshold) return 'date';
  if (numberCount / total >= threshold) return 'number';
  
  return 'string';
}

// ============================================================================
// HEADER ROW DETECTION
// ============================================================================

const HEADER_KEYWORDS = [
  // Financial
  'borrower', 'company', 'name', 'entity', 'counterparty',
  'amount', 'balance', 'commitment', 'outstanding',
  'date', 'maturity', 'effective',
  'rate', 'spread', 'coupon',
  // LP/Treasury
  'investor', 'lp', 'limited partner',
  'contribution', 'distribution',
  // Cap Table
  'shareholder', 'shares', 'ownership', 'class',
  // General
  'id', 'number', 'reference', 'type', 'status', 'notes', 'email', 'phone'
];

function detectHeaderRow(sheet: XLSX.WorkSheet): number {
  const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
  
  for (let row = range.s.r; row < Math.min(range.s.r + 20, range.e.r); row++) {
    let textCells = 0;
    let keywordMatches = 0;
    
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellRef = XLSX.utils.encode_cell({ r: row, c: col });
      const cell = sheet[cellRef];
      
      if (cell && typeof cell.v === 'string') {
        textCells++;
        const cellLower = cell.v.toLowerCase();
        if (HEADER_KEYWORDS.some(kw => cellLower.includes(kw))) {
          keywordMatches++;
        }
      }
    }
    
    // If we have at least 3 text cells and 2 keyword matches, this is likely the header
    if (textCells >= 3 && keywordMatches >= 2) {
      return row;
    }
  }
  
  return 0; // Default to first row
}

// ============================================================================
// DOCUMENT TYPE DETECTION
// ============================================================================

function detectDocumentType(headers: string[], sampleData: any[][]): { type: DocumentType; confidence: number } {
  const headerLower = headers.map(h => h.toLowerCase());
  const scores: Record<DocumentType, number> = {
    portfolio: 0,
    financials: 0,
    covenants: 0,
    lp_schedule: 0,
    ar_aging: 0,
    inventory: 0,
    cap_table: 0,
    payout: 0,
    borrowing_base: 0,
    unknown: 0
  };
  
  // Portfolio indicators
  if (headerLower.some(h => ['borrower', 'obligor', 'counterparty', 'facility'].some(k => h.includes(k)))) {
    scores.portfolio += 3;
  }
  if (headerLower.some(h => ['commitment', 'funded', 'outstanding'].some(k => h.includes(k)))) {
    scores.portfolio += 2;
  }
  if (headerLower.some(h => ['maturity', 'spread', 'rate'].some(k => h.includes(k)))) {
    scores.portfolio += 1;
  }
  
  // Financial statement indicators
  if (headerLower.some(h => ['revenue', 'ebitda', 'income', 'expense'].some(k => h.includes(k)))) {
    scores.financials += 3;
  }
  if (headerLower.some(h => ['assets', 'liabilities', 'equity'].some(k => h.includes(k)))) {
    scores.financials += 2;
  }
  
  // LP schedule indicators
  if (headerLower.some(h => ['investor', 'lp', 'limited partner'].some(k => h.includes(k)))) {
    scores.lp_schedule += 3;
  }
  if (headerLower.some(h => ['commitment', 'contribution', 'distribution'].some(k => h.includes(k)))) {
    scores.lp_schedule += 2;
  }
  
  // Cap table indicators
  if (headerLower.some(h => ['shareholder', 'stockholder', 'holder'].some(k => h.includes(k)))) {
    scores.cap_table += 3;
  }
  if (headerLower.some(h => ['shares', 'ownership', 'percentage', 'class', 'series'].some(k => h.includes(k)))) {
    scores.cap_table += 2;
  }
  
  // Payout indicators
  if (headerLower.some(h => ['payout', 'proceeds', 'wire', 'payment'].some(k => h.includes(k)))) {
    scores.payout += 3;
  }
  if (headerLower.some(h => ['bank', 'account', 'routing', 'aba'].some(k => h.includes(k)))) {
    scores.payout += 2;
  }
  
  // AR aging indicators
  if (headerLower.some(h => ['invoice', 'customer', 'aging', 'receivable'].some(k => h.includes(k)))) {
    scores.ar_aging += 3;
  }
  if (headerLower.some(h => ['30 day', '60 day', '90 day', 'current', 'past due'].some(k => h.includes(k)))) {
    scores.ar_aging += 2;
  }
  
  // Borrowing base indicators
  if (headerLower.some(h => ['borrowing base', 'eligible', 'ineligible', 'advance rate'].some(k => h.includes(k)))) {
    scores.borrowing_base += 3;
  }
  
  // Find highest score
  const maxScore = Math.max(...Object.values(scores));
  const bestType = Object.entries(scores).find(([, score]) => score === maxScore)?.[0] as DocumentType || 'unknown';
  
  return {
    type: maxScore > 0 ? bestType : 'unknown',
    confidence: maxScore > 0 ? Math.min(maxScore / 8, 1) : 0
  };
}

// ============================================================================
// COLUMN MAPPING
// ============================================================================

function detectColumnMapping(header: string, sampleValues: any[]): { field: string; confidence: number } {
  const normalizedHeader = header.toLowerCase().trim();
  
  // Exact match
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    if (aliases.includes(normalizedHeader)) {
      return { field, confidence: 0.95 };
    }
  }
  
  // Partial match
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    for (const alias of aliases) {
      if (normalizedHeader.includes(alias) || alias.includes(normalizedHeader)) {
        return { field, confidence: 0.75 };
      }
    }
  }
  
  // Type-based inference from sample values
  const inferredType = inferDataType(sampleValues);
  
  // If all values look like currency, it's probably an amount field
  if (inferredType === 'currency') {
    if (normalizedHeader.includes('commit')) return { field: 'commitment_amount', confidence: 0.6 };
    if (normalizedHeader.includes('fund') || normalizedHeader.includes('out')) 
      return { field: 'funded_amount', confidence: 0.6 };
    if (normalizedHeader.includes('pay') || normalizedHeader.includes('amount'))
      return { field: 'payment_amount', confidence: 0.6 };
  }
  
  // If all values look like dates
  if (inferredType === 'date') {
    if (normalizedHeader.includes('mat')) return { field: 'maturity_date', confidence: 0.6 };
    if (normalizedHeader.includes('effect') || normalizedHeader.includes('start')) 
      return { field: 'effective_date', confidence: 0.6 };
  }
  
  return { field: 'unknown', confidence: 0 };
}

// ============================================================================
// MAIN PARSER
// ============================================================================

export async function parseExcelFile(file: File): Promise<ParsedExcelResult> {
  const startTime = Date.now();
  const warnings: ParseWarning[] = [];
  const errors: ParseError[] = [];
  
  try {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { 
      type: 'array',
      cellDates: true,
      cellNF: true,
      cellStyles: true
    });
    
    const sheets: ParsedSheet[] = [];
    
    for (let sheetIndex = 0; sheetIndex < workbook.SheetNames.length; sheetIndex++) {
      const sheetName = workbook.SheetNames[sheetIndex];
      const sheet = workbook.Sheets[sheetName];
      
      if (!sheet['!ref']) {
        warnings.push({
          type: 'empty_sheet',
          message: `Sheet "${sheetName}" is empty`,
          sheet: sheetName
        });
        continue;
      }
      
      // Detect header row
      const headerRowIndex = detectHeaderRow(sheet);
      
      // Get headers
      const range = XLSX.utils.decode_range(sheet['!ref']);
      const headers: string[] = [];
      
      for (let col = range.s.c; col <= range.e.c; col++) {
        const cellRef = XLSX.utils.encode_cell({ r: headerRowIndex, c: col });
        const cell = sheet[cellRef];
        headers.push(cell ? String(cell.v).trim() : `Column_${col + 1}`);
      }
      
      // Get data rows
      const dataRows: any[][] = [];
      for (let row = headerRowIndex + 1; row <= range.e.r; row++) {
        const rowData: any[] = [];
        let hasData = false;
        
        for (let col = range.s.c; col <= range.e.c; col++) {
          const cellRef = XLSX.utils.encode_cell({ r: row, c: col });
          const cell = sheet[cellRef];
          const value = cell ? cell.v : null;
          rowData.push(value);
          if (value !== null && value !== undefined && value !== '') {
            hasData = true;
          }
        }
        
        // Skip empty rows and footer rows
        if (hasData) {
          const firstCell = String(rowData[0] || '').toLowerCase();
          const isFooter = ['total', 'sum', 'grand total', 'subtotal'].some(kw => firstCell.includes(kw));
          if (!isFooter) {
            dataRows.push(rowData);
          }
        }
      }
      
      // Detect document type
      const { type: detectedType, confidence: typeConfidence } = detectDocumentType(headers, dataRows);
      
      // Map columns
      const columns: ColumnMapping[] = [];
      const unmappedColumns: string[] = [];
      
      for (let i = 0; i < headers.length; i++) {
        const header = headers[i];
        const sampleValues = dataRows.slice(0, 10).map(row => row[i]);
        const { field, confidence } = detectColumnMapping(header, sampleValues);
        const detectedDataType = inferDataType(sampleValues);
        
        if (field !== 'unknown' && confidence >= 0.5) {
          columns.push({
            sourceColumn: header,
            sourceIndex: i,
            targetField: field,
            confidence,
            sampleValues: sampleValues.slice(0, 5),
            detectedType: detectedDataType,
            transformations: []
          });
        } else {
          unmappedColumns.push(header);
        }
      }
      
      // Convert to objects with parsed values
      const rows: Record<string, any>[] = dataRows.map((rowData, rowIndex) => {
        const obj: Record<string, any> = { _rowIndex: rowIndex + headerRowIndex + 2 };
        
        for (const col of columns) {
          const rawValue = rowData[col.sourceIndex];
          let parsedValue = rawValue;
          
          // Apply type-specific parsing
          switch (col.detectedType) {
            case 'number':
            case 'currency':
            case 'percentage':
            case 'ratio':
              parsedValue = parseNumber(rawValue);
              break;
            case 'date':
              parsedValue = parseDate(rawValue);
              break;
            case 'rate':
              parsedValue = parseInterestRate(rawValue);
              break;
            default:
              parsedValue = rawValue !== null && rawValue !== undefined ? String(rawValue).trim() : null;
          }
          
          obj[col.targetField] = parsedValue;
          obj[`_raw_${col.targetField}`] = rawValue;
        }
        
        // Also include unmapped columns
        for (let i = 0; i < headers.length; i++) {
          if (!columns.find(c => c.sourceIndex === i)) {
            obj[`_unmapped_${headers[i]}`] = rowData[i];
          }
        }
        
        return obj;
      });
      
      // Calculate quality scores
      const totalCells = rows.length * columns.length;
      const filledCells = rows.reduce((sum, row) => {
        return sum + columns.filter(col => row[col.targetField] !== null && row[col.targetField] !== undefined).length;
      }, 0);
      const completenessScore = totalCells > 0 ? (filledCells / totalCells) * 100 : 0;
      
      const validCells = rows.reduce((sum, row) => {
        return sum + columns.filter(col => {
          const value = row[col.targetField];
          if (value === null) return true; // Null is valid
          if (col.detectedType === 'date' && !(value instanceof Date)) return false;
          if (['number', 'currency', 'percentage', 'ratio'].includes(col.detectedType) && typeof value !== 'number') return false;
          return true;
        }).length;
      }, 0);
      const validityScore = totalCells > 0 ? (validCells / totalCells) * 100 : 0;
      
      const qualityScore = (completenessScore + validityScore) / 2;
      
      sheets.push({
        sheetName,
        sheetIndex,
        detectedType,
        typeConfidence,
        columns,
        unmappedColumns,
        rows,
        rowCount: rows.length,
        headerRowIndex,
        qualityScore,
        completenessScore,
        validityScore
      });
    }
    
    return {
      filename: file.name,
      fileSize: file.size,
      parseTime: Date.now() - startTime,
      sheets,
      warnings,
      errors
    };
    
  } catch (error) {
    errors.push({
      type: 'parse_error',
      message: error instanceof Error ? error.message : 'Failed to parse Excel file',
      fatal: true
    });
    
    return {
      filename: file.name,
      fileSize: file.size,
      parseTime: Date.now() - startTime,
      sheets: [],
      warnings,
      errors
    };
  }
}

export default parseExcelFile;
