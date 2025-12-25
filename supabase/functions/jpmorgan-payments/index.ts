import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface JPMRequest {
  action: string;
  dealId?: string;
  paymentId?: string;
  wireRequestId?: string;
  amount?: number;
  currency?: string;
  beneficiaryName?: string;
  beneficiaryAccount?: string;
  beneficiaryBankCode?: string;
  wireType?: 'domestic' | 'international';
  accountNumber?: string;
  routingNumber?: string;
  fromCurrency?: string;
  toCurrency?: string;
}

// Mock bank data
const mockBanks: Record<string, string> = {
  '021000021': 'JPMorgan Chase',
  '026009593': 'Bank of America',
  '121000358': 'Bank of America (CA)',
  '322271627': 'Chase Bank',
  '091000019': 'Wells Fargo'
};

let wireCounter = 10000;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const JPMORGAN_API_KEY = Deno.env.get("JPMORGAN_API_KEY");
    const JPMORGAN_ORG_ID = Deno.env.get("JPMORGAN_ORG_ID");
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const request = await req.json() as JPMRequest;
    const { action } = request;

    if (action === 'check_config') {
      return new Response(
        JSON.stringify({ configured: Boolean(JPMORGAN_API_KEY && JPMORGAN_ORG_ID) }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Mock implementation when not configured
    if (!JPMORGAN_API_KEY) {
      console.log("JPMorgan API not configured, using mock data");

      switch (action) {
        case 'validate_beneficiary': {
          const { routingNumber, accountNumber, wireType } = request;
          const isValid = routingNumber?.length === 9 && (accountNumber?.length || 0) >= 8;
          const bankName = mockBanks[routingNumber || ''] || (isValid ? 'Unknown Bank' : undefined);
          
          return new Response(
            JSON.stringify({
              valid: isValid,
              bankName,
              bankAddress: isValid ? '123 Bank Street, New York, NY' : undefined,
              accountType: isValid ? 'checking' : undefined,
              errors: isValid ? undefined : ['Invalid routing or account number']
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        case 'get_fx_quote': {
          const { fromCurrency, toCurrency, amount } = request;
          const mockRates: Record<string, number> = {
            'USD_EUR': 0.92,
            'USD_GBP': 0.79,
            'USD_CAD': 1.36,
            'USD_JPY': 149.50,
            'EUR_USD': 1.09,
            'GBP_USD': 1.27
          };
          
          const rate = mockRates[`${fromCurrency}_${toCurrency}`] || 1.0;
          
          return new Response(
            JSON.stringify({
              fromCurrency,
              toCurrency,
              rate,
              convertedAmount: (amount || 0) * rate,
              validUntil: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
              quoteId: `quote-${Date.now()}`
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        case 'create_wire': {
          const { dealId, paymentId, amount, currency, beneficiaryName, beneficiaryAccount, beneficiaryBankCode, wireType } = request;
          
          if (!dealId || !amount || !beneficiaryName || !beneficiaryAccount) {
            throw new Error("Missing required fields for wire creation");
          }

          const jpmRef = `JPM${(++wireCounter).toString().padStart(8, '0')}`;
          
          // Create wire request in database
          const { data: wireRequest, error } = await supabase
            .from('jpmorgan_wire_requests')
            .insert({
              deal_id: dealId,
              payment_id: paymentId,
              jpm_reference_id: jpmRef,
              amount,
              currency: currency || 'USD',
              beneficiary_name: beneficiaryName,
              beneficiary_account: beneficiaryAccount,
              beneficiary_bank_code: beneficiaryBankCode,
              wire_type: wireType || 'domestic',
              status: 'pending_approval'
            })
            .select()
            .single();

          if (error) throw error;

          return new Response(
            JSON.stringify({
              id: wireRequest.id,
              jpmReferenceId: jpmRef,
              status: 'pending_approval',
              amount,
              currency: currency || 'USD',
              estimatedArrival: wireType === 'domestic'
                ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
                : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
              fees: wireType === 'domestic' ? 25 : 45
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        case 'get_wire_status': {
          const { wireRequestId } = request;
          
          const { data, error } = await supabase
            .from('jpmorgan_wire_requests')
            .select('*')
            .eq('id', wireRequestId)
            .single();

          if (error || !data) {
            return new Response(
              JSON.stringify({ error: 'Wire request not found' }),
              { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }

          return new Response(
            JSON.stringify({
              id: data.id,
              jpmReferenceId: data.jpm_reference_id,
              status: data.status,
              amount: data.amount,
              currency: data.currency
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        case 'submit_wire': {
          const { wireRequestId } = request;
          
          // Simulate wire submission
          const { error } = await supabase
            .from('jpmorgan_wire_requests')
            .update({ status: 'processing' })
            .eq('id', wireRequestId);

          if (error) throw error;

          // Simulate async completion
          setTimeout(async () => {
            await supabase
              .from('jpmorgan_wire_requests')
              .update({ status: 'completed' })
              .eq('id', wireRequestId);
          }, 5000);

          return new Response(
            JSON.stringify({ success: true, status: 'processing' }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        default:
          throw new Error(`Unknown action: ${action}`);
      }
    }

    // Real JPMorgan API integration would go here
    throw new Error("Real JPMorgan API integration not yet implemented");

  } catch (error: any) {
    console.error("JPMorgan payments error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
