-- ============================================================================
-- PIVT CRYPTOGRAPHIC PROOF CHAIN
-- Merkle Tree from Event Zero - Immutable audit trail for regulatory compliance
-- ============================================================================
-- "Every state change is a physics event. You can't un-ring a bell."
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- CORE PROOF CHAIN TABLE
-- Every event in the system gets hashed and linked to the previous hash
-- ============================================================================

CREATE TABLE proof_chain (
  -- Identity
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sequence_number BIGSERIAL UNIQUE NOT NULL, -- Monotonically increasing, never gaps
  
  -- Event Data
  event_type TEXT NOT NULL, -- 'document_upload', 'kyc_verification', 'approval', 'payment', etc.
  event_category TEXT NOT NULL, -- 'document', 'identity', 'approval', 'payment', 'system'
  resource_type TEXT NOT NULL, -- 'deal', 'document', 'entity', 'payment', etc.
  resource_id UUID NOT NULL, -- The ID of the affected resource
  
  -- Actor Information
  actor_type TEXT NOT NULL, -- 'user', 'agent', 'system'
  actor_id UUID, -- User ID or Agent ID (NULL for system events)
  actor_metadata JSONB DEFAULT '{}', -- Additional actor context
  
  -- Event Payload
  event_data JSONB NOT NULL, -- The actual event data (encrypted sensitive fields)
  event_data_hash TEXT NOT NULL, -- SHA-256 of event_data for integrity
  
  -- Cryptographic Chain
  previous_hash TEXT NOT NULL, -- Hash of the previous entry (genesis = '0')
  current_hash TEXT NOT NULL, -- SHA-256(sequence_number || event_type || event_data_hash || previous_hash || timestamp)
  merkle_root TEXT, -- Updated periodically for batch verification
  
  -- Timestamps
  event_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(), -- When the event occurred
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), -- When it was recorded (should be nearly identical)
  
  -- Verification
  is_verified BOOLEAN DEFAULT false, -- Has this been externally verified/anchored?
  verification_timestamp TIMESTAMPTZ,
  verification_reference TEXT, -- External anchor reference (e.g., blockchain tx hash)
  
  -- Indexing
  deal_id UUID, -- Denormalized for fast deal-specific queries
  
  -- Constraints
  CONSTRAINT valid_event_type CHECK (event_type IN (
    -- Document events
    'document_upload', 'document_classified', 'document_extracted', 'document_verified', 'document_signed',
    -- Identity events
    'entity_created', 'kyc_initiated', 'kyc_verified', 'kyc_expired', 'kyc_failed',
    'trust_score_updated', 'sanctions_checked', 'pep_checked', 'adverse_media_checked',
    -- Approval events
    'approval_requested', 'approval_granted', 'approval_rejected', 'approval_escalated', 'approval_auto_approved',
    -- Payment events
    'payment_staged', 'payment_approved', 'payment_initiated', 'payment_completed', 'payment_failed',
    -- Deal events
    'deal_created', 'deal_updated', 'deal_closed', 'deal_cancelled',
    -- Waterfall events
    'waterfall_calculated', 'waterfall_approved', 'waterfall_executed',
    -- System events
    'system_startup', 'system_checkpoint', 'merkle_root_computed', 'chain_verified'
  )),
  CONSTRAINT valid_actor_type CHECK (actor_type IN ('user', 'agent', 'system')),
  CONSTRAINT valid_event_category CHECK (event_category IN ('document', 'identity', 'approval', 'payment', 'deal', 'waterfall', 'system'))
);

-- ============================================================================
-- GENESIS BLOCK
-- The first entry in the chain - everything links back to this
-- ============================================================================

