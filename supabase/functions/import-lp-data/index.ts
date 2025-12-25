// /supabase/functions/import-lp-data/index.ts
// Imports LP data, commitments, contributions, and distributions from Excel/CSV

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type ImportType = 'lps' | 'commitments' | 'contributions' | 'distributions';

// Parse CSV content
function parseCSV(content: string): Record<string, any>[] {
  const lines = content.trim().split('\n');
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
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

// Parse number from string
function parseNumber(val: any): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = parseFloat(String(val).replace(/[,$]/g, ''));
  return isNaN(num) ? null : num;
}

// Parse date from string
function parseDate(val: any): string | null {
  if (!val) return null;
  const date = new Date(val);
  return isNaN(date.getTime()) ? null : date.toISOString().split('T')[0];
}

// Process LP import
async function processLPImport(
  supabase: any,
  rows: Record<string, any>[],
  importRecord: any
): Promise<{ createdIds: string[]; errors: any[]; warnings: any[]; successCount: number; failedCount: number }> {
  const createdIds: string[] = [];
  const errors: any[] = [];
  const warnings: any[] = [];
  let successCount = 0;
  let failedCount = 0;
  
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    
    try {
      // Find LP name column
      const nameKey = Object.keys(row).find(k => /name|lp|investor|partner/i.test(k));
      const lpName = nameKey ? row[nameKey] : null;
      
      if (!lpName) {
        errors.push({ row: i + 2, field: 'name', message: 'LP name is required' });
        failedCount++;
        continue;
      }
      
      // Map other fields
      const typeKey = Object.keys(row).find(k => /type|category|investor.*type/i.test(k));
      const emailKey = Object.keys(row).find(k => /email/i.test(k));
      const contactKey = Object.keys(row).find(k => /contact|person/i.test(k));
      const addressKey = Object.keys(row).find(k => /address/i.test(k));
      const cityKey = Object.keys(row).find(k => /city/i.test(k));
      const stateKey = Object.keys(row).find(k => /state/i.test(k));
      
      const lpData = {
        legal_name: String(lpName).trim(),
        short_name: String(lpName).trim().split(/\s+/).slice(0, 2).join(' '),
        investor_type: typeKey ? String(row[typeKey]).toLowerCase().replace(/\s+/g, '_') : 'other',
        contact_email: emailKey ? row[emailKey] : null,
        contact_name: contactKey ? row[contactKey] : null,
        address_line1: addressKey ? row[addressKey] : null,
        city: cityKey ? row[cityKey] : null,
        state: stateKey ? row[stateKey] : null,
        kyc_status: 'pending',
        import_id: importRecord.id,
        is_demo: true,
      };
      
      // Check for existing LP
      const { data: existing } = await supabase
        .from('limited_partners')
        .select('id')
        .eq('legal_name', lpData.legal_name)
        .single();
      
      if (existing) {
        warnings.push({ row: i + 2, field: 'duplicate', message: `LP "${lpData.legal_name}" already exists` });
        createdIds.push(existing.id);
        successCount++;
        continue;
      }
      
      const { data: lp, error: insertError } = await supabase
        .from('limited_partners')
        .insert(lpData)
        .select('id')
        .single();
      
      if (insertError) {
        errors.push({ row: i + 2, field: 'insert', message: insertError.message });
        failedCount++;
      } else {
        createdIds.push(lp.id);
        successCount++;
      }
    } catch (err) {
      errors.push({ row: i + 2, field: 'processing', message: String(err) });
      failedCount++;
    }
    
    // Update progress
    if ((i + 1) % 10 === 0) {
      await supabase.from('data_imports').update({
        processed_records: i + 1,
        success_records: successCount,
        failed_records: failedCount,
      }).eq('id', importRecord.id);
    }
  }
  
  return { createdIds, errors, warnings, successCount, failedCount };
}

