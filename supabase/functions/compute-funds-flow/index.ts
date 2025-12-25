import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, dealId, spaText, lineItems } = await req.json();

    switch (action) {
      case 'extract_from_spa': {
        // Use Gemini to extract funds flow terms from SPA text
        const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
        if (!LOVABLE_API_KEY) {
          throw new Error('LOVABLE_API_KEY not configured');
        }

        const extractionPrompt = `You are a legal document analyzer specializing in M&A transactions. 
Extract the following from this Share Purchase Agreement text:

1. Total Purchase Price
2. Per Share Price (if applicable)
3. Escrow Amount and Percentage
4. Escrow Period (months)
5. Working Capital Target
6. Any holdbacks or reserves
7. Transaction expenses to be deducted
8. Debt payoff amounts
9. Earnout provisions (milestones, amounts, conditions)
10. Indemnification terms (cap, basket, survival period)

Return as JSON with this structure:
{
  "purchase_price": number,
  "per_share_price": number | null,
  "escrow_amount": number,
  "escrow_percentage": number,
  "escrow_period_months": number,
  "working_capital_target": number | null,
  "holdbacks": [{ "description": string, "amount": number }],
  "transaction_expenses": [{ "description": string, "amount": number }],
  "debt_payoffs": [{ "description": string, "amount": number }],
  "earnouts": [{ "milestone": string, "target_metric": string, "target_value": number, "payout": number }],
  "indemnification": { "cap": number, "basket_type": string, "basket_amount": number, "survival_months": number }
}

SPA Text:
${spaText}`;

        const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${LOVABLE_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash',
            messages: [
              { role: 'system', content: 'You are a legal document analyzer. Return only valid JSON.' },
              { role: 'user', content: extractionPrompt }
            ],
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('AI extraction error:', errorText);
          throw new Error('Failed to extract terms from SPA');
        }

        const aiData = await response.json();
        const extractedTerms = JSON.parse(aiData.choices[0].message.content);

        return new Response(JSON.stringify({ 
          success: true, 
          extractedTerms,
          message: 'SPA terms extracted successfully'
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'calculate_waterfall': {
        // Fetch deal data
        const { data: deal } = await supabase
          .from('deals')
          .select('*')
          .eq('id', dealId)
          .single();

        if (!deal) {
          throw new Error('Deal not found');
        }

        // Fetch waterfall tiers
        const { data: tiers } = await supabase
          .from('waterfall_tiers')
          .select('*')
          .eq('deal_id', dealId)
          .order('tier_order', { ascending: true });

        // Fetch recipients
        const { data: recipients } = await supabase
          .from('recipients')
          .select('*')
          .eq('deal_id', dealId);

        // Calculate waterfall distribution
        let remainingFunds = deal.total_consideration;
        const distributions: any[] = [];

        // Tier 1: Transaction Expenses
        const tier1 = tiers?.find(t => t.tier_order === 1);
        if (tier1) {
          remainingFunds -= tier1.amount || 0;
          distributions.push({
            tier: 1,
            name: 'Transaction Expenses',
            amount: tier1.amount || 0,
            remaining: remainingFunds
          });
        }

        // Tier 2: Debt Payoff
        const tier2 = tiers?.find(t => t.tier_order === 2);
        if (tier2) {
          remainingFunds -= tier2.amount || 0;
          distributions.push({
            tier: 2,
            name: 'Debt Payoff',
            amount: tier2.amount || 0,
            remaining: remainingFunds
          });
        }

        // Tier 3: Holdbacks (Escrow, Indemnity, etc.)
        const escrowAmount = deal.total_consideration * (deal.escrow_percentage || 0) / 100;
        remainingFunds -= escrowAmount;
        distributions.push({
          tier: 3,
          name: 'Escrow Holdback',
          amount: escrowAmount,
          remaining: remainingFunds
        });

        // Tier 4: Equity Distribution
        const recipientDistributions = recipients?.map(r => ({
          recipient_id: r.id,
          name: r.name,
          shares: r.shares,
          ownership_percentage: r.ownership_percentage,
          gross_amount: remainingFunds * (r.ownership_percentage || 0) / 100,
          withholding: 0, // Will be calculated by tax engine
          net_amount: remainingFunds * (r.ownership_percentage || 0) / 100
        }));

        distributions.push({
          tier: 4,
          name: 'Equity Distribution',
          amount: remainingFunds,
          recipients: recipientDistributions
        });

        return new Response(JSON.stringify({ 
          success: true,
          deal_id: dealId,
          total_consideration: deal.total_consideration,
          distributions,
          net_to_sellers: remainingFunds
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'create_funds_flow': {
        // Create a new Smart Funds Flow record
        const authHeader = req.headers.get('Authorization');
        const token = authHeader?.replace('Bearer ', '');
        
        const { data: { user } } = await supabase.auth.getUser(token);

        const { data: fundsFlow, error } = await supabase
          .from('smart_funds_flow')
          .insert({
            deal_id: dealId,
            status: 'draft',
            created_by: user?.id
          })
          .select()
          .single();

        if (error) throw error;

        // Insert line items if provided
        if (lineItems && lineItems.length > 0) {
          const lineItemsWithFlowId = lineItems.map((item: any, index: number) => ({
            ...item,
            funds_flow_id: fundsFlow.id,
            line_number: index + 1
          }));

          await supabase
            .from('funds_flow_line_items')
            .insert(lineItemsWithFlowId);
        }

        return new Response(JSON.stringify({ 
          success: true,
          fundsFlow,
          message: 'Funds flow created successfully'
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'approve_funds_flow': {
        const { fundsFlowId } = await req.json();
        const authHeader = req.headers.get('Authorization');
        const token = authHeader?.replace('Bearer ', '');
        
        const { data: { user } } = await supabase.auth.getUser(token);

        const { data, error } = await supabase
          .from('smart_funds_flow')
          .update({
            status: 'approved',
            approved_by: user?.id,
            approved_at: new Date().toISOString()
          })
          .eq('id', fundsFlowId)
          .select()
          .single();

        if (error) throw error;

        // Log to audit
        await supabase.from('audit_log').insert({
          user_id: user?.id,
          action_type: 'funds_flow_approved',
          action_description: `Funds flow approved for deal`,
          entity_type: 'smart_funds_flow',
          entity_id: fundsFlowId
        });

        return new Response(JSON.stringify({ 
          success: true,
          data,
          message: 'Funds flow approved'
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error('Compute funds flow error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
