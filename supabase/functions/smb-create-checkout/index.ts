import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import Stripe from 'https://esm.sh/stripe@14.14.0?target=deno';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { deal_id, checkout_type, success_url, cancel_url } = await req.json();
    
    if (!deal_id || !checkout_type) {
      throw new Error('deal_id and checkout_type are required');
    }

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    if (!stripeKey) {
      throw new Error('Stripe not configured');
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: '2023-10-16',
      httpClient: Stripe.createFetchHttpClient(),
    });

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get deal
    const { data: deal, error: dealError } = await supabase
      .from('smb_deals')
      .select('*, smb_profiles!inner(*)')
      .eq('id', deal_id)
      .single();

    if (dealError || !deal) {
      throw new Error('Deal not found');
    }

    // Check if first deal is free
    const { count: dealCount } = await supabase
      .from('smb_deals')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', deal.user_id)
      .eq('payment_status', 'paid');

    const isFirstDeal = (dealCount || 0) === 0;

    if (isFirstDeal && checkout_type === 'per_deal') {
      // First deal is free - mark as paid and return
      await supabase
        .from('smb_deals')
        .update({
          payment_status: 'paid',
          payment_type: 'free_trial',
          updated_at: new Date().toISOString()
        })
        .eq('id', deal_id);

      return new Response(
        JSON.stringify({
          success: true,
          free_trial: true,
          message: 'First deal is free! You can now generate wire instructions.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Stripe checkout session
    let session;

    if (checkout_type === 'per_deal') {
      // One-time payment for this deal
      session = await stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: `PIVT Deal Verification - ${deal.name}`,
                description: 'Cross-validation, issue detection, and wire instruction generation',
              },
              unit_amount: 49900, // $499.00
            },
            quantity: 1,
          },
        ],
        metadata: {
          deal_id,
          user_id: deal.user_id,
          checkout_type: 'per_deal',
        },
        customer_email: deal.smb_profiles?.email,
        success_url: success_url || `${req.headers.get('origin')}/smb/deal/${deal_id}?payment=success`,
        cancel_url: cancel_url || `${req.headers.get('origin')}/smb/deal/${deal_id}?payment=cancelled`,
      });
    } else if (checkout_type === 'subscription') {
      // Monthly subscription
      session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: 'PIVT Pro - Unlimited Deals',
                description: 'Unlimited deal verifications per month',
              },
              unit_amount: 49900, // $499.00/month
              recurring: {
                interval: 'month',
              },
            },
            quantity: 1,
          },
        ],
        metadata: {
          user_id: deal.user_id,
          checkout_type: 'subscription',
        },
        customer_email: deal.smb_profiles?.email,
        success_url: success_url || `${req.headers.get('origin')}/smb/dashboard?subscription=success`,
        cancel_url: cancel_url || `${req.headers.get('origin')}/smb/dashboard?subscription=cancelled`,
      });
    } else {
      throw new Error('Invalid checkout_type. Must be "per_deal" or "subscription"');
    }

    return new Response(
      JSON.stringify({
        success: true,
        checkout_url: session.url,
        session_id: session.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Checkout error:', error);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
