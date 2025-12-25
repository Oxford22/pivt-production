import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-signature',
};

// ============================================
// WEBHOOK SIGNATURE VERIFICATION
// ============================================

async function verifySignature(payload: string, signature: string, secret: string): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
    const hex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
    return signature === hex;
  } catch {
    return false;
  }
}

// ============================================
// EVENT PROCESSORS
// ============================================

async function processModernTreasuryEvent(supabase: any, eventType: string, payload: any) {
  console.log(`[webhook] Modern Treasury: ${eventType}`);

  if (eventType === 'payment_order.completed') {
    const mtId = payload.id;
    
    const { data: workflow } = await supabase
      .from('payment_workflows')
      .select('id')
      .eq('modern_treasury_id', mtId)
      .single();

    if (workflow) {
      await supabase
        .from('payment_workflows')
        .update({ state: 'wire_confirmed' })
        .eq('id', workflow.id);

      // Resume saga
      await supabase.functions.invoke('payment-saga', {
        body: { action: 'resume', workflowId: workflow.id },
      });

      return { processed: true, workflowId: workflow.id };
    }
  }

  if (eventType === 'payment_order.failed') {
    const mtId = payload.id;
    
    const { data: workflow } = await supabase
      .from('payment_workflows')
      .select('id')
      .eq('modern_treasury_id', mtId)
      .single();

    if (workflow) {
      await supabase
        .from('payment_workflows')
        .update({ state: 'failed', last_error: payload.failure_reason })
        .eq('id', workflow.id);
    }

    return { processed: true, workflowId: workflow?.id };
  }

  return { processed: true };
}

async function processJPMorganEvent(supabase: any, eventType: string, payload: any) {
  console.log(`[webhook] JPMorgan: ${eventType}`);

  if (eventType === 'wire.completed') {
    const jpmRef = payload.reference_id;

    await supabase
      .from('jpmorgan_wire_requests')
      .update({ status: 'confirmed' })
      .eq('jpm_reference_id', jpmRef);

    const { data: workflow } = await supabase
      .from('payment_workflows')
      .select('id')
      .eq('wire_reference', jpmRef)
      .single();

    if (workflow) {
      await supabase.functions.invoke('payment-saga', {
        body: { action: 'resume', workflowId: workflow.id },
      });
    }

    return { processed: true, workflowId: workflow?.id };
  }

  if (eventType === 'wire.rejected') {
    const jpmRef = payload.reference_id;

    await supabase
      .from('jpmorgan_wire_requests')
      .update({ status: 'rejected' })
      .eq('jpm_reference_id', jpmRef);

    const { data: workflow } = await supabase
      .from('payment_workflows')
      .select('id')
      .eq('wire_reference', jpmRef)
      .single();

    if (workflow) {
      await supabase
        .from('payment_workflows')
        .update({ state: 'failed', last_error: payload.reason })
        .eq('id', workflow.id);
    }

    return { processed: true, workflowId: workflow?.id };
  }

  return { processed: true };
}

// ============================================
// MOCK PROCESSOR (for demos)
// ============================================

async function processMockEvent(supabase: any, eventType: string, payload: any) {
  console.log(`[webhook] Mock: ${eventType}`);

  const paymentId = payload.payment_id;
  const processorRef = payload.processor_reference;

  // Find the payment
  let payment;
  if (paymentId) {
    const { data } = await supabase
      .from('payments')
      .select('*, recipients(*)')
      .eq('id', paymentId)
      .single();
    payment = data;
  } else if (processorRef) {
    const { data } = await supabase
      .from('payments')
      .select('*, recipients(*)')
      .eq('processor_reference', processorRef)
      .single();
    payment = data;
  }

  if (!payment) {
    return { processed: false, error: 'Payment not found' };
  }

  // Determine new status
  let newStatus: string;
  switch (eventType) {
    case 'payment.completed':
      newStatus = 'completed';
      break;
    case 'payment.failed':
      newStatus = 'failed';
      break;
    case 'payment.cancelled':
      newStatus = 'cancelled';
      break;
    default:
      newStatus = 'processing';
  }

  // Update payment
  await supabase
    .from('payments')
    .update({
      status: newStatus,
      completed_at: newStatus === 'completed' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', payment.id);

  // Update recipient if completed
  if (newStatus === 'completed') {
    await supabase
      .from('recipients')
      .update({
        payment_status: 'paid',
        paid_at: new Date().toISOString(),
      })
      .eq('id', payment.recipient_id);
  }

  // Create audit event
  try {
    await supabase.functions.invoke('audit-create', {
      body: {
        deal_id: payment.deal_id,
        event_type: `payment_${newStatus}`,
        actor_id: 'system',
        actor_name: 'Mock Payment Processor',
        actor_email: 'webhook@mock.pivt.com',
        action: `Payment ${newStatus}: ${payment.recipients?.name || 'Unknown'}`,
        details: `$${payment.amount?.toLocaleString()} wire transfer ${newStatus}. Ref: ${payment.wire_reference}`,
        entity_type: 'payment',
        entity_id: payment.id,
        entity_name: payment.wire_reference,
        metadata: { processor: 'mock', event_type: eventType, new_status: newStatus },
      },
    });
  } catch (e) {
    console.error('Audit event error:', e);
  }

  return { processed: true, paymentId: payment.id, newStatus };
}

// ============================================
// MAIN HANDLER
// ============================================

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  try {
    const url = new URL(req.url);
    const provider = url.searchParams.get('provider') || 'unknown';
    const signature = req.headers.get('x-webhook-signature') || '';
    
    const rawBody = await req.text();
    const payload = JSON.parse(rawBody);

    console.log(`[webhook] Received from ${provider}`);

    // Verify signature if secret exists
    const secret = Deno.env.get(`${provider.toUpperCase()}_WEBHOOK_SECRET`);
    if (secret && signature) {
      const valid = await verifySignature(rawBody, signature, secret);
      if (!valid) {
        return new Response(
          JSON.stringify({ error: 'Invalid signature' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const eventId = payload.id || payload.event_id || `${provider}_${Date.now()}`;
    const eventType = payload.type || payload.event_type || 'unknown';

    // Check duplicate
    const { data: existing } = await supabase
      .from('payment_webhook_events')
      .select('id')
      .eq('event_id', eventId)
      .single();

    if (existing) {
      return new Response(
        JSON.stringify({ message: 'Already processed', eventId }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Store event
    const { data: webhookEvent } = await supabase
      .from('payment_webhook_events')
      .insert({
        provider,
        event_type: eventType,
        event_id: eventId,
        payload,
        signature,
      })
      .select('id')
      .single();

    // Process
    let result: any;
    switch (provider) {
      case 'modern_treasury':
        result = await processModernTreasuryEvent(supabase, eventType, payload);
        break;
      case 'jpmorgan':
        result = await processJPMorganEvent(supabase, eventType, payload);
        break;
      case 'mock':
        result = await processMockEvent(supabase, eventType, payload);
        break;
      default:
        result = { processed: true };
    }

    // Update event
    if (webhookEvent) {
      await supabase
        .from('payment_webhook_events')
        .update({
          processed: result.processed,
          processed_at: new Date().toISOString(),
          workflow_id: result.workflowId,
          processing_error: result.error,
        })
        .eq('id', webhookEvent.id);
    }

    return new Response(
      JSON.stringify({ success: result.processed, eventId, workflowId: result.workflowId }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('[webhook] Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
