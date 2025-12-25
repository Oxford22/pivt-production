// /supabase/functions/import-portfolio/index.ts
// Bulk imports credit facilities from Excel/CSV

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ColumnMapping {
  borrower_name: string;
  facility_type: string;
  commitment_amount: string;
  funded_amount?: string;
  interest_rate_type?: string;
  base_rate?: string;
  spread_bps?: string;
  maturity_date?: string;
  status?: string;
  borrower_industry?: string;
}

interface ImportRow {
  [key: string]: string | number | null;
}

interface ImportResult {
  success: boolean;
  import_id: string;
  total_records: number;
  success_records: number;
  failed_records: number;
  created_ids: string[];
  errors: Array<{ row: number; field: string; message: string }>;
  warnings: Array<{ row: number; field: string; message: string }>;
}

// Parse CSV content
function parseCSV(content: string): ImportRow[] {
  const lines = content.trim().split('\n');
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const rows: ImportRow[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const row: ImportRow = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || null;
    });
    rows.push(row);
  }
  
  return rows;
}

// Auto-detect column mapping
function autoDetectMapping(headers: string[]): Partial<ColumnMapping> {
  const mapping: Partial<ColumnMapping> = {};
  
  const patterns: Record<keyof ColumnMapping, RegExp[]> = {
    borrower_name: [/borrower/i, /company/i, /obligor/i, /name/i],
    facility_type: [/facility.*type/i, /type/i, /loan.*type/i],
    commitment_amount: [/commitment/i, /facility.*size/i, /amount/i, /size/i],
    funded_amount: [/funded/i, /outstanding/i, /drawn/i],
    interest_rate_type: [/rate.*type/i, /interest.*type/i, /fixed.*float/i],
    base_rate: [/base.*rate/i, /index/i, /sofr|libor|prime/i],
    spread_bps: [/spread/i, /margin/i, /bps/i],
    maturity_date: [/maturity/i, /expir/i, /end.*date/i],
    status: [/status/i, /state/i],
    borrower_industry: [/industry/i, /sector/i],
  };
  
  for (const header of headers) {
    for (const [field, regexes] of Object.entries(patterns)) {
      if (regexes.some(r => r.test(header))) {
        mapping[field as keyof ColumnMapping] = header;
        break;
      }
    }
  }
  
  return mapping;
}

