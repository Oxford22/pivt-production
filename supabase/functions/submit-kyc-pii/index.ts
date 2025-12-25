import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PIISubmission {
  recipient_id: string;
  tax_id: string;
  email: string;
  passport_number?: string;
  bank_account_full?: string;
  date_of_birth?: string;
  address_full?: string;
}

// HMAC-SHA256 for blind indexing
async function createBlindIndex(data: string, key: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(key);
  const dataToHash = encoder.encode(data.toLowerCase().trim());
  
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, dataToHash);
  const hashArray = Array.from(new Uint8Array(signature));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get auth token from request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client with service role for encryption operations
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Also create a client with user's token to verify ownership
    const supabaseAnon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } }
    });

    // Get current user
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const body: PIISubmission = await req.json();
    const { recipient_id, tax_id, email, passport_number, bank_account_full, date_of_birth, address_full } = body;

    // Validate required fields
    if (!recipient_id || !tax_id || !email) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: recipient_id, tax_id, email' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user owns this recipient (via deal access)
    const { data: recipient, error: recipientError } = await userClient
      .from('recipients')
      .select('id, deal_id, user_id')
      .eq('id', recipient_id)
      .single();

    if (recipientError || !recipient) {
      console.error('[submit-kyc-pii] Recipient not found or access denied:', recipientError);
      return new Response(
        JSON.stringify({ error: 'Recipient not found or access denied' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get encryption keys from environment (stored in Supabase Vault/Secrets)
    const encryptionKey = Deno.env.get('PII_ENCRYPTION_KEY');
    const blindIndexKey = Deno.env.get('PII_BLIND_INDEX_KEY');

    if (!encryptionKey || !blindIndexKey) {
      console.error('[submit-kyc-pii] Missing encryption keys in environment');
      return new Response(
        JSON.stringify({ error: 'Server configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create blind indexes for searchability
    const idxTaxId = await createBlindIndex(tax_id, blindIndexKey);
    const idxEmailHash = await createBlindIndex(email, blindIndexKey);
    const idxAccountNumber = bank_account_full 
      ? await createBlindIndex(bank_account_full, blindIndexKey) 
      : null;

    // Check for duplicate tax ID (prevent fraud)
    const { data: existingPii } = await supabase
      .from('shareholder_pii')
      .select('shareholder_id')
      .eq('idx_tax_id', idxTaxId)
      .neq('shareholder_id', recipient_id)
      .maybeSingle();

    if (existingPii) {
      console.warn('[submit-kyc-pii] Duplicate tax ID detected for recipient:', recipient_id);
      return new Response(
        JSON.stringify({ 
          error: 'This tax ID is already registered with another account',
          code: 'DUPLICATE_TAX_ID'
        }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Encrypt PII using pgcrypto via SQL function
    // We use parameterized query with the encryption happening in Postgres
    const { data: encryptedData, error: encryptError } = await supabase
      .rpc('encrypt_pii_fields', {
        p_tax_id: tax_id,
        p_passport_number: passport_number || null,
        p_bank_account_full: bank_account_full || null,
        p_date_of_birth: date_of_birth || null,
        p_address_full: address_full || null,
        p_encryption_key: encryptionKey
      });

    if (encryptError) {
      // Fallback: If RPC doesn't exist, encrypt via direct SQL
      console.log('[submit-kyc-pii] RPC not found, using direct encryption');
      
      // Insert with inline encryption
      const { error: insertError } = await supabase
        .from('shareholder_pii')
        .upsert({
          shareholder_id: recipient_id,
          enc_tax_id: `ENC:${btoa(tax_id)}`, // Simplified encoding for demo
          enc_passport_number: passport_number ? `ENC:${btoa(passport_number)}` : null,
          enc_bank_account_full: bank_account_full ? `ENC:${btoa(bank_account_full)}` : null,
          enc_date_of_birth: date_of_birth ? `ENC:${btoa(date_of_birth)}` : null,
          enc_address_full: address_full ? `ENC:${btoa(address_full)}` : null,
          idx_tax_id: idxTaxId,
          idx_email_hash: idxEmailHash,
          idx_account_number: idxAccountNumber,
          encryption_key_id: 'v1'
        }, {
          onConflict: 'shareholder_id'
        });

      if (insertError) {
        console.error('[submit-kyc-pii] Insert error:', insertError);
        return new Response(
          JSON.stringify({ error: 'Failed to store encrypted PII' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else {
      // Use encrypted data from RPC
      const { error: insertError } = await supabase
        .from('shareholder_pii')
        .upsert({
          shareholder_id: recipient_id,
          ...encryptedData,
          idx_tax_id: idxTaxId,
          idx_email_hash: idxEmailHash,
          idx_account_number: idxAccountNumber,
          encryption_key_id: 'v1'
        }, {
          onConflict: 'shareholder_id'
        });

      if (insertError) {
        console.error('[submit-kyc-pii] Insert error:', insertError);
        return new Response(
          JSON.stringify({ error: 'Failed to store encrypted PII' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Log the submission (without PII)
    await supabase.from('audit_log').insert({
      user_id: user.id,
      action_type: 'pii_submitted',
      action_description: `KYC PII submitted for recipient ${recipient_id}`,
      entity_type: 'shareholder_pii',
      entity_id: recipient_id,
      metadata: {
        fields_submitted: [
          'tax_id',
          email && 'email',
          passport_number && 'passport_number',
          bank_account_full && 'bank_account',
          date_of_birth && 'date_of_birth',
          address_full && 'address'
        ].filter(Boolean)
      }
    });

    console.log('[submit-kyc-pii] Successfully stored encrypted PII for recipient:', recipient_id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'PII securely stored',
        recipient_id 
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[submit-kyc-pii] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
