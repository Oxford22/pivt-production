-- ============================================================================
-- PIVT AGENT AUTHORIZATION PROTOCOL (GUTHWINE)
-- AI Agents with Cryptographic Authority - The Future of Deal Execution
-- ============================================================================
-- "Guthwine: Old English for 'battle friend' - an agent that fights for you.
--  Every AI action is cryptographically signed and bounded by explicit authority."
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- AGENT REGISTRY
-- All AI agents that can act in the system
-- ============================================================================

CREATE TABLE agent_registry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Agent Identity
  agent_name TEXT NOT NULL UNIQUE,
  agent_type TEXT NOT NULL, -- 'document_processor', 'kyc_verifier', 'approval_router', 'payment_executor', 'deal_closer'
  agent_version TEXT NOT NULL DEFAULT '1.0.0',
  
  -- Cryptographic Identity
  public_key TEXT NOT NULL, -- Agent's public key for signature verification
  key_algorithm TEXT DEFAULT 'ed25519', -- Signing algorithm
  key_fingerprint TEXT NOT NULL, -- SHA-256 of public key
  
  -- Capabilities
  capabilities TEXT[] NOT NULL, -- What this agent can do
  max_authority_level INTEGER DEFAULT 1, -- Maximum authority level (1-5)
  
  -- Rate Limits
  max_actions_per_minute INTEGER DEFAULT 60,
  max_value_per_action DECIMAL(15,2), -- Max $ value for single action
  max_value_per_day DECIMAL(15,2), -- Max $ value per day
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'suspended', 'revoked'
  suspended_reason TEXT,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_active_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT valid_agent_type CHECK (agent_type IN (
    'document_processor', 'kyc_verifier', 'approval_router', 
    'payment_executor', 'deal_closer', 'discrepancy_detector',
    'waterfall_calculator', 'compliance_monitor', 'notification_sender'
  )),
  CONSTRAINT valid_authority_level CHECK (max_authority_level BETWEEN 1 AND 5)
);

-- ============================================================================
-- AUTHORITY GRANTS
-- Explicit grants of authority from users to agents
-- ============================================================================

CREATE TABLE authority_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Grant Identity
  grant_type TEXT NOT NULL, -- 'deal_specific', 'entity_specific', 'global', 'time_limited'
  
  -- Grantor (who is giving authority)
  grantor_type TEXT NOT NULL, -- 'user', 'entity', 'system'
  grantor_id UUID NOT NULL,
  
  -- Grantee (who is receiving authority)
  agent_id UUID NOT NULL REFERENCES agent_registry(id),
  
  -- Scope
  scope_type TEXT NOT NULL, -- 'deal', 'entity', 'document', 'payment', 'all'
  scope_id UUID, -- Specific resource ID (NULL for 'all')
  
  -- Authority Details
  authority_level INTEGER NOT NULL, -- 1-5 (1=view, 2=suggest, 3=act_with_approval, 4=act_auto, 5=full_autonomy)
  allowed_actions TEXT[] NOT NULL, -- Specific actions allowed
  max_value DECIMAL(15,2), -- Max $ value for this grant
  
  -- Conditions
  conditions JSONB DEFAULT '{}', -- Additional conditions (time windows, thresholds, etc.)
  requires_human_approval BOOLEAN DEFAULT true, -- Must human approve actions?
  approval_threshold DECIMAL(15,2), -- Above this value, require approval
  
  -- Validity
  valid_from TIMESTAMPTZ DEFAULT NOW(),
  valid_until TIMESTAMPTZ, -- NULL = no expiration
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'suspended', 'revoked', 'expired'
  revoked_at TIMESTAMPTZ,
  revoked_by UUID,
  revocation_reason TEXT,
  
  -- Cryptographic Proof
  grant_signature TEXT, -- Grantor's signature of the grant
  signature_timestamp TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_grant_type CHECK (grant_type IN ('deal_specific', 'entity_specific', 'global', 'time_limited')),
  CONSTRAINT valid_grantor_type CHECK (grantor_type IN ('user', 'entity', 'system')),
  CONSTRAINT valid_scope_type CHECK (scope_type IN ('deal', 'entity', 'document', 'payment', 'all')),
  CONSTRAINT valid_authority_level CHECK (authority_level BETWEEN 1 AND 5),
  CONSTRAINT valid_status CHECK (status IN ('active', 'suspended', 'revoked', 'expired'))
);

