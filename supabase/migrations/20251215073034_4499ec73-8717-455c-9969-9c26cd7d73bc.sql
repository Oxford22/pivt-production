-- Payment Workflow Saga State Machine
-- Tracks payment lifecycle with compensating transactions

CREATE TYPE payment_workflow_state AS ENUM (
  'pending',
  'ofac_screening',
  'ofac_cleared',
  'tax_withholding',
  'tax_calculated',
  'wire_initiated',
  'wire_pending',
  'wire_confirmed',
  'ledger_updated',
  'completed',
  'failed',
  'compensation_needed',
  'compensated'
);

-- Main workflow table
CREATE TABLE public.payment_workflows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID REFERENCES public.deals(id),
  recipient_id UUID REFERENCES public.recipients(id),
  payment_id UUID REFERENCES public.payments(id),
  
  -- State machine
  state payment_workflow_state NOT NULL DEFAULT 'pending',
  state_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  
  -- Idempotency
  idempotency_key TEXT UNIQUE NOT NULL,
  
  -- Amounts
  gross_amount NUMERIC NOT NULL,
  net_amount NUMERIC,
  withholding_amount NUMERIC DEFAULT 0,
  
  -- External references
  wire_reference TEXT,
  bank_confirmation_id TEXT,
  modern_treasury_id TEXT,
  
  -- Error handling
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  last_error TEXT,
  
  -- Compensation tracking
  compensation_needed BOOLEAN DEFAULT FALSE,
  compensation_action TEXT,
  compensated_at TIMESTAMPTZ,
  
  -- Timing
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  timeout_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workflow step log (detailed audit trail)
CREATE TABLE public.payment_workflow_steps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id UUID NOT NULL REFERENCES public.payment_workflows(id) ON DELETE CASCADE,
  
  step_name TEXT NOT NULL,
  step_order INTEGER NOT NULL,
  
  -- Execution details
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_ms INTEGER,
  
  -- Input/Output
  input_data JSONB,
  output_data JSONB,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending', -- pending, running, completed, failed, skipped
  error_message TEXT,
  
  -- Compensation
  is_compensatable BOOLEAN DEFAULT FALSE,
  compensation_executed BOOLEAN DEFAULT FALSE,
  compensation_data JSONB
);

-- Webhook events for async payment updates
CREATE TABLE public.payment_webhook_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Source
  provider TEXT NOT NULL, -- modern_treasury, jpmorgan, stripe
  event_type TEXT NOT NULL,
  event_id TEXT UNIQUE NOT NULL,
  
  -- Payload
  payload JSONB NOT NULL,
  signature TEXT,
  
  -- Processing
  processed BOOLEAN DEFAULT FALSE,
  processed_at TIMESTAMPTZ,
  workflow_id UUID REFERENCES public.payment_workflows(id),
  
  -- Errors
  processing_error TEXT,
  retry_count INTEGER DEFAULT 0,
  
  received_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_payment_workflows_deal ON public.payment_workflows(deal_id);
CREATE INDEX idx_payment_workflows_state ON public.payment_workflows(state);
CREATE INDEX idx_payment_workflows_idempotency ON public.payment_workflows(idempotency_key);
CREATE INDEX idx_workflow_steps_workflow ON public.payment_workflow_steps(workflow_id);
CREATE INDEX idx_webhook_events_unprocessed ON public.payment_webhook_events(processed) WHERE processed = FALSE;

-- Enable RLS
ALTER TABLE public.payment_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Finance can manage payment workflows"
  ON public.payment_workflows FOR ALL
  USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR 
    has_deal_role(auth.uid(), deal_id, 'finance'::app_role)
  );

CREATE POLICY "Users can view payment workflows for their deals"
  ON public.payment_workflows FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.deal_id = payment_workflows.deal_id
    )
  );

CREATE POLICY "Finance can view workflow steps"
  ON public.payment_workflow_steps FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM payment_workflows pw
      JOIN user_roles ur ON ur.deal_id = pw.deal_id
      WHERE pw.id = payment_workflow_steps.workflow_id
      AND ur.user_id = auth.uid()
    )
  );

CREATE POLICY "System can manage workflow steps"
  ON public.payment_workflow_steps FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "System can manage webhook events"
  ON public.payment_webhook_events FOR ALL
  USING (true)
  WITH CHECK (true);

-- Triggers
CREATE TRIGGER update_payment_workflows_updated_at
  BEFORE UPDATE ON public.payment_workflows
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
