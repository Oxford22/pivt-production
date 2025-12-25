import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
  entity_type?: string;
  entity_id?: string;
}

interface ValidationResult {
  is_valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
  summary: {
    cap_table_valid: boolean;
    payments_valid: boolean;
    documents_valid: boolean;
    total_ownership: number;
    total_payments: number;
    total_proceeds: number;
  };
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { deal_id, validation_type } = await req.json();

    if (!deal_id) {
      return new Response(
        JSON.stringify({ error: 'deal_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[Validation] Starting validation for deal ${deal_id}, type: ${validation_type || 'all'}`);

    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];
    let capTableValid = true;
    let paymentsValid = true;
    let documentsValid = true;
    let totalOwnership = 0;
    let totalPayments = 0;
    let totalProceeds = 0;

    // Fetch deal
    const { data: deal, error: dealError } = await supabase
      .from('deals')
      .select('*')
      .eq('id', deal_id)
      .single();

    if (dealError || !deal) {
      return new Response(
        JSON.stringify({ error: 'Deal not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    totalProceeds = deal.total_consideration || 0;

    // ============= CAP TABLE VALIDATION =============
    if (!validation_type || validation_type === 'cap_table' || validation_type === 'all') {
      console.log('[Validation] Validating cap table...');

      const { data: capTable } = await supabase
        .from('cap_table_entries')
        .select('*, party:parties(id, name)')
        .eq('deal_id', deal_id);

      if (!capTable || capTable.length === 0) {
        errors.push({
          field: 'cap_table',
          message: 'No cap table entries found',
          severity: 'error',
        });
        capTableValid = false;
      } else {
        // Check ownership percentage sums to 100%
        totalOwnership = capTable.reduce((sum, entry) => sum + (entry.ownership_percentage || 0), 0);
        
        if (Math.abs(totalOwnership - 100) > 0.01) {
          errors.push({
            field: 'ownership_percentage',
            message: `Total ownership is ${totalOwnership.toFixed(2)}% (should be 100%)`,
            severity: 'error',
          });
          capTableValid = false;
        }

        // Check for positive shares
        const invalidShares = capTable.filter(entry => !entry.shares_owned || entry.shares_owned <= 0);
        if (invalidShares.length > 0) {
          invalidShares.forEach(entry => {
            errors.push({
              field: 'shares_owned',
              message: `Invalid share count for ${entry.party?.name || entry.party_id}`,
              severity: 'error',
              entity_type: 'cap_table_entry',
              entity_id: entry.id,
            });
          });
          capTableValid = false;
        }

        // Check seniority uniqueness and sequencing
        const seniorities = capTable.map(e => e.seniority).filter(s => s != null);
        const uniqueSeniorities = [...new Set(seniorities)].sort((a, b) => a - b);
        
        if (uniqueSeniorities.length > 0 && uniqueSeniorities[0] !== 1) {
          warnings.push({
            field: 'seniority',
            message: 'Seniority should start at 1',
            severity: 'warning',
          });
        }

        // Check all parties have cap table entries
        const { data: parties } = await supabase
          .from('parties')
          .select('id, name, role')
          .eq('deal_id', deal_id)
          .in('role', ['seller', 'investor']);

        const partiesWithEntries = new Set(capTable.map(e => e.party_id));
        const partiesWithoutEntries = parties?.filter(p => !partiesWithEntries.has(p.id)) || [];
        
        if (partiesWithoutEntries.length > 0) {
          partiesWithoutEntries.forEach(party => {
            warnings.push({
              field: 'cap_table',
              message: `Party "${party.name}" has no cap table entry`,
              severity: 'warning',
              entity_type: 'party',
              entity_id: party.id,
            });
          });
        }
      }
    }

    // ============= PAYMENT VALIDATION =============
    if (!validation_type || validation_type === 'payments' || validation_type === 'all') {
      console.log('[Validation] Validating payments...');

      const { data: payments } = await supabase
        .from('payments')
        .select('*')
        .eq('deal_id', deal_id);

      if (payments && payments.length > 0) {
        totalPayments = payments.reduce((sum, p) => sum + (p.net_amount || 0), 0);

        // Check net = gross - withholding
        payments.forEach(payment => {
          const expectedNet = (payment.gross_amount || 0) - (payment.withholding_amount || 0);
          if (Math.abs((payment.net_amount || 0) - expectedNet) > 0.01) {
            errors.push({
              field: 'net_amount',
              message: `Payment ${payment.id}: Net amount mismatch (expected ${expectedNet.toFixed(2)}, got ${payment.net_amount})`,
              severity: 'error',
              entity_type: 'payment',
              entity_id: payment.id,
            });
            paymentsValid = false;
          }
        });

        // Check sum of payments equals total proceeds (within tolerance)
        const grossTotal = payments.reduce((sum, p) => sum + (p.gross_amount || 0), 0);
        if (Math.abs(grossTotal - totalProceeds) > 1) {
          warnings.push({
            field: 'payments',
            message: `Total payments ($${grossTotal.toFixed(2)}) differs from deal proceeds ($${totalProceeds.toFixed(2)})`,
            severity: 'warning',
          });
        }
      }
    }

    // ============= DOCUMENT VALIDATION =============
    if (!validation_type || validation_type === 'documents' || validation_type === 'all') {
      console.log('[Validation] Validating documents...');

      const { data: documents } = await supabase
        .from('deal_documents')
        .select('*')
        .eq('deal_id', deal_id);

      if (documents && documents.length > 0) {
        // Check for required document types
        const docCategories = new Set(documents.map(d => d.category));
        
        if (!docCategories.has('purchase_agreement') && !docCategories.has('spa') && !docCategories.has('merger_agreement')) {
          warnings.push({
            field: 'documents',
            message: 'No purchase/merger agreement uploaded',
            severity: 'warning',
          });
        }

        // Validate tax documents
        const taxDocs = documents.filter(d => ['w9', 'w8ben', 'w8bene'].includes(d.category || ''));
        
        taxDocs.forEach(doc => {
          // Validate W-9 TIN format
          if (doc.category === 'w9' && doc.extracted_data) {
            const tin = doc.extracted_data.tin || doc.extracted_data.ssn || doc.extracted_data.ein || '';
            
            if (tin) {
              const ssnPattern = /^\d{3}-?\d{2}-?\d{4}$/;
              const einPattern = /^\d{2}-?\d{7}$/;
              
              if (!ssnPattern.test(tin) && !einPattern.test(tin)) {
                warnings.push({
                  field: 'tin_format',
                  message: `Invalid TIN format in document ${doc.file_name}`,
                  severity: 'warning',
                  entity_type: 'document',
                  entity_id: doc.id,
                });
              }
            }
          }

          // Validate W-8BEN has foreign TIN or explanation
          if (doc.category === 'w8ben' && doc.extracted_data) {
            const foreignTin = doc.extracted_data.foreign_tin;
            const tinNotRequired = doc.extracted_data.tin_not_required;
            
            if (!foreignTin && !tinNotRequired) {
              warnings.push({
                field: 'foreign_tin',
                message: `W-8BEN missing foreign TIN or explanation in ${doc.file_name}`,
                severity: 'warning',
                entity_type: 'document',
                entity_id: doc.id,
              });
            }
          }

          // Check expiration
          if (doc.expires_at) {
            const expiresAt = new Date(doc.expires_at);
            const now = new Date();
            
            if (expiresAt < now) {
              errors.push({
                field: 'document_expiration',
                message: `Document ${doc.file_name} has expired`,
                severity: 'error',
                entity_type: 'document',
                entity_id: doc.id,
              });
              documentsValid = false;
            }
          }
        });
      }
    }

    const result: ValidationResult = {
      is_valid: errors.length === 0,
      errors,
      warnings,
      summary: {
        cap_table_valid: capTableValid,
        payments_valid: paymentsValid,
        documents_valid: documentsValid,
        total_ownership: totalOwnership,
        total_payments: totalPayments,
        total_proceeds: totalProceeds,
      },
    };

    console.log(`[Validation] Complete: ${errors.length} errors, ${warnings.length} warnings`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('[Validation] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