// Validate and transform row data
function validateRow(
  row: ImportRow, 
  mapping: ColumnMapping, 
  rowIndex: number
): { 
  data: Record<string, any> | null; 
  errors: Array<{ row: number; field: string; message: string }>;
  warnings: Array<{ row: number; field: string; message: string }>;
} {
  const errors: Array<{ row: number; field: string; message: string }> = [];
  const warnings: Array<{ row: number; field: string; message: string }> = [];
  
  // Required fields
  const borrowerName = row[mapping.borrower_name];
  if (!borrowerName) {
    errors.push({ row: rowIndex, field: 'borrower_name', message: 'Borrower name is required' });
  }
  
  const facilityType = row[mapping.facility_type];
  if (!facilityType) {
    errors.push({ row: rowIndex, field: 'facility_type', message: 'Facility type is required' });
  }
  
  const commitmentAmount = row[mapping.commitment_amount];
  if (!commitmentAmount) {
    errors.push({ row: rowIndex, field: 'commitment_amount', message: 'Commitment amount is required' });
  }
  
  if (errors.length > 0) {
    return { data: null, errors, warnings };
  }
  
  // Parse numeric values
  const parseNumber = (val: any): number | null => {
    if (val === null || val === undefined || val === '') return null;
    const num = parseFloat(String(val).replace(/[,$]/g, ''));
    return isNaN(num) ? null : num;
  };
  
  // Parse date values
  const parseDate = (val: any): string | null => {
    if (!val) return null;
    const date = new Date(val);
    return isNaN(date.getTime()) ? null : date.toISOString().split('T')[0];
  };
  
  // Normalize facility type
  const normalizeFacilityType = (type: string): string => {
    const normalized = type.toLowerCase().trim();
    const typeMap: Record<string, string> = {
      'revolver': 'revolver',
      'revolving': 'revolver',
      'rcf': 'revolver',
      'term loan': 'term_loan',
      'term': 'term_loan',
      'tl': 'term_loan',
      'term loan a': 'term_loan',
      'term loan b': 'term_loan',
      'delayed draw': 'delayed_draw',
      'ddtl': 'delayed_draw',
      'abl': 'abl',
      'asset based': 'abl',
      'unitranche': 'unitranche',
    };
    return typeMap[normalized] || 'term_loan';
  };
  
  // Build facility data
  const data: Record<string, any> = {
    borrower_name: String(borrowerName).trim(),
    facility_type: normalizeFacilityType(String(facilityType)),
    commitment_amount: parseNumber(commitmentAmount),
    funded_amount: mapping.funded_amount ? parseNumber(row[mapping.funded_amount]) : 0,
    interest_rate_type: mapping.interest_rate_type ? String(row[mapping.interest_rate_type] || 'floating').toLowerCase() : 'floating',
    base_rate: mapping.base_rate ? String(row[mapping.base_rate] || 'SOFR').toUpperCase() : 'SOFR',
    spread_bps: mapping.spread_bps ? parseNumber(row[mapping.spread_bps]) : null,
    maturity_date: mapping.maturity_date ? parseDate(row[mapping.maturity_date]) : null,
    status: mapping.status ? String(row[mapping.status] || 'active').toLowerCase() : 'active',
    borrower_industry: mapping.borrower_industry ? String(row[mapping.borrower_industry] || '') : null,
    is_demo: true,
  };
  
  // Calculate available amount
  data.available_amount = (data.commitment_amount || 0) - (data.funded_amount || 0);
  
  // Warnings for missing optional data
  if (!data.maturity_date) {
    warnings.push({ row: rowIndex, field: 'maturity_date', message: 'No maturity date provided' });
  }
  if (!data.spread_bps) {
    warnings.push({ row: rowIndex, field: 'spread_bps', message: 'No spread provided' });
  }
  
  return { data, errors, warnings };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  
  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    const { document_id, column_mapping, file_content, import_name } = await req.json();
    
    // Get file content from document or direct input
    let content = file_content;
    if (document_id && !content) {
      // Fetch document content from storage
      const { data: docData, error: docError } = await supabase
        .storage
        .from('documents')
        .download(document_id);
      
      if (docError) throw new Error(`Failed to fetch document: ${docError.message}`);
      content = await docData.text();
    }
    
    if (!content) {
      throw new Error('No file content provided');
    }
    
    // Parse CSV
    const rows = parseCSV(content);
    if (rows.length === 0) {
      throw new Error('No data rows found in file');
    }
    
    // Get headers and auto-detect mapping if not provided
    const headers = Object.keys(rows[0]);
    const mapping: ColumnMapping = column_mapping || {
      ...autoDetectMapping(headers),
      borrower_name: column_mapping?.borrower_name || headers.find(h => /borrower|company|name/i.test(h)) || headers[0],
      facility_type: column_mapping?.facility_type || headers.find(h => /type/i.test(h)) || headers[1],
      commitment_amount: column_mapping?.commitment_amount || headers.find(h => /commitment|amount|size/i.test(h)) || headers[2],
    };
    
    // Create import record
    const { data: importRecord, error: importError } = await supabase
      .from('data_imports')
      .insert({
        import_type: 'portfolio',
        import_name: import_name || `Portfolio Import ${new Date().toISOString()}`,
        source_document_id: document_id,
        column_mapping: mapping,
        status: 'processing',
        total_records: rows.length,
        started_at: new Date().toISOString(),
        is_demo: true,
      })
      .select()
      .single();
    
    if (importError) throw new Error(`Failed to create import record: ${importError.message}`);
    
    // Process rows
    const createdIds: string[] = [];
    const allErrors: Array<{ row: number; field: string; message: string }> = [];
    const allWarnings: Array<{ row: number; field: string; message: string }> = [];
    let successCount = 0;
    let failedCount = 0;
    
    for (let i = 0; i < rows.length; i++) {
      const { data, errors, warnings } = validateRow(rows[i], mapping, i + 2); // +2 for 1-indexed and header row
      
      allErrors.push(...errors);
      allWarnings.push(...warnings);
      
      if (data) {
        const { data: facility, error: insertError } = await supabase
          .from('credit_facilities')
          .insert(data)
          .select('id')
          .single();
        
        if (insertError) {
          allErrors.push({ row: i + 2, field: 'insert', message: insertError.message });
          failedCount++;
        } else {
          createdIds.push(facility.id);
          successCount++;
        }
      } else {
        failedCount++;
      }
      
      // Update progress
      if ((i + 1) % 10 === 0 || i === rows.length - 1) {
        await supabase
          .from('data_imports')
          .update({
            processed_records: i + 1,
            success_records: successCount,
            failed_records: failedCount,
          })
          .eq('id', importRecord.id);
      }
    }
    
    // Finalize import record
    const finalStatus = failedCount === 0 ? 'complete' : (successCount > 0 ? 'partial' : 'failed');
    await supabase
      .from('data_imports')
      .update({
        status: finalStatus,
        processed_records: rows.length,
        success_records: successCount,
        failed_records: failedCount,
        created_ids: createdIds,
        errors: allErrors,
        warnings: allWarnings,
        completed_at: new Date().toISOString(),
      })
      .eq('id', importRecord.id);
    
    const result: ImportResult = {
      success: successCount > 0,
      import_id: importRecord.id,
      total_records: rows.length,
      success_records: successCount,
      failed_records: failedCount,
      created_ids: createdIds,
      errors: allErrors,
      warnings: allWarnings,
    };
    
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
    
  } catch (error) {
    console.error('Import portfolio error:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
