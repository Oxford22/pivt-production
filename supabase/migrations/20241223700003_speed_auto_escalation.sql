-- =====================================================
-- PIVT MUSK-SPEED: Auto-Escalation Approval System
-- Target: Approvals in <1 hour (vs days via email)
-- =====================================================

-- Approval workflows (templates)
CREATE TABLE IF NOT EXISTS approval_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  name TEXT NOT NULL,
  description TEXT,
  
  -- Workflow type
  workflow_type TEXT NOT NULL CHECK (workflow_type IN (
    'deal_approval',      -- Overall deal approval
    'document_approval',  -- Document sign-off
    'payment_release',    -- Payment authorization
    'kyc_override',       -- KYC exception approval
    'waterfall_approval', -- Waterfall distribution approval
    'custom'
  )),
  
  -- Escalation chain
  escalation_chain JSONB NOT NULL DEFAULT '[]',
  -- Example: [
  --   {"level": 1, "role": "deal_lead", "timeout_minutes": 60, "can_approve": true, "can_reject": true},
  --   {"level": 2, "role": "senior_partner", "timeout_minutes": 120, "can_approve": true, "can_reject": true},
  --   {"level": 3, "role": "managing_director", "timeout_minutes": 60, "can_approve": true, "can_reject": true, "is_final": true}
  -- ]
  
  -- Timeout behavior
  default_timeout_minutes INTEGER DEFAULT 120, -- 2 hours
  max_escalation_level INTEGER DEFAULT 3,
  auto_approve_on_final_timeout BOOLEAN DEFAULT false,
  auto_reject_on_final_timeout BOOLEAN DEFAULT false,
  
  -- Notification settings
  notification_channels JSONB DEFAULT '["email", "push", "sms"]',
  reminder_intervals_minutes JSONB DEFAULT '[30, 60]', -- Remind at 30min and 60min
  
  -- Conditions
  requires_all_approvers BOOLEAN DEFAULT false, -- true = all must approve, false = any can approve
  minimum_approvers INTEGER DEFAULT 1,
  
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Approval requests
CREATE TABLE IF NOT EXISTS approval_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- References
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  workflow_id UUID REFERENCES approval_workflows(id),
  
  -- Request details
  approval_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  
  -- What needs approval
  subject_type TEXT NOT NULL, -- 'deal', 'document', 'payment', 'waterfall'
  subject_id UUID NOT NULL,
  subject_data JSONB DEFAULT '{}', -- Snapshot of data being approved
  
  -- Requester
  requested_by UUID NOT NULL,
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Current state
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending',       -- Awaiting approval
    'approved',      -- Approved
    'rejected',      -- Rejected
    'escalated',     -- Escalated to next level
    'auto_approved', -- Auto-approved on timeout
    'auto_rejected', -- Auto-rejected on timeout
    'cancelled',     -- Cancelled by requester
    'expired'        -- Expired without action
  )),
  
  -- Current approver
  current_approver_id UUID,
  current_approver_role TEXT,
  current_escalation_level INTEGER DEFAULT 1,
  
  -- Timing
  due_at TIMESTAMPTZ NOT NULL,
  escalated_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  
  -- Resolution
  resolved_by UUID,
  resolution_notes TEXT,
  
  -- Escalation tracking
  escalation_history JSONB DEFAULT '[]',
  -- Example: [
  --   {"level": 1, "approver_id": "...", "assigned_at": "...", "escalated_at": "...", "reason": "timeout"},
  --   {"level": 2, "approver_id": "...", "assigned_at": "...", "action": "approved", "at": "..."}
  -- ]
  
  -- Notifications sent
  notifications_sent JSONB DEFAULT '[]',
  
  -- Priority
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_approval_requests_deal ON approval_requests(deal_id);
CREATE INDEX idx_approval_requests_status ON approval_requests(status) WHERE status IN ('pending', 'escalated');
CREATE INDEX idx_approval_requests_due ON approval_requests(due_at) WHERE status IN ('pending', 'escalated');
CREATE INDEX idx_approval_requests_approver ON approval_requests(current_approver_id) WHERE status IN ('pending', 'escalated');

-- Approval actions (audit trail)
CREATE TABLE IF NOT EXISTS approval_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES approval_requests(id) ON DELETE CASCADE,
  
  -- Action details
  action_type TEXT NOT NULL CHECK (action_type IN (
    'created',
    'assigned',
    'viewed',
    'approved',
    'rejected',
    'escalated',
    'auto_escalated',
    'auto_approved',
    'auto_rejected',
    'cancelled',
    'reminder_sent',
    'comment_added'
  )),
  
  -- Actor
  actor_id UUID,
  actor_type TEXT DEFAULT 'user' CHECK (actor_type IN ('user', 'system', 'automation')),
  
  -- Details
  action_data JSONB DEFAULT '{}',
  notes TEXT,
  
  -- Timing
  action_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_approval_actions_request ON approval_actions(request_id, action_at DESC);

