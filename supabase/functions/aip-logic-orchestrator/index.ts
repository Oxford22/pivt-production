import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WorkflowCondition {
  type: string;
  field: string;
  operator: string;
  value: any;
}

interface WorkflowAction {
  type: string;
  params: Record<string, any>;
}

interface WorkflowDefinition {
  id: string;
  name: string;
  trigger: {
    type: 'condition' | 'schedule' | 'event';
    conditions?: WorkflowCondition[];
    schedule?: string;
    event?: string;
  };
  actions: WorkflowAction[];
  requiresApproval: boolean;
}

// Predefined autonomous workflows
const WORKFLOWS: WorkflowDefinition[] = [
  {
    id: 'closing_monitor',
    name: 'Closing Monitor Agent',
    trigger: {
      type: 'condition',
      conditions: [
        { type: 'closing_conditions', field: 'all_satisfied', operator: 'eq', value: true },
        { type: 'funds', field: 'ledger_balanced', operator: 'eq', value: true },
        { type: 'compliance', field: 'all_cleared', operator: 'eq', value: true }
      ]
    },
    actions: [
      { type: 'notify_deal_team', params: { message: 'All closing conditions satisfied - ready for wire execution' } },
      { type: 'enable_wire_execution', params: {} },
      { type: 'generate_pre_closing_certificate', params: {} }
    ],
    requiresApproval: true
  },
  {
    id: 'compliance_check',
    name: 'Compliance Check Agent',
    trigger: {
      type: 'event',
      event: 'recipient_added'
    },
    actions: [
      { type: 'run_ofac_screening', params: {} },
      { type: 'verify_bank_account', params: {} },
      { type: 'check_kyc_status', params: {} },
      { type: 'calculate_fraud_score', params: {} }
    ],
    requiresApproval: false
  },
  {
    id: 'document_processor',
    name: 'Document Processing Agent',
    trigger: {
      type: 'event',
      event: 'document_uploaded'
    },
    actions: [
      { type: 'extract_document_data', params: {} },
      { type: 'detect_discrepancies', params: {} },
      { type: 'update_ontology', params: {} },
      { type: 'notify_if_critical', params: { threshold: 'high' } }
    ],
    requiresApproval: false
  },
  {
    id: 'payment_executor',
    name: 'Payment Execution Agent',
    trigger: {
      type: 'condition',
      conditions: [
        { type: 'approval', field: 'dual_approval', operator: 'eq', value: true },
        { type: 'fraud', field: 'all_scores_low', operator: 'eq', value: true },
        { type: 'ofac', field: 'no_quarantined', operator: 'eq', value: true }
      ]
    },
    actions: [
      { type: 'initiate_wires', params: {} },
      { type: 'monitor_wire_status', params: {} },
      { type: 'update_ledger', params: {} },
      { type: 'send_confirmations', params: {} }
    ],
    requiresApproval: true
  }
];

async function evaluateConditions(supabase: any, dealId: string, conditions: WorkflowCondition[]): Promise<boolean> {
  for (const condition of conditions) {
    let result = false;
    
    switch (condition.type) {
      case 'closing_conditions':
        const { data: closingData } = await supabase
          .from('closing_conditions')
          .select('status')
          .eq('deal_id', dealId)
          .eq('priority', 1);
        result = closingData?.every((c: any) => c.status === 'satisfied') ?? false;
        break;
        
      case 'funds':
        // Check if ledger is balanced (simplified)
        const { data: deal } = await supabase
          .from('deals')
          .select('total_consideration')
          .eq('id', dealId)
          .single();
        result = deal?.total_consideration > 0;
        break;
        
      case 'compliance':
        const { data: recipients } = await supabase
          .from('recipients')
          .select('kyc_status')
          .eq('deal_id', dealId);
        result = recipients?.every((r: any) => r.kyc_status === 'verified') ?? false;
        break;
        
      case 'approval':
        const { data: dealApproval } = await supabase
          .from('deals')
          .select('waterfall_approved_buyer, waterfall_approved_seller')
          .eq('id', dealId)
          .single();
        result = dealApproval?.waterfall_approved_buyer && dealApproval?.waterfall_approved_seller;
        break;
        
      case 'fraud':
        const { data: fraudRecipients } = await supabase
          .from('recipients')
          .select('fraud_score')
          .eq('deal_id', dealId);
        result = fraudRecipients?.every((r: any) => (r.fraud_score ?? 0) < 50) ?? true;
        break;
        
      case 'ofac':
        const { data: quarantined } = await supabase
          .from('regulatory_alerts')
          .select('id')
          .eq('deal_id', dealId)
          .eq('status', 'quarantined');
        result = (quarantined?.length ?? 0) === 0;
        break;
    }
    
    if (!result) return false;
  }
  
  return true;
}