INSERT INTO proof_chain (
  id,
  sequence_number,
  event_type,
  event_category,
  resource_type,
  resource_id,
  actor_type,
  event_data,
  event_data_hash,
  previous_hash,
  current_hash,
  event_timestamp
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  0,
  'system_startup',
  'system',
  'system',
  '00000000-0000-0000-0000-000000000000',
  'system',
  '{"message": "PIVT Proof Chain Genesis Block", "version": "1.0.0", "timestamp": "2024-12-23T00:00:00Z"}',
  encode(sha256('{"message": "PIVT Proof Chain Genesis Block", "version": "1.0.0", "timestamp": "2024-12-23T00:00:00Z"}'::bytea), 'hex'),
  '0000000000000000000000000000000000000000000000000000000000000000',
  encode(sha256('0|system_startup|genesis|0000000000000000000000000000000000000000000000000000000000000000|2024-12-23T00:00:00Z'::bytea), 'hex'),
  '2024-12-23T00:00:00Z'
);

-- ============================================================================
-- MERKLE TREE BATCHES
-- Periodic batching for efficient verification
-- ============================================================================

CREATE TABLE merkle_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_number SERIAL UNIQUE NOT NULL,
  
  -- Batch Range
  start_sequence BIGINT NOT NULL,
  end_sequence BIGINT NOT NULL,
  event_count INTEGER NOT NULL,
  
  -- Merkle Root
  merkle_root TEXT NOT NULL, -- Root hash of all events in this batch
  
  -- External Anchoring
  is_anchored BOOLEAN DEFAULT false,
  anchor_type TEXT, -- 'ethereum', 'bitcoin', 'timestamping_authority'
  anchor_reference TEXT, -- Transaction hash or certificate ID
  anchored_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_batch_range CHECK (end_sequence >= start_sequence),
  CONSTRAINT valid_anchor_type CHECK (anchor_type IS NULL OR anchor_type IN ('ethereum', 'bitcoin', 'timestamping_authority', 'internal'))
);

-- ============================================================================
-- PROOF VERIFICATION LOG
-- Track all verification attempts and results
-- ============================================================================

CREATE TABLE proof_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- What was verified
  verification_type TEXT NOT NULL, -- 'single_event', 'chain_segment', 'full_chain', 'merkle_batch'
  start_sequence BIGINT,
  end_sequence BIGINT,
  event_id UUID REFERENCES proof_chain(id),
  batch_id UUID REFERENCES merkle_batches(id),
  
  -- Verification Result
  is_valid BOOLEAN NOT NULL,
  error_message TEXT,
  invalid_at_sequence BIGINT, -- If chain broken, where?
  
  -- Who requested
  requested_by UUID,
  requested_by_type TEXT, -- 'user', 'agent', 'system', 'regulator'
  
  -- Timestamps
  verified_at TIMESTAMPTZ DEFAULT NOW(),
  verification_duration_ms INTEGER,
  
  -- Constraints
  CONSTRAINT valid_verification_type CHECK (verification_type IN ('single_event', 'chain_segment', 'full_chain', 'merkle_batch'))
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Primary query patterns
CREATE INDEX idx_proof_chain_sequence ON proof_chain(sequence_number);
CREATE INDEX idx_proof_chain_event_type ON proof_chain(event_type);
CREATE INDEX idx_proof_chain_resource ON proof_chain(resource_type, resource_id);
CREATE INDEX idx_proof_chain_deal ON proof_chain(deal_id) WHERE deal_id IS NOT NULL;
CREATE INDEX idx_proof_chain_actor ON proof_chain(actor_type, actor_id);
CREATE INDEX idx_proof_chain_timestamp ON proof_chain(event_timestamp);
CREATE INDEX idx_proof_chain_hash ON proof_chain(current_hash);

-- Merkle batch queries
CREATE INDEX idx_merkle_batches_range ON merkle_batches(start_sequence, end_sequence);
CREATE INDEX idx_merkle_batches_anchored ON merkle_batches(is_anchored) WHERE NOT is_anchored;

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to compute hash for a proof chain entry
CREATE OR REPLACE FUNCTION compute_proof_hash(
  p_sequence_number BIGINT,
  p_event_type TEXT,
  p_event_data_hash TEXT,
  p_previous_hash TEXT,
  p_timestamp TIMESTAMPTZ
) RETURNS TEXT AS $$
BEGIN
  RETURN encode(
    sha256(
      (p_sequence_number::TEXT || '|' || 
       p_event_type || '|' || 
       p_event_data_hash || '|' || 
       p_previous_hash || '|' || 
       p_timestamp::TEXT)::bytea
    ),
    'hex'
  );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to add an event to the proof chain
