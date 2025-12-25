import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface IroncladRequest {
  action: string;
  dealId?: string;
  contractId?: string;
}

// Mapping of Ironclad fields to closing condition categories
const IRONCLAD_FIELD_MAPPINGS: Record<string, { category: string; priority: number; name: string }> = {
  "HSR_Approval_Received": { category: "regulatory", priority: 1, name: "HSR Approval" },
  "Stockholder_Consent_Signed": { category: "legal", priority: 1, name: "Stockholder Consent" },
  "Escrow_Agreement_Executed": { category: "financial", priority: 1, name: "Escrow Agreement Executed" },
  "Third_Party_Consents_Obtained": { category: "legal", priority: 2, name: "Third Party Consents" },
  "FIRPTA_Certificate_Received": { category: "tax", priority: 2, name: "FIRPTA Certificate" },
  "Officer_Certificate_Signed": { category: "legal", priority: 2, name: "Officer Certificate" },
  "Good_Standing_Certificate_Received": { category: "legal", priority: 3, name: "Good Standing Certificate" },
  "Legal_Opinion_Delivered": { category: "legal", priority: 2, name: "Legal Opinion" },
  "Working_Capital_Agreed": { category: "financial", priority: 2, name: "Working Capital Agreement" },
  "MAC_Clause_No_Breach": { category: "legal", priority: 1, name: "No MAC Breach" },
};