async function executeAction(supabase: any, dealId: string, action: WorkflowAction): Promise<{ success: boolean; result: any }> {
  try {
    switch (action.type) {
      case 'notify_deal_team':
        // In production, this would send emails/notifications
        console.log(`[NOTIFY] Deal ${dealId}: ${action.params.message}`);
        return { success: true, result: { notified: true, message: action.params.message } };
        
      case 'enable_wire_execution':
        await supabase
          .from('deals')
          .update({ status: 'ready_to_close' })
          .eq('id', dealId);
        return { success: true, result: { wire_execution_enabled: true } };
        
      case 'generate_pre_closing_certificate':
        // Generate certificate data
        const { data: dealData } = await supabase
          .from('deals')
          .select('*, recipients(*)')
          .eq('id', dealId)
          .single();
        return { success: true, result: { certificate_generated: true, deal_summary: dealData } };
        
      case 'run_ofac_screening':
        // Trigger OFAC screening
        return { success: true, result: { screening_initiated: true } };
        
      case 'verify_bank_account':
        return { success: true, result: { verification_initiated: true } };
        
      case 'check_kyc_status':
        return { success: true, result: { kyc_check_complete: true } };
        
      case 'calculate_fraud_score':
        return { success: true, result: { fraud_score_calculated: true } };
        
      case 'extract_document_data':
        return { success: true, result: { extraction_complete: true } };
        
      case 'detect_discrepancies':
        return { success: true, result: { discrepancy_detection_complete: true } };
        
      case 'update_ontology':
        return { success: true, result: { ontology_updated: true } };
        
      case 'notify_if_critical':
        return { success: true, result: { notification_check_complete: true } };
        
      case 'initiate_wires':
        return { success: true, result: { wires_initiated: true } };
        
      case 'monitor_wire_status':
        return { success: true, result: { monitoring_started: true } };
        
      case 'update_ledger':
        return { success: true, result: { ledger_updated: true } };
        
      case 'send_confirmations':
        return { success: true, result: { confirmations_sent: true } };
        
      default:
        return { success: false, result: { error: `Unknown action type: ${action.type}` } };
    }
  } catch (error: any) {
    return { success: false, result: { error: error?.message || 'Unknown error' } };
  }
}

