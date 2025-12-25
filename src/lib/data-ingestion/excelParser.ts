import * as XLSX from 'xlsx';

export interface ParsedCapTableEntry {
  id: string;
  name: string;
  type: 'founder' | 'investor' | 'employee' | 'advisor' | 'entity';
  shareClass: string;
  shares: number;
  vestedOptions: number;
  unvestedOptions: number;
  ownershipPercent: number;
  email?: string;
  taxId?: string;
  status: 'verified' | 'needs_review';
}

export interface ParsedFundsFlowEntry {
  id: string;
  recipientName: string;
  recipientType: string;
  grossAmount: number;
  escrowHoldback: number;
  taxWithholding: number;
  netAmount: number;
  bankName?: string;
  accountNumber?: string;
  routingNumber?: string;
  wireInstructions?: string;
  status: 'pending' | 'verified' | 'needs_review';
}

export interface ParsedDealTerms {
  dealName?: string;
  totalConsideration: number;
  perSharePrice?: number;
  closingDate?: string;
  escrowPercentage?: number;
  escrowPeriodMonths?: number;
  buyerName?: string;
  sellerName?: string;
  dealType?: string;
}

export interface ParseResult {
  capTable: ParsedCapTableEntry[];
  fundsFlow: ParsedFundsFlowEntry[];
  dealTerms: ParsedDealTerms;
  warnings: string[];
  errors: string[];
  metadata: {
    fileName: string;
    sheetsFound: string[];
    rowsParsed: number;
    parseTimestamp: string;
  };
}

// Column name mappings for flexible parsing
const CAP_TABLE_COLUMNS = {
  name: ['name', 'shareholder', 'holder', 'party', 'recipient', 'investor', 'owner'],
  type: ['type', 'category', 'class type', 'holder type', 'investor type'],
  shareClass: ['share class', 'class', 'security', 'security type', 'stock class', 'series'],
  shares: ['shares', 'share count', 'total shares', 'shares held', 'units', 'share amount'],
  vestedOptions: ['vested options', 'vested', 'exercised options'],
  unvestedOptions: ['unvested options', 'unvested', 'unexercised'],
  ownership: ['ownership', 'ownership %', 'percent', 'percentage', '% owned', 'ownership percent'],
  email: ['email', 'e-mail', 'email address'],
  taxId: ['tax id', 'ssn', 'ein', 'tin', 'tax identification'],
};

const FUNDS_FLOW_COLUMNS = {
  name: ['recipient', 'name', 'payee', 'party', 'shareholder'],
  type: ['type', 'recipient type', 'payee type'],
  grossAmount: ['gross', 'gross amount', 'total', 'gross proceeds', 'consideration'],
  escrow: ['escrow', 'escrow holdback', 'holdback', 'escrow amount'],
  tax: ['tax', 'withholding', 'tax withholding', 'federal tax', 'taxes'],
  netAmount: ['net', 'net amount', 'net proceeds', 'net payment', 'amount due'],
  bankName: ['bank', 'bank name', 'financial institution'],
  accountNumber: ['account', 'account number', 'acct', 'account #'],
  routingNumber: ['routing', 'routing number', 'aba', 'aba number'],
};

function findColumnIndex(headers: string[], possibleNames: string[]): number {
  const normalizedHeaders = headers.map(h => h.toLowerCase().trim());
  for (const name of possibleNames) {
    const idx = normalizedHeaders.findIndex(h => h.includes(name) || name.includes(h));
    if (idx !== -1) return idx;
  }
  return -1;
}

function inferHolderType(name: string, shareClass: string): ParsedCapTableEntry['type'] {
  const lower = name.toLowerCase();
  const classLower = shareClass.toLowerCase();
  
  if (classLower.includes('series') || lower.includes('venture') || lower.includes('capital') || 
      lower.includes('partners') || lower.includes('fund') || lower.includes('lp')) {
    return 'investor';
  }
  if (lower.includes('pool') || lower.includes('esop') || lower.includes('option') || 
      lower.includes('reserve') || lower.includes('plan')) {
    return 'employee';
  }
  if (lower.includes('advisor') || lower.includes('advisory')) {
    return 'advisor';
  }
  if (lower.includes('llc') || lower.includes('inc') || lower.includes('corp') || 
      lower.includes('trust') || lower.includes('holdings')) {
    return 'entity';
  }
  return 'founder';
}

