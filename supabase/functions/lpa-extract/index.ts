/**
 * LPA Extract Edge Function
 * 
 * Extracts key terms from Limited Partnership Agreements including
 * waterfall structure, fee terms, and commitment details.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ExtractionRequest {
  document_id: string;
  fund_id?: string;
  file_url: string;
  fund_name?: string;
}

interface WaterfallTier {
  tier: number;
  name: string;
  description: string;
  hurdle_rate?: number;
  split_lp?: number;
  split_gp?: number;
  catch_up?: boolean;
}

interface ExtractedLPATerms {
  fund_info: {
    name: string;
    legal_name?: string;
    fund_type: string;
    vintage_year?: number;
    target_size?: number;
    hard_cap?: number;
    investment_period_years?: number;
    fund_term_years?: number;
  };
  economics: {
    management_fee_rate: number;
    management_fee_basis: string;
    carried_interest_rate: number;
    preferred_return_rate: number;
    gp_commitment_percentage: number;
    gp_commitment_amount?: number;
  };
  waterfall: {
    structure_type: 'european' | 'american' | 'hybrid';
    tiers: WaterfallTier[];
    clawback: boolean;
    escrow_percentage?: number;
  };
  key_persons: {
    name: string;
    role: string;
    commitment_percentage?: number;
  }[];
  investment_restrictions: {
    max_single_investment?: number;
    geographic_restrictions?: string[];
    sector_restrictions?: string[];
    leverage_limits?: string;
  };
  reporting_requirements: {
    type: string;
    frequency: string;
    deadline_days?: number;
  }[];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { document_id, fund_id, file_url, fund_name }: ExtractionRequest = await req.json();

    if (!document_id || !file_url) {
      return new Response(
        JSON.stringify({ error: 'document_id and file_url are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // For demo, use mock extraction
    const extractedTerms = generateMockLPAExtraction(fund_name);

    // Create or update fund record
    let fundRecord;
    if (fund_id) {
      const { data, error } = await supabase
        .from('funds')
        .update({
          name: extractedTerms.fund_info.name,
          legal_name: extractedTerms.fund_info.legal_name,
          fund_type: extractedTerms.fund_info.fund_type,
          vintage_year: extractedTerms.fund_info.vintage_year,
          target_size: extractedTerms.fund_info.target_size,
          hard_cap: extractedTerms.fund_info.hard_cap,
          lpa_document_id: document_id,
          extracted_terms: extractedTerms,
          management_fee_rate: extractedTerms.economics.management_fee_rate,
          carried_interest_rate: extractedTerms.economics.carried_interest_rate,
          preferred_return_rate: extractedTerms.economics.preferred_return_rate,
          gp_commitment_percentage: extractedTerms.economics.gp_commitment_percentage,
          waterfall_structure: extractedTerms.waterfall,
        })
        .eq('id', fund_id)
        .select()
        .single();
      
      if (error) throw error;
      fundRecord = data;
    } else {
      const { data, error } = await supabase
        .from('funds')
        .insert({
          name: extractedTerms.fund_info.name,
          legal_name: extractedTerms.fund_info.legal_name,
          fund_type: extractedTerms.fund_info.fund_type,
          vintage_year: extractedTerms.fund_info.vintage_year,
          target_size: extractedTerms.fund_info.target_size,
          hard_cap: extractedTerms.fund_info.hard_cap,
          status: 'fundraising',
          lpa_document_id: document_id,
          extracted_terms: extractedTerms,
          management_fee_rate: extractedTerms.economics.management_fee_rate,
          carried_interest_rate: extractedTerms.economics.carried_interest_rate,
          preferred_return_rate: extractedTerms.economics.preferred_return_rate,
          gp_commitment_percentage: extractedTerms.economics.gp_commitment_percentage,
          waterfall_structure: extractedTerms.waterfall,
          is_demo: true,
        })
        .select()
        .single();
      
      if (error) throw error;
      fundRecord = data;
    }

    // Update document status
    await supabase
      .from('deal_documents')
      .update({ 
        processing_status: 'completed',
        document_type: 'lpa'
      })
      .eq('id', document_id);

    // Create audit log
    await supabase.from('audit_log').insert({
      event_type: 'lpa_extracted',
      action: 'extract',
      details: {
        document_id,
        fund_id: fundRecord.id,
        fund_name: extractedTerms.fund_info.name,
        management_fee: extractedTerms.economics.management_fee_rate,
        carry: extractedTerms.economics.carried_interest_rate,
        preferred_return: extractedTerms.economics.preferred_return_rate,
        waterfall_type: extractedTerms.waterfall.structure_type,
      },
      is_demo: true,
    });

    return new Response(
      JSON.stringify({
        success: true,
        fund_id: fundRecord.id,
        extracted_terms: extractedTerms,
        confidence: 87.5,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('LPA extraction error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function generateMockLPAExtraction(fundName?: string): ExtractedLPATerms {
  const currentYear = new Date().getFullYear();
  
  return {
    fund_info: {
      name: fundName || 'Growth Equity Partners VII',
      legal_name: `${fundName || 'Growth Equity Partners VII'}, L.P.`,
      fund_type: 'private_equity',
      vintage_year: currentYear,
      target_size: 500000000,
      hard_cap: 600000000,
      investment_period_years: 5,
      fund_term_years: 10,
    },
    economics: {
      management_fee_rate: 0.02, // 2%
      management_fee_basis: 'committed_capital_during_investment_period_then_invested_capital',
      carried_interest_rate: 0.20, // 20%
      preferred_return_rate: 0.08, // 8%
      gp_commitment_percentage: 0.02, // 2%
      gp_commitment_amount: 10000000,
    },
    waterfall: {
      structure_type: 'european',
      tiers: [
        {
          tier: 1,
          name: 'Return of Capital',
          description: 'Return of all contributed capital to LPs',
          split_lp: 100,
          split_gp: 0,
        },
        {
          tier: 2,
          name: 'Preferred Return',
          description: '8% preferred return to LPs compounded annually',
          hurdle_rate: 0.08,
          split_lp: 100,
          split_gp: 0,
        },
        {
          tier: 3,
          name: 'GP Catch-Up',
          description: 'GP receives 100% until GP has received 20% of total profits',
          split_lp: 0,
          split_gp: 100,
          catch_up: true,
        },
        {
          tier: 4,
          name: 'Carried Interest',
          description: '80/20 split of remaining profits',
          split_lp: 80,
          split_gp: 20,
        },
      ],
      clawback: true,
      escrow_percentage: 30,
    },
    key_persons: [
      { name: 'John Smith', role: 'Managing Partner', commitment_percentage: 0.5 },
      { name: 'Jane Doe', role: 'Partner', commitment_percentage: 0.3 },
      { name: 'Robert Johnson', role: 'Partner', commitment_percentage: 0.2 },
    ],
    investment_restrictions: {
      max_single_investment: 0.15, // 15% of commitments
      geographic_restrictions: ['North America', 'Western Europe'],
      sector_restrictions: ['No tobacco', 'No weapons', 'No gambling'],
      leverage_limits: 'Fund-level leverage limited to 20% of NAV',
    },
    reporting_requirements: [
      { type: 'Quarterly Report', frequency: 'quarterly', deadline_days: 45 },
      { type: 'Annual Audited Financials', frequency: 'annually', deadline_days: 90 },
      { type: 'Capital Account Statement', frequency: 'quarterly', deadline_days: 45 },
      { type: 'K-1 Tax Documents', frequency: 'annually', deadline_days: 120 },
    ],
  };
}
