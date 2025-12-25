-- =====================================================
-- PIVT MUSK-SPEED: Pre-Staged Payment Rails
-- Target: Same-day payment execution (vs 1-3 days)
-- =====================================================

-- Payment rails (bank connections)
CREATE TABLE IF NOT EXISTS payment_rails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id UUID NOT NULL REFERENCES verified_entities(id) ON DELETE CASCADE,
  
  -- Bank identification
  bank_name TEXT NOT NULL,
  bank_routing_number TEXT, -- Stored encrypted in production
  account_number_last_four TEXT, -- Only last 4 for display
  account_type TEXT CHECK (account_type IN ('checking', 'savings', 'money_market')),
  
  -- Plaid integration
  plaid_access_token_encrypted TEXT, -- Encrypted
  plaid_account_id TEXT,
  plaid_item_id TEXT,
  
  -- Verification status
  verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN (
    'pending',           -- Not yet verified
    'micro_deposit',     -- Micro-deposit verification in progress
    'instant_verified',  -- Instantly verified via Plaid
    'manual_verified',   -- Manually verified
    'failed',           -- Verification failed
    'expired'           -- Verification expired
  )),
  verified_at TIMESTAMPTZ,
  verification_method TEXT, -- 'plaid_instant', 'micro_deposit', 'manual'
  
  -- Capabilities (what this account can do)
  supports_ach BOOLEAN DEFAULT true,
  supports_same_day_ach BOOLEAN DEFAULT false,
  supports_wire BOOLEAN DEFAULT false,
  supports_rtp BOOLEAN DEFAULT false, -- Real-time payments
  
  -- Limits
  daily_limit DECIMAL(15,2) DEFAULT 100000,
  per_transaction_limit DECIMAL(15,2) DEFAULT 50000,
  monthly_limit DECIMAL(15,2) DEFAULT 1000000,
  
  -- Usage tracking
  daily_used DECIMAL(15,2) DEFAULT 0,
  monthly_used DECIMAL(15,2) DEFAULT 0,
  last_reset_daily TIMESTAMPTZ DEFAULT NOW(),
  last_reset_monthly TIMESTAMPTZ DEFAULT NOW(),
  
  -- Priority (for redundancy)
  priority INTEGER DEFAULT 1, -- Lower = higher priority
  is_primary BOOLEAN DEFAULT false,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  deactivated_at TIMESTAMPTZ,
  deactivation_reason TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_payment_rails_entity ON payment_rails(entity_id) WHERE is_active = true;
CREATE INDEX idx_payment_rails_primary ON payment_rails(entity_id) WHERE is_primary = true AND is_active = true;