-- Function to create approval request
CREATE OR REPLACE FUNCTION create_approval_request(
  p_deal_id UUID,
  p_workflow_id UUID,
  p_approval_type TEXT,
  p_title TEXT,
  p_description TEXT,
  p_subject_type TEXT,
  p_subject_id UUID,
  p_subject_data JSONB,
  p_requested_by UUID,
  p_priority TEXT DEFAULT 'normal'
)
RETURNS UUID AS $$
DECLARE
  v_workflow RECORD;
  v_first_approver JSONB;
  v_request_id UUID;
  v_due_at TIMESTAMPTZ;
BEGIN
  -- Get workflow
  SELECT * INTO v_workflow FROM approval_workflows WHERE id = p_workflow_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workflow not found';
  END IF;
  
  -- Get first approver from escalation chain
  v_first_approver := v_workflow.escalation_chain->0;
  
  -- Calculate due time
  v_due_at := NOW() + ((v_first_approver->>'timeout_minutes')::INTEGER || ' minutes')::INTERVAL;
  
  -- Create request
  INSERT INTO approval_requests (
    deal_id, workflow_id, approval_type, title, description,
    subject_type, subject_id, subject_data, requested_by,
    current_approver_role, current_escalation_level, due_at, priority
  ) VALUES (
    p_deal_id, p_workflow_id, p_approval_type, p_title, p_description,
    p_subject_type, p_subject_id, p_subject_data, p_requested_by,
    v_first_approver->>'role', 1, v_due_at, p_priority
  ) RETURNING id INTO v_request_id;
  
  -- Log creation
  INSERT INTO approval_actions (request_id, action_type, actor_id, action_data)
  VALUES (v_request_id, 'created', p_requested_by, jsonb_build_object(
    'workflow_id', p_workflow_id,
    'first_approver_role', v_first_approver->>'role',
    'due_at', v_due_at
  ));
  
  RETURN v_request_id;
END;
$$ LANGUAGE plpgsql;

