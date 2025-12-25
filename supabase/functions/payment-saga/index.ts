import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// TYPES
// ============================================

type WorkflowState = 
  | 'pending'
  | 'ofac_screening'
  | 'ofac_cleared'
  | 'tax_withholding'
  | 'tax_calculated'
  | 'wire_initiated'
  | 'wire_pending'
  | 'wire_confirmed'
  | 'ledger_updated'
  | 'completed'
  | 'failed'
  | 'compensation_needed'
  | 'compensated';

interface SagaContext {
  supabase: any;
  workflowId: string;
  dealId: string;
  recipientId: string;
  paymentId?: string;
  grossAmount: number;
  netAmount?: number;
  withholdingAmount?: number;
  wireReference?: string;
  modernTreasuryId?: string;
}

interface StepResult {
  success: boolean;
  data?: Record<string, any>;
  error?: string;
  shouldRetry?: boolean;
}

// ============================================
// SAGA STEPS
// ============================================

async function executeOFACScreening(ctx: SagaContext): Promise<StepResult> {
  console.log(`[saga] OFAC screening for recipient ${ctx.recipientId}`);
  
  try {
    const { data: recipient } = await ctx.supabase
      .from('recipients')
      .select('name, email')
      .eq('id', ctx.recipientId)
      .single();

    if (!recipient) {
      return { success: false, error: 'Recipient not found', shouldRetry: false };
    }

    // Check existing OFAC results (within 24h)
    const { data: existingScreen } = await ctx.supabase
      .from('ofac_screening_results')
      .select('id, screened_at')
      .eq('recipient_id', ctx.recipientId)
      .eq('review_status', 'cleared')
      .order('screened_at', { ascending: false })
      .limit(1);

    if (existingScreen && existingScreen.length > 0) {
      const screenDate = new Date(existingScreen[0].screened_at);
      const daysSince = (Date.now() - screenDate.getTime()) / (1000 * 60 * 60 * 24);
      
      if (daysSince < 1) {
        return {
          success: true,
          data: { cached: true, screeningId: existingScreen[0].id, status: 'cleared' },
        };
      }
    }

    // For demo, simulate OFAC check passing
    const screeningId = crypto.randomUUID();
    await ctx.supabase.from('ofac_screening_results').insert({
      id: screeningId,
      deal_id: ctx.dealId,
      recipient_id: ctx.recipientId,
      screen_type: 'payment',
      screened_name: recipient.name,
      match_found: false,
      review_status: 'cleared',
    });

    return {
      success: true,
      data: { screeningId, status: 'cleared', matchScore: 0 },
    };
  } catch (err: any) {
    console.error('[saga] OFAC screening error:', err);
    return { success: false, error: err.message, shouldRetry: true };
  }
}

async function executeTaxWithholding(ctx: SagaContext): Promise<StepResult> {
  console.log(`[saga] Tax withholding for recipient ${ctx.recipientId}`);
  
  try {
    // Simplified tax calculation (would call tax-withholding-engine in production)
    const withholdingRate = 0; // Default no withholding for demo
    const withholdingAmount = ctx.grossAmount * withholdingRate;
    const netAmount = ctx.grossAmount - withholdingAmount;

    ctx.withholdingAmount = withholdingAmount;
    ctx.netAmount = netAmount;

    return {
      success: true,
      data: { grossAmount: ctx.grossAmount, withholdingAmount, netAmount },
    };
  } catch (err: any) {
    console.error('[saga] Tax withholding error:', err);
    return { success: false, error: err.message, shouldRetry: true };
  }
}

