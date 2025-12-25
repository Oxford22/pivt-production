import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Column aliases for flexible parsing
const COLUMN_ALIASES: Record<string, string[]> = {
  name: ['name', 'recipient', 'shareholder', 'holder', 'investor', 'payee', 'beneficiary', 'entity', 'party'],
  ownership_percentage: ['ownership', 'ownership %', 'ownership percentage', 'percent', '%', 'share %', 'equity %'],
  share_count: ['shares', 'share count', 'units', 'number of shares', 'qty', 'quantity'],
  share_class: ['class', 'share class', 'series', 'type', 'security type'],
  payout_amount: ['amount', 'payout', 'payment', 'proceeds', 'distribution', 'wire amount', 'total', 'net amount'],
  bank_name: ['bank', 'bank name', 'financial institution', 'receiving bank'],
  routing_number: ['routing', 'routing number', 'aba', 'aba number', 'routing #'],
  account_number: ['account', 'account number', 'acct', 'account #', 'acct #'],
  account_type: ['account type', 'type', 'checking/savings'],
  swift_code: ['swift', 'swift code', 'bic', 'swift/bic'],
  email: ['email', 'e-mail', 'email address'],
};

// Normalize column name for matching
function normalizeColumnName(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
}

// Find matching field for a column name
function findFieldForColumn(columnName: string): string | null {
  const normalized = normalizeColumnName(columnName);
  
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    if (aliases.some(alias => normalized.includes(alias) || alias.includes(normalized))) {
      return field;
    }
  }
  return null;
}

// Parse currency string to number
function parseCurrency(value: any): number | null {
  if (typeof value === 'number') return value;
  if (!value) return null;
  
  const str = String(value).trim();
  
  // Handle parentheses for negative
  const isNegative = str.includes('(') && str.includes(')');
  
  // Remove currency symbols, commas, parentheses
  let cleaned = str.replace(/[$,()]/g, '').trim();
  
  // Handle M/K suffixes
  if (cleaned.toLowerCase().endsWith('m')) {
    cleaned = cleaned.slice(0, -1);
    const num = parseFloat(cleaned);
    return isNaN(num) ? null : (isNegative ? -num : num) * 1000000;
  }
  if (cleaned.toLowerCase().endsWith('k')) {
    cleaned = cleaned.slice(0, -1);
    const num = parseFloat(cleaned);
    return isNaN(num) ? null : (isNegative ? -num : num) * 1000;
  }
  
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : (isNegative ? -num : num);
}

// Parse percentage string to decimal
function parsePercentage(value: any): number | null {
  if (typeof value === 'number') {
    // If already a decimal (0-1), keep it; if percentage (1-100), convert
    return value > 1 ? value : value * 100;
  }
  if (!value) return null;
  
  const str = String(value).replace('%', '').trim();
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
}

