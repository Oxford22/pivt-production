import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Critical actions that require enhanced logging
const CRITICAL_ACTIONS = [
  'payment_initiated',
  'payment_completed',
  'payment_failed',
  'payment_cancelled',
  'user_permission_changed',
  'user_role_changed',
  'integration_credential_changed',
  'kyc_status_changed',
  'bank_account_added',
  'bank_account_verified',
  'waterfall_calculated',
  'blocker_resolved',
  'deal_status_changed',
  'document_verified',
];

interface AuditLogEntry {
  user_id: string;
  deal_id?: string;
  action_type: string;
  action_description: string;
  entity_type: string;
  entity_id: string;
  old_value?: any;
  new_value?: any;
  metadata?: any;
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json();
    const { entries, entry } = body;

    // Support both single entry and batch entries
    const logsToInsert: AuditLogEntry[] = entries || (entry ? [entry] : []);

    if (logsToInsert.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No audit entries provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[AuditLogger] Processing ${logsToInsert.length} audit entries`);

    // Extract IP address from request headers
    const ipAddress = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
                      req.headers.get('x-real-ip') ||
                      'unknown';

    // Process and insert entries
    const processedEntries = logsToInsert.map(log => {
      const isCritical = CRITICAL_ACTIONS.includes(log.action_type);

      // Sanitize sensitive data from old_value and new_value
      const sanitizedOldValue = sanitizeSensitiveData(log.old_value);
      const sanitizedNewValue = sanitizeSensitiveData(log.new_value);

      return {
        user_id: log.user_id,
        deal_id: log.deal_id || null,
        action_type: log.action_type,
        action_description: log.action_description,
        entity_type: log.entity_type,
        entity_id: log.entity_id,
        metadata: {
          ...log.metadata,
          ip_address: ipAddress,
          is_critical: isCritical,
          old_value: sanitizedOldValue,
          new_value: sanitizedNewValue,
          timestamp: new Date().toISOString(),
        },
      };
    });

    const { data, error } = await supabase
      .from('audit_log')
      .insert(processedEntries)
      .select();

    if (error) {
      console.error('[AuditLogger] Error inserting audit logs:', error);
      throw error;
    }

    console.log(`[AuditLogger] Successfully logged ${data.length} entries`);

    // For critical actions, also log to a separate table or send notification
    const criticalEntries = processedEntries.filter(e => e.metadata?.is_critical);
    if (criticalEntries.length > 0) {
      console.log(`[AuditLogger] ${criticalEntries.length} critical actions logged`);
      
      // Could trigger notifications here for critical actions
      // await notifyCriticalAction(criticalEntries);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        logged: data.length,
        critical_count: criticalEntries.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('[AuditLogger] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function sanitizeSensitiveData(data: any): any {
  if (!data) return data;
  if (typeof data !== 'object') return data;

  const sensitiveFields = [
    'password', 'token', 'secret', 'api_key', 'apikey',
    'account_number', 'routing_number', 'ssn', 'tax_id', 'tin',
    'account_number_encrypted', 'routing_number_encrypted', 'tax_id_encrypted',
    'credit_card', 'cvv', 'pin',
  ];

  const sanitized: any = Array.isArray(data) ? [...data] : { ...data };

  for (const key of Object.keys(sanitized)) {
    const lowerKey = key.toLowerCase();
    
    // Check if this is a sensitive field
    if (sensitiveFields.some(sf => lowerKey.includes(sf))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      // Recursively sanitize nested objects
      sanitized[key] = sanitizeSensitiveData(sanitized[key]);
    }
  }

  return sanitized;
}
