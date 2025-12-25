-- ============================================================================
-- PIVT EVENT SOURCING ARCHITECTURE
-- Never Store State, Only Events - Perfect audit trail forever
-- ============================================================================
-- "State is derived. Events are physics. Build on physics."
-- ============================================================================

-- ============================================================================
-- CORE EVENT STORE
-- The single source of truth - all state is derived from events
-- ============================================================================

CREATE TABLE event_store (
  -- Identity
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sequence_number BIGSERIAL UNIQUE NOT NULL,
  
  -- Event Classification
  aggregate_type TEXT NOT NULL, -- 'deal', 'entity', 'document', 'payment', 'waterfall'
  aggregate_id UUID NOT NULL, -- The ID of the aggregate this event belongs to
  event_type TEXT NOT NULL, -- Specific event type
  event_version INTEGER DEFAULT 1, -- Schema version for this event type
  
  -- Event Data
  event_data JSONB NOT NULL, -- The event payload
  metadata JSONB DEFAULT '{}', -- Correlation IDs, causation, etc.
  
  -- Actor
  actor_type TEXT NOT NULL, -- 'user', 'agent', 'system'
  actor_id UUID,
  
  -- Timestamps
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), -- When the event happened
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), -- When it was stored
  
  -- Optimistic Concurrency
  expected_version INTEGER, -- For conflict detection
  
  -- Constraints
  CONSTRAINT valid_aggregate_type CHECK (aggregate_type IN (
    'deal', 'entity', 'document', 'payment', 'waterfall', 'approval', 'kyc'
  )),
  CONSTRAINT valid_actor_type CHECK (actor_type IN ('user', 'agent', 'system'))
);

-- Unique constraint for optimistic concurrency
CREATE UNIQUE INDEX idx_event_store_aggregate_version 
ON event_store(aggregate_type, aggregate_id, expected_version) 
WHERE expected_version IS NOT NULL;

-- ============================================================================
-- EVENT TYPE REGISTRY
-- Define all valid event types and their schemas
-- ============================================================================

CREATE TABLE event_type_registry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Event Type Definition
  aggregate_type TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_version INTEGER NOT NULL DEFAULT 1,
  
  -- Schema
  json_schema JSONB NOT NULL, -- JSON Schema for validation
  
  -- Metadata
  description TEXT,
  is_deprecated BOOLEAN DEFAULT false,
  deprecated_at TIMESTAMPTZ,
  replacement_event_type TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_event_type UNIQUE (aggregate_type, event_type, event_version)
);

-- ============================================================================
-- PROJECTIONS (Materialized Views of State)
-- State is computed by replaying events
-- ============================================================================