-- Function to process approval action
CREATE OR REPLACE FUNCTION process_approval_action(
  p_request_id UUID,
  p_action TEXT, -- 'approve', 'reject'
  p_actor_id UUID,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_request RECORD;
  v_result JSONB;
BEGIN
  -- Get request
  SELECT * INTO v_request FROM approval_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Request not found');
  END IF;
  
  IF v_request.status NOT IN ('pending', 'escalated') THEN
    RETURN jsonb_build_object('error', 'Request already resolved');
  END IF;
  
  -- Update request
  UPDATE approval_requests
  SET 
    status = CASE WHEN p_action = 'approve' THEN 'approved' ELSE 'rejected' END,
    resolved_at = NOW(),
    resolved_by = p_actor_id,
    resolution_notes = p_notes,
    updated_at = NOW()
  WHERE id = p_request_id;
  
  -- Log action
  INSERT INTO approval_actions (request_id, action_type, actor_id, notes)
  VALUES (p_request_id, p_action || 'd', p_actor_id, p_notes);
  
  RETURN jsonb_build_object(
    'success', true,
    'status', CASE WHEN p_action = 'approve' THEN 'approved' ELSE 'rejected' END,
    'resolved_at', NOW()
  );
END;
$$ LANGUAGE plpgsql;

-- Function to check and process escalations (called by cron)
CREATE OR REPLACE FUNCTION process_escalations()
RETURNS TABLE (
  request_id UUID,
  action_taken TEXT,
  new_level INTEGER,
  new_due_at TIMESTAMPTZ
) AS $$
DECLARE
  v_request RECORD;
  v_workflow RECORD;
  v_next_approver JSONB;
  v_new_due TIMESTAMPTZ;
BEGIN
  -- Find all overdue pending requests
  FOR v_request IN 
    SELECT ar.*, aw.escalation_chain, aw.max_escalation_level, 
           aw.auto_approve_on_final_timeout, aw.auto_reject_on_final_timeout
    FROM approval_requests ar
    JOIN approval_workflows aw ON aw.id = ar.workflow_id
    WHERE ar.status IN ('pending', 'escalated')
      AND ar.due_at < NOW()
    FOR UPDATE OF ar
  LOOP
    -- Check if we can escalate further
    IF v_request.current_escalation_level < v_request.max_escalation_level THEN
      -- Get next approver
      v_next_approver := v_request.escalation_chain->v_request.current_escalation_level;
      v_new_due := NOW() + ((v_next_approver->>'timeout_minutes')::INTEGER || ' minutes')::INTERVAL;
      
      -- Escalate
      UPDATE approval_requests
      SET 
        status = 'escalated',
        current_escalation_level = v_request.current_escalation_level + 1,
        current_approver_role = v_next_approver->>'role',
        due_at = v_new_due,
        escalated_at = NOW(),
        escalation_history = escalation_history || jsonb_build_object(
          'level', v_request.current_escalation_level,
          'escalated_at', NOW(),
          'reason', 'timeout'
        ),
        updated_at = NOW()
      WHERE id = v_request.id;
      
      -- Log escalation
      INSERT INTO approval_actions (request_id, action_type, actor_type, action_data)
      VALUES (v_request.id, 'auto_escalated', 'system', jsonb_build_object(
        'from_level', v_request.current_escalation_level,
        'to_level', v_request.current_escalation_level + 1,
        'new_approver_role', v_next_approver->>'role',
        'new_due_at', v_new_due
      ));
      
      request_id := v_request.id;
      action_taken := 'escalated';
      new_level := v_request.current_escalation_level + 1;
      new_due_at := v_new_due;
      RETURN NEXT;
      
    ELSIF v_request.auto_approve_on_final_timeout THEN
      -- Auto-approve
      UPDATE approval_requests
      SET 
        status = 'auto_approved',
        resolved_at = NOW(),
        resolution_notes = 'Auto-approved after final escalation timeout',
        updated_at = NOW()
      WHERE id = v_request.id;
      
      INSERT INTO approval_actions (request_id, action_type, actor_type, action_data)
      VALUES (v_request.id, 'auto_approved', 'system', jsonb_build_object(
        'reason', 'final_timeout',
        'escalation_level', v_request.current_escalation_level
      ));
      
      request_id := v_request.id;
      action_taken := 'auto_approved';
      new_level := v_request.current_escalation_level;
      new_due_at := NULL;
      RETURN NEXT;
      
    ELSIF v_request.auto_reject_on_final_timeout THEN
      -- Auto-reject
      UPDATE approval_requests
      SET 
        status = 'auto_rejected',
        resolved_at = NOW(),
        resolution_notes = 'Auto-rejected after final escalation timeout',
        updated_at = NOW()
      WHERE id = v_request.id;
      
      INSERT INTO approval_actions (request_id, action_type, actor_type, action_data)
      VALUES (v_request.id, 'auto_rejected', 'system', jsonb_build_object(
        'reason', 'final_timeout',
        'escalation_level', v_request.current_escalation_level
      ));
      
      request_id := v_request.id;
      action_taken := 'auto_rejected';
      new_level := v_request.current_escalation_level;
      new_due_at := NULL;
      RETURN NEXT;
      
    ELSE
      -- Mark as expired
      UPDATE approval_requests
      SET 
        status = 'expired',
        resolved_at = NOW(),
        resolution_notes = 'Expired without action at final escalation level',
        updated_at = NOW()
      WHERE id = v_request.id;
      
      request_id := v_request.id;
      action_taken := 'expired';
      new_level := v_request.current_escalation_level;
      new_due_at := NULL;
      RETURN NEXT;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- View for pending approvals dashboard
CREATE OR REPLACE VIEW v_pending_approvals AS
SELECT 
  ar.id,
  ar.deal_id,
  d.name as deal_name,
  ar.approval_type,
  ar.title,
  ar.status,
  ar.priority,
  ar.current_approver_role,
  ar.current_escalation_level,
  ar.due_at,
  ar.requested_at,
  EXTRACT(EPOCH FROM (ar.due_at - NOW())) / 60 as minutes_until_due,
  CASE 
    WHEN ar.due_at < NOW() THEN 'overdue'
    WHEN ar.due_at < NOW() + INTERVAL '30 minutes' THEN 'urgent'
    WHEN ar.due_at < NOW() + INTERVAL '1 hour' THEN 'soon'
    ELSE 'normal'
  END as urgency
FROM approval_requests ar
LEFT JOIN deals d ON d.id = ar.deal_id
WHERE ar.status IN ('pending', 'escalated')
ORDER BY ar.due_at ASC;

-- View for approval metrics
CREATE OR REPLACE VIEW v_approval_metrics AS
SELECT 
  approval_type,
  COUNT(*) as total_requests,
  COUNT(*) FILTER (WHERE status = 'approved') as approved_count,
  COUNT(*) FILTER (WHERE status = 'rejected') as rejected_count,
  COUNT(*) FILTER (WHERE status = 'auto_approved') as auto_approved_count,
  COUNT(*) FILTER (WHERE status IN ('pending', 'escalated')) as pending_count,
  AVG(EXTRACT(EPOCH FROM (resolved_at - requested_at)) / 60) FILTER (WHERE resolved_at IS NOT NULL) as avg_resolution_minutes,
  AVG(current_escalation_level) FILTER (WHERE status IN ('approved', 'rejected', 'auto_approved')) as avg_escalation_level
FROM approval_requests
GROUP BY approval_type;

-- Enable RLS
ALTER TABLE approval_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_actions ENABLE ROW LEVEL SECURITY;

-- Grant access
GRANT ALL ON approval_workflows TO service_role;
GRANT ALL ON approval_requests TO service_role;
GRANT ALL ON approval_actions TO service_role;
GRANT EXECUTE ON FUNCTION create_approval_request TO service_role;
GRANT EXECUTE ON FUNCTION process_approval_action TO service_role;
GRANT EXECUTE ON FUNCTION process_escalations TO service_role;