// Mock Ironclad contract metadata for demo
const mockContractMetadata = {
  id: "contract-123",
  name: "TechCorp Acquisition Agreement",
  status: "active",
  metadata: {
    HSR_Approval_Received: true,
    Stockholder_Consent_Signed: true,
    Escrow_Agreement_Executed: false,
    Third_Party_Consents_Obtained: true,
    FIRPTA_Certificate_Received: false,
    Officer_Certificate_Signed: true,
    Good_Standing_Certificate_Received: true,
    Legal_Opinion_Delivered: false,
    Working_Capital_Agreed: true,
    MAC_Clause_No_Breach: true,
  },
  signers: [
    { name: "John Smith", role: "Buyer CEO", signed: true, signed_at: "2024-01-15T10:30:00Z" },
    { name: "Jane Doe", role: "Seller CEO", signed: true, signed_at: "2024-01-15T11:45:00Z" },
    { name: "Legal Counsel", role: "Buyer Counsel", signed: false, signed_at: null },
  ],
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const IRONCLAD_API_KEY = Deno.env.get("IRONCLAD_API_KEY");
    const IRONCLAD_API_URL = Deno.env.get("IRONCLAD_API_URL") || "https://api.ironcladapp.com/v1";

    const { action, dealId, contractId } = await req.json() as IroncladRequest;

    // Check configuration
    if (action === "check_config") {
      return new Response(
        JSON.stringify({ configured: Boolean(IRONCLAD_API_KEY) }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use mock data if not configured
    const useMock = !IRONCLAD_API_KEY;
    if (useMock) {
      console.log("Ironclad API not configured, using mock data");
    }

    switch (action) {
      case "get_contract_metadata": {
        if (!contractId) {
          throw new Error("contractId required");
        }

        let metadata;
        if (useMock) {
          metadata = mockContractMetadata;
        } else {
          const response = await fetch(`${IRONCLAD_API_URL}/contracts/${contractId}`, {
            headers: { "Authorization": `Bearer ${IRONCLAD_API_KEY}` },
          });
          metadata = await response.json();
        }

        return new Response(
          JSON.stringify(metadata),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "sync_closing_conditions": {
        if (!dealId) {
          throw new Error("dealId required");
        }

        let metadata;
        if (useMock) {
          metadata = mockContractMetadata;
        } else if (contractId) {
          const response = await fetch(`${IRONCLAD_API_URL}/contracts/${contractId}`, {
            headers: { "Authorization": `Bearer ${IRONCLAD_API_KEY}` },
          });
          metadata = await response.json();
        } else {
          // If no contractId, look up from existing conditions
          const { data: existingCondition } = await supabase
            .from("closing_conditions")
            .select("ironclad_contract_id")
            .eq("deal_id", dealId)
            .not("ironclad_contract_id", "is", null)
            .limit(1)
            .single();

          if (existingCondition?.ironclad_contract_id) {
            const response = await fetch(`${IRONCLAD_API_URL}/contracts/${existingCondition.ironclad_contract_id}`, {
              headers: { "Authorization": `Bearer ${IRONCLAD_API_KEY}` },
            });
            metadata = await response.json();
          } else {
            throw new Error("No contractId provided and none found in existing conditions");
          }
        }

        const syncResults = {
          created: 0,
          updated: 0,
          errors: [] as string[],
        };

        // Sync each Ironclad field to closing conditions
        for (const [fieldId, value] of Object.entries(metadata.metadata || {})) {
          const mapping = IRONCLAD_FIELD_MAPPINGS[fieldId];
          if (!mapping) continue;

          const status = value === true ? "satisfied" : value === false ? "pending" : "waived";
          const satisfiedDate = value === true ? new Date().toISOString() : null;

          try {
            // Check if condition already exists
            const { data: existing } = await supabase
              .from("closing_conditions")
              .select("id, status")
              .eq("deal_id", dealId)
              .eq("ironclad_field_id", fieldId)
              .single();

            if (existing) {
              // Only update if status changed
              if (existing.status !== status) {
                await supabase
                  .from("closing_conditions")
                  .update({
                    status,
                    satisfied_date: satisfiedDate,
                    updated_at: new Date().toISOString(),
                    auto_synced: true,
                  })
                  .eq("id", existing.id);
                syncResults.updated++;
              }
            } else {
              // Create new condition
              await supabase
                .from("closing_conditions")
                .insert({
                  deal_id: dealId,
                  condition_name: mapping.name,
                  category: mapping.category,
                  priority: mapping.priority,
                  status,
                  satisfied_date: satisfiedDate,
                  ironclad_field_id: fieldId,
                  ironclad_contract_id: contractId || metadata.id,
                  auto_synced: true,
                });
              syncResults.created++;
            }
          } catch (e: any) {
            syncResults.errors.push(`Failed to sync ${fieldId}: ${e.message}`);
          }
        }

        // Create audit log
        await supabase.from("audit_log").insert({
          deal_id: dealId,
          user_id: dealId, // System action
          action_type: "ironclad_sync",
          action_description: `Synced ${syncResults.created + syncResults.updated} closing conditions from Ironclad`,
          entity_type: "closing_conditions",
          metadata: syncResults,
        });

        return new Response(
          JSON.stringify({
            success: syncResults.errors.length === 0,
            ...syncResults,
            contract: metadata,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "get_signature_status": {
        if (!contractId && !dealId) {
          throw new Error("contractId or dealId required");
        }

        let metadata;
        if (useMock) {
          metadata = mockContractMetadata;
        } else {
          const cId = contractId || (await getContractIdForDeal(supabase, dealId!));
          if (!cId) throw new Error("No contract found");
          
          const response = await fetch(`${IRONCLAD_API_URL}/contracts/${cId}`, {
            headers: { "Authorization": `Bearer ${IRONCLAD_API_KEY}` },
          });
          metadata = await response.json();
        }

        const signers = metadata.signers || [];
        const totalSigners = signers.length;
        const signedCount = signers.filter((s: any) => s.signed).length;

        return new Response(
          JSON.stringify({
            signers,
            totalSigners,
            signedCount,
            allSigned: signedCount === totalSigners,
            progress: totalSigners > 0 ? Math.round((signedCount / totalSigners) * 100) : 0,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

  } catch (error: any) {
    console.error("Ironclad sync error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function getContractIdForDeal(supabase: any, dealId: string): Promise<string | null> {
  const { data } = await supabase
    .from("closing_conditions")
    .select("ironclad_contract_id")
    .eq("deal_id", dealId)
    .not("ironclad_contract_id", "is", null)
    .limit(1)
    .single();
  return data?.ironclad_contract_id || null;
}
