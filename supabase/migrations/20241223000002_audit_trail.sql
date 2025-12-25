-- ============================================================
-- PIVT Cryptographic Audit Trail Migration
-- Tamper-evident, legally defensible audit system
-- ============================================================

-- Core audit log table with hash chain
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Temporal ordering
  sequence_number BIGSERIAL NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Actor information
  actor_id UUID REFERENCES auth.users(id),
  actor_type TEXT NOT NULL, -- 'user', 'system', 'api', 'automation'
  actor_ip_address INET,
  actor_user_agent TEXT,
  actor_session_id UUID,
  
  -- Action details
  action_type TEXT NOT NULL,
  action_category TEXT NOT NULL, -- 'authentication', 'data_access', 'modification', 'approval', 'disbursement'
  resource_type TEXT NOT NULL,
  resource_id UUID NOT NULL,
  
  -- Detailed payload
  request_data JSONB, -- What was requested
  previous_state JSONB, -- State before action
  new_state JSONB, -- State after action
  metadata JSONB, -- Additional context
  
  -- Cryptographic integrity
  entry_hash TEXT NOT NULL, -- SHA-256 of this entry's content
  previous_hash TEXT NOT NULL, -- Hash of previous entry (chain link)
  chain_id UUID NOT NULL, -- Groups related entries
  
  -- For distributed verification
  merkle_root TEXT, -- Periodic merkle root checkpoints
  witness_signatures JSONB, -- External attestations
  
  -- Compliance metadata
  retention_category TEXT NOT NULL DEFAULT 'standard',
  retention_until TIMESTAMPTZ,
  is_pii BOOLEAN DEFAULT false,
  
  -- Constraints
  CONSTRAINT unique_sequence UNIQUE(sequence_number),
  CONSTRAINT hash_not_empty CHECK (entry_hash != '' AND previous_hash != '')
);

-- Witness attestations table
CREATE TABLE IF NOT EXISTS audit_witnesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chain_id UUID NOT NULL,
  witness_type TEXT NOT NULL, -- 'timestamp_authority', 'blockchain', 'notary_service'
  merkle_root TEXT NOT NULL,
  sequence_range_start BIGINT NOT NULL,
  sequence_range_end BIGINT NOT NULL,
  attestation_data JSONB NOT NULL,
  signature TEXT NOT NULL,
  certificate_chain TEXT[],
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Audit reports table
CREATE TABLE IF NOT EXISTS audit_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id),
  report_type TEXT NOT NULL, -- 'deal_summary', 'compliance_summary', 'payment_audit', 'full_audit'
  generated_at TIMESTAMPTZ DEFAULT now(),
  generated_by UUID REFERENCES auth.users(id),
  period_start TIMESTAMPTZ,
  period_end TIMESTAMPTZ,
  entry_count INTEGER NOT NULL,
  summary JSONB NOT NULL,
  verification_result JSONB,
  export_url TEXT
);

-- Processed webhooks for idempotency
CREATE TABLE IF NOT EXISTS processed_webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id TEXT NOT NULL UNIQUE,
  processor TEXT NOT NULL,
  payment_id UUID,
  event_type TEXT NOT NULL,
  raw_payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ DEFAULT now()
);

-- Webhook failures for retry
CREATE TABLE IF NOT EXISTS webhook_failures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id TEXT NOT NULL,
  processor TEXT NOT NULL,
  raw_payload JSONB NOT NULL,
  error TEXT NOT NULL,
  retry_count INTEGER DEFAULT 0,
  last_retry_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_audit_chain ON audit_log(chain_id, sequence_number);