async function executeWireInitiation(ctx: SagaContext): Promise<StepResult> {
  console.log(`[saga] Wire initiation for ${ctx.netAmount || ctx.grossAmount}`);
  
  try {
    const { data: kycData } = await ctx.supabase
      .from('kyc_data')
      .select('bank_name, account_number, routing_number')
      .eq('recipient_id', ctx.recipientId)
      .single();

    if (!kycData) {
      return { success: false, error: 'Missing bank details', shouldRetry: false };
    }

    const wireReference = `PIVT-${ctx.dealId.slice(0, 8)}-${Date.now()}`;
    const modernTreasuryId = `mt_${crypto.randomUUID().slice(0, 12)}`;
    
    ctx.wireReference = wireReference;
    ctx.modernTreasuryId = modernTreasuryId;

    await ctx.supabase.from('jpmorgan_wire_requests').insert({
      deal_id: ctx.dealId,
      payment_id: ctx.paymentId,
      amount: ctx.netAmount || ctx.grossAmount,
      beneficiary_name: kycData.bank_name || 'Unknown',
      beneficiary_account: kycData.account_number || '',
      beneficiary_bank_code: kycData.routing_number,
      status: 'pending',
      wire_type: 'domestic',
      jpm_reference_id: wireReference,
    });

    return {
      success: true,
      data: { wireReference, modernTreasuryId, amount: ctx.netAmount || ctx.grossAmount },
    };
  } catch (err: any) {
    console.error('[saga] Wire initiation error:', err);
    return { success: false, error: err.message, shouldRetry: true };
  }
}

async function executeWireConfirmation(ctx: SagaContext): Promise<StepResult> {
  console.log(`[saga] Wire confirmation for ${ctx.wireReference}`);
  
  try {
    if (!ctx.wireReference) {
      return { success: false, error: 'No wire reference', shouldRetry: false };
    }

    // Simulate confirmation
    await ctx.supabase
      .from('jpmorgan_wire_requests')
      .update({ status: 'confirmed' })
      .eq('jpm_reference_id', ctx.wireReference);

    return {
      success: true,
      data: { wireReference: ctx.wireReference, status: 'confirmed' },
    };
  } catch (err: any) {
    console.error('[saga] Wire confirmation error:', err);
    return { success: false, error: err.message, shouldRetry: true };
  }
}

async function executeLedgerUpdate(ctx: SagaContext): Promise<StepResult> {
  console.log(`[saga] Ledger update for payment ${ctx.paymentId}`);
  
  try {
    if (ctx.paymentId) {
      await ctx.supabase
        .from('payments')
        .update({
          status: 'completed',
          reference_number: ctx.wireReference,
          notes: `Saga workflow. MT: ${ctx.modernTreasuryId}`,
        })
        .eq('id', ctx.paymentId);
    }

    return {
      success: true,
      data: { paymentId: ctx.paymentId, ledgerUpdated: true },
    };
  } catch (err: any) {
    console.error('[saga] Ledger update error:', err);
    return { success: false, error: err.message, shouldRetry: true };
  }
}

// ============================================
// SAGA ORCHESTRATOR
// ============================================

const SAGA_STEPS = [
  { name: 'ofac_screening', order: 1, execute: executeOFACScreening, nextState: 'ofac_cleared' as WorkflowState },
  { name: 'tax_withholding', order: 2, execute: executeTaxWithholding, nextState: 'tax_calculated' as WorkflowState },
  { name: 'wire_initiation', order: 3, execute: executeWireInitiation, nextState: 'wire_pending' as WorkflowState },
  { name: 'wire_confirmation', order: 4, execute: executeWireConfirmation, nextState: 'wire_confirmed' as WorkflowState },
  { name: 'ledger_update', order: 5, execute: executeLedgerUpdate, nextState: 'completed' as WorkflowState },
];

async function runSaga(ctx: SagaContext, startFromStep = 0) {
  const completedSteps: string[] = [];
  let currentState: WorkflowState = 'pending';

  for (let i = startFromStep; i < SAGA_STEPS.length; i++) {
    const step = SAGA_STEPS[i];
    console.log(`[saga] Step ${step.order}: ${step.name}`);

    const stepStartTime = Date.now();
    
    // Create step record
    const { data: stepRecord } = await ctx.supabase
      .from('payment_workflow_steps')
      .insert({
        workflow_id: ctx.workflowId,
        step_name: step.name,
        step_order: step.order,
        status: 'running',
        input_data: { grossAmount: ctx.grossAmount, netAmount: ctx.netAmount },
      })
      .select('id')
      .single();

    const result = await step.execute(ctx);
    const duration = Date.now() - stepStartTime;

    // Update step
    if (stepRecord) {
      await ctx.supabase
        .from('payment_workflow_steps')
        .update({
          status: result.success ? 'completed' : 'failed',
          completed_at: new Date().toISOString(),
          duration_ms: duration,
          output_data: result.data,
          error_message: result.error,
        })
        .eq('id', stepRecord.id);
    }

    if (!result.success) {
      currentState = result.shouldRetry ? 'failed' : 'compensation_needed';
      
      await ctx.supabase
        .from('payment_workflows')
        .update({
          state: currentState,
          last_error: result.error,
          compensation_needed: !result.shouldRetry,
        })
        .eq('id', ctx.workflowId);

      return { success: false, finalState: currentState, completedSteps, error: result.error };
    }

    completedSteps.push(step.name);
    currentState = step.nextState;

    await ctx.supabase
      .from('payment_workflows')
      .update({
        state: currentState,
        net_amount: ctx.netAmount,
        withholding_amount: ctx.withholdingAmount,
        wire_reference: ctx.wireReference,
        modern_treasury_id: ctx.modernTreasuryId,
      })
      .eq('id', ctx.workflowId);
  }

  await ctx.supabase
    .from('payment_workflows')
    .update({ state: 'completed', completed_at: new Date().toISOString() })
    .eq('id', ctx.workflowId);

  return { success: true, finalState: 'completed' as WorkflowState, completedSteps };
}

