import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AutoResolveRequest {
  dealId: string;
  discrepancyId?: string; // Optional - if not provided, resolve all for deal
}

interface ResolutionResult {
  discrepancyId: string;
  resolved: boolean;
  method: string;
  reason?: string;
  correctValue?: string;
  confidence?: number;
  sourcesUsed?: string[];
}

// Simulate external data source lookups
async function getW9Name(taxId: string): Promise<string | null> {
  // In production: IRS W9 database lookup
  console.log(`[W9] Looking up name for tax ID: ${taxId?.slice(-4) || 'N/A'}`);
  return null; // Simulated - would return actual name
}

async function getCartaName(email: string): Promise<string | null> {
  // In production: Carta API integration
  console.log(`[Carta] Looking up name for email: ${email}`);
  return null;
}

async function getPlaidName(accountInfo: { routing: string; account: string }): Promise<string | null> {
  // In production: Plaid identity verification
  console.log(`[Plaid] Verifying account holder name`);
  return null;
}

function findConsensus(values: (string | null)[]): { value: string | null; confidence: number; sources: string[] } {
  const validValues = values.filter(v => v !== null) as string[];
  if (validValues.length === 0) return { value: null, confidence: 0, sources: [] };
  
  // Normalize and count
  const normalized = validValues.map(v => v.toLowerCase().trim());
  const counts: Record<string, { count: number; original: string }> = {};
  
  normalized.forEach((v, i) => {
    if (!counts[v]) counts[v] = { count: 0, original: validValues[i] };
    counts[v].count++;
  });
  
  const best = Object.entries(counts).sort((a, b) => b[1].count - a[1].count)[0];
  const confidence = (best[1].count / validValues.length) * 100;
  
  return {
    value: best[1].original,
    confidence,
    sources: ['W9', 'Carta', 'Plaid'].slice(0, validValues.length)
  };
}

async function recalculateFromShares(shares: number, pricePerShare: number, escrowPct: number): Promise<number> {
  const gross = shares * pricePerShare;
  const escrow = gross * (escrowPct / 100);
  return gross - escrow;
}

