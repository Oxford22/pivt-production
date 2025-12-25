/**
 * Audit Chain Verification Edge Function
 * 
 * Verifies the integrity of the cryptographic audit trail.
 * Recomputes each hash and verifies the chain linkage.
 * 
 * POST /audit-verify
 * Body: { deal_id: string }
 * Returns: Verification result with any break points
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  sha256,
  handleCors,
  errorResponse,
  successResponse,
} from '../_shared/utils.ts';

interface VerificationResult {
  deal_id: string;
  is_valid: boolean;
  chain_length: number;
  verified_at: string;
  break_points: BreakPoint[];
  first_event_hash: string | null;
  last_event_hash: string | null;
  verification_time_ms: number;
}

interface BreakPoint {
  sequence_number: number;
  event_id: string;
  issue_type: 'hash_mismatch' | 'chain_break' | 'sequence_gap';
  expected: string;
  actual: string;
  details: string;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  // Only accept POST
  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  const startTime = Date.now();

  try {
    // Parse request body
    const { deal_id } = await req.json();

    if (!deal_id) {
      return errorResponse('Missing required field: deal_id');
    }

    const supabase = getSupabaseClient();

    // Load all events for the deal ordered by sequence_number
    const { data: events, error: fetchError } = await supabase
      .from('audit_events')
      .select('*')
      .eq('deal_id', deal_id)
      .order('sequence_number', { ascending: true });

    if (fetchError) {
      console.error('Error fetching audit events:', fetchError);
      return errorResponse('Failed to fetch audit events', 500);
    }

    if (!events || events.length === 0) {
      return successResponse({
        deal_id,
        is_valid: true,
        chain_length: 0,
        verified_at: new Date().toISOString(),
        break_points: [],
        first_event_hash: null,
        last_event_hash: null,
        verification_time_ms: Date.now() - startTime,
        message: 'No audit events found for this deal',
      });
    }

    const breakPoints: BreakPoint[] = [];

    // Verify each event
    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      const expectedSequence = i + 1;

      // Check sequence continuity
      if (event.sequence_number !== expectedSequence) {
        breakPoints.push({
          sequence_number: event.sequence_number,
          event_id: event.id,
          issue_type: 'sequence_gap',
          expected: expectedSequence.toString(),
          actual: event.sequence_number.toString(),
          details: `Expected sequence ${expectedSequence}, found ${event.sequence_number}`,
        });
      }

      // Verify previous_hash linkage
      if (i > 0) {
        const previousEvent = events[i - 1];
        if (event.previous_hash !== previousEvent.hash) {
          breakPoints.push({
            sequence_number: event.sequence_number,
            event_id: event.id,
            issue_type: 'chain_break',
            expected: previousEvent.hash,
            actual: event.previous_hash,
            details: `Previous hash does not match prior event's hash`,
          });
        }
      } else {
        // First event should have genesis hash
        if (!event.previous_hash.startsWith('GENESIS_')) {
          breakPoints.push({
            sequence_number: event.sequence_number,
            event_id: event.id,
            issue_type: 'chain_break',
            expected: 'GENESIS_*',
            actual: event.previous_hash,
            details: 'First event should have genesis hash',
          });
        }
      }

      // Recompute hash and verify
      if (event.canonical_json) {
        const hashInput = event.canonical_json + event.previous_hash;
        const computedHash = await sha256(hashInput);

        if (computedHash !== event.hash) {
          breakPoints.push({
            sequence_number: event.sequence_number,
            event_id: event.id,
            issue_type: 'hash_mismatch',
            expected: computedHash,
            actual: event.hash,
            details: 'Recomputed hash does not match stored hash - possible tampering',
          });
        }
      }
    }

    const result: VerificationResult = {
      deal_id,
      is_valid: breakPoints.length === 0,
      chain_length: events.length,
      verified_at: new Date().toISOString(),
      break_points: breakPoints,
      first_event_hash: events[0]?.hash || null,
      last_event_hash: events[events.length - 1]?.hash || null,
      verification_time_ms: Date.now() - startTime,
    };

    // Log verification to audit trail if chain is valid
    if (result.is_valid && events.length > 0) {
      // Create verification attestation
      const attestation = {
        deal_id,
        chain_length: events.length,
        first_hash: result.first_event_hash,
        last_hash: result.last_event_hash,
        verified_at: result.verified_at,
      };

      // Store attestation (optional - for compliance records)
      await supabase
        .from('chain_attestations')
        .insert({
          deal_id,
          attestation_type: 'internal_verification',
          chain_root_hash: result.last_event_hash,
          chain_length: events.length,
          attestation_data: attestation,
        })
        .select()
        .single();
    }

    return successResponse(result);

  } catch (error) {
    console.error('Audit verify error:', error);
    return errorResponse('Internal server error', 500);
  }
});
