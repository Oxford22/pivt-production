import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import Stripe from 'https://esm.sh/stripe@14.14.0?target=deno';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, stripe-signature',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    
    if (!stripeKey || !webhookSecret) {
      throw new Error('Stripe not configured');
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: '2023-10-16',
      httpClient: Stripe.createFetchHttpClient(),
    });

    const signature = req.headers.get('stripe-signature');
    if (!signature) {
      throw new Error('No signature');
    }

    const body = await req.text();
    
    let event: Stripe.Event;
    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      return new Response(JSON.stringify({ error: 'Invalid signature' }), { status: 400 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const metadata = session.metadata || {};

        if (metadata.checkout_type === 'per_deal' && metadata.deal_id) {
          // Mark deal as paid
          await supabase
            .from('smb_deals')
            .update({
              payment_status: 'paid',
              payment_type: 'per_deal',
              stripe_payment_id: session.payment_intent as string,
              updated_at: new Date().toISOString()
            })
            .eq('id', metadata.deal_id);

          // Send confirmation email
          await supabase.functions.invoke('smb-send-email', {
            body: {
              type: 'payment_confirmation',
              deal_id: metadata.deal_id,
              user_id: metadata.user_id
            }
          });
        } else if (metadata.checkout_type === 'subscription' && metadata.user_id) {
          // Update user subscription status
          await supabase
            .from('smb_profiles')
            .update({
              subscription_status: 'active',
              subscription_id: session.subscription as string,
              subscription_started_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('id', metadata.user_id);

          // Mark all pending deals as paid
          await supabase
            .from('smb_deals')
            .update({
              payment_status: 'paid',
              payment_type: 'subscription',
              updated_at: new Date().toISOString()
            })
            .eq('user_id', metadata.user_id)
            .eq('payment_status', 'pending');
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        
        // Find user by subscription ID
        const { data: profile } = await supabase
          .from('smb_profiles')
          .select('*')
          .eq('subscription_id', subscription.id)
          .single();

        if (profile) {
          await supabase
            .from('smb_profiles')
            .update({
              subscription_status: subscription.status,
              updated_at: new Date().toISOString()
            })
            .eq('id', profile.id);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        
        // Find user by subscription ID
        const { data: profile } = await supabase
          .from('smb_profiles')
          .select('*')
          .eq('subscription_id', subscription.id)
          .single();

        if (profile) {
          await supabase
            .from('smb_profiles')
            .update({
              subscription_status: 'cancelled',
              subscription_ended_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('id', profile.id);
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        
        if (invoice.subscription) {
          const { data: profile } = await supabase
            .from('smb_profiles')
            .select('*')
            .eq('subscription_id', invoice.subscription as string)
            .single();

          if (profile) {
            // Send payment failed email
            await supabase.functions.invoke('smb-send-email', {
              body: {
                type: 'payment_failed',
                user_id: profile.id
              }
            });
          }
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new Response(
      JSON.stringify({ received: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Webhook error:', error);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
