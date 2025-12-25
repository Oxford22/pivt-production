import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simulated OFAC SDN list patterns for demo
// In production, this would integrate with Treasury's actual OFAC API
const DEMO_BLOCKED_PATTERNS = [
  'sanctioned',
  'blocked entity',
  'prohibited',
];

interface ScreeningResult {
  matchFound: boolean;
  matchScore: number;
  matchedList?: string;
  matchedEntity?: string;
  matchedProgram?: string;
}

function performOFACScreening(name: string, address?: string): ScreeningResult {
  const normalizedName = name.toLowerCase();
  
  // Demo screening logic - in production use actual OFAC API
  for (const pattern of DEMO_BLOCKED_PATTERNS) {
    if (normalizedName.includes(pattern)) {
      return {
        matchFound: true,
        matchScore: 0.95,
        matchedList: 'SDN',
        matchedEntity: name,
        matchedProgram: 'DEMO_SANCTIONS'
      };
    }
  }

  // Fuzzy matching simulation for near-matches
  // In production, use proper fuzzy matching algorithms
  const suspiciousPatterns = ['xyz holdings', 'offshore', 'shell'];
  for (const pattern of suspiciousPatterns) {
    if (normalizedName.includes(pattern)) {
      return {
        matchFound: true,
        matchScore: 0.65,
        matchedList: 'SDN',
        matchedEntity: name,
        matchedProgram: 'POTENTIAL_MATCH'
      };
    }
  }

  return {
    matchFound: false,
    matchScore: 0
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, dealId, partyId, recipientId, name, address } = await req.json();

    switch (action) {
      case 'screen_individual': {
        if (!name) {
          throw new Error('Name is required for screening');
        }

        const result = performOFACScreening(name, address);

        // Store screening result
        const { data: screening, error } = await supabase
          .from('ofac_screening_results')
          .insert({
            deal_id: dealId,
            party_id: partyId,
            recipient_id: recipientId,
            screen_type: 'initial',
            screened_name: name,
            match_found: result.matchFound,
            match_score: result.matchScore,
            matched_list: result.matchedList,
            matched_entity: result.matchedEntity,
            matched_program: result.matchedProgram,
            review_status: result.matchFound ? 'pending' : 'cleared'
          })
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({
          success: true,
          screening,
          blocked: result.matchFound && result.matchScore >= 0.90,
          requiresReview: result.matchFound && result.matchScore < 0.90
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'screen_deal': {
        // Screen all parties and recipients in a deal
        const { data: parties } = await supabase
          .from('parties')
          .select('id, name, contact_email')
          .eq('deal_id', dealId);

        const { data: recipients } = await supabase
          .from('recipients')
          .select('id, name, email')
          .eq('deal_id', dealId);

        const results: any[] = [];

        // Screen parties
        for (const party of parties || []) {
          const result = performOFACScreening(party.name);
          results.push({
            type: 'party',
            id: party.id,
            name: party.name,
            ...result
          });

          await supabase.from('ofac_screening_results').insert({
            deal_id: dealId,
            party_id: party.id,
            screen_type: 'initial',
            screened_name: party.name,
            match_found: result.matchFound,
            match_score: result.matchScore,
            matched_list: result.matchedList,
            matched_entity: result.matchedEntity,
            review_status: result.matchFound ? 'pending' : 'cleared'
          });
        }

        // Screen recipients
        for (const recipient of recipients || []) {
          const result = performOFACScreening(recipient.name);
          results.push({
            type: 'recipient',
            id: recipient.id,
            name: recipient.name,
            ...result
          });

          await supabase.from('ofac_screening_results').insert({
            deal_id: dealId,
            recipient_id: recipient.id,
            screen_type: 'initial',
            screened_name: recipient.name,
            match_found: result.matchFound,
            match_score: result.matchScore,
            matched_list: result.matchedList,
            matched_entity: result.matchedEntity,
            review_status: result.matchFound ? 'pending' : 'cleared'
          });
        }

        const blocked = results.filter(r => r.matchFound && r.matchScore >= 0.90);
        const requiresReview = results.filter(r => r.matchFound && r.matchScore < 0.90);

        return new Response(JSON.stringify({
          success: true,
          totalScreened: results.length,
          blocked: blocked.length,
          requiresReview: requiresReview.length,
          cleared: results.length - blocked.length - requiresReview.length,
          results
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'pre_disbursement_check': {
        // Perform screening right before payment execution
        const { data: recipient } = await supabase
          .from('recipients')
          .select('id, name')
          .eq('id', recipientId)
          .single();

        if (!recipient) {
          throw new Error('Recipient not found');
        }

        const result = performOFACScreening(recipient.name);

        await supabase.from('ofac_screening_results').insert({
          deal_id: dealId,
          recipient_id: recipientId,
          screen_type: 'pre_disbursement',
          screened_name: recipient.name,
          match_found: result.matchFound,
          match_score: result.matchScore,
          matched_list: result.matchedList,
          matched_entity: result.matchedEntity,
          review_status: result.matchFound ? 'blocked' : 'cleared'
        });

        // If blocked, update payment status
        if (result.matchFound && result.matchScore >= 0.90) {
          await supabase
            .from('payments')
            .update({ status: 'blocked_ofac' })
            .eq('recipient_id', recipientId)
            .eq('deal_id', dealId)
            .eq('status', 'pending');
        }

        return new Response(JSON.stringify({
          success: true,
          canProceed: !result.matchFound || result.matchScore < 0.90,
          blocked: result.matchFound && result.matchScore >= 0.90,
          result
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'review_match': {
        // Review and clear/block a potential match
        const { screeningId, decision, reviewNotes } = await req.json();
        
        const authHeader = req.headers.get('Authorization');
        const token = authHeader?.replace('Bearer ', '');
        const { data: { user } } = await supabase.auth.getUser(token);

        const { data, error } = await supabase
          .from('ofac_screening_results')
          .update({
            review_status: decision, // 'cleared' or 'blocked'
            review_notes: reviewNotes,
            reviewed_by: user?.id,
            reviewed_at: new Date().toISOString()
          })
          .eq('id', screeningId)
          .select()
          .single();

        if (error) throw error;

        // Log to audit
        await supabase.from('audit_log').insert({
          user_id: user?.id,
          action_type: 'ofac_review',
          action_description: `OFAC screening ${decision} for ${data.screened_name}`,
          entity_type: 'ofac_screening',
          entity_id: screeningId,
          metadata: { decision, reviewNotes }
        });

        return new Response(JSON.stringify({
          success: true,
          data
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_screening_status': {
        const { data } = await supabase
          .from('ofac_screening_results')
          .select('*')
          .eq('deal_id', dealId)
          .order('screened_at', { ascending: false });

        const blocked = data?.filter(s => s.review_status === 'blocked') || [];
        const pending = data?.filter(s => s.review_status === 'pending') || [];
        const cleared = data?.filter(s => s.review_status === 'cleared') || [];

        return new Response(JSON.stringify({
          success: true,
          summary: {
            total: data?.length || 0,
            blocked: blocked.length,
            pending: pending.length,
            cleared: cleared.length
          },
          screenings: data
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error('OFAC screening error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