function parseNumber(value: any): number {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  const str = String(value).replace(/[$,\s%]/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

function parseCapTableSheet(sheet: XLSX.WorkSheet): { entries: ParsedCapTableEntry[]; warnings: string[] } {
  const warnings: string[] = [];
  const entries: ParsedCapTableEntry[] = [];
  
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
  if (data.length < 2) {
    warnings.push('Cap table sheet appears empty or has no data rows');
    return { entries, warnings };
  }
  
  const headers = data[0].map(h => String(h || ''));
  
  // Find column indices
  const nameIdx = findColumnIndex(headers, CAP_TABLE_COLUMNS.name);
  const typeIdx = findColumnIndex(headers, CAP_TABLE_COLUMNS.type);
  const classIdx = findColumnIndex(headers, CAP_TABLE_COLUMNS.shareClass);
  const sharesIdx = findColumnIndex(headers, CAP_TABLE_COLUMNS.shares);
  const vestedIdx = findColumnIndex(headers, CAP_TABLE_COLUMNS.vestedOptions);
  const unvestedIdx = findColumnIndex(headers, CAP_TABLE_COLUMNS.unvestedOptions);
  const ownershipIdx = findColumnIndex(headers, CAP_TABLE_COLUMNS.ownership);
  const emailIdx = findColumnIndex(headers, CAP_TABLE_COLUMNS.email);
  const taxIdIdx = findColumnIndex(headers, CAP_TABLE_COLUMNS.taxId);
  
  if (nameIdx === -1) {
    warnings.push('Could not find name/shareholder column in cap table');
    return { entries, warnings };
  }
  
  let totalShares = 0;
  
  // First pass: collect all entries and calculate total shares
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (!row || !row[nameIdx]) continue;
    
    const name = String(row[nameIdx]).trim();
    if (!name || name.toLowerCase() === 'total' || name.toLowerCase() === 'totals') continue;
    
    const shareClass = classIdx >= 0 ? String(row[classIdx] || 'Common').trim() : 'Common';
    const shares = sharesIdx >= 0 ? parseNumber(row[sharesIdx]) : 0;
    
    totalShares += shares;
    
    entries.push({
      id: `cap-${i}`,
      name,
      type: typeIdx >= 0 ? (row[typeIdx] as any) || inferHolderType(name, shareClass) : inferHolderType(name, shareClass),
      shareClass,
      shares,
      vestedOptions: vestedIdx >= 0 ? parseNumber(row[vestedIdx]) : 0,
      unvestedOptions: unvestedIdx >= 0 ? parseNumber(row[unvestedIdx]) : 0,
      ownershipPercent: ownershipIdx >= 0 ? parseNumber(row[ownershipIdx]) : 0,
      email: emailIdx >= 0 ? String(row[emailIdx] || '').trim() : undefined,
      taxId: taxIdIdx >= 0 ? String(row[taxIdIdx] || '').trim() : undefined,
      status: shares > 0 ? 'verified' : 'needs_review',
    });
  }
  
  // Calculate ownership if not provided
  if (totalShares > 0) {
    for (const entry of entries) {
      if (entry.ownershipPercent === 0) {
        entry.ownershipPercent = (entry.shares / totalShares) * 100;
      }
    }
  }
  
  return { entries, warnings };
}

function parseFundsFlowSheet(sheet: XLSX.WorkSheet): { entries: ParsedFundsFlowEntry[]; warnings: string[] } {
  const warnings: string[] = [];
  const entries: ParsedFundsFlowEntry[] = [];
  
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
  if (data.length < 2) {
    warnings.push('Funds flow sheet appears empty or has no data rows');
    return { entries, warnings };
  }
  
  const headers = data[0].map(h => String(h || ''));
  
  // Find column indices
  const nameIdx = findColumnIndex(headers, FUNDS_FLOW_COLUMNS.name);
  const typeIdx = findColumnIndex(headers, FUNDS_FLOW_COLUMNS.type);
  const grossIdx = findColumnIndex(headers, FUNDS_FLOW_COLUMNS.grossAmount);
  const escrowIdx = findColumnIndex(headers, FUNDS_FLOW_COLUMNS.escrow);
  const taxIdx = findColumnIndex(headers, FUNDS_FLOW_COLUMNS.tax);
  const netIdx = findColumnIndex(headers, FUNDS_FLOW_COLUMNS.netAmount);
  const bankIdx = findColumnIndex(headers, FUNDS_FLOW_COLUMNS.bankName);
  const accountIdx = findColumnIndex(headers, FUNDS_FLOW_COLUMNS.accountNumber);
  const routingIdx = findColumnIndex(headers, FUNDS_FLOW_COLUMNS.routingNumber);
  
  if (nameIdx === -1) {
    warnings.push('Could not find recipient/name column in funds flow');
    return { entries, warnings };
  }
  
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (!row || !row[nameIdx]) continue;
    
    const name = String(row[nameIdx]).trim();
    if (!name || name.toLowerCase() === 'total' || name.toLowerCase() === 'totals') continue;
    
    const grossAmount = grossIdx >= 0 ? parseNumber(row[grossIdx]) : 0;
    const escrowHoldback = escrowIdx >= 0 ? parseNumber(row[escrowIdx]) : 0;
    const taxWithholding = taxIdx >= 0 ? parseNumber(row[taxIdx]) : 0;
    let netAmount = netIdx >= 0 ? parseNumber(row[netIdx]) : 0;
    
    // Calculate net if not provided
    if (netAmount === 0 && grossAmount > 0) {
      netAmount = grossAmount - escrowHoldback - taxWithholding;
    }
    
    entries.push({
      id: `flow-${i}`,
      recipientName: name,
      recipientType: typeIdx >= 0 ? String(row[typeIdx] || '').trim() : '',
      grossAmount,
      escrowHoldback,
      taxWithholding,
      netAmount,
      bankName: bankIdx >= 0 ? String(row[bankIdx] || '').trim() : undefined,
      accountNumber: accountIdx >= 0 ? String(row[accountIdx] || '').trim() : undefined,
      routingNumber: routingIdx >= 0 ? String(row[routingIdx] || '').trim() : undefined,
      status: grossAmount > 0 ? 'pending' : 'needs_review',
    });
  }
  
  return { entries, warnings };
}