-- ============================================================================
-- AGENT ACTIONS
-- Every action taken by an agent is recorded
-- ============================================================================

CREATE TABLE agent_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Action Identity
  action_type TEXT NOT NULL,
  action_reference TEXT UNIQUE, -- External reference
  
  -- Agent
  agent_id UUID NOT NULL REFERENCES agent_registry(id),
  authority_grant_id UUID REFERENCES authority_grants(id),
  
  -- Target
  target_type TEXT NOT NULL, -- 'deal', 'document', 'entity', 'payment', 'approval'
  target_id UUID NOT NULL,
  
  -- Action Details
  action_data JSONB NOT NULL, -- What the agent did
  action_value DECIMAL(15,2), -- $ value of action (if applicable)
  
  -- Cryptographic Proof
  action_hash TEXT NOT NULL, -- SHA-256 of action_data
  agent_signature TEXT NOT NULL, -- Agent's signature of action_hash
  
  -- Verification
  is_verified BOOLEAN DEFAULT false,
  verified_at TIMESTAMPTZ,
  verification_method TEXT, -- 'automatic', 'human_review', 'consensus'
  
  -- Approval (if required)
  requires_approval BOOLEAN DEFAULT false,
  approval_status TEXT, -- 'pending', 'approved', 'rejected'
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  
  -- Result
  result_status TEXT DEFAULT 'pending', -- 'pending', 'success', 'failed', 'rolled_back'
  result_data JSONB,
  error_message TEXT,
  
  -- Timestamps
  initiated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT valid_action_type CHECK (action_type IN (
    'classify_document', 'extract_data', 'verify_kyc', 'calculate_waterfall',
    'detect_discrepancy', 'route_approval', 'send_notification', 'stage_payment',
    'execute_payment', 'close_deal', 'flag_risk', 'suggest_resolution'
  )),
  CONSTRAINT valid_result_status CHECK (result_status IN ('pending', 'success', 'failed', 'rolled_back'))
);

-- ============================================================================
-- AGENT SESSIONS
-- Track active agent sessions for rate limiting and monitoring
-- ============================================================================

CREATE TABLE agent_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Session Identity
  agent_id UUID NOT NULL REFERENCES agent_registry(id),
  session_token TEXT NOT NULL UNIQUE, -- Encrypted session token
  
  -- Context
  deal_id UUID, -- If session is deal-specific
  
  -- Rate Limiting
  actions_this_minute INTEGER DEFAULT 0,
  actions_this_day INTEGER DEFAULT 0,
  value_this_day DECIMAL(15,2) DEFAULT 0,
  minute_reset_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '1 minute',
  day_reset_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '1 day',
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'rate_limited', 'suspended', 'expired'
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_action_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '24 hours'
);

-- ============================================================================
-- AGENT AUDIT LOG
-- Detailed audit trail for compliance
-- ============================================================================

CREATE TABLE agent_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Event
  event_type TEXT NOT NULL, -- 'action_initiated', 'action_completed', 'authority_checked', 'rate_limit_hit', etc.
  
  -- Agent
  agent_id UUID NOT NULL REFERENCES agent_registry(id),
  session_id UUID REFERENCES agent_sessions(id),
  
  -- Context
  action_id UUID REFERENCES agent_actions(id),
  authority_grant_id UUID REFERENCES authority_grants(id),
  
  -- Details
  event_data JSONB NOT NULL,
  
  -- Cryptographic Proof
  event_hash TEXT NOT NULL,
  previous_hash TEXT, -- Link to previous audit entry for this agent
  
  -- Timestamps
  occurred_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to check if agent has authority for an action
