import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PaymentRequest {
  recipientId: string;
  dealId: string;
  amount: number;
  currency: string;
  provider: string;
  rail: string;
  recipientName: string;
  bankName?: string;
  routingNumber?: string;
  accountNumber?: string;
}

interface DisbursementRequest {
  dealId: string;
  payments: PaymentRequest[];
}

// Simulated provider implementations (would connect to real APIs with keys)
async function executeMercuryPayment(payment: PaymentRequest): Promise<{
  success: boolean;
  paymentId: string;
  status: string;
  estimatedArrival: string;
  error?: string;
}> {
  // In production, this would call Mercury's API
  // const mercuryApiKey = Deno.env.get('MERCURY_API_KEY');
  
  console.log(`[Mercury] Initiating ${payment.rail} payment of $${payment.amount} to ${payment.recipientName}`);
  
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const estimatedArrival = payment.rail === 'wire' 
    ? new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString()
    : new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
  
  return {
    success: true,
    paymentId: `merc_${crypto.randomUUID().slice(0, 8)}`,
    status: 'initiated',
    estimatedArrival
  };
}

async function executeStripeTreasuryPayment(payment: PaymentRequest): Promise<{
  success: boolean;
  paymentId: string;
  status: string;
  estimatedArrival: string;
  error?: string;
}> {
  // In production, this would call Stripe Treasury's API
  // const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
  
  console.log(`[Stripe Treasury] Initiating instant payment of $${payment.amount} to ${payment.recipientName}`);
  
  await new Promise(resolve => setTimeout(resolve, 300));
  
  return {
    success: true,
    paymentId: `pi_${crypto.randomUUID().slice(0, 12)}`,
    status: 'processing',
    estimatedArrival: new Date(Date.now() + 30 * 60 * 1000).toISOString()
  };
}

async function executeWisePayment(payment: PaymentRequest): Promise<{
  success: boolean;
  paymentId: string;
  status: string;
  estimatedArrival: string;
  error?: string;
}> {
  // In production, this would call Wise's API
  // const wiseApiKey = Deno.env.get('WISE_API_KEY');
  
  console.log(`[Wise] Initiating international transfer of $${payment.amount} to ${payment.recipientName}`);
  
  await new Promise(resolve => setTimeout(resolve, 600));
  
  return {
    success: true,
    paymentId: `wise_${crypto.randomUUID().slice(0, 8)}`,
    status: 'initiated',
    estimatedArrival: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // ========== AUTHENTICATION CHECK ==========
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('No authorization header provided');
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized: No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create client with user's JWT to verify authentication
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
    
    if (authError || !user) {
      console.error('Authentication failed:', authError?.message);
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized: Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Authenticated user: ${user.id}`);

    // Parse request body
    const { dealId, payments } = await req.json() as DisbursementRequest;

    if (!dealId) {
      return new Response(
        JSON.stringify({ success: false, error: 'Bad request: dealId is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ========== AUTHORIZATION CHECK ==========
    // Verify user has finance or deal_admin role for this specific deal
    const { data: userRole, error: roleError } = await supabaseAuth
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('deal_id', dealId)
      .in('role', ['finance', 'deal_admin'])
      .maybeSingle();

    if (roleError) {
      console.error('Role check failed:', roleError.message);
      return new Response(
        JSON.stringify({ success: false, error: 'Authorization check failed' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!userRole) {
      console.error(`User ${user.id} does not have finance or deal_admin role for deal ${dealId}`);
      return new Response(
        JSON.stringify({ success: false, error: 'Forbidden: Insufficient permissions to execute disbursements' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`User ${user.id} authorized with role ${userRole.role} for deal ${dealId}`);

    // Use service role for database operations after authorization is confirmed
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log(`Starting disbursement for deal ${dealId} with ${payments.length} payments`);

    const results = [];
    
    for (const payment of payments) {
      let result;
      
      try {
        switch (payment.provider) {
          case 'mercury':
            result = await executeMercuryPayment(payment);
            break;
          case 'stripe_treasury':
            result = await executeStripeTreasuryPayment(payment);
            break;
          case 'wise':
            result = await executeWisePayment(payment);
            break;
          default:
            result = {
              success: false,
              paymentId: '',
              status: 'failed',
              estimatedArrival: '',
              error: `Unknown provider: ${payment.provider}`
            };
        }
        
        // Record payment in database with user who initiated it
        const { error: insertError } = await supabase
          .from('payments')
          .insert({
            deal_id: payment.dealId,
            recipient_id: payment.recipientId,
            amount: payment.amount,
            status: result.status,
            payment_method: `${payment.provider}:${payment.rail}`,
            reference_number: result.paymentId,
            notes: `Estimated arrival: ${result.estimatedArrival}`,
            created_by: user.id
          });

        if (insertError) {
          console.error('Error recording payment:', insertError);
        }

        // Log to audit trail
        await supabase
          .from('audit_log')
          .insert({
            user_id: user.id,
            deal_id: dealId,
            action_type: 'payment_initiated',
            action_description: `Initiated ${payment.provider} ${payment.rail} payment of $${payment.amount} to ${payment.recipientName}`,
            entity_type: 'payment',
            entity_id: payment.recipientId,
            metadata: {
              payment_id: result.paymentId,
              provider: payment.provider,
              rail: payment.rail,
              amount: payment.amount,
              recipient_name: payment.recipientName
            }
          });

        results.push({
          recipientId: payment.recipientId,
          recipientName: payment.recipientName,
          amount: payment.amount,
          provider: payment.provider,
          rail: payment.rail,
          ...result
        });
        
      } catch (error) {
        console.error(`Payment failed for ${payment.recipientName}:`, error);
        results.push({
          recipientId: payment.recipientId,
          recipientName: payment.recipientName,
          amount: payment.amount,
          provider: payment.provider,
          rail: payment.rail,
          success: false,
          paymentId: '',
          status: 'failed',
          estimatedArrival: '',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    const totalDisbursed = results.filter(r => r.success).reduce((sum, r) => sum + r.amount, 0);

    // Update deal status if all payments successful
    if (failed === 0) {
      await supabase
        .from('deals')
        .update({ status: 'executed' })
        .eq('id', dealId);
    }

    return new Response(
      JSON.stringify({
        success: failed === 0,
        summary: {
          total: payments.length,
          successful,
          failed,
          totalDisbursed
        },
        results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Disbursement error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
