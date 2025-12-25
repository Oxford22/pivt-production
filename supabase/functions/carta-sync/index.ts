import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CartaRequest {
  action: string;
  dealId?: string;
}

// Tax treatment routing logic
type TaxFormType = 'W-2' | 'W-9' | 'W-8BEN' | 'W-8BEN-E';
type EmploymentType = 'employee' | 'investor' | 'advisor' | 'entity';
type TaxTreatment = 'w2_payroll' | '1099_paying_agent' | 'entity_wire' | 'foreign_withholding';

function determineTaxTreatment(
  stakeholderType: string,
  taxFormType: TaxFormType
): { employmentType: EmploymentType; taxTreatment: TaxTreatment } {
  // W-2 employees route to payroll
  if (taxFormType === 'W-2') {
    return { employmentType: 'employee', taxTreatment: 'w2_payroll' };
  }
  
  // Foreign entities/individuals require withholding
  if (taxFormType === 'W-8BEN' || taxFormType === 'W-8BEN-E') {
    return { 
      employmentType: stakeholderType === 'entity' ? 'entity' : 'investor', 
      taxTreatment: 'foreign_withholding' 
    };
  }
  
  // Entities with W-9 get direct wire
  if (stakeholderType === 'entity') {
    return { employmentType: 'entity', taxTreatment: 'entity_wire' };
  }
  
  // Individual W-9 holders (investors, advisors) go through paying agent
  return { employmentType: 'investor', taxTreatment: '1099_paying_agent' };
}

