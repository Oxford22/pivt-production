// /supabase/functions/import-covenant-history/index.ts
// Imports historical covenant test results from Excel/CSV

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CovenantRow {
  period_end: string;
  covenant_name: string;
  threshold?: number;
  calculated_value: number;
  pass_fail: string;
}

// Parse CSV content
function parseCSV(content: string): Record<string, any>[] {
  const lines = content.trim().split('\n');
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());
  const rows: Record<string, any>[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const row: Record<string, any> = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || null;
    });
    rows.push(row);
  }
  
  return rows;
}

// Normalize covenant name for matching
function normalizeCovenantName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/ratio$/i, '')
    .replace(/covenant$/i, '');
}

// Map raw row to covenant row
function mapToCovenantRow(raw: Record<string, any>): CovenantRow | null {
  // Find period column
  const periodKey = Object.keys(raw).find(k => 
    /period|date|end|quarter/i.test(k)
  );
  
  // Find covenant name column
  const nameKey = Object.keys(raw).find(k => 
    /covenant|name|metric|test/i.test(k)
  );
  
  // Find calculated value column
  const valueKey = Object.keys(raw).find(k => 
    /calculated|actual|value|result/i.test(k)
  );
  
  // Find threshold column
  const thresholdKey = Object.keys(raw).find(k => 
    /threshold|limit|required|target/i.test(k)
  );
  
  // Find pass/fail column
  const passFailKey = Object.keys(raw).find(k => 
    /pass|fail|status|compliance/i.test(k)
  );
  
  if (!periodKey || !nameKey || !valueKey) return null;
  
  const periodValue = raw[periodKey];
  const nameValue = raw[nameKey];
  const calculatedValue = parseFloat(String(raw[valueKey]).replace(/[,$%x]/gi, ''));
  
  if (!periodValue || !nameValue || isNaN(calculatedValue)) return null;
  
  // Parse period
  let periodEndDate: string;
  const dateStr = String(periodValue);
  
  // Try various date formats
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) {
    periodEndDate = date.toISOString().split('T')[0];
  } else {
    // Try Q1 2023 format
    const quarterMatch = dateStr.match(/Q([1-4])[-_\s]*(\d{4})/i);
    if (quarterMatch) {
      const quarter = parseInt(quarterMatch[1]);
      const year = parseInt(quarterMatch[2]);
      const quarterEndDates = ['03-31', '06-30', '09-30', '12-31'];
      periodEndDate = `${year}-${quarterEndDates[quarter - 1]}`;
    } else {
      return null;
    }
  }
  
  // Parse threshold
  const threshold = thresholdKey ? parseFloat(String(raw[thresholdKey]).replace(/[,$%x]/gi, '')) : undefined;
  
  // Parse pass/fail
  let passFail = 'pass';
  if (passFailKey) {
    const status = String(raw[passFailKey]).toLowerCase();
    passFail = /fail|breach|violation/i.test(status) ? 'fail' : 'pass';
  }
  
  return {
    period_end: periodEndDate,
    covenant_name: String(nameValue).trim(),
    threshold: isNaN(threshold!) ? undefined : threshold,
    calculated_value: calculatedValue,
    pass_fail: passFail,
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
    
    const { credit_facility_id, document_id, file_content, import_name } = await req.json();
    
    if (!credit_facility_id) {
      throw new Error('credit_facility_id is required');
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
    
    // Get file content
    let content = file_content;
    if (document_id && !content) {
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
    
    // Get existing covenants for matching
    const { data: covenants, error: covenantError } = await supabase
      .from('credit_covenants')
      .select('id, covenant_name, threshold_value')
      .eq('credit_facility_id', credit_facility_id);
    
    if (covenantError) throw new Error(`Failed to fetch covenants: ${covenantError.message}`);
    
    // Create covenant name lookup
    const covenantLookup = new Map<string, { id: string; threshold: number | null }>();
    for (const cov of covenants || []) {
      const normalized = normalizeCovenantName(cov.covenant_name);
      covenantLookup.set(normalized, { id: cov.id, threshold: cov.threshold_value });
    }
    
    // Parse CSV
    const rawRows = parseCSV(content);
    const covenantRows = rawRows.map(mapToCovenantRow).filter(Boolean) as CovenantRow[];
    
    if (covenantRows.length === 0) {
      throw new Error('No valid covenant data found in file');
    }
    
    // Create import record
    const { data: importRecord, error: importError } = await supabase
      .from('data_imports')
      .insert({
        import_type: 'covenants',
        import_name: import_name || `${facility.borrower_name} Covenant History`,
        credit_facility_id,
        source_document_id: document_id,
        status: 'processing',
        total_records: covenantRows.length,
        started_at: new Date().toISOString(),
        is_demo: true,
      })
      .select()
      .single();
    
    if (importError) throw new Error(`Failed to create import record: ${importError.message}`);
    
    const createdIds: string[] = [];
    const errors: Array<{ row: number; field: string; message: string }> = [];
    const warnings: Array<{ row: number; field: string; message: string }> = [];
    const discrepancies: Array<{ period: string; covenant: string; imported: number; calculated: number }> = [];
    let successCount = 0;
    let failedCount = 0;
    
    for (let i = 0; i < covenantRows.length; i++) {
      const row = covenantRows[i];
      
      try {
        // Match covenant
        const normalizedName = normalizeCovenantName(row.covenant_name);
        const matchedCovenant = covenantLookup.get(normalizedName);
        
        if (!matchedCovenant) {
          // Try fuzzy match
          let bestMatch: { id: string; threshold: number | null } | null = null;
          let bestScore = 0;
          
          for (const [key, value] of covenantLookup.entries()) {
            if (normalizedName.includes(key) || key.includes(normalizedName)) {
              const score = Math.min(normalizedName.length, key.length) / Math.max(normalizedName.length, key.length);
              if (score > bestScore && score > 0.5) {
                bestScore = score;
                bestMatch = value;
              }
            }
          }
          
          if (!bestMatch) {
            warnings.push({ row: i + 2, field: 'covenant_name', message: `No matching covenant found for "${row.covenant_name}"` });
            failedCount++;
            continue;
          }
          
          warnings.push({ row: i + 2, field: 'covenant_name', message: `Fuzzy matched "${row.covenant_name}" to existing covenant` });
        }
        
        const covenantId = matchedCovenant?.id || '';
        const threshold = row.threshold || matchedCovenant?.threshold || null;
        
        // Check for existing calculated test
        const { data: existingTest } = await supabase
          .from('covenant_tests')
          .select('id, calculated_value, is_imported')
          .eq('credit_facility_id', credit_facility_id)
          .eq('covenant_id', covenantId)
          .eq('period_end_date', row.period_end)
          .single();
        
        if (existingTest && !existingTest.is_imported) {
          // Compare with calculated value
          const diff = Math.abs(existingTest.calculated_value - row.calculated_value);
          const percentDiff = diff / Math.max(existingTest.calculated_value, row.calculated_value);
          
          if (percentDiff > 0.01) { // More than 1% difference
            discrepancies.push({
              period: row.period_end,
              covenant: row.covenant_name,
              imported: row.calculated_value,
              calculated: existingTest.calculated_value,
            });
            warnings.push({ 
              row: i + 2, 
              field: 'discrepancy', 
              message: `Value mismatch: imported ${row.calculated_value} vs calculated ${existingTest.calculated_value}` 
            });
          }
          
          // Update with imported flag
          const { error: updateError } = await supabase
            .from('covenant_tests')
            .update({
              is_imported: true,
              import_id: importRecord.id,
              review_notes: `Imported value: ${row.calculated_value}`,
            })
            .eq('id', existingTest.id);
          
          if (updateError) {
            errors.push({ row: i + 2, field: 'update', message: updateError.message });
            failedCount++;
          } else {
            createdIds.push(existingTest.id);
            successCount++;
          }
        } else {
          // Create new test record
          const testResult = row.pass_fail === 'fail' ? 'fail' : 'pass';
          const cushion = threshold ? Math.abs(row.calculated_value - threshold) : null;
          
          const { data: newTest, error: insertError } = await supabase
            .from('covenant_tests')
            .insert({
              credit_facility_id,
              covenant_id: covenantId,
              test_date: row.period_end,
              period_end_date: row.period_end,
              calculated_value: row.calculated_value,
              threshold_value: threshold,
              test_result: testResult,
              cushion_amount: cushion,
              is_imported: true,
              import_id: importRecord.id,
              is_demo: true,
            })
            .select('id')
            .single();
          
          if (insertError) {
            errors.push({ row: i + 2, field: 'insert', message: insertError.message });
            failedCount++;
          } else {
            createdIds.push(newTest.id);
            successCount++;
          }
        }
        
        // Update progress
        if ((i + 1) % 10 === 0 || i === covenantRows.length - 1) {
          await supabase
            .from('data_imports')
            .update({
              processed_records: i + 1,
              success_records: successCount,
              failed_records: failedCount,
            })
            .eq('id', importRecord.id);
        }
        
      } catch (rowError) {
        errors.push({ row: i + 2, field: 'processing', message: String(rowError) });
        failedCount++;
      }
    }
    
    // Finalize import record
    const finalStatus = failedCount === 0 ? 'complete' : (successCount > 0 ? 'partial' : 'failed');
    await supabase
      .from('data_imports')
      .update({
        status: finalStatus,
        processed_records: covenantRows.length,
        success_records: successCount,
        failed_records: failedCount,
        created_ids: createdIds,
        errors,
        warnings: [...warnings, ...discrepancies.map(d => ({
          row: 0,
          field: 'discrepancy',
          message: `${d.covenant} (${d.period}): imported ${d.imported} vs calculated ${d.calculated}`,
        }))],
        completed_at: new Date().toISOString(),
      })
      .eq('id', importRecord.id);
    
    return new Response(JSON.stringify({
      success: successCount > 0,
      import_id: importRecord.id,
      total_records: covenantRows.length,
      success_records: successCount,
      failed_records: failedCount,
      created_ids: createdIds,
      errors,
      warnings,
      discrepancies,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
    
  } catch (error) {
    console.error('Import covenant history error:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