// ============================================
// MAIN HANDLER
// ============================================

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { global: { headers: { Authorization: authHeader || '' } } }
    );

    const { action, ...params } = await req.json();
    console.log(`[payment-saga] Action: ${action}`);

    switch (action) {
      case 'start': {
        const { dealId, recipientId, paymentId, grossAmount, idempotencyKey } = params;

        if (!dealId || !recipientId || !grossAmount) {
          return new Response(
            JSON.stringify({ error: 'Missing required parameters' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const finalKey = idempotencyKey || `${dealId}-${recipientId}-${Date.now()}`;

        // Check existing
        const { data: existing } = await supabase
          .from('payment_workflows')
          .select('*')
          .eq('idempotency_key', finalKey)
          .single();

        if (existing) {
          return new Response(
            JSON.stringify({ message: 'Workflow exists', workflow: existing }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Create workflow
        const { data: workflow, error: createError } = await supabase
          .from('payment_workflows')
          .insert({
            deal_id: dealId,
            recipient_id: recipientId,
            payment_id: paymentId,
            gross_amount: grossAmount,
            idempotency_key: finalKey,
            state: 'pending',
          })
          .select()
          .single();

        if (createError) throw createError;

        const ctx: SagaContext = {
          supabase,
          workflowId: workflow.id,
          dealId,
          recipientId,
          paymentId,
          grossAmount,
        };

        const result = await runSaga(ctx);

        return new Response(
          JSON.stringify({ workflowId: workflow.id, ...result }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'resume': {
        const { workflowId } = params;

        const { data: workflow, error } = await supabase
          .from('payment_workflows')
          .select('*')
          .eq('id', workflowId)
          .single();

        if (error || !workflow) {
          return new Response(
            JSON.stringify({ error: 'Workflow not found' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { data: completedSteps } = await supabase
          .from('payment_workflow_steps')
          .select('step_order')
          .eq('workflow_id', workflowId)
          .eq('status', 'completed')
          .order('step_order', { ascending: false })
          .limit(1);

        const startFrom = completedSteps?.length ? completedSteps[0].step_order : 0;

        const ctx: SagaContext = {
          supabase,
          workflowId,
          dealId: workflow.deal_id,
          recipientId: workflow.recipient_id,
          paymentId: workflow.payment_id,
          grossAmount: Number(workflow.gross_amount),
          netAmount: workflow.net_amount ? Number(workflow.net_amount) : undefined,
          wireReference: workflow.wire_reference,
          modernTreasuryId: workflow.modern_treasury_id,
        };

        const result = await runSaga(ctx, startFrom);

        return new Response(
          JSON.stringify({ workflowId, ...result }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'status': {
        const { workflowId } = params;

        const { data: workflow, error } = await supabase
          .from('payment_workflows')
          .select('*')
          .eq('id', workflowId)
          .single();

        if (error) throw error;

        const { data: steps } = await supabase
          .from('payment_workflow_steps')
          .select('*')
          .eq('workflow_id', workflowId)
          .order('step_order');

        return new Response(
          JSON.stringify({ ...workflow, steps }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error: any) {
    console.error('[payment-saga] Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
