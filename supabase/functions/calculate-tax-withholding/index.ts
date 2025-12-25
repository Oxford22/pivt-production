import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Common treaty rates for US withholding tax (simplified)
const TREATY_RATES: Record<string, number> = {
  'UK': 0,
  'GB': 0,
  'CA': 0, // Canada
  'AU': 0.15, // Australia
  'DE': 0, // Germany
  'FR': 0, // France
  'JP': 0.10, // Japan
  'NL': 0, // Netherlands
  'CH': 0, // Switzerland
  'IE': 0, // Ireland
  'SG': 0, // Singapore
  'HK': 0, // Hong Kong
  'IL': 0.25, // Israel
  'IN': 0.25, // India
  'CN': 0.10, // China
  'KR': 0.15, // South Korea
  'MX': 0.10, // Mexico
  'BR': 0.15, // Brazil
};

const DEFAULT_FOREIGN_RATE = 0.30; // 30% default withholding
const BACKUP_WITHHOLDING_RATE = 0.24; // 24% backup withholding for missing W-9

interface TaxDoc {
  id: string;
  document_type: string;
  status: string;
  parsed_data: any;
  expires_at: string | null;
}

interface WithholdingResult {
  party_id: string;
  gross_amount: number;
  withholding_rate: number;
  withholding_amount: number;
  net_amount: number;
  withholding_reason: string;
  tax_doc_status: 'valid' | 'expired' | 'missing' | 'invalid';
  warnings: string[];
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { deal_id, party_id, gross_amount } = await req.json();

    console.log(`[TaxWithholding] Calculating for party ${party_id}, gross amount $${gross_amount}`);

