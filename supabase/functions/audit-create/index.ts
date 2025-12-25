/**
 * Audit Event Creation Edge Function
 * 
 * Creates immutable, hash-linked audit events for compliance tracking.
 * Each event is cryptographically linked to the previous event via SHA-256.
 * 
 * POST /audit-create
 * Body: AuditEvent payload
 * Returns: Created event with computed hashes
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  sha256,
  canonicalJson,
  handleCors,
  errorResponse,
  successResponse,
  type AuditEvent,
} from '../_shared/utils.ts';

interface AuditEventPayload {
  deal_id: string;
  event_type: string;
  actor_id: string;
  actor_name: string;
  actor_email: string;
  action: string;
  details: string;
  entity_type: string;
  entity_id: string;
  entity_name: string;
  metadata?: Record<string, unknown>;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  // Only accept POST
  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    // Parse request body
    const payload: AuditEventPayload = await req.json();

    // Validate required fields
    const requiredFields = [
      'deal_id', 'event_type', 'actor_id', 'actor_name', 
      'actor_email', 'action', 'details', 'entity_type', 
      'entity_id', 'entity_name'
    ];
    
    for (const field of requiredFields) {
      if (!payload[field as keyof AuditEventPayload]) {
        return errorResponse(`Missing required field: ${field}`);
      }
    }

    const supabase = getSupabaseClient();

    // Get the most recent event for this deal to get previous_hash
    const { data: previousEvent, error: fetchError } = await supabase
      .from('audit_events')
      .select('id, hash, sequence_number')
      .eq('deal_id', payload.deal_id)
      .order('sequence_number', { ascending: false })
      .limit(1)
      .single();

    // Determine previous hash and sequence number
    let previousHash: string;
    let sequenceNumber: number;

    if (fetchError && fetchError.code !== 'PGRST116') {
      // PGRST116 = no rows returned, which is fine for first event
      console.error('Error fetching previous event:', fetchError);
      return errorResponse('Failed to fetch previous event', 500);
    }

    if (previousEvent) {
      previousHash = previousEvent.hash;
      sequenceNumber = previousEvent.sequence_number + 1;
    } else {
      // First event in chain - use genesis hash
      const genesisRandom = crypto.randomUUID();
      previousHash = `GENESIS_${await sha256(payload.deal_id + genesisRandom)}`;
      sequenceNumber = 1;
    }

    // Create the event object for hashing
    const eventForHashing = {
      deal_id: payload.deal_id,
      event_type: payload.event_type,
      actor_id: payload.actor_id,
      actor_name: payload.actor_name,
      actor_email: payload.actor_email,
      action: payload.action,
      details: payload.details,
      entity_type: payload.entity_type,
      entity_id: payload.entity_id,
      entity_name: payload.entity_name,
      metadata: payload.metadata || {},
      sequence_number: sequenceNumber,
      timestamp: new Date().toISOString(),
    };

    // Create canonical JSON and compute hash
    const canonicalEvent = canonicalJson(eventForHashing);
    const hashInput = canonicalEvent + previousHash;
    const eventHash = await sha256(hashInput);

    // Insert the event atomically
    const { data: createdEvent, error: insertError } = await supabase
      .from('audit_events')
      .insert({
        deal_id: payload.deal_id,
        event_type: payload.event_type,
        actor_id: payload.actor_id,
        actor_name: payload.actor_name,
        actor_email: payload.actor_email,
        action: payload.action,
        details: payload.details,
        entity_type: payload.entity_type,
        entity_id: payload.entity_id,
        entity_name: payload.entity_name,
        metadata: payload.metadata || {},
        sequence_number: sequenceNumber,
        hash: eventHash,
        previous_hash: previousHash,
        canonical_json: canonicalEvent,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting audit event:', insertError);
      
      // Check for sequence conflict (concurrent insert)
      if (insertError.code === '23505') {
        return errorResponse('Concurrent audit event conflict - please retry', 409);
      }
      
      return errorResponse('Failed to create audit event', 500);
    }

    // Return the created event
    return successResponse({
      success: true,
      event: {
        id: createdEvent.id,
        deal_id: createdEvent.deal_id,
        event_type: createdEvent.event_type,
        action: createdEvent.action,
        sequence_number: createdEvent.sequence_number,
        hash: createdEvent.hash,
        previous_hash: createdEvent.previous_hash,
        created_at: createdEvent.created_at,
      },
      chain_info: {
        is_genesis: sequenceNumber === 1,
        chain_length: sequenceNumber,
      },
    });

  } catch (error) {
    console.error('Audit create error:', error);
    return errorResponse('Internal server error', 500);
  }
});
