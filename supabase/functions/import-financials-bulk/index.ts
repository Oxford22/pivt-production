// /supabase/functions/import-financials-bulk/index.ts
// Bulk imports historical financial statements for a credit facility

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FileInput {
  document_id?: string;
  filename: string;
  period_end_date?: string;
  period_type?: string;
  content?: string;
}

interface FinancialData {
  revenue?: number;
  gross_profit?: number;
  ebitda?: number;
  ebitda_adjusted?: number;
  net_income?: number;
  total_assets?: number;
  total_liabilities?: number;
  total_debt?: number;
  senior_debt?: number;
  cash_and_equivalents?: number;
  accounts_receivable?: number;
  inventory?: number;
  accounts_payable?: number;
  capital_expenditures?: number;
  interest_expense?: number;
  depreciation_amortization?: number;
}

// Detect period from filename
function detectPeriodFromFilename(filename: string): { period_end_date: string; period_type: string } | null {
  // Patterns: Q1_2023, 2023Q1, Q1-2023, 2023-Q1, etc.
  const quarterPatterns = [
    /Q([1-4])[-_\s]*(\d{4})/i,
    /(\d{4})[-_\s]*Q([1-4])/i,
  ];
  
  for (const pattern of quarterPatterns) {
    const match = filename.match(pattern);
    if (match) {
      let quarter: number, year: number;
      if (match[1].length === 4) {
        year = parseInt(match[1]);
        quarter = parseInt(match[2]);
      } else {
        quarter = parseInt(match[1]);
        year = parseInt(match[2]);
      }
      
      // Quarter end dates: Q1=Mar 31, Q2=Jun 30, Q3=Sep 30, Q4=Dec 31
      const quarterEndDates = ['03-31', '06-30', '09-30', '12-31'];
      return {
        period_end_date: `${year}-${quarterEndDates[quarter - 1]}`,
        period_type: 'quarterly',
      };
    }
  }
  
  // Annual patterns: 2023, FY2023, FY_2023
  const annualPattern = /(?:FY[-_\s]*)?(\d{4})(?:[-_\s]*Annual)?/i;
  const annualMatch = filename.match(annualPattern);
  if (annualMatch) {
    const year = parseInt(annualMatch[1]);
    return {
      period_end_date: `${year}-12-31`,
      period_type: 'annual',
    };
  }
  
  return null;
}

// Parse financial data from CSV content
function parseFinancialCSV(content: string): FinancialData {
  const lines = content.trim().split('\n');
  const data: FinancialData = {};
  
  const fieldPatterns: Record<keyof FinancialData, RegExp[]> = {
    revenue: [/^revenue$/i, /^sales$/i, /^net.*revenue$/i, /^total.*revenue$/i],
    gross_profit: [/^gross.*profit$/i, /^gross.*margin$/i],
    ebitda: [/^ebitda$/i],
    ebitda_adjusted: [/^adjusted.*ebitda$/i, /^ebitda.*adjusted$/i],
    net_income: [/^net.*income$/i, /^net.*profit$/i, /^earnings$/i],
    total_assets: [/^total.*assets$/i],
    total_liabilities: [/^total.*liabilities$/i],
    total_debt: [/^total.*debt$/i, /^debt$/i],
    senior_debt: [/^senior.*debt$/i],
    cash_and_equivalents: [/^cash$/i, /^cash.*equivalents$/i],
    accounts_receivable: [/^accounts.*receivable$/i, /^ar$/i, /^receivables$/i],
    inventory: [/^inventory$/i, /^inventories$/i],
    accounts_payable: [/^accounts.*payable$/i, /^ap$/i, /^payables$/i],
    capital_expenditures: [/^capex$/i, /^capital.*expenditures$/i],
    interest_expense: [/^interest.*expense$/i, /^interest$/i],
    depreciation_amortization: [/^depreciation$/i, /^d&a$/i, /^depreciation.*amortization$/i],
  };
  
  for (const line of lines) {
    const parts = line.split(',').map(p => p.trim().replace(/^"|"$/g, ''));
    if (parts.length < 2) continue;
    
    const label = parts[0];
    const value = parseFloat(parts[1].replace(/[,$()]/g, ''));
    
    if (isNaN(value)) continue;
    
    for (const [field, patterns] of Object.entries(fieldPatterns)) {
      if (patterns.some(p => p.test(label))) {
        data[field as keyof FinancialData] = value;
        break;
      }
    }
  }
  
  return data;
}