CREATE OR REPLACE FUNCTION check_agent_authority(
  p_agent_id UUID,
  p_action_type TEXT,
  p_target_type TEXT,
  p_target_id UUID,
  p_action_value DECIMAL DEFAULT 0
) RETURNS TABLE (
  has_authority BOOLEAN,
  authority_grant_id UUID,
  authority_level INTEGER,
  requires_approval BOOLEAN,
  denial_reason TEXT
) AS $$
DECLARE
  v_agent RECORD;
  v_grant RECORD;
BEGIN
  -- Get agent
  SELECT * INTO v_agent FROM agent_registry WHERE id = p_agent_id;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::UUID, 0, true, 'Agent not found';
    RETURN;
  END IF;
  
  IF v_agent.status != 'active' THEN
    RETURN QUERY SELECT false, NULL::UUID, 0, true, 'Agent is ' || v_agent.status;
    RETURN;
  END IF;
  
  -- Check if action is in agent's capabilities
  IF NOT (p_action_type = ANY(v_agent.capabilities)) THEN
    RETURN QUERY SELECT false, NULL::UUID, 0, true, 'Action not in agent capabilities';
    RETURN;
  END IF;
  
  -- Find matching authority grant
  SELECT * INTO v_grant
  FROM authority_grants
  WHERE agent_id = p_agent_id
    AND status = 'active'
    AND (valid_until IS NULL OR valid_until > NOW())
    AND valid_from <= NOW()
    AND (scope_type = 'all' OR (scope_type = p_target_type AND (scope_id IS NULL OR scope_id = p_target_id)))
    AND p_action_type = ANY(allowed_actions)
    AND (max_value IS NULL OR p_action_value <= max_value)
  ORDER BY 
    CASE scope_type WHEN 'all' THEN 3 ELSE 1 END, -- Prefer specific grants
    authority_level DESC
  LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, NULL::UUID, 0, true, 'No matching authority grant';
    RETURN;
  END IF;
  
  -- Check if approval required
  RETURN QUERY SELECT 
    true,
    v_grant.id,
    v_grant.authority_level,
    v_grant.requires_human_approval OR (v_grant.approval_threshold IS NOT NULL AND p_action_value > v_grant.approval_threshold),
    NULL::TEXT;
END;
$$ LANGUAGE plpgsql;