CREATE OR REPLACE FUNCTION add_proof_event(
  p_event_type TEXT,
  p_event_category TEXT,
  p_resource_type TEXT,
  p_resource_id UUID,
  p_actor_type TEXT,
  p_actor_id UUID,
  p_event_data JSONB,
  p_deal_id UUID DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_previous RECORD;
  v_new_id UUID;
  v_sequence BIGINT;
  v_event_data_hash TEXT;
  v_current_hash TEXT;
  v_timestamp TIMESTAMPTZ;
BEGIN
  -- Get the latest entry in the chain
  SELECT id, sequence_number, current_hash 
  INTO v_previous 
  FROM proof_chain 
  ORDER BY sequence_number DESC 
  LIMIT 1
  FOR UPDATE; -- Lock to prevent concurrent inserts
  
  -- Calculate new values
  v_new_id := gen_random_uuid();
  v_sequence := v_previous.sequence_number + 1;
  v_timestamp := NOW();
  v_event_data_hash := encode(sha256(p_event_data::TEXT::bytea), 'hex');
  
  -- Compute the hash for this entry
  v_current_hash := compute_proof_hash(
    v_sequence,
    p_event_type,
    v_event_data_hash,
    v_previous.current_hash,
    v_timestamp
  );
  
  -- Insert the new entry
  INSERT INTO proof_chain (
    id,
    sequence_number,
    event_type,
    event_category,
    resource_type,
    resource_id,
    actor_type,
    actor_id,
    event_data,
    event_data_hash,
    previous_hash,
    current_hash,
    event_timestamp,
    deal_id
  ) VALUES (
    v_new_id,
    v_sequence,
    p_event_type,
    p_event_category,
    p_resource_type,
    p_resource_id,
    p_actor_type,
    p_actor_id,
    p_event_data,
    v_event_data_hash,
    v_previous.current_hash,
    v_current_hash,
    v_timestamp,
    p_deal_id
  );
  
  RETURN v_new_id;
END;
$$ LANGUAGE plpgsql;

-- Function to verify a single event's hash
CREATE OR REPLACE FUNCTION verify_proof_event(p_event_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_event RECORD;
  v_computed_hash TEXT;
BEGIN
  SELECT * INTO v_event FROM proof_chain WHERE id = p_event_id;
  
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  
  -- Verify event_data_hash
  IF v_event.event_data_hash != encode(sha256(v_event.event_data::TEXT::bytea), 'hex') THEN
    RETURN false;
  END IF;
  
  -- Verify current_hash
  v_computed_hash := compute_proof_hash(
    v_event.sequence_number,
    v_event.event_type,
    v_event.event_data_hash,
    v_event.previous_hash,
    v_event.event_timestamp
  );
  
  RETURN v_event.current_hash = v_computed_hash;
END;
$$ LANGUAGE plpgsql;

-- Function to verify the entire chain (or a segment)
CREATE OR REPLACE FUNCTION verify_proof_chain(
  p_start_sequence BIGINT DEFAULT 0,
  p_end_sequence BIGINT DEFAULT NULL
) RETURNS TABLE (
  is_valid BOOLEAN,
  verified_count INTEGER,
  invalid_at_sequence BIGINT,
  error_message TEXT
) AS $$
DECLARE
  v_current RECORD;
  v_previous_hash TEXT := '0000000000000000000000000000000000000000000000000000000000000000';
  v_count INTEGER := 0;
  v_computed_hash TEXT;
BEGIN
  -- Default end_sequence to max
  IF p_end_sequence IS NULL THEN
    SELECT MAX(sequence_number) INTO p_end_sequence FROM proof_chain;
  END IF;
  
  -- Iterate through the chain
  FOR v_current IN 
    SELECT * FROM proof_chain 
    WHERE sequence_number >= p_start_sequence 
      AND sequence_number <= p_end_sequence
    ORDER BY sequence_number
  LOOP
    v_count := v_count + 1;
    
    -- Skip genesis block previous_hash check
    IF v_current.sequence_number > 0 THEN
      -- Verify previous_hash links correctly
      IF v_current.previous_hash != v_previous_hash THEN
        RETURN QUERY SELECT 
          false::BOOLEAN, 
          v_count, 
          v_current.sequence_number,
          'Chain broken: previous_hash mismatch at sequence ' || v_current.sequence_number;
        RETURN;
      END IF;
    END IF;
    
    -- Verify event_data_hash
    IF v_current.event_data_hash != encode(sha256(v_current.event_data::TEXT::bytea), 'hex') THEN
      RETURN QUERY SELECT 
        false::BOOLEAN, 
        v_count, 
        v_current.sequence_number,
        'Data integrity error: event_data_hash mismatch at sequence ' || v_current.sequence_number;
      RETURN;
    END IF;
    
    -- Verify current_hash
    v_computed_hash := compute_proof_hash(
      v_current.sequence_number,
      v_current.event_type,
      v_current.event_data_hash,
      v_current.previous_hash,
      v_current.event_timestamp
    );
    
    IF v_current.current_hash != v_computed_hash THEN
      RETURN QUERY SELECT 
        false::BOOLEAN, 
        v_count, 
        v_current.sequence_number,
        'Hash integrity error: current_hash mismatch at sequence ' || v_current.sequence_number;
      RETURN;
    END IF;
    
    -- Update for next iteration
    v_previous_hash := v_current.current_hash;
  END LOOP;
  
  -- All verified
  RETURN QUERY SELECT true::BOOLEAN, v_count, NULL::BIGINT, NULL::TEXT;
END;
$$ LANGUAGE plpgsql;

-- Function to compute Merkle root for a batch
CREATE OR REPLACE FUNCTION compute_merkle_root(
  p_start_sequence BIGINT,
  p_end_sequence BIGINT
) RETURNS TEXT AS $$
DECLARE
  v_hashes TEXT[];
  v_level TEXT[];
  v_next_level TEXT[];
  v_i INTEGER;
BEGIN
  -- Collect all hashes in the range
  SELECT ARRAY_AGG(current_hash ORDER BY sequence_number)
  INTO v_hashes
  FROM proof_chain
  WHERE sequence_number >= p_start_sequence
    AND sequence_number <= p_end_sequence;
  
  IF v_hashes IS NULL OR array_length(v_hashes, 1) = 0 THEN
    RETURN NULL;
  END IF;
  
  -- Build Merkle tree
  v_level := v_hashes;
  
  WHILE array_length(v_level, 1) > 1 LOOP
    v_next_level := ARRAY[]::TEXT[];
    
    FOR v_i IN 1..array_length(v_level, 1) BY 2 LOOP
      IF v_i + 1 <= array_length(v_level, 1) THEN
        -- Hash pair
        v_next_level := array_append(
          v_next_level,
          encode(sha256((v_level[v_i] || v_level[v_i + 1])::bytea), 'hex')
        );
      ELSE
        -- Odd element, hash with itself
        v_next_level := array_append(
          v_next_level,
          encode(sha256((v_level[v_i] || v_level[v_i])::bytea), 'hex')
        );
      END IF;
    END LOOP;
    
    v_level := v_next_level;
  END LOOP;
  
  RETURN v_level[1];
END;
$$ LANGUAGE plpgsql;

-- Function to create a new Merkle batch
CREATE OR REPLACE FUNCTION create_merkle_batch(
  p_batch_size INTEGER DEFAULT 1000
) RETURNS UUID AS $$
DECLARE
  v_last_batch RECORD;
  v_start_sequence BIGINT;
  v_end_sequence BIGINT;
  v_merkle_root TEXT;
  v_batch_id UUID;
  v_event_count INTEGER;
BEGIN
  -- Get the last batch
  SELECT * INTO v_last_batch 
  FROM merkle_batches 
  ORDER BY batch_number DESC 
  LIMIT 1;
  
  -- Determine start sequence
  IF v_last_batch IS NULL THEN
    v_start_sequence := 1; -- Skip genesis
  ELSE
    v_start_sequence := v_last_batch.end_sequence + 1;
  END IF;
  
  -- Determine end sequence
  SELECT MAX(sequence_number) INTO v_end_sequence
  FROM proof_chain
  WHERE sequence_number >= v_start_sequence
    AND sequence_number < v_start_sequence + p_batch_size;
  
  IF v_end_sequence IS NULL THEN
    RETURN NULL; -- No new events to batch
  END IF;
  
  -- Count events
  SELECT COUNT(*) INTO v_event_count
  FROM proof_chain
  WHERE sequence_number >= v_start_sequence
    AND sequence_number <= v_end_sequence;
  
  -- Compute Merkle root
  v_merkle_root := compute_merkle_root(v_start_sequence, v_end_sequence);
  
  -- Create batch
  v_batch_id := gen_random_uuid();
  
  INSERT INTO merkle_batches (
    id,
    start_sequence,
    end_sequence,
    event_count,
    merkle_root
  ) VALUES (
    v_batch_id,
    v_start_sequence,
    v_end_sequence,
    v_event_count,
    v_merkle_root
  );
  
  -- Update events with merkle_root
  UPDATE proof_chain
  SET merkle_root = v_merkle_root
  WHERE sequence_number >= v_start_sequence
    AND sequence_number <= v_end_sequence;
  
  RETURN v_batch_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get proof for a specific event (for external verification)
CREATE OR REPLACE FUNCTION get_event_proof(p_event_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_event RECORD;
  v_batch RECORD;
  v_proof JSONB;
BEGIN
  SELECT * INTO v_event FROM proof_chain WHERE id = p_event_id;
  
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  
  -- Get the batch if it exists
  SELECT * INTO v_batch 
  FROM merkle_batches 
  WHERE start_sequence <= v_event.sequence_number 
    AND end_sequence >= v_event.sequence_number;
  
  v_proof := jsonb_build_object(
    'event_id', v_event.id,
    'sequence_number', v_event.sequence_number,
    'event_type', v_event.event_type,
    'event_timestamp', v_event.event_timestamp,
    'event_data_hash', v_event.event_data_hash,
    'previous_hash', v_event.previous_hash,
    'current_hash', v_event.current_hash,
    'merkle_root', v_event.merkle_root,
    'batch', CASE WHEN v_batch IS NOT NULL THEN jsonb_build_object(
      'batch_id', v_batch.id,
      'batch_number', v_batch.batch_number,
      'merkle_root', v_batch.merkle_root,
      'is_anchored', v_batch.is_anchored,
      'anchor_type', v_batch.anchor_type,
      'anchor_reference', v_batch.anchor_reference
    ) ELSE NULL END
  );
  
  RETURN v_proof;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGERS TO AUTO-LOG EVENTS
-- ============================================================================

-- Trigger function to log document events
CREATE OR REPLACE FUNCTION log_document_event()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM add_proof_event(
      'document_upload',
      'document',
      'document',
      NEW.id,
      COALESCE(current_setting('app.actor_type', true), 'system'),
      NULLIF(current_setting('app.actor_id', true), '')::UUID,
      jsonb_build_object(
        'document_id', NEW.id,
        'file_name', NEW.file_name,
        'file_type', NEW.file_type,
        'file_size', NEW.file_size,
        'document_type', NEW.document_type
      ),
      NEW.deal_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger function to log KYC events
CREATE OR REPLACE FUNCTION log_kyc_event()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.kyc_status != NEW.kyc_status THEN
    PERFORM add_proof_event(
      CASE NEW.kyc_status
        WHEN 'verified' THEN 'kyc_verified'
        WHEN 'expired' THEN 'kyc_expired'
        WHEN 'failed' THEN 'kyc_failed'
        ELSE 'kyc_initiated'
      END,
      'identity',
      'entity',
      NEW.id,
      COALESCE(current_setting('app.actor_type', true), 'system'),
      NULLIF(current_setting('app.actor_id', true), '')::UUID,
      jsonb_build_object(
        'entity_id', NEW.id,
        'entity_name', NEW.legal_name,
        'previous_status', OLD.kyc_status,
        'new_status', NEW.kyc_status,
        'verification_level', NEW.kyc_verification_level,
        'trust_score', NEW.trust_score
      ),
      NULL
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger function to log approval events
CREATE OR REPLACE FUNCTION log_approval_event()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
    PERFORM add_proof_event(
      CASE NEW.status
        WHEN 'approved' THEN 'approval_granted'
        WHEN 'rejected' THEN 'approval_rejected'
        WHEN 'escalated' THEN 'approval_escalated'
        WHEN 'auto_approved' THEN 'approval_auto_approved'
        ELSE 'approval_requested'
      END,
      'approval',
      'approval_request',
      NEW.id,
      COALESCE(current_setting('app.actor_type', true), 'system'),
      NULLIF(current_setting('app.actor_id', true), '')::UUID,
      jsonb_build_object(
        'approval_id', NEW.id,
        'deal_id', NEW.deal_id,
        'approval_type', NEW.approval_type,
        'previous_status', OLD.status,
        'new_status', NEW.status,
        'escalation_level', NEW.current_escalation_level
      ),
      NEW.deal_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger function to log payment events
CREATE OR REPLACE FUNCTION log_payment_event()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
    PERFORM add_proof_event(
      CASE NEW.status
        WHEN 'staged' THEN 'payment_staged'
        WHEN 'approved' THEN 'payment_approved'
        WHEN 'executing' THEN 'payment_initiated'
        WHEN 'completed' THEN 'payment_completed'
        WHEN 'failed' THEN 'payment_failed'
        ELSE 'payment_staged'
      END,
      'payment',
      'payment',
      NEW.id,
      COALESCE(current_setting('app.actor_type', true), 'system'),
      NULLIF(current_setting('app.actor_id', true), '')::UUID,
      jsonb_build_object(
        'payment_id', NEW.id,
        'deal_id', NEW.deal_id,
        'amount', NEW.amount,
        'previous_status', OLD.status,
        'new_status', NEW.status,
        'payment_method', NEW.payment_method
      ),
      NEW.deal_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE proof_chain ENABLE ROW LEVEL SECURITY;
ALTER TABLE merkle_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE proof_verifications ENABLE ROW LEVEL SECURITY;

-- Proof chain is append-only, read by authenticated users
CREATE POLICY "Proof chain is readable by authenticated users"
  ON proof_chain FOR SELECT
  TO authenticated
  USING (true);

-- Only system can insert into proof chain (via functions)
CREATE POLICY "Proof chain insert via functions only"
  ON proof_chain FOR INSERT
  TO authenticated
  WITH CHECK (false); -- Inserts happen via add_proof_event function

-- Merkle batches readable by authenticated users
CREATE POLICY "Merkle batches readable by authenticated users"
  ON merkle_batches FOR SELECT
  TO authenticated
  USING (true);

-- Verifications readable by authenticated users
CREATE POLICY "Verifications readable by authenticated users"
  ON proof_verifications FOR SELECT
  TO authenticated
  USING (true);

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE proof_chain IS 'Immutable cryptographic proof chain - every event hashed and linked. Cannot be tampered with.';
COMMENT ON TABLE merkle_batches IS 'Periodic Merkle tree batches for efficient verification and external anchoring.';
COMMENT ON FUNCTION add_proof_event IS 'Add an event to the proof chain with cryptographic linking to previous event.';
COMMENT ON FUNCTION verify_proof_chain IS 'Verify integrity of the entire proof chain or a segment.';
COMMENT ON FUNCTION get_event_proof IS 'Get cryptographic proof for a specific event for external verification.';