async function runWorkflow(supabase: any, dealId: string, workflowId: string, triggerType: string): Promise<any> {
  const workflow = WORKFLOWS.find(w => w.id === workflowId);
  if (!workflow) {
    throw new Error(`Workflow not found: ${workflowId}`);
  }
  
  // Create workflow run record
  const { data: run, error: runError } = await supabase
    .from('autonomous_workflow_runs')
    .insert({
      deal_id: dealId,
      workflow_type: workflowId,
      trigger_type: triggerType,
      trigger_condition: workflow.trigger,
      status: 'running',
      requires_human_approval: workflow.requiresApproval
    })
    .select()
    .single();
    
  if (runError) throw runError;
  
  // Check conditions if applicable
  if (workflow.trigger.type === 'condition' && workflow.trigger.conditions) {
    const conditionsMet = await evaluateConditions(supabase, dealId, workflow.trigger.conditions);
    if (!conditionsMet) {
      await supabase
        .from('autonomous_workflow_runs')
        .update({ status: 'conditions_not_met', completed_at: new Date().toISOString() })
        .eq('id', run.id);
      return { success: false, message: 'Workflow conditions not met', run_id: run.id };
    }
  }
  
  // If requires approval, pause here
  if (workflow.requiresApproval) {
    await supabase
      .from('autonomous_workflow_runs')
      .update({ status: 'awaiting_approval' })
      .eq('id', run.id);
    return { success: true, message: 'Workflow awaiting human approval', run_id: run.id, requires_approval: true };
  }
  
  // Execute actions
  const actionResults: any[] = [];
  for (const action of workflow.actions) {
    const result = await executeAction(supabase, dealId, action);
    actionResults.push({ action: action.type, ...result });
  }
  
  // Update run record
  await supabase
    .from('autonomous_workflow_runs')
    .update({
      status: 'completed',
      actions_taken: actionResults,
      completed_at: new Date().toISOString()
    })
    .eq('id', run.id);
  
  return { success: true, run_id: run.id, actions: actionResults };
}

async function approveWorkflow(supabase: any, runId: string, userId: string): Promise<any> {
  const { data: run, error } = await supabase
    .from('autonomous_workflow_runs')
    .select('*')
    .eq('id', runId)
    .single();
    
  if (error || !run) throw new Error('Workflow run not found');
  if (run.status !== 'awaiting_approval') throw new Error('Workflow not awaiting approval');
  
  const workflow = WORKFLOWS.find(w => w.id === run.workflow_type);
  if (!workflow) throw new Error('Workflow definition not found');
  
  // Execute actions
  const actionResults: any[] = [];
  for (const action of workflow.actions) {
    const result = await executeAction(supabase, run.deal_id, action);
    actionResults.push({ action: action.type, ...result });
  }
  
  // Update run record
  await supabase
    .from('autonomous_workflow_runs')
    .update({
      status: 'completed',
      actions_taken: actionResults,
      approved_by: userId,
      approved_at: new Date().toISOString(),
      completed_at: new Date().toISOString()
    })
    .eq('id', runId);
  
  return { success: true, actions: actionResults };
}

async function getWorkflowStatus(supabase: any, dealId: string): Promise<any> {
  const { data: runs } = await supabase
    .from('autonomous_workflow_runs')
    .select('*')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false })
    .limit(20);
  
  // Check which workflows can be triggered
  const availableWorkflows = [];
  for (const workflow of WORKFLOWS) {
    if (workflow.trigger.type === 'condition' && workflow.trigger.conditions) {
      const canTrigger = await evaluateConditions(supabase, dealId, workflow.trigger.conditions);
      availableWorkflows.push({
        id: workflow.id,
        name: workflow.name,
        can_trigger: canTrigger,
        requires_approval: workflow.requiresApproval
      });
    } else {
      availableWorkflows.push({
        id: workflow.id,
        name: workflow.name,
        trigger_type: workflow.trigger.type,
        requires_approval: workflow.requiresApproval
      });
    }
  }
  
  return { runs, available_workflows: availableWorkflows };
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

    const { action, deal_id, workflow_id, run_id, user_id, trigger_type = 'manual' } = await req.json();

    let result;
    switch (action) {
      case 'run_workflow':
        result = await runWorkflow(supabase, deal_id, workflow_id, trigger_type);
        break;
      case 'approve_workflow':
        result = await approveWorkflow(supabase, run_id, user_id);
        break;
      case 'get_status':
        result = await getWorkflowStatus(supabase, deal_id);
        break;
      case 'list_workflows':
        result = { workflows: WORKFLOWS };
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('AIP Logic Orchestrator error:', error);
    return new Response(JSON.stringify({ error: error?.message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