// Process commitments import
async function processCommitmentsImport(
  supabase: any,
  rows: Record<string, any>[],
  importRecord: any,
  fundId: string
): Promise<{ createdIds: string[]; errors: any[]; warnings: any[]; successCount: number; failedCount: number }> {
  const createdIds: string[] = [];
  const errors: any[] = [];
  const warnings: any[] = [];
  let successCount = 0;
  let failedCount = 0;
  
  // Get existing LPs for matching
  const { data: lps } = await supabase
    .from('limited_partners')
    .select('id, legal_name, short_name');
  
  const lpLookup = new Map<string, string>();
  for (const lp of lps || []) {
    lpLookup.set(lp.legal_name.toLowerCase(), lp.id);
    if (lp.short_name) lpLookup.set(lp.short_name.toLowerCase(), lp.id);
  }
  
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    
    try {
      // Find LP name and commitment columns
      const lpKey = Object.keys(row).find(k => /lp|investor|partner|name/i.test(k));
      const commitmentKey = Object.keys(row).find(k => /commitment|amount|size/i.test(k));
      const dateKey = Object.keys(row).find(k => /date/i.test(k));
      
      const lpName = lpKey ? String(row[lpKey]).trim().toLowerCase() : null;
      const commitment = commitmentKey ? parseNumber(row[commitmentKey]) : null;
      
      if (!lpName || !commitment) {
        errors.push({ row: i + 2, field: 'required', message: 'LP name and commitment amount are required' });
        failedCount++;
        continue;
      }
      
      // Match LP
      const lpId = lpLookup.get(lpName);
      if (!lpId) {
        errors.push({ row: i + 2, field: 'lp', message: `LP "${lpName}" not found` });
        failedCount++;
        continue;
      }
      
      // Check for existing commitment
      const { data: existing } = await supabase
        .from('lp_commitments')
        .select('id')
        .eq('lp_id', lpId)
        .eq('fund_id', fundId)
        .single();
      
      if (existing) {
        warnings.push({ row: i + 2, field: 'duplicate', message: 'Commitment already exists, updating' });
        
        const { error: updateError } = await supabase
          .from('lp_commitments')
          .update({
            commitment_amount: commitment,
            commitment_date: dateKey ? parseDate(row[dateKey]) : null,
            import_id: importRecord.id,
          })
          .eq('id', existing.id);
        
        if (updateError) {
          errors.push({ row: i + 2, field: 'update', message: updateError.message });
          failedCount++;
        } else {
          createdIds.push(existing.id);
          successCount++;
        }
      } else {
        const { data: commitment_record, error: insertError } = await supabase
          .from('lp_commitments')
          .insert({
            lp_id: lpId,
            fund_id: fundId,
            commitment_amount: commitment,
            commitment_date: dateKey ? parseDate(row[dateKey]) : null,
            unfunded_commitment: commitment,
            import_id: importRecord.id,
            is_demo: true,
          })
          .select('id')
          .single();
        
        if (insertError) {
          errors.push({ row: i + 2, field: 'insert', message: insertError.message });
          failedCount++;
        } else {
          createdIds.push(commitment_record.id);
          successCount++;
        }
      }
    } catch (err) {
      errors.push({ row: i + 2, field: 'processing', message: String(err) });
      failedCount++;
    }
  }
  
  // Update fund total commitments
  const { data: totalData } = await supabase
    .from('lp_commitments')
    .select('commitment_amount')
    .eq('fund_id', fundId);
  
  const totalCommitments = (totalData || []).reduce((sum: number, c: any) => sum + (c.commitment_amount || 0), 0);
  await supabase.from('funds').update({ total_commitments: totalCommitments }).eq('id', fundId);
  
  return { createdIds, errors, warnings, successCount, failedCount };
}

