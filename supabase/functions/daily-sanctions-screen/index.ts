import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SanctionsScreenRequest {
  action: string;
  dealId?: string;
  recipientId?: string;
}

// Simulate OFAC screening - in production this would call ComplyAdvantage, Dow Jones, etc.
async function screenEntity(name: string, country?: string): Promise<{
  matchFound: boolean;
  matchScore: number;
  matchedEntity?: string;
  matchedList?: string;
  matchedProgram?: string;
}> {
  // Simulate screening delay
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Mock: flag specific test names for demo
  const sanctionedPatterns = [
    { pattern: /test.*sanctions/i, list: "SDN", program: "OFAC" },
    { pattern: /blocked.*entity/i, list: "SDN", program: "OFAC" },
    { pattern: /high.*risk/i, list: "PEP", program: "EU" },
  ];

  for (const { pattern, list, program } of sanctionedPatterns) {
    if (pattern.test(name)) {
      return {
        matchFound: true,
        matchScore: 95,
        matchedEntity: name,
        matchedList: list,
        matchedProgram: program,
      };
    }
  }

  return {
    matchFound: false,
    matchScore: 0,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const { action, dealId, recipientId } = await req.json() as SanctionsScreenRequest;

    switch (action) {
      case "screen_recipient": {
        if (!recipientId) throw new Error("recipientId required");

        const { data: recipient, error } = await supabase
          .from("recipients")
          .select("*, kyc_data(*)")
          .eq("id", recipientId)
          .single();

        if (error || !recipient) throw new Error("Recipient not found");

        const screenResult = await screenEntity(
          recipient.name,
          recipient.kyc_data?.country
        );

        // Record screening result
        const { data: screeningRecord } = await supabase
          .from("ofac_screening_results")
          .insert({
            deal_id: recipient.deal_id,
            recipient_id: recipientId,
            screen_type: "manual",
            screened_name: recipient.name,
            match_found: screenResult.matchFound,
            match_score: screenResult.matchScore,
            matched_entity: screenResult.matchedEntity,
            matched_list: screenResult.matchedList,
            matched_program: screenResult.matchedProgram,
            review_status: screenResult.matchFound ? "pending" : "cleared",
          })
          .select()
          .single();

        // If match found, quarantine payment and update recipient status
        if (screenResult.matchFound) {
          await supabase
            .from("recipients")
            .update({ kyc_status: "blocked" })
            .eq("id", recipientId);

          // Check for pending payments and quarantine them
          const { data: payments } = await supabase
            .from("payments")
            .select("*")
            .eq("recipient_id", recipientId)
            .eq("status", "pending");

          for (const payment of payments || []) {
            await supabase.from("quarantined_payments").insert({
              deal_id: payment.deal_id,
              recipient_id: recipientId,
              amount: payment.amount,
              reason: `OFAC match: ${screenResult.matchedEntity} on ${screenResult.matchedList}`,
              screening_result_id: screeningRecord?.id,
              status: "quarantined",
            });

            await supabase
              .from("payments")
              .update({ status: "blocked" })
              .eq("id", payment.id);
          }
        }

        return new Response(
          JSON.stringify({
            success: true,
            result: screenResult,
            screeningId: screeningRecord?.id,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "screen_deal": {
        if (!dealId) throw new Error("dealId required");

        const { data: recipients } = await supabase
          .from("recipients")
          .select("*, kyc_data(*)")
          .eq("deal_id", dealId)
          .neq("kyc_status", "blocked");

        const results = {
          screened: 0,
          cleared: 0,
          flagged: 0,
          quarantined: [] as { recipientId: string; name: string; reason: string }[],
        };

        for (const recipient of recipients || []) {
          const screenResult = await screenEntity(
            recipient.name,
            recipient.kyc_data?.country
          );

          results.screened++;

          // Record screening result
          const { data: screeningRecord } = await supabase
            .from("ofac_screening_results")
            .insert({
              deal_id: dealId,
              recipient_id: recipient.id,
              screen_type: "batch",
              screened_name: recipient.name,
              match_found: screenResult.matchFound,
              match_score: screenResult.matchScore,
              matched_entity: screenResult.matchedEntity,
              matched_list: screenResult.matchedList,
              matched_program: screenResult.matchedProgram,
              review_status: screenResult.matchFound ? "pending" : "cleared",
            })
            .select()
            .single();

          if (screenResult.matchFound) {
            results.flagged++;

            await supabase
              .from("recipients")
              .update({ kyc_status: "blocked" })
              .eq("id", recipient.id);

            // Check for pending payout and quarantine
            if (recipient.payout_amount && recipient.payout_amount > 0) {
              await supabase.from("quarantined_payments").insert({
                deal_id: dealId,
                recipient_id: recipient.id,
                amount: recipient.payout_amount,
                reason: `OFAC match: ${screenResult.matchedEntity} on ${screenResult.matchedList}`,
                screening_result_id: screeningRecord?.id,
                status: "quarantined",
              });

              results.quarantined.push({
                recipientId: recipient.id,
                name: recipient.name,
                reason: `Matched ${screenResult.matchedEntity} on ${screenResult.matchedList}`,
              });
            }
          } else {
            results.cleared++;
          }
        }

        // Create audit log
        await supabase.from("audit_log").insert({
          deal_id: dealId,
          user_id: dealId, // System action
          action_type: "batch_sanctions_screen",
          action_description: `Screened ${results.screened} recipients: ${results.cleared} cleared, ${results.flagged} flagged`,
          entity_type: "recipients",
          metadata: results,
        });

        return new Response(
          JSON.stringify({ success: true, results }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "release_quarantine": {
        if (!recipientId) throw new Error("recipientId required");

        const { data: quarantined } = await supabase
          .from("quarantined_payments")
          .select("*")
          .eq("recipient_id", recipientId)
          .eq("status", "quarantined");

        for (const qp of quarantined || []) {
          await supabase
            .from("quarantined_payments")
            .update({
              status: "released",
              released_at: new Date().toISOString(),
              release_notes: "Manual release after compliance review",
            })
            .eq("id", qp.id);
        }

        await supabase
          .from("recipients")
          .update({ kyc_status: "verified" })
          .eq("id", recipientId);

        return new Response(
          JSON.stringify({ success: true, released: quarantined?.length || 0 }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

  } catch (error: any) {
    console.error("Sanctions screening error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
