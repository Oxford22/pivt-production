import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AlloyRequest {
  action: string;
  journeyId?: string;
  partyId?: string;
  dealId?: string;
  entityType?: 'individual' | 'business';
  partyData?: {
    name: string;
    email?: string;
    phone?: string;
    address?: Record<string, string>;
    taxId?: string;
  };
  businessData?: {
    legalName: string;
    dba?: string;
    taxId?: string;
    state: string;
    address?: Record<string, string>;
  };
  entityData?: {
    name: string;
    dateOfBirth?: string;
    country?: string;
    nationalId?: string;
  };
  redirectUrl?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const ALLOY_API_KEY = Deno.env.get("ALLOY_API_KEY");
    const ALLOY_WORKFLOW_TOKEN = Deno.env.get("ALLOY_WORKFLOW_TOKEN");
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const request = await req.json() as AlloyRequest;
    const { action } = request;

    if (action === 'check_config') {
      return new Response(
        JSON.stringify({ configured: Boolean(ALLOY_API_KEY && ALLOY_WORKFLOW_TOKEN) }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Mock implementation
    if (!ALLOY_API_KEY) {
      console.log("Alloy API not configured, using mock data");

      switch (action) {
        case 'initiate_journey': {
          const { partyId, dealId, entityType, partyData } = request;
          
          if (!partyId || !dealId || !entityType) {
            throw new Error("Missing required fields for journey initiation");
          }

          const journeyToken = `journey-${Date.now()}`;
          
          const { data: journey, error } = await supabase
            .from('compliance_journeys')
            .insert({
              party_id: partyId,
              deal_id: dealId,
              alloy_journey_token: journeyToken,
              entity_type: entityType,
              status: 'initiated',
              kyc_status: entityType === 'individual' ? 'pending' : null,
              kyb_status: entityType === 'business' ? 'pending' : null,
              aml_status: 'pending',
              sanctions_status: 'pending'
            })
            .select()
            .single();

          if (error) throw error;

          return new Response(
            JSON.stringify({
              id: journey.id,
              partyId,
              dealId,
              entityType,
              status: 'initiated',
              kycStatus: entityType === 'individual' ? 'pending' : undefined,
              kybStatus: entityType === 'business' ? 'pending' : undefined,
              amlStatus: 'pending',
              sanctionsStatus: 'pending',
              createdAt: journey.created_at
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        case 'get_persona_link': {
          const { journeyId, redirectUrl } = request;
          
          // Mock Persona verification link
          const inquiryId = `inq-${Date.now()}`;
          const url = `https://withpersona.com/verify?inquiry-template-id=mock-template&reference-id=${journeyId}&redirect-uri=${encodeURIComponent(redirectUrl || '')}`;
          
          return new Response(
            JSON.stringify({ url, inquiryId }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        case 'start_middesk': {
          const { journeyId, businessData } = request;
          
          if (!businessData) {
            throw new Error("businessData required for Middesk verification");
          }

          // Mock Middesk verification
          const businessId = `biz-${Date.now()}`;
          
          // Update journey with KYB in progress
          await supabase
            .from('compliance_journeys')
            .update({ kyb_status: 'in_progress' })
            .eq('id', journeyId);

          return new Response(
            JSON.stringify({
              businessId,
              status: 'in_progress',
              legalName: businessData.legalName,
              dba: businessData.dba,
              state: businessData.state
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        case 'run_aml': {
          const { journeyId, entityData } = request;
          
          // Mock AML screening - almost always passes
          const passed = Math.random() > 0.05;
          
          await supabase
            .from('compliance_journeys')
            .update({
              aml_status: passed ? 'passed' : 'failed',
              sanctions_status: passed ? 'passed' : 'manual_review'
            })
            .eq('id', journeyId);

          return new Response(
            JSON.stringify({
              amlStatus: passed ? 'passed' : 'failed',
              sanctionsStatus: passed ? 'passed' : 'manual_review',
              hits: passed ? [] : [{
                source: 'OFAC',
                matchScore: 0.72,
                details: 'Potential name match - requires manual review'
              }]
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        case 'complete_verification': {
          const { journeyId } = request;
          
          // Simulate completing all verification
          const riskScore = Math.floor(Math.random() * 30) + 10; // 10-40 score
          
          await supabase
            .from('compliance_journeys')
            .update({
              status: 'approved',
              kyc_status: 'passed',
              kyb_status: 'passed',
              aml_status: 'passed',
              sanctions_status: 'passed',
              risk_score: riskScore,
              completed_at: new Date().toISOString()
            })
            .eq('id', journeyId);

          return new Response(
            JSON.stringify({
              approved: true,
              riskScore,
              reasons: [],
              requiredActions: []
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        case 'get_journey': {
          const { journeyId } = request;
          
          const { data, error } = await supabase
            .from('compliance_journeys')
            .select('*')
            .eq('id', journeyId)
            .single();

          if (error || !data) {
            return new Response(
              JSON.stringify({ error: 'Journey not found' }),
              { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }

          return new Response(
            JSON.stringify(data),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        default:
          throw new Error(`Unknown action: ${action}`);
      }
    }

    // Real Alloy API integration would go here
    throw new Error("Real Alloy API integration not yet implemented");

  } catch (error: any) {
    console.error("Alloy orchestration error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
