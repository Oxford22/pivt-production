import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Federal tax withholding rates
const FEDERAL_RATES = {
  backup_withholding: 0.24, // 24% backup withholding
  firpta_standard: 0.15, // 15% FIRPTA
  firpta_reduced: 0.10, // 10% for amounts under $1M on principal residence
};

// State withholding rates (simplified - major states)
const STATE_RATES: Record<string, number> = {
  'CA': 0.1330, // California top rate
  'NY': 0.0882, // New York
  'TX': 0, // No state income tax
  'FL': 0, // No state income tax
  'WA': 0, // No state income tax
  'NV': 0, // No state income tax
  'MA': 0.05, // Massachusetts flat rate
  'IL': 0.0495, // Illinois flat rate
  'PA': 0.0307, // Pennsylvania flat rate
  'NJ': 0.1075, // New Jersey top rate
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, dealId, recipientId, formData } = await req.json();

    switch (action) {
      case 'determine_firpta': {
        // FIRPTA determination for a deal
        // A corporation is a USRPHC if fair market value of USRPIs >= 50% of total assets
        
        const { assetData } = await req.json();
        
        const usrpiValue = assetData?.usrpi_value || 0;
        const totalAssets = assetData?.total_assets || 1;
        const usrpiPercentage = (usrpiValue / totalAssets) * 100;
        
        const isUSRPHC = usrpiPercentage >= 50;
        
        // Store determination
        if (recipientId) {
          await supabase.from('tax_withholding_determinations').insert({
            deal_id: dealId,
            recipient_id: recipientId,
            withholding_type: 'firpta',
            applies: isUSRPHC,
            rate: isUSRPHC ? FEDERAL_RATES.firpta_standard : 0,
            determination_reason: isUSRPHC 
              ? `USRPI percentage (${usrpiPercentage.toFixed(1)}%) >= 50% threshold`
              : `USRPI percentage (${usrpiPercentage.toFixed(1)}%) < 50% threshold`
          });
        }

        return new Response(JSON.stringify({
          success: true,
          isUSRPHC,
          usrpiPercentage,
          withholdingRate: isUSRPHC ? FEDERAL_RATES.firpta_standard : 0,
          message: isUSRPHC 
            ? 'FIRPTA withholding required - target is a USRPHC'
            : 'No FIRPTA withholding required'
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'validate_w8': {
        // Validate W-8BEN or W-8BEN-E form data
        const errors: string[] = [];
        const warnings: string[] = [];

        if (!formData.beneficial_owner_name) {
          errors.push('Beneficial owner name is required');
        }
        if (!formData.country_of_citizenship) {
          errors.push('Country of citizenship is required');
        }
        if (!formData.permanent_address) {
          errors.push('Permanent address is required');
        }
        
        // Check for treaty benefits
        let treatyRate = FEDERAL_RATES.backup_withholding;
        if (formData.claims_treaty_benefits && formData.treaty_country) {
          // Simplified treaty rates - in production would check full treaty tables
          const treatyCountries: Record<string, number> = {
            'UK': 0.15,
            'Canada': 0.15,
            'Germany': 0.15,
            'France': 0.15,
            'Japan': 0.10,
            'Australia': 0.15,
            'Netherlands': 0.15,
          };
          
          if (treatyCountries[formData.treaty_country]) {
            treatyRate = treatyCountries[formData.treaty_country];
          } else {
            warnings.push(`Treaty rate not found for ${formData.treaty_country}, using standard rate`);
          }
        }

        // Store validation result
        if (recipientId && errors.length === 0) {
          await supabase.from('tax_withholding_determinations').insert({
            deal_id: dealId,
            recipient_id: recipientId,
            withholding_type: 'federal',
            applies: true,
            rate: treatyRate,
            w8_form_type: formData.form_type || 'W-8BEN',
            treaty_country: formData.treaty_country,
            determination_reason: formData.claims_treaty_benefits 
              ? `Treaty rate applied: ${formData.treaty_country}`
              : 'Standard withholding rate'
          });
        }

        return new Response(JSON.stringify({
          success: errors.length === 0,
          valid: errors.length === 0,
          errors,
          warnings,
          appliedRate: treatyRate,
          treatyBenefits: formData.claims_treaty_benefits
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'calculate_withholding': {
        // Calculate total withholding for a recipient
        const { grossAmount, state } = await req.json();

        // Get existing determinations
        const { data: determinations } = await supabase
          .from('tax_withholding_determinations')
          .select('*')
          .eq('deal_id', dealId)
          .eq('recipient_id', recipientId);

        let federalWithholding = 0;
        let stateWithholding = 0;
        let firptaWithholding = 0;

        // Check FIRPTA
        const firptaDetermination = determinations?.find(d => d.withholding_type === 'firpta');
        if (firptaDetermination?.applies) {
          firptaWithholding = grossAmount * (firptaDetermination.rate || FEDERAL_RATES.firpta_standard);
        }

        // Federal withholding (for foreign persons without FIRPTA)
        const federalDetermination = determinations?.find(d => d.withholding_type === 'federal');
        if (federalDetermination?.applies && !firptaDetermination?.applies) {
          federalWithholding = grossAmount * (federalDetermination.rate || FEDERAL_RATES.backup_withholding);
        }

        // State withholding
        if (state && STATE_RATES[state]) {
          stateWithholding = grossAmount * STATE_RATES[state];
        }

        const totalWithholding = federalWithholding + stateWithholding + firptaWithholding;
        const netAmount = grossAmount - totalWithholding;

        // Update determination with amounts
        await supabase.from('tax_withholding_determinations').upsert({
          deal_id: dealId,
          recipient_id: recipientId,
          withholding_type: 'total',
          applies: totalWithholding > 0,
          amount: totalWithholding,
          determination_reason: `Federal: $${federalWithholding.toFixed(2)}, State: $${stateWithholding.toFixed(2)}, FIRPTA: $${firptaWithholding.toFixed(2)}`
        });

        return new Response(JSON.stringify({
          success: true,
          grossAmount,
          withholding: {
            federal: federalWithholding,
            state: stateWithholding,
            firpta: firptaWithholding,
            total: totalWithholding
          },
          netAmount,
          effectiveRate: (totalWithholding / grossAmount * 100).toFixed(2) + '%'
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_recipient_withholding': {
        // Get all withholding determinations for a recipient
        const { data } = await supabase
          .from('tax_withholding_determinations')
          .select('*')
          .eq('deal_id', dealId)
          .eq('recipient_id', recipientId)
          .order('created_at', { ascending: false });

        return new Response(JSON.stringify({
          success: true,
          determinations: data || []
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error('Tax withholding engine error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
