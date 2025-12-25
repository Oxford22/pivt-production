import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RetrieveRequest {
  recipient_id: string;
  access_reason: string;
  fields?: string[]; // Optional: specific fields to retrieve
  masked?: boolean; // Return masked values (default: true for non-compliance)
}

// Mask sensitive data (show only last 4 characters)
function maskValue(value: string, showLast: number = 4): string {
  if (!value || value.length <= showLast) return '****';
  return '*'.repeat(value.length - showLast) + value.slice(-showLast);
}

// Decode encrypted value (simplified for demo - in production use pgcrypto)
function decryptValue(encryptedValue: string): string {
  if (encryptedValue.startsWith('ENC:')) {
    try {
      return atob(encryptedValue.slice(4));
    } catch {
      return '[decryption_failed]';
    }
  }
  return encryptedValue;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize clients
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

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

    // Parse request
    const body: RetrieveRequest = await req.json();
    const { recipient_id, access_reason, fields, masked = true } = body;

    if (!recipient_id || !access_reason) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: recipient_id, access_reason' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check user's role - compliance/deal_admin can see unmasked
    const { data: userRoles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    const isCompliance = userRoles?.some(r => 
      r.role === 'compliance' || r.role === 'deal_admin'
    );

    // Check if user is the recipient themselves
    const { data: recipient } = await userClient
      .from('recipients')
      .select('id, user_id, deal_id')
      .eq('id', recipient_id)
      .single();

    const isOwnData = recipient?.user_id === user.id;

    // Determine access level
    const canViewUnmasked = isCompliance || isOwnData;
    const shouldMask = masked && !canViewUnmasked;

    // Fetch encrypted PII using service role (bypasses RLS)
    const { data: pii, error: piiError } = await supabase
      .from('shareholder_pii')
      .select('*')
      .eq('shareholder_id', recipient_id)
      .single();

    if (piiError || !pii) {
      return new Response(
        JSON.stringify({ error: 'PII not found for this recipient' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Decrypt values
    const decryptedData: Record<string, string | null> = {};
    const fieldsToReturn = fields || ['tax_id', 'passport_number', 'bank_account_full', 'date_of_birth', 'address_full'];

    for (const field of fieldsToReturn) {
      const encField = `enc_${field}`;
      if (pii[encField]) {
        const decrypted = decryptValue(pii[encField]);
        decryptedData[field] = shouldMask ? maskValue(decrypted) : decrypted;
      } else {
        decryptedData[field] = null;
      }
    }

    // Log the access event (CRITICAL for compliance audit trail)
    const clientIp = req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';

    await supabase.from('pii_access_log').insert({
      accessor_id: user.id,
      shareholder_id: recipient_id,
      access_type: shouldMask ? 'view_masked' : 'view_full',
      access_reason: access_reason,
      ip_address: clientIp !== 'unknown' ? clientIp : null,
      user_agent: userAgent,
      fields_accessed: fieldsToReturn
    });

    // Also log to main audit log
    await supabase.from('audit_log').insert({
      user_id: user.id,
      action_type: 'pii_accessed',
      action_description: `PII accessed for recipient ${recipient_id} (${shouldMask ? 'masked' : 'full'})`,
      entity_type: 'shareholder_pii',
      entity_id: recipient_id,
      metadata: {
        access_reason,
        fields_accessed: fieldsToReturn,
        masked: shouldMask,
        accessor_role: isCompliance ? 'compliance' : (isOwnData ? 'owner' : 'other')
      }
    });

    console.log(`[retrieve-kyc-pii] User ${user.id} accessed PII for ${recipient_id} (masked: ${shouldMask})`);

    return new Response(
      JSON.stringify({
        success: true,
        recipient_id,
        data: decryptedData,
        masked: shouldMask,
        access_level: canViewUnmasked ? 'full' : 'masked',
        encryption_key_id: pii.encryption_key_id
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[retrieve-kyc-pii] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