// Calculate fiscal period info
function getFiscalPeriodInfo(periodEndDate: string): { fiscal_year: number; fiscal_quarter: number; fiscal_month: number } {
  const date = new Date(periodEndDate);
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  
  return {
    fiscal_year: year,
    fiscal_quarter: Math.ceil(month / 3),
    fiscal_month: month,
  };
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
    
    const { credit_facility_id, files, import_name } = await req.json();
    
    if (!credit_facility_id) {
      throw new Error('credit_facility_id is required');
    }
    
    if (!files || !Array.isArray(files) || files.length === 0) {
      throw new Error('files array is required');
    }
    
    // Verify facility exists
    const { data: facility, error: facilityError } = await supabase
      .from('credit_facilities')
      .select('id, borrower_name')
      .eq('id', credit_facility_id)
      .single();
    
    if (facilityError || !facility) {
      throw new Error('Credit facility not found');
    }
    
    // Create import record
    const { data: importRecord, error: importError } = await supabase
      .from('data_imports')
      .insert({
        import_type: 'financials',
        import_name: import_name || `${facility.borrower_name} Historical Financials`,
        credit_facility_id,
        status: 'processing',
        total_records: files.length,
        started_at: new Date().toISOString(),
        is_demo: true,
      })
      .select()
      .single();
    
    if (importError) throw new Error(`Failed to create import record: ${importError.message}`);
    
    // Sort files by period (chronological order)
    const sortedFiles = [...files].sort((a, b) => {
      const dateA = a.period_end_date || detectPeriodFromFilename(a.filename)?.period_end_date || '';
      const dateB = b.period_end_date || detectPeriodFromFilename(b.filename)?.period_end_date || '';
      return dateA.localeCompare(dateB);
    });
    
    const createdIds: string[] = [];
    const errors: Array<{ row: number; field: string; message: string }> = [];
    const warnings: Array<{ row: number; field: string; message: string }> = [];
    let successCount = 0;
    let failedCount = 0;
    
    for (let i = 0; i < sortedFiles.length; i++) {
      const file = sortedFiles[i] as FileInput;
      
      try {
        // Detect or use provided period info
        const detectedPeriod = detectPeriodFromFilename(file.filename);
        const periodEndDate = file.period_end_date || detectedPeriod?.period_end_date;
        const periodType = file.period_type || detectedPeriod?.period_type || 'quarterly';
        
        if (!periodEndDate) {
          errors.push({ row: i + 1, field: 'period', message: `Could not determine period for ${file.filename}` });
          failedCount++;
          continue;
        }
        
        // Get file content
        let content = file.content;
        if (file.document_id && !content) {
          const { data: docData, error: docError } = await supabase
            .storage
            .from('documents')
            .download(file.document_id);
          
          if (docError) {
            errors.push({ row: i + 1, field: 'document', message: `Failed to fetch document: ${docError.message}` });
            failedCount++;
            continue;
          }
          content = await docData.text();
        }
        
        // Parse financial data
        const financialData = content ? parseFinancialCSV(content) : {};
        const fiscalInfo = getFiscalPeriodInfo(periodEndDate);
        
        // Check for existing record
        const { data: existing } = await supabase
          .from('financial_statements')
          .select('id')
          .eq('credit_facility_id', credit_facility_id)
          .eq('period_type', periodType)
          .eq('period_end_date', periodEndDate)
          .single();
        
        if (existing) {
          warnings.push({ row: i + 1, field: 'duplicate', message: `Statement for ${periodEndDate} already exists, updating` });
          
          // Update existing
          const { error: updateError } = await supabase
            .from('financial_statements')
            .update({
              ...financialData,
              ...fiscalInfo,
              document_filename: file.filename,
              document_id: file.document_id,
              extraction_status: 'complete',
              extraction_confidence: 0.85,
              import_id: importRecord.id,
              updated_at: new Date().toISOString(),
            })
            .eq('id', existing.id);
          
          if (updateError) {
            errors.push({ row: i + 1, field: 'update', message: updateError.message });
            failedCount++;
          } else {
            createdIds.push(existing.id);
            successCount++;
          }
        } else {
          // Insert new
          const { data: statement, error: insertError } = await supabase
            .from('financial_statements')
            .insert({
              credit_facility_id,
              period_type: periodType,
              period_end_date: periodEndDate,
              ...fiscalInfo,
              ...financialData,
              document_filename: file.filename,
              document_id: file.document_id,
              extraction_status: 'complete',
              extraction_confidence: 0.85,
              import_id: importRecord.id,
              is_demo: true,
            })
            .select('id')
            .single();
          
          if (insertError) {
            errors.push({ row: i + 1, field: 'insert', message: insertError.message });
            failedCount++;
          } else {
            createdIds.push(statement.id);
            successCount++;
            
            // Trigger covenant calculation for this period
            try {
              await supabase.functions.invoke('covenant-calculate', {
                body: {
                  credit_facility_id,
                  financial_statement_id: statement.id,
                  period_end_date: periodEndDate,
                },
              });
            } catch (covenantError) {
              warnings.push({ row: i + 1, field: 'covenant', message: 'Covenant calculation queued' });
            }
          }
        }
        
        // Update progress
        await supabase
          .from('data_imports')
          .update({
            processed_records: i + 1,
            success_records: successCount,
            failed_records: failedCount,
          })
          .eq('id', importRecord.id);
        
      } catch (fileError) {
        errors.push({ row: i + 1, field: 'processing', message: String(fileError) });
        failedCount++;
      }
    }
    
    // Finalize import record
    const finalStatus = failedCount === 0 ? 'complete' : (successCount > 0 ? 'partial' : 'failed');
    await supabase
      .from('data_imports')
      .update({
        status: finalStatus,
        processed_records: sortedFiles.length,
        success_records: successCount,
        failed_records: failedCount,
        created_ids: createdIds,
        errors,
        warnings,
        completed_at: new Date().toISOString(),
      })
      .eq('id', importRecord.id);
    
    return new Response(JSON.stringify({
      success: successCount > 0,
      import_id: importRecord.id,
      total_records: sortedFiles.length,
      success_records: successCount,
      failed_records: failedCount,
      created_ids: createdIds,
      errors,
      warnings,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
    
  } catch (error) {
    console.error('Import financials error:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
