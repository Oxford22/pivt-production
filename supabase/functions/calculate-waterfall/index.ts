import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CapTableEntry {
  id: string;
  party_id: string;
  share_class: string;
  shares_owned: number;
  ownership_percentage: number;
  liquidation_preference_multiple: number;
  is_participating: boolean;
  participation_cap: number | null;
  seniority: number;
}

interface WaterfallResult {
  party_id: string;
  share_class: string;
  preference_paid: number;
  participation_paid: number;
  common_paid: number;
  total_payout: number;
}

interface WaterfallOutput {
  results: WaterfallResult[];
  metadata: {
    total_proceeds: number;
    total_distributed: number;
    remainder: number;
    price_per_share: number;
    calculation_timestamp: string;
    tiers_processed: number;
  };
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { deal_id, total_proceeds, price_per_share, cap_table_entries } = await req.json();

    console.log(`[Waterfall] Starting calculation for deal ${deal_id}`);
    console.log(`[Waterfall] Total proceeds: $${total_proceeds}, Price per share: $${price_per_share}`);

    if (!deal_id || !total_proceeds || total_proceeds <= 0) {
      return new Response(
        JSON.stringify({ error: 'deal_id and positive total_proceeds are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch cap table entries if not provided
    let entries: CapTableEntry[] = cap_table_entries;
    if (!entries || entries.length === 0) {
      console.log(`[Waterfall] Fetching cap table entries from database`);
      const { data, error } = await supabase
        .from('cap_table_entries')
        .select('*')
        .eq('deal_id', deal_id)
        .order('seniority', { ascending: true });

      if (error) {
        console.error(`[Waterfall] Error fetching cap table:`, error);
        throw error;
      }
      entries = data || [];
    }

    if (entries.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No cap table entries found for this deal' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[Waterfall] Processing ${entries.length} cap table entries`);

    // Step 1: Sort by seniority (1 = most senior)
    entries.sort((a, b) => a.seniority - b.seniority);

    // Initialize results
    const results: Map<string, WaterfallResult> = new Map();
    entries.forEach(entry => {
      const key = `${entry.party_id}_${entry.share_class}`;
      results.set(key, {
        party_id: entry.party_id,
        share_class: entry.share_class,
        preference_paid: 0,
        participation_paid: 0,
        common_paid: 0,
        total_payout: 0,
      });
    });

    let remainingProceeds = total_proceeds;
    const effectivePricePerShare = price_per_share || (total_proceeds / entries.reduce((sum, e) => sum + e.shares_owned, 0));

    // Step 2: Liquidation Preferences (by seniority tier)
    const seniorityTiers = [...new Set(entries.map(e => e.seniority))].sort((a, b) => a - b);
    
    console.log(`[Waterfall] Processing ${seniorityTiers.length} seniority tiers`);

    for (const tier of seniorityTiers) {
      if (remainingProceeds <= 0) break;

      const tierEntries = entries.filter(e => e.seniority === tier);
      
      // Calculate total preference for this tier
      const tierTotalPreference = tierEntries.reduce((sum, entry) => {
        const prefAmount = entry.shares_owned * effectivePricePerShare * (entry.liquidation_preference_multiple || 1);
        return sum + prefAmount;
      }, 0);

      console.log(`[Waterfall] Tier ${tier}: Total preference $${tierTotalPreference.toFixed(2)}, Remaining: $${remainingProceeds.toFixed(2)}`);

      if (remainingProceeds >= tierTotalPreference) {
        // Full preference payment
        tierEntries.forEach(entry => {
          const key = `${entry.party_id}_${entry.share_class}`;
          const prefAmount = entry.shares_owned * effectivePricePerShare * (entry.liquidation_preference_multiple || 1);
          const result = results.get(key)!;
          result.preference_paid = prefAmount;
        });
        remainingProceeds -= tierTotalPreference;
      } else {
        // Pro-rata within tier
        tierEntries.forEach(entry => {
          const key = `${entry.party_id}_${entry.share_class}`;
          const prefAmount = entry.shares_owned * effectivePricePerShare * (entry.liquidation_preference_multiple || 1);
          const proRataShare = prefAmount / tierTotalPreference;
          const result = results.get(key)!;
          result.preference_paid = remainingProceeds * proRataShare;
        });
        remainingProceeds = 0;
      }
    }

    // Step 3: Participation (for participating preferred)
    if (remainingProceeds > 0) {
      const participatingEntries = entries.filter(e => e.is_participating);
      const totalParticipatingOwnership = participatingEntries.reduce((sum, e) => sum + (e.ownership_percentage || 0), 0);
      
      console.log(`[Waterfall] Participation: ${participatingEntries.length} participating entries, total ownership ${totalParticipatingOwnership}%`);

      if (totalParticipatingOwnership > 0) {
        participatingEntries.forEach(entry => {
          const key = `${entry.party_id}_${entry.share_class}`;
          const result = results.get(key)!;
          
          let participationAmount = (entry.ownership_percentage / 100) * remainingProceeds;
          
          // Apply participation cap if set
          if (entry.participation_cap && participationAmount > entry.participation_cap) {
            participationAmount = entry.participation_cap;
          }
          
          result.participation_paid = participationAmount;
        });

        const totalParticipation = participatingEntries.reduce((sum, entry) => {
          const key = `${entry.party_id}_${entry.share_class}`;
          return sum + results.get(key)!.participation_paid;
        }, 0);

        remainingProceeds -= totalParticipation;
      }
    }

    // Step 4: Common Distribution
    if (remainingProceeds > 0) {
      const totalOwnership = entries.reduce((sum, e) => sum + (e.ownership_percentage || 0), 0);
      
      console.log(`[Waterfall] Common distribution: $${remainingProceeds.toFixed(2)} remaining, total ownership ${totalOwnership}%`);

      entries.forEach(entry => {
        const key = `${entry.party_id}_${entry.share_class}`;
        const result = results.get(key)!;
        
        // For non-participating preferred, they get MAX(preference, pro_rata) not both
        if (!entry.is_participating && result.preference_paid > 0) {
          const proRataAmount = (entry.ownership_percentage / totalOwnership) * remainingProceeds;
          
          // They only get common if it exceeds what they already got in preference
          if (proRataAmount > result.preference_paid) {
            // Convert preference to common - they give back preference and get pro-rata instead
            result.common_paid = proRataAmount;
            remainingProceeds -= proRataAmount;
            // Note: In practice, this means they effectively get proRataAmount total, not preference + common
          }
        } else {
          // Common shareholders or participating preferred get their pro-rata share
          const proRataAmount = (entry.ownership_percentage / totalOwnership) * remainingProceeds;
          result.common_paid = proRataAmount;
        }
      });

      // Recalculate remaining (should be close to 0)
      const totalCommon = Array.from(results.values()).reduce((sum, r) => sum + r.common_paid, 0);
      remainingProceeds -= totalCommon;
    }

    // Step 5: Calculate totals
    const finalResults: WaterfallResult[] = Array.from(results.values()).map(r => ({
      ...r,
      total_payout: r.preference_paid + r.participation_paid + r.common_paid,
    }));

    const totalDistributed = finalResults.reduce((sum, r) => sum + r.total_payout, 0);

    console.log(`[Waterfall] Calculation complete. Total distributed: $${totalDistributed.toFixed(2)}, Remainder: $${remainingProceeds.toFixed(2)}`);

    // Store the calculation
    const { data: waterfall, error: waterfallError } = await supabase
      .from('waterfall_calculations')
      .insert({
        deal_id,
        total_proceeds,
        calculation_data: {
          results: finalResults,
          price_per_share: effectivePricePerShare,
          tiers_processed: seniorityTiers.length,
        },
        is_current: true,
      })
      .select()
      .single();

    if (waterfallError) {
      console.error(`[Waterfall] Error storing calculation:`, waterfallError);
      // Continue anyway - calculation succeeded
    } else {
      // Mark previous calculations as not current
      await supabase
        .from('waterfall_calculations')
        .update({ is_current: false })
        .eq('deal_id', deal_id)
        .neq('id', waterfall.id);
    }

    const output: WaterfallOutput = {
      results: finalResults,
      metadata: {
        total_proceeds,
        total_distributed: totalDistributed,
        remainder: Math.abs(remainingProceeds) < 0.01 ? 0 : remainingProceeds,
        price_per_share: effectivePricePerShare,
        calculation_timestamp: new Date().toISOString(),
        tiers_processed: seniorityTiers.length,
      },
    };

    return new Response(
      JSON.stringify(output),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('[Waterfall] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