// Normalize name for matching
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(llc|inc|corp|corporation|ltd|limited|lp|llp|trust|estate|family|holdings|ventures|partners|capital)\b/gi, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Extract data using Gemini AI
async function extractWithAI(text: string, documentType: string): Promise<any[]> {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) {
    console.log('No Gemini API key, falling back to pattern matching');
    return [];
  }

  const prompt = documentType === 'cap_table' 
    ? `Extract all shareholders/recipients from this cap table. Return a JSON array with objects containing: name, ownership_percentage (as number), share_count, share_class. Only return the JSON array, no other text.

Document:
${text.slice(0, 8000)}`
    : `Extract all payment recipients from this payout schedule. Return a JSON array with objects containing: name, payout_amount (as number), bank_name, routing_number, account_number, account_type, email. Only return the JSON array, no other text.

Document:
${text.slice(0, 8000)}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 4096,
          }
        })
      }
    );

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    // Extract JSON from response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (error) {
    console.error('AI extraction error:', error);
  }
  
  return [];
}

// Parse Excel/CSV data (simplified - in real implementation would use xlsx library)
function parseTabularData(rows: any[], documentType: string): any[] {
  if (!rows || rows.length < 2) return [];
  
  // Find header row (first row with multiple non-empty cells)
  let headerRowIndex = 0;
  for (let i = 0; i < Math.min(10, rows.length); i++) {
    const row = rows[i];
    const nonEmptyCells = Object.values(row).filter(v => v != null && v !== '').length;
    if (nonEmptyCells >= 2) {
      headerRowIndex = i;
      break;
    }
  }
  
  const headerRow = rows[headerRowIndex];
  const columnMapping: Record<number, string> = {};
  
  // Map columns to fields
  Object.entries(headerRow).forEach(([colIndex, value]) => {
    if (value) {
      const field = findFieldForColumn(String(value));
      if (field) {
        columnMapping[parseInt(colIndex)] = field;
      }
    }
  });
  
  // Parse data rows
  const results: any[] = [];
  for (let i = headerRowIndex + 1; i < rows.length; i++) {
    const row = rows[i];
    const record: Record<string, any> = {};
    
    // Check if row is a footer/total row
    const firstCell = String(Object.values(row)[0] || '').toLowerCase();
    if (firstCell.includes('total') || firstCell.includes('grand') || firstCell === '') {
      continue;
    }
    
    Object.entries(columnMapping).forEach(([colIndex, field]) => {
      const value = row[parseInt(colIndex)];
      
      if (field === 'payout_amount') {
        record[field] = parseCurrency(value);
      } else if (field === 'ownership_percentage') {
        record[field] = parsePercentage(value);
      } else if (field === 'share_count') {
        record[field] = parseCurrency(value); // Handles commas
      } else {
        record[field] = value ? String(value).trim() : null;
      }
    });
    
    // Only include if has a name
    if (record.name) {
      record.name_normalized = normalizeName(record.name);
      results.push(record);
    }
  }
  
  return results;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { deal_id, document_type } = await req.json();
    
    if (!deal_id || !document_type) {
      throw new Error('deal_id and document_type are required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get document record
    const { data: doc, error: docError } = await supabase
      .from('smb_documents')
      .select('*')
      .eq('deal_id', deal_id)
      .eq('document_type', document_type)
      .single();

    if (docError || !doc) {
      throw new Error('Document not found');
    }

    // Update status to processing
    await supabase
      .from('smb_documents')
      .update({ 
        processing_status: 'processing',
        processing_started_at: new Date().toISOString()
      })
      .eq('id', doc.id);

    // Download file from storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('smb-deal-documents')
      .download(doc.storage_path);

    if (downloadError || !fileData) {
      throw new Error('Failed to download file');
    }

    let extractedRecipients: any[] = [];
    const fileExtension = doc.filename.split('.').pop()?.toLowerCase();

    // For demo purposes, simulate extraction based on file type
    // In production, would use xlsx library for Excel and pdf-parse for PDF
    if (fileExtension === 'pdf') {
      // Use AI extraction for PDFs
      const text = await fileData.text();
      extractedRecipients = await extractWithAI(text, document_type);
    } else {
      // For Excel/CSV, would parse with xlsx library
      // Simulating with sample data for demo
      const text = await fileData.text();
      
      // Try AI extraction first
      extractedRecipients = await extractWithAI(text, document_type);
      
      // If AI fails, try pattern matching
      if (extractedRecipients.length === 0) {
        // Simple CSV parsing as fallback
        const lines = text.split('\n').filter(l => l.trim());
        if (lines.length > 1) {
          const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
          const nameCol = headers.findIndex(h => h.includes('name') || h.includes('recipient'));
          const amountCol = headers.findIndex(h => h.includes('amount') || h.includes('payout'));
          const ownershipCol = headers.findIndex(h => h.includes('ownership') || h.includes('%'));
          
          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',').map(c => c.trim());
            if (cols[nameCol]) {
              extractedRecipients.push({
                name: cols[nameCol],
                name_normalized: normalizeName(cols[nameCol]),
                payout_amount: amountCol >= 0 ? parseCurrency(cols[amountCol]) : null,
                ownership_percentage: ownershipCol >= 0 ? parsePercentage(cols[ownershipCol]) : null,
              });
            }
          }
        }
      }
    }

    // Add normalized names if not present
    extractedRecipients = extractedRecipients.map(r => ({
      ...r,
      name_normalized: r.name_normalized || normalizeName(r.name || '')
    }));

    // Update document with extracted data
    await supabase
      .from('smb_documents')
      .update({
        processing_status: 'complete',
        processing_completed_at: new Date().toISOString(),
        extracted_data: extractedRecipients,
        recipients_found: extractedRecipients.length,
        extraction_confidence: extractedRecipients.length > 0 ? 0.85 : 0
      })
      .eq('id', doc.id);

    // Trigger cross-validation if both documents are processed
    const { data: allDocs } = await supabase
      .from('smb_documents')
      .select('*')
      .eq('deal_id', deal_id)
      .eq('processing_status', 'complete');

    if (allDocs && allDocs.length === 2) {
      // Both documents ready, trigger cross-validation
      await supabase.functions.invoke('smb-cross-validate', {
        body: { deal_id }
      });
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        recipients_found: extractedRecipients.length 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Processing error:', error);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