// Process contributions import
async function processContributionsImport(
  supabase: any,
  rows: Record<string, any>[],
  importRecord: any,
  fundId: string
): Promise<{ createdIds: string[]; errors: any[]; warnings: any[]; successCount: number; failedCount: number }> {
  const createdIds: string[] = [];
  const errors: any[] = [];
  const warnings: any[] = [];
  let successCount = 0;
  let failedCount = 0;
  
  // Get existing LPs and commitments
  const { data: commitments } = await supabase
    .from('lp_commitments')
    .select('id, lp_id, limited_partners(legal_name)')
    .eq('fund_id', fundId);
  
  const commitmentLookup = new Map<string, string>();
  for (const c of commitments || []) {
    const lpName = (c.limited_partners as any)?.legal_name?.toLowerCase();
    if (lpName) commitmentLookup.set(lpName, c.id);
  }
  
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    
    try {
      const lpKey = Object.keys(row).find(k => /lp|investor|partner|name/i.test(k));
      const amountKey = Object.keys(row).find(k => /amount|contribution|called/i.test(k));
      const dateKey = Object.keys(row).find(k => /date/i.test(k));
      const callKey = Object.keys(row).find(k => /call.*number|call.*#/i.test(k));
      
      const lpName = lpKey ? String(row[lpKey]).trim().toLowerCase() : null;
      const amount = amountKey ? parseNumber(row[amountKey]) : null;
      
      if (!lpName || !amount) {
        errors.push({ row: i + 2, field: 'required', message: 'LP name and amount are required' });
        failedCount++;
        continue;
      }
      
      const commitmentId = commitmentLookup.get(lpName);
      if (!commitmentId) {
        errors.push({ row: i + 2, field: 'commitment', message: `No commitment found for LP "${lpName}"` });
        failedCount++;
        continue;
      }
      
      // Find or create capital call
      const callNumber = callKey ? parseInt(row[callKey]) : 1;
      const callDate = dateKey ? parseDate(row[dateKey]) : new Date().toISOString().split('T')[0];
      
      let { data: call } = await supabase
        .from('capital_calls')
        .select('id')
        .eq('fund_id', fundId)
        .eq('call_number', callNumber)
        .single();
      
      if (!call) {
        const { data: newCall, error: callError } = await supabase
          .from('capital_calls')
          .insert({
            fund_id: fundId,
            call_number: callNumber,
            call_date: callDate,
            due_date: callDate,
            purpose: 'Imported contribution',
            total_amount: 0,
            status: 'complete',
            import_id: importRecord.id,
            is_demo: true,
          })
          .select('id')
          .single();
        
        if (callError) {
          errors.push({ row: i + 2, field: 'call', message: callError.message });
          failedCount++;
          continue;
        }
        call = newCall;
      }
      
      // Create call item
      const { data: item, error: itemError } = await supabase
        .from('capital_call_items')
        .insert({
          capital_call_id: call.id,
          lp_id: commitments?.find((c: any) => c.id === commitmentId)?.lp_id,
          commitment_id: commitmentId,
          call_amount: amount,
          amount_received: amount,
          received_date: callDate,
          status: 'received',
          import_id: importRecord.id,
          is_demo: true,
        })
        .select('id')
        .single();
      
      if (itemError) {
        errors.push({ row: i + 2, field: 'item', message: itemError.message });
        failedCount++;
      } else {
        createdIds.push(item.id);
        successCount++;
        
        // Update commitment called amount
        await supabase.rpc('increment_commitment_called', {
          commitment_id: commitmentId,
          amount: amount,
        }).catch(() => {
          // Fallback if RPC doesn't exist
          supabase.from('lp_commitments')
            .select('total_called')
            .eq('id', commitmentId)
            .single()
            .then(({ data }: any) => {
              supabase.from('lp_commitments')
                .update({ total_called: (data?.total_called || 0) + amount })
                .eq('id', commitmentId);
            });
        });
      }
    } catch (err) {
      errors.push({ row: i + 2, field: 'processing', message: String(err) });
      failedCount++;
    }
  }
  
  return { createdIds, errors, warnings, successCount, failedCount };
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
    
    const { import_type, fund_id, document_id, file_content, import_name } = await req.json();
    
    if (!import_type || !['lps', 'commitments', 'contributions', 'distributions'].includes(import_type)) {
      throw new Error('Valid import_type is required: lps, commitments, contributions, distributions');
    }
    
    if (import_type !== 'lps' && !fund_id) {
      throw new Error('fund_id is required for commitment/contribution/distribution imports');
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
    
    // Parse CSV
    const rows = parseCSV(content);
    if (rows.length === 0) {
      throw new Error('No data rows found in file');
    }
    
    // Create import record
    const { data: importRecord, error: importError } = await supabase
      .from('data_imports')
      .insert({
        import_type,
        import_name: import_name || `${import_type} Import ${new Date().toISOString()}`,
        fund_id,
        source_document_id: document_id,
        status: 'processing',
        total_records: rows.length,
        started_at: new Date().toISOString(),
        is_demo: true,
      })
      .select()
      .single();
    
    if (importError) throw new Error(`Failed to create import record: ${importError.message}`);
    
    // Process based on type
    let result: { createdIds: string[]; errors: any[]; warnings: any[]; successCount: number; failedCount: number };
    
    switch (import_type as ImportType) {
      case 'lps':
        result = await processLPImport(supabase, rows, importRecord);
        break;
      case 'commitments':
        result = await processCommitmentsImport(supabase, rows, importRecord, fund_id);
        break;
      case 'contributions':
        result = await processContributionsImport(supabase, rows, importRecord, fund_id);
        break;
      case 'distributions':
        // Similar to contributions but for distributions
        result = { createdIds: [], errors: [], warnings: [{ row: 0, field: 'info', message: 'Distribution import not yet implemented' }], successCount: 0, failedCount: rows.length };
        break;
      default:
        throw new Error(`Unknown import type: ${import_type}`);
    }
    
    // Finalize import record
    const finalStatus = result.failedCount === 0 ? 'complete' : (result.successCount > 0 ? 'partial' : 'failed');
    await supabase
      .from('data_imports')
      .update({
        status: finalStatus,
        processed_records: rows.length,
        success_records: result.successCount,
        failed_records: result.failedCount,
        created_ids: result.createdIds,
        errors: result.errors,
        warnings: result.warnings,
        completed_at: new Date().toISOString(),
      })
      .eq('id', importRecord.id);
    
    return new Response(JSON.stringify({
      success: result.successCount > 0,
      import_id: importRecord.id,
      total_records: rows.length,
      success_records: result.successCount,
      failed_records: result.failedCount,
      created_ids: result.createdIds,
      errors: result.errors,
      warnings: result.warnings,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
    
  } catch (error) {
    console.error('Import LP data error:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