-- Function to record an agent action
CREATE OR REPLACE FUNCTION record_agent_action(
  p_agent_id UUID,
  p_action_type TEXT,
  p_target_type TEXT,
  p_target_id UUID,
  p_action_data JSONB,
  p_action_value DECIMAL DEFAULT 0,
  p_agent_signature TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_authority RECORD;
  v_action_id UUID;
  v_action_hash TEXT;
  v_session RECORD;
BEGIN
  -- Check authority
  SELECT * INTO v_authority
  FROM check_agent_authority(p_agent_id, p_action_type, p_target_type, p_target_id, p_action_value);
  
  IF NOT v_authority.has_authority THEN
    RAISE EXCEPTION 'Agent does not have authority: %', v_authority.denial_reason;
  END IF;
  
  -- Check rate limits
  SELECT * INTO v_session
  FROM agent_sessions
  WHERE agent_id = p_agent_id
    AND status = 'active'
    AND expires_at > NOW()
  ORDER BY created_at DESC
  LIMIT 1;
  
  IF v_session IS NOT NULL THEN
    -- Reset counters if needed
    IF v_session.minute_reset_at < NOW() THEN
      UPDATE agent_sessions SET
        actions_this_minute = 0,
        minute_reset_at = NOW() + INTERVAL '1 minute'
      WHERE id = v_session.id;
      v_session.actions_this_minute := 0;
    END IF;
    
    IF v_session.day_reset_at < NOW() THEN
      UPDATE agent_sessions SET
        actions_this_day = 0,
        value_this_day = 0,
        day_reset_at = NOW() + INTERVAL '1 day'
      WHERE id = v_session.id;
      v_session.actions_this_day := 0;
      v_session.value_this_day := 0;
    END IF;
    
    -- Check limits
    DECLARE
      v_agent RECORD;
    BEGIN
      SELECT * INTO v_agent FROM agent_registry WHERE id = p_agent_id;
      
      IF v_session.actions_this_minute >= v_agent.max_actions_per_minute THEN
        RAISE EXCEPTION 'Rate limit exceeded: actions per minute';
      END IF;
      
      IF v_agent.max_value_per_action IS NOT NULL AND p_action_value > v_agent.max_value_per_action THEN
        RAISE EXCEPTION 'Value limit exceeded: max value per action';
      END IF;
      
      IF v_agent.max_value_per_day IS NOT NULL AND (v_session.value_this_day + p_action_value) > v_agent.max_value_per_day THEN
        RAISE EXCEPTION 'Value limit exceeded: max value per day';
      END IF;
    END;
    
    -- Update session counters
    UPDATE agent_sessions SET
      actions_this_minute = actions_this_minute + 1,
      actions_this_day = actions_this_day + 1,
      value_this_day = value_this_day + COALESCE(p_action_value, 0),
      last_action_at = NOW()
    WHERE id = v_session.id;
  END IF;
  
  -- Calculate action hash
  v_action_hash := encode(sha256(p_action_data::TEXT::bytea), 'hex');
  
  -- Record action
  INSERT INTO agent_actions (
    action_type,
    agent_id,
    authority_grant_id,
    target_type,
    target_id,
    action_data,
    action_value,
    action_hash,
    agent_signature,
    requires_approval,
    approval_status
  ) VALUES (
    p_action_type,
    p_agent_id,
    v_authority.authority_grant_id,
    p_target_type,
    p_target_id,
    p_action_data,
    p_action_value,
    v_action_hash,
    COALESCE(p_agent_signature, 'unsigned'),
    v_authority.requires_approval,
    CASE WHEN v_authority.requires_approval THEN 'pending' ELSE 'approved' END
  )
  RETURNING id INTO v_action_id;
  
  -- Add to proof chain
  PERFORM add_proof_event(
    p_action_type,
    p_target_type,
    p_target_type,
    p_target_id,
    'agent',
    p_agent_id,
    jsonb_build_object(
      'action_id', v_action_id,
      'action_type', p_action_type,
      'action_hash', v_action_hash,
      'authority_grant_id', v_authority.authority_grant_id,
      'requires_approval', v_authority.requires_approval
    ),
    CASE WHEN p_target_type = 'deal' THEN p_target_id ELSE NULL END
  );
  
  -- Update agent last_active_at
  UPDATE agent_registry SET last_active_at = NOW() WHERE id = p_agent_id;
  
  RETURN v_action_id;
END;
$$ LANGUAGE plpgsql;

-- Function to approve an agent action
CREATE OR REPLACE FUNCTION approve_agent_action(
  p_action_id UUID,
  p_approver_id UUID,
  p_approved BOOLEAN,
  p_reason TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  v_action RECORD;
BEGIN
  -- Get action
  SELECT * INTO v_action FROM agent_actions WHERE id = p_action_id;
  
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  
  IF v_action.approval_status != 'pending' THEN
    RETURN false;
  END IF;
  
  -- Update action
  UPDATE agent_actions SET
    approval_status = CASE WHEN p_approved THEN 'approved' ELSE 'rejected' END,
    approved_by = p_approver_id,
    approved_at = NOW(),
    rejection_reason = CASE WHEN NOT p_approved THEN p_reason ELSE NULL END,
    result_status = CASE WHEN p_approved THEN 'pending' ELSE 'failed' END
  WHERE id = p_action_id;
  
  -- Add to proof chain
  PERFORM add_proof_event(
    CASE WHEN p_approved THEN 'approval_granted' ELSE 'approval_rejected' END,
    'approval',
    'agent_action',
    p_action_id,
    'user',
    p_approver_id,
    jsonb_build_object(
      'action_id', p_action_id,
      'approved', p_approved,
      'reason', p_reason
    ),
    NULL
  );
  
  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function to create an agent session
CREATE OR REPLACE FUNCTION create_agent_session(
  p_agent_id UUID,
  p_deal_id UUID DEFAULT NULL
) RETURNS TEXT AS $$
DECLARE
  v_session_token TEXT;
  v_session_id UUID;
BEGIN
  -- Generate session token
  v_session_token := encode(gen_random_bytes(32), 'hex');
  
  -- Create session
  INSERT INTO agent_sessions (
    agent_id,
    session_token,
    deal_id
  ) VALUES (
    p_agent_id,
    v_session_token,
    p_deal_id
  )
  RETURNING id INTO v_session_id;
  
  RETURN v_session_token;
END;
$$ LANGUAGE plpgsql;

-- Function to grant authority to an agent
CREATE OR REPLACE FUNCTION grant_agent_authority(
  p_grantor_id UUID,
  p_agent_id UUID,
  p_scope_type TEXT,
  p_scope_id UUID,
  p_authority_level INTEGER,
  p_allowed_actions TEXT[],
  p_max_value DECIMAL DEFAULT NULL,
  p_requires_approval BOOLEAN DEFAULT true,
  p_valid_until TIMESTAMPTZ DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_grant_id UUID;
  v_grant_type TEXT;
BEGIN
  -- Determine grant type
  v_grant_type := CASE
    WHEN p_scope_type = 'all' THEN 'global'
    WHEN p_scope_type = 'deal' THEN 'deal_specific'
    WHEN p_scope_type = 'entity' THEN 'entity_specific'
    WHEN p_valid_until IS NOT NULL THEN 'time_limited'
    ELSE 'deal_specific'
  END;
  
  -- Create grant
  INSERT INTO authority_grants (
    grant_type,
    grantor_type,
    grantor_id,
    agent_id,
    scope_type,
    scope_id,
    authority_level,
    allowed_actions,
    max_value,
    requires_human_approval,
    valid_until
  ) VALUES (
    v_grant_type,
    'user',
    p_grantor_id,
    p_agent_id,
    p_scope_type,
    p_scope_id,
    p_authority_level,
    p_allowed_actions,
    p_max_value,
    p_requires_approval,
    p_valid_until
  )
  RETURNING id INTO v_grant_id;
  
  -- Add to proof chain
  PERFORM add_proof_event(
    'approval_requested',
    'approval',
    'authority_grant',
    v_grant_id,
    'user',
    p_grantor_id,
    jsonb_build_object(
      'grant_id', v_grant_id,
      'agent_id', p_agent_id,
      'scope_type', p_scope_type,
      'scope_id', p_scope_id,
      'authority_level', p_authority_level,
      'allowed_actions', p_allowed_actions
    ),
    CASE WHEN p_scope_type = 'deal' THEN p_scope_id ELSE NULL END
  );
  
  RETURN v_grant_id;
END;
$$ LANGUAGE plpgsql;

-- Function to revoke authority
CREATE OR REPLACE FUNCTION revoke_agent_authority(
  p_grant_id UUID,
  p_revoker_id UUID,
  p_reason TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
BEGIN
  UPDATE authority_grants SET
    status = 'revoked',
    revoked_at = NOW(),
    revoked_by = p_revoker_id,
    revocation_reason = p_reason,
    updated_at = NOW()
  WHERE id = p_grant_id
    AND status = 'active';
  
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  
  -- Add to proof chain
  PERFORM add_proof_event(
    'approval_rejected',
    'approval',
    'authority_grant',
    p_grant_id,
    'user',
    p_revoker_id,
    jsonb_build_object(
      'grant_id', p_grant_id,
      'action', 'revoked',
      'reason', p_reason
    ),
    NULL
  );
  
  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- DEFAULT AGENTS
-- ============================================================================

INSERT INTO agent_registry (agent_name, agent_type, public_key, key_fingerprint, capabilities, max_authority_level, max_actions_per_minute, max_value_per_action, max_value_per_day) VALUES
  (
    'document_classifier',
    'document_processor',
    'ed25519:placeholder_key_1',
    'sha256:placeholder_fingerprint_1',
    ARRAY['classify_document', 'extract_data'],
    2, -- Can suggest, not act autonomously
    120, -- High throughput for document processing
    NULL, -- No value limit
    NULL
  ),
  (
    'kyc_verifier',
    'kyc_verifier',
    'ed25519:placeholder_key_2',
    'sha256:placeholder_fingerprint_2',
    ARRAY['verify_kyc', 'flag_risk'],
    3, -- Can act with approval
    30,
    NULL,
    NULL
  ),
  (
    'waterfall_calculator',
    'waterfall_calculator',
    'ed25519:placeholder_key_3',
    'sha256:placeholder_fingerprint_3',
    ARRAY['calculate_waterfall', 'detect_discrepancy'],
    3,
    60,
    NULL,
    NULL
  ),
  (
    'approval_router',
    'approval_router',
    'ed25519:placeholder_key_4',
    'sha256:placeholder_fingerprint_4',
    ARRAY['route_approval', 'send_notification'],
    3,
    60,
    NULL,
    NULL
  ),
  (
    'payment_executor',
    'payment_executor',
    'ed25519:placeholder_key_5',
    'sha256:placeholder_fingerprint_5',
    ARRAY['stage_payment', 'execute_payment'],
    4, -- Can act autonomously within limits
    10, -- Lower throughput for safety
    100000, -- Max $100k per action
    1000000 -- Max $1M per day
  );

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_agent_registry_type ON agent_registry(agent_type);
CREATE INDEX idx_agent_registry_status ON agent_registry(status);
CREATE INDEX idx_authority_grants_agent ON authority_grants(agent_id);
CREATE INDEX idx_authority_grants_grantor ON authority_grants(grantor_type, grantor_id);
CREATE INDEX idx_authority_grants_scope ON authority_grants(scope_type, scope_id);
CREATE INDEX idx_authority_grants_status ON authority_grants(status) WHERE status = 'active';
CREATE INDEX idx_agent_actions_agent ON agent_actions(agent_id);
CREATE INDEX idx_agent_actions_target ON agent_actions(target_type, target_id);
CREATE INDEX idx_agent_actions_status ON agent_actions(result_status);
CREATE INDEX idx_agent_actions_approval ON agent_actions(approval_status) WHERE requires_approval;
CREATE INDEX idx_agent_sessions_agent ON agent_sessions(agent_id);
CREATE INDEX idx_agent_sessions_token ON agent_sessions(session_token);
CREATE INDEX idx_agent_audit_log_agent ON agent_audit_log(agent_id);
CREATE INDEX idx_agent_audit_log_action ON agent_audit_log(action_id);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE agent_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE authority_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_audit_log ENABLE ROW LEVEL SECURITY;

-- Agent registry readable by authenticated users
CREATE POLICY "Agent registry readable by authenticated users"
  ON agent_registry FOR SELECT
  TO authenticated
  USING (true);

-- Authority grants readable by authenticated users
CREATE POLICY "Authority grants readable by authenticated users"
  ON authority_grants FOR SELECT
  TO authenticated
  USING (true);

-- Agent actions readable by authenticated users
CREATE POLICY "Agent actions readable by authenticated users"
  ON agent_actions FOR SELECT
  TO authenticated
  USING (true);

-- Agent audit log readable by authenticated users
CREATE POLICY "Agent audit log readable by authenticated users"
  ON agent_audit_log FOR SELECT
  TO authenticated
  USING (true);

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE agent_registry IS 'Registry of all AI agents with cryptographic identities and capabilities.';
COMMENT ON TABLE authority_grants IS 'Explicit grants of authority from users to agents with scope and limits.';
COMMENT ON TABLE agent_actions IS 'Every action taken by an agent, cryptographically signed and auditable.';
COMMENT ON TABLE agent_sessions IS 'Active agent sessions for rate limiting and monitoring.';
COMMENT ON FUNCTION check_agent_authority IS 'Check if an agent has authority to perform an action.';
COMMENT ON FUNCTION record_agent_action IS 'Record an agent action with authority check and rate limiting.';
COMMENT ON FUNCTION grant_agent_authority IS 'Grant authority to an agent with specific scope and limits.';
