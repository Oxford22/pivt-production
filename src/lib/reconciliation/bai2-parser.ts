/**
 * BAI2 Bank Statement Parser
 * Parses BAI2 format files for transaction reconciliation
 */

export interface BAI2File {
  fileId: string;
  senderId: string;
  receiverId: string;
  fileCreatedDate: string;
  fileCreatedTime: string;
  groups: BAI2Group[];
}

export interface BAI2Group {
  groupId: string;
  originatorId: string;
  groupStatus: string;
  asOfDate: string;
  asOfTime?: string;
  accounts: BAI2Account[];
}

export interface BAI2Account {
  accountNumber: string;
  currencyCode: string;
  summaryItems: BAI2SummaryItem[];
  transactions: BAI2Transaction[];
}

export interface BAI2SummaryItem {
  typeCode: string;
  amount: number;
  itemCount?: number;
  fundsType?: string;
}

export interface BAI2Transaction {
  typeCode: string;
  amount: number;
  fundsType: string;
  bankReference?: string;
  customerReference?: string;
  text?: string;
  transactionDate?: string;
}

// BAI2 Type Codes mapping
export const BAI2_TYPE_CODES: Record<string, { description: string; type: 'credit' | 'debit' }> = {
  // Credits
  '115': { description: 'Lockbox Deposit', type: 'credit' },
  '165': { description: 'Preauthorized ACH Credit', type: 'credit' },
  '175': { description: 'ACH Credit', type: 'credit' },
  '195': { description: 'Incoming Wire Transfer', type: 'credit' },
  '275': { description: 'Check Deposit', type: 'credit' },
  '295': { description: 'Miscellaneous Credit', type: 'credit' },
  
  // Debits
  '455': { description: 'Preauthorized ACH Debit', type: 'debit' },
  '475': { description: 'ACH Debit', type: 'debit' },
  '495': { description: 'Outgoing Wire Transfer', type: 'debit' },
  '575': { description: 'Check Paid', type: 'debit' },
  '595': { description: 'Miscellaneous Debit', type: 'debit' },
  
  // Summary codes
  '010': { description: 'Opening Ledger Balance', type: 'credit' },
  '015': { description: 'Closing Ledger Balance', type: 'credit' },
  '040': { description: 'Opening Available Balance', type: 'credit' },
  '045': { description: 'Closing Available Balance', type: 'credit' },
  '100': { description: 'Total Credits', type: 'credit' },
  '400': { description: 'Total Debits', type: 'debit' }
};

/**
 * Parse a BAI2 file content
 */
export function parseBAI2(content: string): BAI2File {
  const lines = content.split('\n').map(l => l.trim()).filter(l => l);
  
  const file: BAI2File = {
    fileId: '',
    senderId: '',
    receiverId: '',
    fileCreatedDate: '',
    fileCreatedTime: '',
    groups: []
  };
  
  let currentGroup: BAI2Group | null = null;
  let currentAccount: BAI2Account | null = null;
  let continuationText = '';
  
  for (const line of lines) {
    const recordType = line.substring(0, 2);
    const fields = parseFields(line.substring(3));
    
    switch (recordType) {
      case '01': // File Header
        file.senderId = fields[0] || '';
        file.receiverId = fields[1] || '';
        file.fileCreatedDate = fields[2] || '';
        file.fileCreatedTime = fields[3] || '';
        file.fileId = fields[4] || '';
        break;
        
      case '02': // Group Header
        currentGroup = {
          groupId: fields[2] || '',
          originatorId: fields[0] || '',
          groupStatus: fields[3] || '',
          asOfDate: fields[4] || '',
          asOfTime: fields[5],
          accounts: []
        };
        file.groups.push(currentGroup);
        break;
        
      case '03': // Account Identifier
        if (currentGroup) {
          currentAccount = {
            accountNumber: fields[0] || '',
            currencyCode: fields[1] || 'USD',
            summaryItems: [],
            transactions: []
          };
          
          // Parse summary items from remaining fields
          let i = 2;
          while (i < fields.length - 2) {
            const typeCode = fields[i];
            const amount = parseFloat(fields[i + 1]) / 100; // BAI2 amounts are in cents
            if (typeCode && !isNaN(amount)) {
              currentAccount.summaryItems.push({
                typeCode,
                amount,
                itemCount: fields[i + 2] ? parseInt(fields[i + 2]) : undefined,
                fundsType: fields[i + 3]
              });
            }
            i += 4;
          }
          
          currentGroup.accounts.push(currentAccount);
        }
        break;
        
      case '16': // Transaction Detail
        if (currentAccount) {
          const transaction: BAI2Transaction = {
            typeCode: fields[0] || '',
            amount: parseFloat(fields[1]) / 100,
            fundsType: fields[2] || '',
            bankReference: fields[3],
            customerReference: fields[4],
            text: fields[5]
          };
          
          // Parse date from text or use group date
          if (currentGroup) {
            transaction.transactionDate = parseTransactionDate(
              transaction.text,
              currentGroup.asOfDate
            );
          }
          
          currentAccount.transactions.push(transaction);
        }
        break;
        
      case '88': // Continuation
        // Append to previous record's text field
        if (currentAccount && currentAccount.transactions.length > 0) {
          const lastTxn = currentAccount.transactions[currentAccount.transactions.length - 1];
          lastTxn.text = (lastTxn.text || '') + ' ' + fields.join(',');
        }
        break;
        
      case '49': // Account Trailer
        currentAccount = null;
        break;
        
      case '98': // Group Trailer
        currentGroup = null;
        break;
        
      case '99': // File Trailer
        // Validation could happen here
        break;
    }
  }
  
  return file;
}