-- Payment instructions (pre-staged for instant execution)
CREATE TABLE IF NOT EXISTS payment_instructions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- References
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  waterfall_id UUID REFERENCES deal_waterfalls(id),
  recipient_id UUID REFERENCES waterfall_recipients(id),
  
  -- Payer and payee
  payer_entity_id UUID REFERENCES verified_entities(id),
  payer_rail_id UUID REFERENCES payment_rails(id),
  payee_entity_id UUID REFERENCES verified_entities(id),
  payee_rail_id UUID REFERENCES payment_rails(id),
  
  -- Amount
  amount DECIMAL(15,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  
  -- Payment method
  payment_method TEXT NOT NULL CHECK (payment_method IN (
    'ach_standard',    -- 2-3 business days
    'ach_same_day',    -- Same day
    'wire',            -- Same day (higher fee)
    'rtp',             -- Real-time (instant)
    'check'            -- Physical check
  )),
  
  -- Status
  status TEXT DEFAULT 'draft' CHECK (status IN (
    'draft',           -- Being prepared
    'pending_approval', -- Awaiting approval
    'approved',        -- Approved, ready to execute
    'staged',          -- Pre-staged for execution
    'executing',       -- In progress
    'completed',       -- Successfully completed
    'failed',          -- Failed
    'cancelled'        -- Cancelled
  )),
  
  -- Timing
  scheduled_date DATE,
  execute_at TIMESTAMPTZ, -- Exact execution time
  executed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  
  -- Approval
  approved_at TIMESTAMPTZ,
  approved_by UUID,
  approval_request_id UUID REFERENCES approval_requests(id),
  
  -- External references
  external_payment_id TEXT, -- ID from payment processor
  external_status TEXT,
  external_status_updated_at TIMESTAMPTZ,
  
  -- Memo/Reference
  memo TEXT,
  reference_number TEXT,
  
  -- Error handling
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  last_retry_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_payment_instructions_deal ON payment_instructions(deal_id);
CREATE INDEX idx_payment_instructions_status ON payment_instructions(status) WHERE status IN ('approved', 'staged', 'executing');
CREATE INDEX idx_payment_instructions_scheduled ON payment_instructions(scheduled_date) WHERE status = 'staged';

-- Payment execution log (audit trail)
CREATE TABLE IF NOT EXISTS payment_execution_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instruction_id UUID NOT NULL REFERENCES payment_instructions(id) ON DELETE CASCADE,
  
  -- Event details
  event_type TEXT NOT NULL CHECK (event_type IN (
    'created',
    'approved',
    'staged',
    'submitted',
    'processing',
    'completed',
    'failed',
    'retried',
    'cancelled',
    'status_update'
  )),
  
  -- Actor
  actor_id UUID,
  actor_type TEXT DEFAULT 'system' CHECK (actor_type IN ('user', 'system', 'webhook')),
  
  -- Details
  event_data JSONB DEFAULT '{}',
  external_reference TEXT,
  
  -- Timing
  event_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_payment_execution_log_instruction ON payment_execution_log(instruction_id, event_at DESC);

-- Function to check if entity is payment-ready
CREATE OR REPLACE FUNCTION is_payment_ready(p_entity_id UUID)
RETURNS TABLE (
  is_ready BOOLEAN,
  primary_rail_id UUID,
  backup_rail_id UUID,
  available_methods TEXT[],
  daily_remaining DECIMAL(15,2),
  blocking_issues TEXT[]
) AS $$
DECLARE
  v_primary RECORD;
  v_backup RECORD;
  v_methods TEXT[] := '{}';
  v_issues TEXT[] := '{}';
BEGIN
  -- Get primary payment rail
  SELECT * INTO v_primary 
  FROM payment_rails 
  WHERE entity_id = p_entity_id 
    AND is_primary = true 
    AND is_active = true 
    AND verification_status IN ('instant_verified', 'manual_verified');
  
  IF NOT FOUND THEN
    v_issues := array_append(v_issues, 'No verified primary payment rail');
  ELSE
    -- Check capabilities
    IF v_primary.supports_ach THEN
      v_methods := array_append(v_methods, 'ach_standard');
    END IF;
    IF v_primary.supports_same_day_ach THEN
      v_methods := array_append(v_methods, 'ach_same_day');
    END IF;
    IF v_primary.supports_wire THEN
      v_methods := array_append(v_methods, 'wire');
    END IF;
    IF v_primary.supports_rtp THEN
      v_methods := array_append(v_methods, 'rtp');
    END IF;
    
    -- Check limits
    IF v_primary.daily_used >= v_primary.daily_limit THEN
      v_issues := array_append(v_issues, 'Daily limit reached');
    END IF;
  END IF;
  
  -- Get backup rail
  SELECT * INTO v_backup 
  FROM payment_rails 
  WHERE entity_id = p_entity_id 
    AND is_primary = false 
    AND is_active = true 
    AND verification_status IN ('instant_verified', 'manual_verified')
  ORDER BY priority
  LIMIT 1;
  
  RETURN QUERY SELECT 
    array_length(v_issues, 1) IS NULL OR array_length(v_issues, 1) = 0,
    v_primary.id,
    v_backup.id,
    v_methods,
    CASE WHEN v_primary.id IS NOT NULL THEN v_primary.daily_limit - v_primary.daily_used ELSE 0 END,
    v_issues;
END;
$$ LANGUAGE plpgsql;

-- Function to stage payments for a deal
CREATE OR REPLACE FUNCTION stage_deal_payments(p_deal_id UUID, p_waterfall_id UUID)
RETURNS TABLE (
  instruction_id UUID,
  recipient_name TEXT,
  amount DECIMAL(15,2),
  payment_method TEXT,
  status TEXT,
  issue TEXT
) AS $$
DECLARE
  v_recipient RECORD;
  v_payer_ready RECORD;
  v_payee_ready RECORD;
  v_instruction_id UUID;
  v_method TEXT;
  v_issue TEXT;
BEGIN
  -- Get payer (deal sponsor/buyer)
  -- For now, assume first party with role 'buyer' is the payer
  -- In production, this would be more sophisticated
  
  FOR v_recipient IN 
    SELECT wr.*, ve.id as entity_id
    FROM waterfall_recipients wr
    LEFT JOIN verified_entities ve ON ve.id = wr.entity_id
    WHERE wr.waterfall_id = p_waterfall_id
      AND wr.net_distribution > 0
  LOOP
    v_issue := NULL;
    v_method := 'ach_standard'; -- Default
    
    -- Check if payee is payment-ready
    SELECT * INTO v_payee_ready FROM is_payment_ready(v_recipient.entity_id);
    
    IF NOT v_payee_ready.is_ready THEN
      v_issue := 'Payee not payment-ready: ' || array_to_string(v_payee_ready.blocking_issues, ', ');
    ELSE
      -- Determine best payment method
      IF 'rtp' = ANY(v_payee_ready.available_methods) THEN
        v_method := 'rtp';
      ELSIF 'ach_same_day' = ANY(v_payee_ready.available_methods) THEN
        v_method := 'ach_same_day';
      ELSIF 'wire' = ANY(v_payee_ready.available_methods) THEN
        v_method := 'wire';
      END IF;
    END IF;
    
    -- Create payment instruction
    INSERT INTO payment_instructions (
      deal_id, waterfall_id, recipient_id,
      payee_entity_id, payee_rail_id,
      amount, payment_method, status,
      memo
    ) VALUES (
      p_deal_id, p_waterfall_id, v_recipient.id,
      v_recipient.entity_id, v_payee_ready.primary_rail_id,
      v_recipient.net_distribution, v_method,
      CASE WHEN v_issue IS NULL THEN 'staged' ELSE 'draft' END,
      'Distribution from deal ' || p_deal_id
    ) RETURNING id INTO v_instruction_id;
    
    -- Log
    INSERT INTO payment_execution_log (instruction_id, event_type, event_data)
    VALUES (v_instruction_id, 'staged', jsonb_build_object(
      'payment_method', v_method,
      'issue', v_issue
    ));
    
    instruction_id := v_instruction_id;
    recipient_name := v_recipient.recipient_name;
    amount := v_recipient.net_distribution;
    payment_method := v_method;
    status := CASE WHEN v_issue IS NULL THEN 'staged' ELSE 'draft' END;
    issue := v_issue;
    RETURN NEXT;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Function to execute staged payments
CREATE OR REPLACE FUNCTION execute_staged_payments(p_deal_id UUID)
RETURNS TABLE (
  instruction_id UUID,
  status TEXT,
  external_payment_id TEXT,
  error_message TEXT
) AS $$
DECLARE
  v_instruction RECORD;
BEGIN
  FOR v_instruction IN 
    SELECT * FROM payment_instructions
    WHERE deal_id = p_deal_id
      AND status = 'staged'
    FOR UPDATE
  LOOP
    -- Update status to executing
    UPDATE payment_instructions
    SET status = 'executing', updated_at = NOW()
    WHERE id = v_instruction.id;
    
    -- Log execution start
    INSERT INTO payment_execution_log (instruction_id, event_type, event_data)
    VALUES (v_instruction.id, 'submitted', jsonb_build_object(
      'payment_method', v_instruction.payment_method,
      'amount', v_instruction.amount
    ));
    
    -- In production, this would call the actual payment processor API
    -- For now, simulate success
    UPDATE payment_instructions
    SET 
      status = 'completed',
      executed_at = NOW(),
      completed_at = NOW(),
      external_payment_id = 'sim_' || gen_random_uuid()::TEXT,
      external_status = 'completed',
      external_status_updated_at = NOW(),
      updated_at = NOW()
    WHERE id = v_instruction.id;
    
    -- Log completion
    INSERT INTO payment_execution_log (instruction_id, event_type, event_data)
    VALUES (v_instruction.id, 'completed', jsonb_build_object(
      'completed_at', NOW()
    ));
    
    instruction_id := v_instruction.id;
    status := 'completed';
    external_payment_id := 'sim_' || v_instruction.id::TEXT;
    error_message := NULL;
    RETURN NEXT;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- View for payment status dashboard
CREATE OR REPLACE VIEW v_deal_payment_status AS
SELECT 
  pi.deal_id,
  d.name as deal_name,
  COUNT(pi.id) as total_payments,
  COUNT(pi.id) FILTER (WHERE pi.status = 'completed') as completed_count,
  COUNT(pi.id) FILTER (WHERE pi.status IN ('staged', 'approved')) as ready_count,
  COUNT(pi.id) FILTER (WHERE pi.status = 'executing') as in_progress_count,
  COUNT(pi.id) FILTER (WHERE pi.status = 'failed') as failed_count,
  SUM(pi.amount) as total_amount,
  SUM(pi.amount) FILTER (WHERE pi.status = 'completed') as completed_amount,
  MIN(pi.executed_at) as first_execution,
  MAX(pi.completed_at) as last_completion,
  CASE 
    WHEN COUNT(pi.id) = COUNT(pi.id) FILTER (WHERE pi.status = 'completed') THEN 'all_complete'
    WHEN COUNT(pi.id) FILTER (WHERE pi.status = 'failed') > 0 THEN 'has_failures'
    WHEN COUNT(pi.id) FILTER (WHERE pi.status = 'executing') > 0 THEN 'in_progress'
    WHEN COUNT(pi.id) FILTER (WHERE pi.status IN ('staged', 'approved')) > 0 THEN 'ready'
    ELSE 'pending'
  END as overall_status
FROM payment_instructions pi
LEFT JOIN deals d ON d.id = pi.deal_id
GROUP BY pi.deal_id, d.name;

-- Enable RLS
ALTER TABLE payment_rails ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_instructions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_execution_log ENABLE ROW LEVEL SECURITY;

-- Grant access
GRANT ALL ON payment_rails TO service_role;
GRANT ALL ON payment_instructions TO service_role;
GRANT ALL ON payment_execution_log TO service_role;
GRANT EXECUTE ON FUNCTION is_payment_ready TO service_role;
GRANT EXECUTE ON FUNCTION stage_deal_payments TO service_role;
GRANT EXECUTE ON FUNCTION execute_staged_payments TO service_role;