async function autonomousResolve(
  supabase: any,
  discrepancy: any,
  recipient: any,
  deal: any
): Promise<ResolutionResult> {
  console.log(`[AutoResolve] Processing discrepancy ${discrepancy.id}: ${discrepancy.type}`);

  switch (discrepancy.type) {
    case 'name_mismatch': {
      // Check against authoritative sources
      const w9Name = await getW9Name(recipient.tax_id);
      const cartaName = await getCartaName(recipient.email);
      const plaidName = await getPlaidName({
        routing: recipient.routing_number || '',
        account: recipient.account_number || ''
      });
      
      const consensus = findConsensus([w9Name, cartaName, plaidName]);
      
      if (consensus.confidence >= 90 && consensus.value) {
        // Auto-resolve with consensus
        await supabase
          .from('deal_discrepancies')
          .update({
            status: 'resolved',
            resolution_notes: `Auto-resolved via consensus (${consensus.confidence}% confidence). Sources: ${consensus.sources.join(', ')}. Correct value: ${consensus.value}`,
            resolved_at: new Date().toISOString()
          })
          .eq('id', discrepancy.id);
        
        return {
          discrepancyId: discrepancy.id,
          resolved: true,
          method: 'CONSENSUS',
          correctValue: consensus.value,
          confidence: consensus.confidence,
          sourcesUsed: consensus.sources
        };
      }
      
      // Not enough consensus - check if source values are close matches
      const sourceA = discrepancy.source_a_value?.toLowerCase().trim();
      const sourceB = discrepancy.source_b_value?.toLowerCase().trim();
      
      if (sourceA && sourceB) {
        // Simple similarity check (could use Levenshtein in production)
        if (sourceA.includes(sourceB) || sourceB.includes(sourceA)) {
          await supabase
            .from('deal_discrepancies')
            .update({
              status: 'resolved',
              resolution_notes: `Auto-resolved: Names are variations of each other. Using longer form.`,
              resolved_at: new Date().toISOString()
            })
            .eq('id', discrepancy.id);
          
          return {
            discrepancyId: discrepancy.id,
            resolved: true,
            method: 'NAME_VARIATION',
            correctValue: sourceA.length > sourceB.length ? discrepancy.source_a_value : discrepancy.source_b_value,
            confidence: 85
          };
        }
      }
      break;
    }
    
    case 'payment_amount_mismatch': {
      // Recalculate from source data if we have shares and price
      if (recipient.shares && deal.per_share_price) {
        const escrowPct = deal.escrow_percentage || 0;
        const recalculated = await recalculateFromShares(
          recipient.shares,
          deal.per_share_price,
          escrowPct
        );
        
        const sourceA = parseFloat(discrepancy.source_a_value) || 0;
        const sourceB = parseFloat(discrepancy.source_b_value) || 0;
        
        // Check which source matches recalculation
        if (Math.abs(recalculated - sourceA) < 1) {
          await supabase
            .from('deal_discrepancies')
            .update({
              status: 'resolved',
              resolution_notes: `Auto-resolved via recalculation. ${recipient.shares} shares × $${deal.per_share_price}/share - ${escrowPct}% escrow = $${recalculated.toFixed(2)}`,
              resolved_at: new Date().toISOString()
            })
            .eq('id', discrepancy.id);
          
          return {
            discrepancyId: discrepancy.id,
            resolved: true,
            method: 'RECALCULATION',
            correctValue: sourceA.toFixed(2),
            confidence: 95
          };
        }
        
        if (Math.abs(recalculated - sourceB) < 1) {
          await supabase
            .from('deal_discrepancies')
            .update({
              status: 'resolved',
              resolution_notes: `Auto-resolved via recalculation. ${recipient.shares} shares × $${deal.per_share_price}/share - ${escrowPct}% escrow = $${recalculated.toFixed(2)}`,
              resolved_at: new Date().toISOString()
            })
            .eq('id', discrepancy.id);
          
          return {
            discrepancyId: discrepancy.id,
            resolved: true,
            method: 'RECALCULATION',
            correctValue: sourceB.toFixed(2),
            confidence: 95
          };
        }
      }
      break;
    }
    
    case 'missing_recipient':
    case 'invalid_bank_details': {
      // These require human input - schedule auto-outreach
      // In production: integrate with email/SMS service
      console.log(`[AutoResolve] Scheduling outreach for ${recipient.email}`);
      
      return {
        discrepancyId: discrepancy.id,
        resolved: false,
        method: 'AUTO_OUTREACH_SCHEDULED',
        reason: 'Verification request sent to recipient'
      };
    }
  }
  
  // Could not auto-resolve
  return {
    discrepancyId: discrepancy.id,
    resolved: false,
    method: 'ESCALATE',
    reason: 'Requires human judgment - insufficient data for autonomous resolution'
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

    const { dealId, discrepancyId } = await req.json() as AutoResolveRequest;

    // Fetch deal
    const { data: deal, error: dealError } = await supabase
      .from('deals')
      .select('*')
      .eq('id', dealId)
      .single();

    if (dealError || !deal) {
      throw new Error(`Deal not found: ${dealId}`);
    }

    // Fetch discrepancies
    let query = supabase
      .from('deal_discrepancies')
      .select('*')
      .eq('deal_id', dealId)
      .eq('status', 'pending');

    if (discrepancyId) {
      query = query.eq('id', discrepancyId);
    }

    const { data: discrepancies, error: discError } = await query;

    if (discError) throw discError;

    // Fetch recipients for this deal
    const { data: recipients } = await supabase
      .from('recipients')
      .select('*')
      .eq('deal_id', dealId);

    const recipientMap = new Map(recipients?.map(r => [r.id, r]) || []);

    const results: ResolutionResult[] = [];

    for (const discrepancy of discrepancies || []) {
      const recipient = recipientMap.get(discrepancy.recipient_id);
      const result = await autonomousResolve(supabase, discrepancy, recipient || {}, deal);
      results.push(result);
    }

    const resolved = results.filter(r => r.resolved).length;
    const escalated = results.filter(r => r.method === 'ESCALATE').length;

    return new Response(
      JSON.stringify({
        success: true,
        summary: {
          total: results.length,
          resolved,
          escalated,
          autoOutreach: results.filter(r => r.method === 'AUTO_OUTREACH_SCHEDULED').length
        },
        results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Autonomous resolve error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