/**
 * Parse comma-separated fields from a BAI2 line
 */
function parseFields(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (const char of line) {
    if (char === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else if (char === '/') {
      // Slash is often used as field terminator in BAI2
      if (current.trim()) {
        fields.push(current.trim());
      }
      current = '';
    } else {
      current += char;
    }
  }
  
  if (current.trim()) {
    fields.push(current.trim());
  }
  
  return fields;
}

/**
 * Parse transaction date from text or use default
 */
function parseTransactionDate(text?: string, defaultDate?: string): string {
  if (!text) return defaultDate || '';
  
  // Try to find date pattern in text (YYMMDD or MMDDYY)
  const dateMatch = text.match(/(\d{6})/);
  if (dateMatch) {
    const dateStr = dateMatch[1];
    // Assume YYMMDD format
    const year = parseInt(dateStr.substring(0, 2));
    const month = dateStr.substring(2, 4);
    const day = dateStr.substring(4, 6);
    const fullYear = year > 50 ? 1900 + year : 2000 + year;
    return `${fullYear}-${month}-${day}`;
  }
  
  return defaultDate || '';
}

/**
 * Get all transactions from a parsed BAI2 file
 */
export function getAllTransactions(file: BAI2File): Array<BAI2Transaction & { 
  accountNumber: string;
  groupDate: string;
  typeDescription: string;
  isCredit: boolean;
}> {
  const transactions: Array<BAI2Transaction & { 
    accountNumber: string;
    groupDate: string;
    typeDescription: string;
    isCredit: boolean;
  }> = [];
  
  for (const group of file.groups) {
    for (const account of group.accounts) {
      for (const txn of account.transactions) {
        const typeInfo = BAI2_TYPE_CODES[txn.typeCode] || { 
          description: `Unknown (${txn.typeCode})`, 
          type: 'credit' 
        };
        
        transactions.push({
          ...txn,
          accountNumber: account.accountNumber,
          groupDate: group.asOfDate,
          typeDescription: typeInfo.description,
          isCredit: typeInfo.type === 'credit'
        });
      }
    }
  }
  
  return transactions;
}

/**
 * Get summary statistics from a BAI2 file
 */
export function getFileSummary(file: BAI2File): {
  totalCredits: number;
  totalDebits: number;
  creditCount: number;
  debitCount: number;
  accountCount: number;
  transactionCount: number;
} {
  let totalCredits = 0;
  let totalDebits = 0;
  let creditCount = 0;
  let debitCount = 0;
  let accountCount = 0;
  let transactionCount = 0;
  
  for (const group of file.groups) {
    for (const account of group.accounts) {
      accountCount++;
      
      for (const txn of account.transactions) {
        transactionCount++;
        const typeInfo = BAI2_TYPE_CODES[txn.typeCode];
        
        if (typeInfo?.type === 'credit') {
          totalCredits += txn.amount;
          creditCount++;
        } else {
          totalDebits += txn.amount;
          debitCount++;
        }
      }
    }
  }
  
  return {
    totalCredits,
    totalDebits,
    creditCount,
    debitCount,
    accountCount,
    transactionCount
  };
}

/**
 * Validate BAI2 file structure
 */
export function validateBAI2(content: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const lines = content.split('\n').map(l => l.trim()).filter(l => l);
  
  if (lines.length === 0) {
    errors.push('File is empty');
    return { valid: false, errors };
  }
  
  // Check for required record types
  const recordTypes = lines.map(l => l.substring(0, 2));
  
  if (!recordTypes.includes('01')) {
    errors.push('Missing File Header (01)');
  }
  if (!recordTypes.includes('99')) {
    errors.push('Missing File Trailer (99)');
  }
  if (!recordTypes.includes('02')) {
    errors.push('Missing Group Header (02)');
  }
  if (!recordTypes.includes('98')) {
    errors.push('Missing Group Trailer (98)');
  }
  
  return { valid: errors.length === 0, errors };
}