function detectSheetType(sheetName: string): 'cap_table' | 'funds_flow' | 'terms' | 'unknown' {
  const lower = sheetName.toLowerCase();
  if (lower.includes('cap') || lower.includes('shareholder') || lower.includes('equity') || lower.includes('ownership')) {
    return 'cap_table';
  }
  if (lower.includes('flow') || lower.includes('payout') || lower.includes('disbursement') || lower.includes('payment') || lower.includes('wire')) {
    return 'funds_flow';
  }
  if (lower.includes('term') || lower.includes('deal') || lower.includes('summary')) {
    return 'terms';
  }
  return 'unknown';
}

export async function parseExcelFile(file: File): Promise<ParseResult> {
  const warnings: string[] = [];
  const errors: string[] = [];
  let capTable: ParsedCapTableEntry[] = [];
  let fundsFlow: ParsedFundsFlowEntry[] = [];
  const dealTerms: ParsedDealTerms = { totalConsideration: 0 };
  
  try {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    
    const sheetsFound = workbook.SheetNames;
    let rowsParsed = 0;
    
    for (const sheetName of sheetsFound) {
      const sheet = workbook.Sheets[sheetName];
      const sheetType = detectSheetType(sheetName);
      
      if (sheetType === 'cap_table' || (sheetType === 'unknown' && capTable.length === 0)) {
        const result = parseCapTableSheet(sheet);
        if (result.entries.length > 0) {
          capTable = result.entries;
          rowsParsed += result.entries.length;
        }
        warnings.push(...result.warnings);
      }
      
      if (sheetType === 'funds_flow' || (sheetType === 'unknown' && fundsFlow.length === 0 && capTable.length > 0)) {
        const result = parseFundsFlowSheet(sheet);
        if (result.entries.length > 0) {
          fundsFlow = result.entries;
          rowsParsed += result.entries.length;
        }
        warnings.push(...result.warnings);
      }
    }
    
    // If we only have cap table, try to generate funds flow from it
    if (capTable.length > 0 && fundsFlow.length === 0) {
      warnings.push('No funds flow sheet found - generating from cap table data');
    }
    
    // Calculate total consideration from funds flow
    if (fundsFlow.length > 0) {
      dealTerms.totalConsideration = fundsFlow.reduce((sum, e) => sum + e.grossAmount, 0);
    }
    
    return {
      capTable,
      fundsFlow,
      dealTerms,
      warnings,
      errors,
      metadata: {
        fileName: file.name,
        sheetsFound,
        rowsParsed,
        parseTimestamp: new Date().toISOString(),
      },
    };
  } catch (error: any) {
    errors.push(`Failed to parse file: ${error.message}`);
    return {
      capTable,
      fundsFlow,
      dealTerms,
      warnings,
      errors,
      metadata: {
        fileName: file.name,
        sheetsFound: [],
        rowsParsed: 0,
        parseTimestamp: new Date().toISOString(),
      },
    };
  }
}