    if (!party_id || !gross_amount) {
      return new Response(
        JSON.stringify({ error: 'party_id and gross_amount are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch party information
    const { data: party, error: partyError } = await supabase
      .from('parties')
      .select('*')
      .eq('id', party_id)
      .single();

    if (partyError || !party) {
      console.error(`[TaxWithholding] Party not found:`, partyError);
      return new Response(
        JSON.stringify({ error: 'Party not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch tax documents for this party
    const { data: taxDocs, error: docsError } = await supabase
      .from('deal_documents')
      .select('*')
      .eq('deal_id', deal_id || party.deal_id)
      .in('category', ['w9', 'w8ben', 'w8bene', 'w8imy', 'w8eci'])
      .order('uploaded_at', { ascending: false });

    console.log(`[TaxWithholding] Found ${taxDocs?.length || 0} tax documents`);

    let withholdingRate = 0;
    let withholdingReason = '';
    let taxDocStatus: 'valid' | 'expired' | 'missing' | 'invalid' = 'missing';
    const warnings: string[] = [];

    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    // Find the most relevant tax document
    const validTaxDoc = taxDocs?.find(doc => {
      if (doc.status !== 'verified') return false;
      if (doc.expires_at && new Date(doc.expires_at) < now) return false;
      return true;
    });

    const expiringSoonDoc = taxDocs?.find(doc => {
      if (doc.status !== 'verified') return false;
      if (!doc.expires_at) return false;
      const expiresAt = new Date(doc.expires_at);
      return expiresAt > now && expiresAt < thirtyDaysFromNow;
    });

    if (expiringSoonDoc) {
      warnings.push(`Tax document expires on ${new Date(expiringSoonDoc.expires_at!).toLocaleDateString()}`);
    }

    // Determine party location and entity type
    const isUSPerson = party.address?.country === 'US' || party.address?.country === 'USA';
    const isForeignEntity = party.entity_type !== 'individual' && !isUSPerson;
    const isForeignIndividual = party.entity_type === 'individual' && !isUSPerson;
    const country = party.address?.country || '';

    console.log(`[TaxWithholding] Party: US=${isUSPerson}, Foreign Entity=${isForeignEntity}, Foreign Individual=${isForeignIndividual}, Country=${country}`);

    if (!validTaxDoc) {
      // No valid tax document - apply backup withholding or default foreign rate
      if (isUSPerson) {
        withholdingRate = BACKUP_WITHHOLDING_RATE;
        withholdingReason = 'Backup withholding - missing or invalid W-9';
        taxDocStatus = 'missing';
        warnings.push('W-9 required to avoid backup withholding');
      } else {
        withholdingRate = DEFAULT_FOREIGN_RATE;
        withholdingReason = 'Default 30% withholding - missing W-8 documentation';
        taxDocStatus = 'missing';
        warnings.push('W-8BEN or W-8BEN-E required');
      }
    } else {
      taxDocStatus = 'valid';
      const docType = validTaxDoc.category?.toLowerCase() || '';

      if (docType === 'w9') {
        // US person with valid W-9
        withholdingRate = 0;
        withholdingReason = 'No withholding - valid W-9 on file (US person)';
        
        // Validate TIN format
        const parsedData = validTaxDoc.extracted_data || {};
        const tin = parsedData.tin || parsedData.ssn || parsedData.ein || '';
        
        if (tin) {
          const ssnPattern = /^\d{3}-?\d{2}-?\d{4}$/;
          const einPattern = /^\d{2}-?\d{7}$/;
          
          if (!ssnPattern.test(tin) && !einPattern.test(tin)) {
            warnings.push('TIN format may be invalid - please verify');
          }
        }
      } else if (docType === 'w8ben') {
        // Foreign individual
        const parsedData = validTaxDoc.extracted_data || {};
        const treatyCountry = parsedData.treaty_country || country;
        
        if (treatyCountry && TREATY_RATES[treatyCountry.toUpperCase()] !== undefined) {
          withholdingRate = TREATY_RATES[treatyCountry.toUpperCase()];
          withholdingReason = `Treaty rate (${treatyCountry}) - ${withholdingRate * 100}% withholding`;
        } else {
          withholdingRate = DEFAULT_FOREIGN_RATE;
          withholdingReason = 'No applicable treaty - default 30% withholding';
        }

        // Check for foreign TIN
        const foreignTin = parsedData.foreign_tin;
        const tinNotRequired = parsedData.tin_not_required;
        
        if (!foreignTin && !tinNotRequired) {
          warnings.push('Foreign TIN or explanation for TIN not required may be needed');
        }
      } else if (docType === 'w8bene') {
        // Foreign entity
        const parsedData = validTaxDoc.extracted_data || {};
        
        // Check Chapter 3 status (entity classification)
        const chapter3Status = parsedData.chapter3_status;
        const chapter4Status = parsedData.chapter4_status || parsedData.fatca_status;
        
        if (chapter3Status === 'corporation' || chapter3Status === 'partnership') {
          const treatyCountry = parsedData.country_of_incorporation || country;
          
          if (treatyCountry && TREATY_RATES[treatyCountry.toUpperCase()] !== undefined) {
            withholdingRate = TREATY_RATES[treatyCountry.toUpperCase()];
            withholdingReason = `Foreign entity treaty rate (${treatyCountry}) - ${withholdingRate * 100}%`;
          } else {
            withholdingRate = DEFAULT_FOREIGN_RATE;
            withholdingReason = 'Foreign entity - default 30% withholding';
          }
        } else {
          withholdingRate = DEFAULT_FOREIGN_RATE;
          withholdingReason = 'Foreign entity - default 30% withholding';
        }

        // FATCA compliance check
        if (chapter4Status) {
          console.log(`[TaxWithholding] FATCA status: ${chapter4Status}`);
        } else {
          warnings.push('FATCA status not confirmed on W-8BEN-E');
        }
      } else {
        // Other W-8 forms
        withholdingRate = DEFAULT_FOREIGN_RATE;
        withholdingReason = `${docType.toUpperCase()} on file - 30% withholding applied`;
      }
    }

    const withholdingAmount = gross_amount * withholdingRate;
    const netAmount = gross_amount - withholdingAmount;

    const result: WithholdingResult = {
      party_id,
      gross_amount,
      withholding_rate: withholdingRate,
      withholding_amount: Math.round(withholdingAmount * 100) / 100,
      net_amount: Math.round(netAmount * 100) / 100,
      withholding_reason: withholdingReason,
      tax_doc_status: taxDocStatus,
      warnings,
    };

    console.log(`[TaxWithholding] Result: ${withholdingRate * 100}% rate, $${withholdingAmount.toFixed(2)} withheld, net $${netAmount.toFixed(2)}`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('[TaxWithholding] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