// Mock Carta API responses with enhanced tax data
const mockStakeholders = [
  {
    id: 'carta-1',
    name: 'Sarah Chen',
    email: 'sarah.chen@example.com',
    type: 'individual',
    isEmployee: true,
    holdings: [
      { id: 'h1', securityClass: 'Common Stock', shareCount: 50000, vestingStatus: 'fully_vested' }
    ],
    taxForms: [{ type: 'W-2', status: 'verified' }],
    paymentPreference: { method: 'ach', verified: true }
  },
  {
    id: 'carta-2',
    name: 'Michael Rodriguez',
    email: 'michael.r@example.com',
    type: 'individual',
    isEmployee: false,
    holdings: [
      { id: 'h2', securityClass: 'Common Stock', shareCount: 25000, vestingStatus: 'partially_vested' },
      { id: 'h3', securityClass: 'Series A Preferred', shareCount: 10000, vestingStatus: 'fully_vested' }
    ],
    taxForms: [{ type: 'W-9', status: 'verified' }],
    paymentPreference: { method: 'wire', verified: true }
  },
  {
    id: 'carta-3',
    name: 'Acme Ventures LLC',
    email: 'investments@acmeventures.com',
    type: 'entity',
    isEmployee: false,
    holdings: [
      { id: 'h4', securityClass: 'Series A Preferred', shareCount: 500000, vestingStatus: 'fully_vested' }
    ],
    taxForms: [{ type: 'W-9', status: 'verified' }],
    paymentPreference: { method: 'wire', verified: true }
  },
  {
    id: 'carta-4',
    name: 'Hans Mueller',
    email: 'hans.m@example.de',
    type: 'individual',
    isEmployee: false,
    country: 'DE',
    holdings: [
      { id: 'h5', securityClass: 'Common Stock', shareCount: 15000, vestingStatus: 'fully_vested' }
    ],
    taxForms: [{ type: 'W-8BEN', status: 'verified' }],
    paymentPreference: { method: 'wire', verified: true }
  }
];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const CARTA_API_KEY = Deno.env.get("CARTA_API_KEY");
    const CARTA_API_URL = Deno.env.get("CARTA_API_URL") || "https://api.carta.com/v2";
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, dealId } = await req.json() as CartaRequest;

    // Check configuration
    if (action === 'check_config') {
      return new Response(
        JSON.stringify({ configured: Boolean(CARTA_API_KEY) }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // If not configured, return mock data
    if (!CARTA_API_KEY) {
      console.log("Carta API not configured, using mock data");

      switch (action) {
        case 'list_stakeholders':
          return new Response(
            JSON.stringify({ stakeholders: mockStakeholders }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );

        case 'get_security_classes':
          return new Response(
            JSON.stringify({
              securityClasses: [
                { id: 'sc1', name: 'Common Stock', type: 'common', totalAuthorized: 10000000, totalIssued: 2500000 },
                { id: 'sc2', name: 'Series A Preferred', type: 'preferred', totalAuthorized: 2000000, totalIssued: 1500000 }
              ]
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );

        case 'sync_holdings':
          if (!dealId) {
            throw new Error("dealId required for sync_holdings");
          }

          // Create sync record
          const { data: syncRecord } = await supabase
            .from('carta_sync_status')
            .insert({
              deal_id: dealId,
              sync_type: 'full',
              status: 'in_progress'
            })
            .select()
            .single();

          let recordsSynced = 0;
          let recipientsSynced = 0;
          const errors: string[] = [];

          for (const stakeholder of mockStakeholders) {
            // Determine tax treatment based on tax form type
            const taxFormType = stakeholder.taxForms[0]?.type as TaxFormType || 'W-9';
            const { employmentType, taxTreatment } = determineTaxTreatment(
              stakeholder.type,
              taxFormType
            );

            // Sync holdings
            for (const holding of stakeholder.holdings) {
              try {
                await supabase.from('security_holdings').upsert({
                  deal_id: dealId,
                  carta_stakeholder_id: stakeholder.id,
                  holder_name: stakeholder.name,
                  security_class: holding.securityClass,
                  share_count: holding.shareCount,
                  vesting_status: holding.vestingStatus,
                  tax_form_status: stakeholder.taxForms[0]?.status || 'pending',
                  payment_preference: stakeholder.paymentPreference,
                  synced_at: new Date().toISOString()
                });
                recordsSynced++;
              } catch (e) {
                errors.push(`Failed to sync holding for ${stakeholder.name}: ${e}`);
              }
            }

            // Sync or update recipient with tax routing
            try {
              // Check if recipient exists
              const { data: existingRecipient } = await supabase
                .from('recipients')
                .select('id')
                .eq('deal_id', dealId)
                .eq('email', stakeholder.email)
                .single();

              if (existingRecipient) {
                // Update existing recipient with tax routing
                await supabase
                  .from('recipients')
                  .update({
                    employment_type: employmentType,
                    tax_treatment: taxTreatment,
                    mt_verified_at: stakeholder.paymentPreference?.verified 
                      ? new Date().toISOString() 
                      : null,
                  })
                  .eq('id', existingRecipient.id);
              } else {
                // Create new recipient with tax routing
                const totalShares = stakeholder.holdings.reduce((sum, h) => sum + h.shareCount, 0);
                await supabase.from('recipients').insert({
                  deal_id: dealId,
                  name: stakeholder.name,
                  email: stakeholder.email,
                  share_count: totalShares,
                  employment_type: employmentType,
                  tax_treatment: taxTreatment,
                  kyc_status: stakeholder.taxForms[0]?.status === 'verified' ? 'verified' : 'pending',
                });
              }
              recipientsSynced++;
            } catch (e) {
              errors.push(`Failed to sync recipient ${stakeholder.name}: ${e}`);
            }
          }

          // Update sync status
          await supabase
            .from('carta_sync_status')
            .update({
              status: errors.length > 0 ? 'completed_with_errors' : 'completed',
              records_synced: recordsSynced,
              errors: errors.length > 0 ? errors : null,
              completed_at: new Date().toISOString()
            })
            .eq('id', syncRecord?.id);

          console.log(`Carta sync complete: ${recordsSynced} holdings, ${recipientsSynced} recipients`);

          return new Response(
            JSON.stringify({
              success: errors.length === 0,
              recordsSynced,
              recipientsSynced,
              errors,
              stakeholders: mockStakeholders,
              taxRoutingSummary: {
                w2_payroll: mockStakeholders.filter(s => s.taxForms[0]?.type === 'W-2').length,
                '1099_paying_agent': mockStakeholders.filter(s => 
                  s.type === 'individual' && s.taxForms[0]?.type === 'W-9'
                ).length,
                entity_wire: mockStakeholders.filter(s => 
                  s.type === 'entity' && s.taxForms[0]?.type === 'W-9'
                ).length,
                foreign_withholding: mockStakeholders.filter(s => 
                  s.taxForms[0]?.type?.startsWith('W-8')
                ).length,
              }
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );

        default:
          throw new Error(`Unknown action: ${action}`);
      }
    }

    // Real Carta API integration
    const headers = {
      'Authorization': `Bearer ${CARTA_API_KEY}`,
      'Content-Type': 'application/json'
    };

    switch (action) {
      case 'list_stakeholders': {
        const response = await fetch(`${CARTA_API_URL}/stakeholders`, { headers });
        const data = await response.json();
        return new Response(
          JSON.stringify({ stakeholders: data }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case 'get_security_classes': {
        const response = await fetch(`${CARTA_API_URL}/security-classes`, { headers });
        const data = await response.json();
        return new Response(
          JSON.stringify({ securityClasses: data }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

  } catch (error: any) {
    console.error("Carta sync error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