CREATE INDEX IF NOT EXISTS idx_audit_resource ON audit_log(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_log(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log(action_type, action_category);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_hash ON audit_log(entry_hash);
CREATE INDEX IF NOT EXISTS idx_audit_prev_hash ON audit_log(previous_hash);
CREATE INDEX IF NOT EXISTS idx_audit_witnesses_chain ON audit_witnesses(chain_id);

-- ============================================================
-- Append-Only Enforcement Triggers
-- ============================================================

-- Prevent updates to audit log
CREATE OR REPLACE FUNCTION prevent_audit_update()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit log entries cannot be modified';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_no_update
  BEFORE UPDATE ON audit_log
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_update();

-- Prevent deletes (except by retention service)
CREATE OR REPLACE FUNCTION prevent_audit_delete()
RETURNS TRIGGER AS $$
BEGIN
  IF current_user != 'retention_service' THEN
    RAISE EXCEPTION 'Audit log entries cannot be deleted except by retention policy';
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_no_delete
  BEFORE DELETE ON audit_log
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_delete();

-- Enforce hash chain integrity on insert
CREATE OR REPLACE FUNCTION enforce_hash_chain()
RETURNS TRIGGER AS $$
DECLARE
  v_previous_hash TEXT;
BEGIN
  -- Get the previous entry's hash for this chain
  SELECT entry_hash INTO v_previous_hash
  FROM audit_log
  WHERE chain_id = NEW.chain_id
  ORDER BY sequence_number DESC
  LIMIT 1;
  
  -- Use genesis hash if first entry in chain
  IF v_previous_hash IS NULL THEN
    v_previous_hash := 'GENESIS_' || encode(gen_random_bytes(32), 'hex');
  END IF;
  
  -- Set the previous hash
  NEW.previous_hash := v_previous_hash;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_chain_integrity
  BEFORE INSERT ON audit_log
  FOR EACH ROW
  EXECUTE FUNCTION enforce_hash_chain();

-- ============================================================
-- Audit Log Functions
-- ============================================================

-- Function to insert an audit entry with hash computation
CREATE OR REPLACE FUNCTION insert_audit_entry(
  p_actor_id UUID,
  p_actor_type TEXT,
  p_action_type TEXT,
  p_action_category TEXT,
  p_resource_type TEXT,
  p_resource_id UUID,
  p_request_data JSONB,
  p_previous_state JSONB,
  p_new_state JSONB,
  p_metadata JSONB,
  p_chain_id UUID,
  p_is_pii BOOLEAN DEFAULT false,
  p_retention_category TEXT DEFAULT 'standard'
) RETURNS UUID AS $$
DECLARE
  v_entry_id UUID;
  v_sequence BIGINT;
  v_previous_hash TEXT;
  v_entry_hash TEXT;
  v_canonical_content TEXT;
BEGIN
  -- Get next sequence number
  SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_sequence FROM audit_log;
  
  -- Get previous hash
  SELECT entry_hash INTO v_previous_hash
  FROM audit_log
  WHERE chain_id = p_chain_id
  ORDER BY sequence_number DESC
  LIMIT 1;
  
  IF v_previous_hash IS NULL THEN
    v_previous_hash := 'GENESIS_' || encode(gen_random_bytes(32), 'hex');
  END IF;
  
  -- Build canonical content for hashing
  v_canonical_content := jsonb_build_object(
    'seq', v_sequence,
    'ts', now(),
    'actor', p_actor_id,
    'actorType', p_actor_type,
    'action', p_action_type,
    'category', p_action_category,
    'resource', p_resource_type || ':' || p_resource_id,
    'request', p_request_data,
    'prev', p_previous_state,
    'next', p_new_state,
    'meta', p_metadata,
    'prevHash', v_previous_hash
  )::TEXT;
  
  -- Compute SHA-256 hash
  v_entry_hash := encode(sha256(v_canonical_content::bytea), 'hex');
  
  -- Insert the entry
  INSERT INTO audit_log (
    actor_id, actor_type, action_type, action_category,
    resource_type, resource_id, request_data, previous_state,
    new_state, metadata, entry_hash, previous_hash, chain_id,
    is_pii, retention_category
  ) VALUES (
    p_actor_id, p_actor_type, p_action_type, p_action_category,
    p_resource_type, p_resource_id, p_request_data, p_previous_state,
    p_new_state, p_metadata, v_entry_hash, v_previous_hash, p_chain_id,
    p_is_pii, p_retention_category
  ) RETURNING id INTO v_entry_id;
  
  RETURN v_entry_id;
END;
$$ LANGUAGE plpgsql;

-- Function to verify chain integrity
CREATE OR REPLACE FUNCTION verify_audit_chain(
  p_chain_id UUID,
  p_from_sequence BIGINT DEFAULT 0,
  p_to_sequence BIGINT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
  v_entry RECORD;
  v_previous_hash TEXT;
  v_recomputed_hash TEXT;
  v_canonical_content TEXT;
  v_entries_verified INTEGER := 0;
  v_first_invalid JSONB := NULL;
BEGIN
  FOR v_entry IN
    SELECT * FROM audit_log
    WHERE chain_id = p_chain_id
    AND sequence_number >= p_from_sequence
    AND (p_to_sequence IS NULL OR sequence_number <= p_to_sequence)
    ORDER BY sequence_number
  LOOP
    -- First entry uses genesis or previous chain hash
    IF v_entries_verified = 0 THEN
      v_previous_hash := v_entry.previous_hash;
    END IF;
    
    -- Verify previous hash link
    IF v_entry.previous_hash != v_previous_hash THEN
      v_first_invalid := jsonb_build_object(
        'sequence_number', v_entry.sequence_number,
        'expected_hash', v_previous_hash,
        'actual_hash', v_entry.previous_hash,
        'issue', 'Chain link broken - previous_hash mismatch'
      );
      EXIT;
    END IF;
    
    -- Recompute entry hash
    v_canonical_content := jsonb_build_object(
      'seq', v_entry.sequence_number,
      'ts', v_entry.created_at,
      'actor', v_entry.actor_id,
      'actorType', v_entry.actor_type,
      'action', v_entry.action_type,
      'category', v_entry.action_category,
      'resource', v_entry.resource_type || ':' || v_entry.resource_id,
      'request', v_entry.request_data,
      'prev', v_entry.previous_state,
      'next', v_entry.new_state,
      'meta', v_entry.metadata,
      'prevHash', v_entry.previous_hash
    )::TEXT;
    
    v_recomputed_hash := encode(sha256(v_canonical_content::bytea), 'hex');
    
    IF v_entry.entry_hash != v_recomputed_hash THEN
      v_first_invalid := jsonb_build_object(
        'sequence_number', v_entry.sequence_number,
        'expected_hash', v_recomputed_hash,
        'actual_hash', v_entry.entry_hash,
        'issue', 'Entry content has been modified'
      );
      EXIT;
    END IF;
    
    v_previous_hash := v_entry.entry_hash;
    v_entries_verified := v_entries_verified + 1;
  END LOOP;
  
  RETURN jsonb_build_object(
    'valid', v_first_invalid IS NULL,
    'entries_verified', v_entries_verified,
    'first_invalid_entry', v_first_invalid,
    'verification_timestamp', now()
  );
END;
$$ LANGUAGE plpgsql;

-- Function to compute Merkle root
CREATE OR REPLACE FUNCTION compute_merkle_root(p_hashes TEXT[]) RETURNS TEXT AS $$
DECLARE
  v_level TEXT[];
  v_next_level TEXT[];
  v_i INTEGER;
  v_left TEXT;
  v_right TEXT;
BEGIN
  IF array_length(p_hashes, 1) IS NULL THEN
    RETURN '';
  END IF;
  
  IF array_length(p_hashes, 1) = 1 THEN
    RETURN p_hashes[1];
  END IF;
  
  v_level := p_hashes;
  
  WHILE array_length(v_level, 1) > 1 LOOP
    v_next_level := ARRAY[]::TEXT[];
    v_i := 1;
    
    WHILE v_i <= array_length(v_level, 1) LOOP
      v_left := v_level[v_i];
      v_right := COALESCE(v_level[v_i + 1], v_left);
      v_next_level := array_append(v_next_level, encode(sha256((v_left || v_right)::bytea), 'hex'));
      v_i := v_i + 2;
    END LOOP;
    
    v_level := v_next_level;
  END LOOP;
  
  RETURN v_level[1];
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- Row-Level Security
-- ============================================================

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_witnesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_reports ENABLE ROW LEVEL SECURITY;

-- Audit log is read-only for authenticated users
CREATE POLICY "audit_log_select" ON audit_log
  FOR SELECT USING (
    -- Users can see audit entries for resources they have access to
    resource_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
    OR
    -- Or entries about themselves
    actor_id = auth.uid()
  );

-- Only system can insert audit entries
CREATE POLICY "audit_log_insert" ON audit_log
  FOR INSERT WITH CHECK (true); -- Controlled by application layer

CREATE POLICY "audit_witnesses_select" ON audit_witnesses
  FOR SELECT USING (true);

CREATE POLICY "audit_reports_select" ON audit_reports
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
    OR generated_by = auth.uid()
  );

-- Grant permissions
GRANT SELECT ON audit_log TO authenticated;
GRANT SELECT ON audit_witnesses TO authenticated;
GRANT SELECT ON audit_reports TO authenticated;
GRANT INSERT ON audit_log TO service_role;
GRANT INSERT ON audit_witnesses TO service_role;
GRANT INSERT ON audit_reports TO authenticated;
GRANT USAGE ON SEQUENCE audit_log_sequence_number_seq TO authenticated;