-- Deal Projection - Current state of deals
CREATE TABLE projection_deals (
  id UUID PRIMARY KEY,
  
  -- Current State (derived from events)
  deal_name TEXT,
  deal_type TEXT,
  status TEXT,
  
  -- Financial State
  purchase_price DECIMAL(15,2),
  total_fees DECIMAL(15,2),
  net_proceeds DECIMAL(15,2),
  
  -- Parties
  buyer_entity_id UUID,
  seller_entity_id UUID,
  target_entity_id UUID,
  
  -- Dates
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  
  -- Event Tracking
  last_event_sequence BIGINT NOT NULL,
  last_event_id UUID NOT NULL,
  projection_updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Entity Projection - Current state of entities
CREATE TABLE projection_entities (
  id UUID PRIMARY KEY,
  
  -- Current State
  entity_type TEXT,
  legal_name TEXT,
  
  -- KYC State
  kyc_status TEXT,
  kyc_verified_at TIMESTAMPTZ,
  trust_score INTEGER,
  
  -- Network State
  connection_count INTEGER DEFAULT 0,
  deal_count INTEGER DEFAULT 0,
  
  -- Event Tracking
  last_event_sequence BIGINT NOT NULL,
  last_event_id UUID NOT NULL,
  projection_updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document Projection - Current state of documents
CREATE TABLE projection_documents (
  id UUID PRIMARY KEY,
  
  -- Current State
  deal_id UUID,
  file_name TEXT,
  document_type TEXT,
  
  -- Extraction State
  extraction_status TEXT,
  extraction_confidence DECIMAL(3,2),
  extracted_metrics JSONB,
  
  -- Verification State
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID,
  verified_at TIMESTAMPTZ,
  
  -- Event Tracking
  last_event_sequence BIGINT NOT NULL,
  last_event_id UUID NOT NULL,
  projection_updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payment Projection - Current state of payments
CREATE TABLE projection_payments (
  id UUID PRIMARY KEY,
  
  -- Current State
  deal_id UUID,
  waterfall_id UUID,
  recipient_entity_id UUID,
  
  -- Payment Details
  amount DECIMAL(15,2),
  payment_method TEXT,
  status TEXT,
  
  -- Execution
  staged_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  executed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  
  -- Event Tracking
  last_event_sequence BIGINT NOT NULL,
  last_event_id UUID NOT NULL,
  projection_updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SNAPSHOTS
-- Periodic snapshots for faster replay
-- ============================================================================

CREATE TABLE aggregate_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Aggregate Identity
  aggregate_type TEXT NOT NULL,
  aggregate_id UUID NOT NULL,
  
  -- Snapshot Data
  snapshot_data JSONB NOT NULL, -- Full state at this point
  
  -- Event Reference
  at_sequence_number BIGINT NOT NULL,
  at_event_id UUID NOT NULL REFERENCES event_store(id),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_snapshot UNIQUE (aggregate_type, aggregate_id, at_sequence_number)
);

-- ============================================================================
-- SUBSCRIPTIONS
-- Track consumers and their positions
-- ============================================================================

CREATE TABLE event_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Subscription Identity
  subscription_name TEXT NOT NULL UNIQUE,
  subscriber_type TEXT NOT NULL, -- 'projection', 'integration', 'notification', 'analytics'
  
  -- Position
  last_processed_sequence BIGINT DEFAULT 0,
  last_processed_at TIMESTAMPTZ,
  
  -- Filtering
  aggregate_types TEXT[], -- NULL = all types
  event_types TEXT[], -- NULL = all events
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'paused', 'failed'
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to append an event to the store
CREATE OR REPLACE FUNCTION append_event(
  p_aggregate_type TEXT,
  p_aggregate_id UUID,
  p_event_type TEXT,
  p_event_data JSONB,
  p_actor_type TEXT DEFAULT 'system',
  p_actor_id UUID DEFAULT NULL,
  p_expected_version INTEGER DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'
) RETURNS UUID AS $$
DECLARE
  v_event_id UUID;
  v_current_version INTEGER;
BEGIN
  -- Check optimistic concurrency if expected_version provided
  IF p_expected_version IS NOT NULL THEN
    SELECT COUNT(*) INTO v_current_version
    FROM event_store
    WHERE aggregate_type = p_aggregate_type
      AND aggregate_id = p_aggregate_id;
    
    IF v_current_version != p_expected_version THEN
      RAISE EXCEPTION 'Concurrency conflict: expected version %, actual version %', 
        p_expected_version, v_current_version;
    END IF;
  END IF;
  
  -- Insert the event
  INSERT INTO event_store (
    aggregate_type,
    aggregate_id,
    event_type,
    event_data,
    metadata,
    actor_type,
    actor_id,
    expected_version
  ) VALUES (
    p_aggregate_type,
    p_aggregate_id,
    p_event_type,
    p_event_data,
    p_metadata,
    p_actor_type,
    p_actor_id,
    p_expected_version
  )
  RETURNING id INTO v_event_id;
  
  -- Also add to proof chain for cryptographic integrity
  PERFORM add_proof_event(
    p_event_type,
    p_aggregate_type,
    p_aggregate_type,
    p_aggregate_id,
    p_actor_type,
    p_actor_id,
    p_event_data,
    CASE WHEN p_aggregate_type = 'deal' THEN p_aggregate_id ELSE NULL END
  );
  
  RETURN v_event_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get events for an aggregate
CREATE OR REPLACE FUNCTION get_aggregate_events(
  p_aggregate_type TEXT,
  p_aggregate_id UUID,
  p_from_sequence BIGINT DEFAULT 0,
  p_to_sequence BIGINT DEFAULT NULL
) RETURNS TABLE (
  id UUID,
  sequence_number BIGINT,
  event_type TEXT,
  event_data JSONB,
  metadata JSONB,
  actor_type TEXT,
  actor_id UUID,
  occurred_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    e.id,
    e.sequence_number,
    e.event_type,
    e.event_data,
    e.metadata,
    e.actor_type,
    e.actor_id,
    e.occurred_at
  FROM event_store e
  WHERE e.aggregate_type = p_aggregate_type
    AND e.aggregate_id = p_aggregate_id
    AND e.sequence_number > p_from_sequence
    AND (p_to_sequence IS NULL OR e.sequence_number <= p_to_sequence)
  ORDER BY e.sequence_number;
END;
$$ LANGUAGE plpgsql;

-- Function to rebuild a projection from events
CREATE OR REPLACE FUNCTION rebuild_deal_projection(p_deal_id UUID)
RETURNS VOID AS $$
DECLARE
  v_event RECORD;
  v_state JSONB := '{}';
  v_last_sequence BIGINT := 0;
  v_last_event_id UUID;
BEGIN
  -- Delete existing projection
  DELETE FROM projection_deals WHERE id = p_deal_id;
  
  -- Replay all events
  FOR v_event IN
    SELECT * FROM event_store
    WHERE aggregate_type = 'deal'
      AND aggregate_id = p_deal_id
    ORDER BY sequence_number
  LOOP
    -- Apply event to state
    CASE v_event.event_type
      WHEN 'deal_created' THEN
        v_state := v_event.event_data;
        v_state := v_state || jsonb_build_object('status', 'draft');
      
      WHEN 'deal_updated' THEN
        v_state := v_state || v_event.event_data;
      
      WHEN 'deal_submitted' THEN
        v_state := v_state || jsonb_build_object('status', 'submitted');
      
      WHEN 'deal_approved' THEN
        v_state := v_state || jsonb_build_object('status', 'approved');
      
      WHEN 'deal_closed' THEN
        v_state := v_state || jsonb_build_object(
          'status', 'closed',
          'closed_at', v_event.occurred_at
        );
      
      WHEN 'deal_cancelled' THEN
        v_state := v_state || jsonb_build_object('status', 'cancelled');
      
      ELSE
        -- Unknown event type, just merge data
        v_state := v_state || v_event.event_data;
    END CASE;
    
    v_last_sequence := v_event.sequence_number;
    v_last_event_id := v_event.id;
  END LOOP;
  
  -- Insert projection if we have events
  IF v_last_event_id IS NOT NULL THEN
    INSERT INTO projection_deals (
      id,
      deal_name,
      deal_type,
      status,
      purchase_price,
      total_fees,
      net_proceeds,
      buyer_entity_id,
      seller_entity_id,
      target_entity_id,
      created_at,
      updated_at,
      closed_at,
      last_event_sequence,
      last_event_id
    ) VALUES (
      p_deal_id,
      v_state->>'deal_name',
      v_state->>'deal_type',
      v_state->>'status',
      (v_state->>'purchase_price')::DECIMAL,
      (v_state->>'total_fees')::DECIMAL,
      (v_state->>'net_proceeds')::DECIMAL,
      (v_state->>'buyer_entity_id')::UUID,
      (v_state->>'seller_entity_id')::UUID,
      (v_state->>'target_entity_id')::UUID,
      (v_state->>'created_at')::TIMESTAMPTZ,
      NOW(),
      (v_state->>'closed_at')::TIMESTAMPTZ,
      v_last_sequence,
      v_last_event_id
    );
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to get state at a specific point in time
CREATE OR REPLACE FUNCTION get_deal_state_at(
  p_deal_id UUID,
  p_at_timestamp TIMESTAMPTZ
) RETURNS JSONB AS $$
DECLARE
  v_event RECORD;
  v_state JSONB := '{}';
BEGIN
  -- Replay events up to the timestamp
  FOR v_event IN
    SELECT * FROM event_store
    WHERE aggregate_type = 'deal'
      AND aggregate_id = p_deal_id
      AND occurred_at <= p_at_timestamp
    ORDER BY sequence_number
  LOOP
    -- Apply event to state (same logic as rebuild)
    CASE v_event.event_type
      WHEN 'deal_created' THEN
        v_state := v_event.event_data;
        v_state := v_state || jsonb_build_object('status', 'draft');
      WHEN 'deal_updated' THEN
        v_state := v_state || v_event.event_data;
      WHEN 'deal_submitted' THEN
        v_state := v_state || jsonb_build_object('status', 'submitted');
      WHEN 'deal_approved' THEN
        v_state := v_state || jsonb_build_object('status', 'approved');
      WHEN 'deal_closed' THEN
        v_state := v_state || jsonb_build_object('status', 'closed', 'closed_at', v_event.occurred_at);
      WHEN 'deal_cancelled' THEN
        v_state := v_state || jsonb_build_object('status', 'cancelled');
      ELSE
        v_state := v_state || v_event.event_data;
    END CASE;
  END LOOP;
  
  RETURN v_state;
END;
$$ LANGUAGE plpgsql;

-- Function to create a snapshot
CREATE OR REPLACE FUNCTION create_aggregate_snapshot(
  p_aggregate_type TEXT,
  p_aggregate_id UUID
) RETURNS UUID AS $$
DECLARE
  v_snapshot_id UUID;
  v_last_event RECORD;
  v_state JSONB;
BEGIN
  -- Get the last event
  SELECT * INTO v_last_event
  FROM event_store
  WHERE aggregate_type = p_aggregate_type
    AND aggregate_id = p_aggregate_id
  ORDER BY sequence_number DESC
  LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  
  -- Get current state based on aggregate type
  CASE p_aggregate_type
    WHEN 'deal' THEN
      SELECT row_to_json(pd)::JSONB INTO v_state
      FROM projection_deals pd
      WHERE id = p_aggregate_id;
    WHEN 'entity' THEN
      SELECT row_to_json(pe)::JSONB INTO v_state
      FROM projection_entities pe
      WHERE id = p_aggregate_id;
    ELSE
      v_state := '{}';
  END CASE;
  
  -- Insert snapshot
  INSERT INTO aggregate_snapshots (
    aggregate_type,
    aggregate_id,
    snapshot_data,
    at_sequence_number,
    at_event_id
  ) VALUES (
    p_aggregate_type,
    p_aggregate_id,
    v_state,
    v_last_event.sequence_number,
    v_last_event.id
  )
  RETURNING id INTO v_snapshot_id;
  
  RETURN v_snapshot_id;
END;
$$ LANGUAGE plpgsql;

-- Function to process events for a subscription
CREATE OR REPLACE FUNCTION get_pending_events(
  p_subscription_name TEXT,
  p_batch_size INTEGER DEFAULT 100
) RETURNS TABLE (
  id UUID,
  sequence_number BIGINT,
  aggregate_type TEXT,
  aggregate_id UUID,
  event_type TEXT,
  event_data JSONB,
  metadata JSONB,
  occurred_at TIMESTAMPTZ
) AS $$
DECLARE
  v_subscription RECORD;
BEGIN
  -- Get subscription
  SELECT * INTO v_subscription
  FROM event_subscriptions
  WHERE subscription_name = p_subscription_name
    AND status = 'active';
  
  IF NOT FOUND THEN
    RETURN;
  END IF;
  
  -- Return pending events
  RETURN QUERY
  SELECT 
    e.id,
    e.sequence_number,
    e.aggregate_type,
    e.aggregate_id,
    e.event_type,
    e.event_data,
    e.metadata,
    e.occurred_at
  FROM event_store e
  WHERE e.sequence_number > v_subscription.last_processed_sequence
    AND (v_subscription.aggregate_types IS NULL OR e.aggregate_type = ANY(v_subscription.aggregate_types))
    AND (v_subscription.event_types IS NULL OR e.event_type = ANY(v_subscription.event_types))
  ORDER BY e.sequence_number
  LIMIT p_batch_size;
END;
$$ LANGUAGE plpgsql;

-- Function to acknowledge processed events
CREATE OR REPLACE FUNCTION acknowledge_events(
  p_subscription_name TEXT,
  p_last_sequence BIGINT
) RETURNS VOID AS $$
BEGIN
  UPDATE event_subscriptions
  SET 
    last_processed_sequence = p_last_sequence,
    last_processed_at = NOW(),
    updated_at = NOW()
  WHERE subscription_name = p_subscription_name;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_event_store_aggregate ON event_store(aggregate_type, aggregate_id);
CREATE INDEX idx_event_store_sequence ON event_store(sequence_number);
CREATE INDEX idx_event_store_event_type ON event_store(event_type);
CREATE INDEX idx_event_store_occurred_at ON event_store(occurred_at);
CREATE INDEX idx_event_store_actor ON event_store(actor_type, actor_id);

CREATE INDEX idx_aggregate_snapshots_aggregate ON aggregate_snapshots(aggregate_type, aggregate_id);
CREATE INDEX idx_aggregate_snapshots_sequence ON aggregate_snapshots(at_sequence_number DESC);

-- ============================================================================
-- DEFAULT SUBSCRIPTIONS
-- ============================================================================

INSERT INTO event_subscriptions (subscription_name, subscriber_type, aggregate_types) VALUES
  ('deal_projection', 'projection', ARRAY['deal']),
  ('entity_projection', 'projection', ARRAY['entity']),
  ('document_projection', 'projection', ARRAY['document']),
  ('payment_projection', 'projection', ARRAY['payment']),
  ('analytics', 'analytics', NULL), -- All events
  ('notifications', 'notification', NULL); -- All events

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE event_store ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_type_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE aggregate_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_subscriptions ENABLE ROW LEVEL SECURITY;

-- Event store is append-only, readable by authenticated users
CREATE POLICY "Event store readable by authenticated users"
  ON event_store FOR SELECT
  TO authenticated
  USING (true);

-- Event type registry readable by all
CREATE POLICY "Event type registry readable by all"
  ON event_type_registry FOR SELECT
  TO authenticated
  USING (true);

-- Snapshots readable by authenticated users
CREATE POLICY "Snapshots readable by authenticated users"
  ON aggregate_snapshots FOR SELECT
  TO authenticated
  USING (true);

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE event_store IS 'Immutable event store - the single source of truth. All state is derived from events.';
COMMENT ON TABLE event_type_registry IS 'Registry of valid event types with JSON schemas for validation.';
COMMENT ON TABLE aggregate_snapshots IS 'Periodic snapshots for faster state reconstruction.';
COMMENT ON TABLE event_subscriptions IS 'Track event consumers and their processing positions.';
COMMENT ON FUNCTION append_event IS 'Append an event to the store with optimistic concurrency control.';
COMMENT ON FUNCTION get_deal_state_at IS 'Time-travel: get the state of a deal at any point in history.';
COMMENT ON FUNCTION rebuild_deal_projection IS 'Rebuild a projection by replaying all events.';
