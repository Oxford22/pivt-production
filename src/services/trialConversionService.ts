import { supabase } from "@/integrations/supabase/client";
import type { CapTableEntry, ShareClassTerms, WaterfallResult } from "@/pages/trial/TrialWizard";

interface ConversionResult {
  success: boolean;
  recipientIds: string[];
  partyIds: string[];
  capTableEntryIds: string[];
  error?: string;
}

/**
 * Converts trial data to production database records
 * Creates parties, cap_table_entries, and recipients from trial cap table
 */
export async function convertTrialToProduction(
  dealId: string,
  capTable: CapTableEntry[],
  terms: ShareClassTerms[],
  waterfallResult: WaterfallResult
): Promise<ConversionResult> {
  const recipientIds: string[] = [];
  const partyIds: string[] = [];
  const capTableEntryIds: string[] = [];

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      return { success: false, recipientIds: [], partyIds: [], capTableEntryIds: [], error: "Not authenticated" };
    }

    // Step 1: Create parties for each cap table entry
    for (const entry of capTable) {
      const partyData = {
        deal_id: dealId,
        name: entry.name,
        role: "shareholder" as const,
        entity_type: mapTypeToEntityType(entry.type) as "individual" | "corporation" | "llc" | "lp" | "trust" | "other",
        metadata: {
          source: "trial",
          original_type: entry.type,
          share_class: entry.shareClass,
        },
      };
      
      const { data: party, error: partyError } = await supabase
        .from("parties")
        .insert(partyData)
        .select()
        .single();

      if (partyError) {
        console.error("Failed to create party:", partyError);
        continue;
      }

      partyIds.push(party.id);

      // Step 2: Create cap_table_entry for each party
      const termConfig = terms.find(t => t.name === entry.shareClass);
      
      const { data: capEntry, error: capError } = await supabase
        .from("cap_table_entries")
        .insert({
          deal_id: dealId,
          party_id: party.id,
          share_class: entry.shareClass,
          shares_owned: entry.shares + entry.vestedOptions,
          ownership_percentage: entry.ownershipPercent,
          liquidation_preference_multiple: termConfig?.liquidationPreference || 0,
          is_participating: termConfig?.participation !== "none",
          participation_cap: termConfig?.participationCap || null,
          seniority: termConfig?.seniority || 1,
        })
        .select()
        .single();

      if (capError) {
        console.error("Failed to create cap table entry:", capError);
        continue;
      }

      capTableEntryIds.push(capEntry.id);

      // Step 3: Create recipient with calculated amounts from waterfall
      const waterfallEntry = waterfallResult.entries.find(e => e.id === entry.id);
      const grossAmount = waterfallEntry?.total || 0;

      const { data: recipient, error: recipientError } = await supabase
        .from("recipients")
        .insert({
          deal_id: dealId,
          full_name: entry.name,
          email: `${entry.name.toLowerCase().replace(/\s+/g, '.')}@placeholder.com`,
          recipient_type: mapTypeToRecipientType(entry.type),
          shareholder_type: entry.type,
          shares: entry.shares + entry.vestedOptions,
          share_class: entry.shareClass,
          ownership_percentage: entry.ownershipPercent,
          gross_amount: grossAmount,
          percentage: (grossAmount / waterfallResult.metadata.totalProceeds) * 100,
          kyc_status: "not_started",
        })
        .select()
        .single();

      if (recipientError) {
        console.error("Failed to create recipient:", recipientError);
        continue;
      }

      recipientIds.push(recipient.id);
    }

    // Update deal to mark trial as converted
    await supabase
      .from("deals")
      .update({
        trial_status: "converted",
        conversion_date: new Date().toISOString(),
      })
      .eq("id", dealId);

    // Track conversion event
    await supabase.from("trial_events").insert({
      user_id: session.user.id,
      deal_id: dealId,
      event_name: "trial_converted",
      meta: {
        recipient_count: recipientIds.length,
        party_count: partyIds.length,
        cap_table_entry_count: capTableEntryIds.length,
        total_proceeds: waterfallResult.metadata.totalProceeds,
      },
    });

    return {
      success: true,
      recipientIds,
      partyIds,
      capTableEntryIds,
    };
  } catch (error: any) {
    console.error("Trial conversion failed:", error);
    return {
      success: false,
      recipientIds,
      partyIds,
      capTableEntryIds,
      error: error.message || "Conversion failed",
    };
  }
}

function mapTypeToEntityType(type: CapTableEntry["type"]): string {
  switch (type) {
    case "founder":
    case "employee":
    case "advisor":
      return "individual";
    case "investor":
    case "entity":
      return "corporation";
    default:
      return "individual";
  }
}

function mapTypeToRecipientType(type: CapTableEntry["type"]): string {
  switch (type) {
    case "founder":
      return "founder";
    case "investor":
      return "investor";
    case "employee":
      return "employee";
    case "advisor":
      return "advisor";
    case "entity":
      return "entity";
    default:
      return "shareholder";
  }
}