export async function parseCSVFile(file: File): Promise<ParseResult> {
  const warnings: string[] = [];
  const errors: string[] = [];
  let capTable: ParsedCapTableEntry[] = [];
  let fundsFlow: ParsedFundsFlowEntry[] = [];
  const dealTerms: ParsedDealTerms = { totalConsideration: 0 };
  
  try {
    const text = await file.text();
    const workbook = XLSX.read(text, { type: 'string' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    
    // Try to parse as cap table first
    const capResult = parseCapTableSheet(sheet);
    if (capResult.entries.length > 0) {
      capTable = capResult.entries;
    }
    warnings.push(...capResult.warnings);
    
    // Also try as funds flow
    const flowResult = parseFundsFlowSheet(sheet);
    if (flowResult.entries.length > 0) {
      fundsFlow = flowResult.entries;
    }
    warnings.push(...flowResult.warnings);
    
    // Calculate total consideration
    if (fundsFlow.length > 0) {
      dealTerms.totalConsideration = fundsFlow.reduce((sum, e) => sum + e.grossAmount, 0);
    }
    
    return {
      capTable,
      fundsFlow,
      dealTerms,
      warnings,
      errors,
      metadata: {
        fileName: file.name,
        sheetsFound: ['Sheet1'],
        rowsParsed: capTable.length + fundsFlow.length,
        parseTimestamp: new Date().toISOString(),
      },
    };
  } catch (error: any) {
    errors.push(`Failed to parse CSV: ${error.message}`);
    return {
      capTable,
      fundsFlow,
      dealTerms,
      warnings,
      errors,
      metadata: {
        fileName: file.name,
        sheetsFound: [],
        rowsParsed: 0,
        parseTimestamp: new Date().toISOString(),
      },
    };
  }
}

export async function parseFile(file: File): Promise<ParseResult> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  
  if (extension === 'csv') {
    return parseCSVFile(file);
  } else if (extension === 'xlsx' || extension === 'xls') {
    return parseExcelFile(file);
  } else {
    return {
      capTable: [],
      fundsFlow: [],
      dealTerms: { totalConsideration: 0 },
      warnings: [],
      errors: [`Unsupported file type: ${extension}. Please upload CSV or Excel files.`],
      metadata: {
        fileName: file.name,
        sheetsFound: [],
        rowsParsed: 0,
        parseTimestamp: new Date().toISOString(),
      },
    };
  }
}
