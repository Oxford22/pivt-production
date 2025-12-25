-- ============================================================================
-- PIVT WEBHOOK SYSTEM
-- "Every state change is an event. Every event can trigger a webhook."
-- ============================================================================

-- ============================================================================
-- WEBHOOK ENDPOINTS
-- ============================================================================

CREATE TABLE webhook_endpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  url TEXT NOT NULL,
  description TEXT,
  secret TEXT NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  events TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'failed')),
  
  -- Delivery settings
  timeout_seconds INTEGER DEFAULT 30,
  max_retries INTEGER DEFAULT 5,
  retry_delay_seconds INTEGER DEFAULT 60,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  
  -- Stats
  total_deliveries BIGINT DEFAULT 0,
  successful_deliveries BIGINT DEFAULT 0,
  failed_deliveries BIGINT DEFAULT 0,
  last_delivery_at TIMESTAMPTZ,
  last_success_at TIMESTAMPTZ,
  last_failure_at TIMESTAMPTZ,
  consecutive_failures INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- WEBHOOK EVENTS (Queue)
-- ============================================================================

CREATE TABLE webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Event details
  event_type TEXT NOT NULL,
  event_data JSONB NOT NULL,
  deal_id UUID,
  entity_type TEXT,
  entity_id UUID,
  idempotency_key TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::TEXT,
  
  -- Processing status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'processing', 'delivered', 'failed', 'cancelled'
  )),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

-- ============================================================================
-- WEBHOOK DELIVERIES (Attempts)
-- ============================================================================

CREATE TABLE webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES webhook_events(id) ON DELETE CASCADE,
  endpoint_id UUID NOT NULL REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
  
  -- Delivery details
  attempt_number INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'success', 'failed', 'timeout', 'cancelled'
  )),
  
  -- Request details
  request_url TEXT NOT NULL,
  request_headers JSONB,
  request_body TEXT,
  
  -- Response details
  response_status INTEGER,
  response_headers JSONB,
  response_body TEXT,
  response_time_ms INTEGER,
  
  -- Error details
  error_code TEXT,
  error_message TEXT,
  
  -- Retry scheduling
  next_retry_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ============================================================================
-- WEBHOOK EVENT TYPES
-- ============================================================================

CREATE TABLE webhook_event_types (
  name TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  description TEXT,
  payload_schema JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert all event types
INSERT INTO webhook_event_types (name, category, description) VALUES
-- Deal Events
('deal.created', 'deals', 'A new deal was created'),
('deal.updated', 'deals', 'Deal details were updated'),
('deal.status_changed', 'deals', 'Deal status changed'),
('deal.closed', 'deals', 'Deal was successfully closed'),
('deal.cancelled', 'deals', 'Deal was cancelled'),

-- Document Events
('document.uploaded', 'documents', 'A document was uploaded'),
('document.classified', 'documents', 'Document type was classified by AI'),
('document.extracted', 'documents', 'Data was extracted from document'),
('document.verified', 'documents', 'Document was manually verified'),
('document.superseded', 'documents', 'Document was replaced by newer version'),
('document.error', 'documents', 'Document processing failed'),

-- Party Events
('party.created', 'parties', 'A party was added to a deal'),
('party.updated', 'parties', 'Party details were updated'),
('party.verification.started', 'parties', 'KYC verification was initiated'),
('party.verification.passed', 'parties', 'KYC verification passed'),
('party.verification.failed', 'parties', 'KYC verification failed'),
('party.trust_score.changed', 'parties', 'Party trust score changed significantly'),

-- Payment Events
('payment.staged', 'payments', 'Payment was staged for execution'),
('payment.ready', 'payments', 'Payment is ready for execution'),
('payment.initiated', 'payments', 'Payment execution was initiated'),
('payment.processing', 'payments', 'Payment is being processed'),
('payment.confirmed', 'payments', 'Payment was confirmed'),
('payment.failed', 'payments', 'Payment execution failed'),

-- Blocker Events
('blocker.created', 'blockers', 'A new blocker was identified'),
('blocker.updated', 'blockers', 'Blocker status was updated'),
('blocker.resolved', 'blockers', 'Blocker was resolved'),
('blocker.escalated', 'blockers', 'Blocker was escalated'),

-- Approval Events
('approval.requested', 'approvals', 'Approval was requested'),
('approval.granted', 'approvals', 'Approval was granted'),
('approval.denied', 'approvals', 'Approval was denied'),
('approval.escalated', 'approvals', 'Approval was auto-escalated'),

-- Anomaly Events
('anomaly.detected', 'anomalies', 'An anomaly was detected'),
('anomaly.resolved', 'anomalies', 'Anomaly was resolved or dismissed'),

-- Proof Events
('proof.generated', 'proofs', 'Cryptographic proof was generated'),
('proof.verified', 'proofs', 'Proof was verified');

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Create a webhook event
CREATE OR REPLACE FUNCTION create_webhook_event(
  p_event_type TEXT,
  p_event_data JSONB,
  p_deal_id UUID DEFAULT NULL,
  p_entity_type TEXT DEFAULT NULL,
  p_entity_id UUID DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_event_id UUID;
BEGIN
  INSERT INTO webhook_events (event_type, event_data, deal_id, entity_type, entity_id)
  VALUES (p_event_type, p_event_data, p_deal_id, p_entity_type, p_entity_id)
  RETURNING id INTO v_event_id;
  
  -- Queue deliveries to all matching endpoints
  INSERT INTO webhook_deliveries (event_id, endpoint_id, request_url)
  SELECT 
    v_event_id,
    we.id,
    we.url
  FROM webhook_endpoints we
  WHERE we.status = 'active'
    AND (p_event_type = ANY(we.events) OR '*' = ANY(we.events));
  
  RETURN v_event_id;
END;
$$ LANGUAGE plpgsql;

-- Process pending webhook deliveries
CREATE OR REPLACE FUNCTION process_webhook_deliveries()
RETURNS TABLE (
  delivery_id UUID,
  endpoint_url TEXT,
  event_type TEXT,
  payload JSONB
) AS $$
BEGIN
  RETURN QUERY
  WITH pending AS (
    SELECT 
      wd.id,
      wd.endpoint_id,
      wd.event_id,
      we.url,
      wev.event_type,
      wev.event_data,
      wep.secret
    FROM webhook_deliveries wd
    JOIN webhook_endpoints wep ON wd.endpoint_id = wep.id
    JOIN webhook_events wev ON wd.event_id = wev.id
    JOIN webhook_event_types we ON wev.event_type = we.name
    WHERE wd.status = 'pending'
      AND (wd.next_retry_at IS NULL OR wd.next_retry_at <= NOW())
    ORDER BY wev.created_at
    LIMIT 100
    FOR UPDATE OF wd SKIP LOCKED
  )
  UPDATE webhook_deliveries wd
  SET status = 'processing'
  FROM pending p
  WHERE wd.id = p.id
  RETURNING 
    wd.id,
    p.url,
    p.event_type,
    jsonb_build_object(
      'id', p.event_id,
      'type', p.event_type,
      'created', (SELECT created_at FROM webhook_events WHERE id = p.event_id),
      'data', p.event_data
    );
END;
$$ LANGUAGE plpgsql;

-- Record webhook delivery result
CREATE OR REPLACE FUNCTION record_webhook_delivery(
  p_delivery_id UUID,
  p_success BOOLEAN,
  p_response_status INTEGER DEFAULT NULL,
  p_response_body TEXT DEFAULT NULL,
  p_response_time_ms INTEGER DEFAULT NULL,
  p_error_code TEXT DEFAULT NULL,
  p_error_message TEXT DEFAULT NULL
) RETURNS void AS $$
DECLARE
  v_endpoint_id UUID;
  v_event_id UUID;
  v_attempt INTEGER;
  v_max_retries INTEGER;
BEGIN
  -- Get delivery details
  SELECT endpoint_id, event_id, attempt_number INTO v_endpoint_id, v_event_id, v_attempt
  FROM webhook_deliveries WHERE id = p_delivery_id;
  
  -- Get max retries
  SELECT max_retries INTO v_max_retries FROM webhook_endpoints WHERE id = v_endpoint_id;
  
  IF p_success THEN
    -- Mark delivery as success
    UPDATE webhook_deliveries
    SET 
      status = 'success',
      response_status = p_response_status,
      response_body = p_response_body,
      response_time_ms = p_response_time_ms,
      completed_at = NOW()
    WHERE id = p_delivery_id;
    
    -- Update endpoint stats
    UPDATE webhook_endpoints
    SET 
      total_deliveries = total_deliveries + 1,
      successful_deliveries = successful_deliveries + 1,
      last_delivery_at = NOW(),
      last_success_at = NOW(),
      consecutive_failures = 0
    WHERE id = v_endpoint_id;
    
    -- Mark event as delivered if all deliveries complete
    IF NOT EXISTS (
      SELECT 1 FROM webhook_deliveries 
      WHERE event_id = v_event_id AND status NOT IN ('success', 'cancelled')
    ) THEN
      UPDATE webhook_events SET status = 'delivered', processed_at = NOW() WHERE id = v_event_id;
    END IF;
  ELSE
    -- Check if we should retry
    IF v_attempt < v_max_retries THEN
      -- Schedule retry with exponential backoff
      UPDATE webhook_deliveries
      SET 
        status = 'pending',
        attempt_number = v_attempt + 1,
        response_status = p_response_status,
        response_body = p_response_body,
        response_time_ms = p_response_time_ms,
        error_code = p_error_code,
        error_message = p_error_message,
        next_retry_at = NOW() + (POWER(2, v_attempt) || ' minutes')::INTERVAL
      WHERE id = p_delivery_id;
    ELSE
      -- Mark as failed
      UPDATE webhook_deliveries
      SET 
        status = 'failed',
        response_status = p_response_status,
        response_body = p_response_body,
        response_time_ms = p_response_time_ms,
        error_code = p_error_code,
        error_message = p_error_message,
        completed_at = NOW()
      WHERE id = p_delivery_id;
      
      -- Update endpoint stats
      UPDATE webhook_endpoints
      SET 
        total_deliveries = total_deliveries + 1,
        failed_deliveries = failed_deliveries + 1,
        last_delivery_at = NOW(),
        last_failure_at = NOW(),
        consecutive_failures = consecutive_failures + 1,
        -- Disable endpoint after 10 consecutive failures
        status = CASE WHEN consecutive_failures >= 9 THEN 'failed' ELSE status END
      WHERE id = v_endpoint_id;
    END IF;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Generate webhook signature
CREATE OR REPLACE FUNCTION generate_webhook_signature(
  p_payload TEXT,
  p_secret TEXT,
  p_timestamp BIGINT
) RETURNS TEXT AS $$
DECLARE
  v_signed_payload TEXT;
BEGIN
  v_signed_payload := p_timestamp || '.' || p_payload;
  RETURN 'v1=' || encode(
    hmac(v_signed_payload::bytea, p_secret::bytea, 'sha256'),
    'hex'
  );
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGERS FOR AUTO-WEBHOOK EVENTS
-- ============================================================================

-- Deal events
CREATE OR REPLACE FUNCTION trigger_deal_webhook()
RETURNS TRIGGER AS $$
DECLARE
  v_event_type TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_event_type := 'deal.created';
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != NEW.status THEN
      IF NEW.status = 'closed' THEN
        v_event_type := 'deal.closed';
      ELSIF NEW.status = 'cancelled' THEN
        v_event_type := 'deal.cancelled';
      ELSE
        v_event_type := 'deal.status_changed';
      END IF;
    ELSE
      v_event_type := 'deal.updated';
    END IF;
  END IF;
  
  PERFORM create_webhook_event(
    v_event_type,
    to_jsonb(NEW),
    NEW.id,
    'deal',
    NEW.id
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Payment events
CREATE OR REPLACE FUNCTION trigger_payment_webhook()
RETURNS TRIGGER AS $$
DECLARE
  v_event_type TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_event_type := 'payment.staged';
  ELSIF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
    v_event_type := 'payment.' || NEW.status;
  ELSE
    RETURN NEW;
  END IF;
  
  PERFORM create_webhook_event(
    v_event_type,
    to_jsonb(NEW),
    NEW.deal_id,
    'payment',
    NEW.id
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Document events
CREATE OR REPLACE FUNCTION trigger_document_webhook()
RETURNS TRIGGER AS $$
DECLARE
  v_event_type TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_event_type := 'document.uploaded';
  ELSIF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
    v_event_type := 'document.' || NEW.status;
  ELSE
    RETURN NEW;
  END IF;
  
  PERFORM create_webhook_event(
    v_event_type,
    to_jsonb(NEW),
    NEW.deal_id,
    'document',
    NEW.id
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- VIEWS
-- ============================================================================

-- Webhook delivery status view
CREATE OR REPLACE VIEW v_webhook_delivery_status AS
SELECT
  we.id as endpoint_id,
  we.url,
  we.status as endpoint_status,
  we.total_deliveries,
  we.successful_deliveries,
  we.failed_deliveries,
  CASE WHEN we.total_deliveries > 0 
    THEN ROUND((we.successful_deliveries::DECIMAL / we.total_deliveries) * 100, 2)
    ELSE 100 
  END as success_rate,
  we.consecutive_failures,
  we.last_success_at,
  we.last_failure_at,
  (
    SELECT COUNT(*) FROM webhook_deliveries wd 
    WHERE wd.endpoint_id = we.id AND wd.status = 'pending'
  ) as pending_deliveries
FROM webhook_endpoints we
ORDER BY we.created_at DESC;

-- Recent webhook events view
CREATE OR REPLACE VIEW v_recent_webhook_events AS
SELECT
  wev.id,
  wev.event_type,
  wev.status,
  wev.deal_id,
  wev.entity_type,
  wev.entity_id,
  wev.created_at,
  (
    SELECT json_agg(json_build_object(
      'endpoint_url', we.url,
      'status', wd.status,
      'attempt', wd.attempt_number,
      'response_status', wd.response_status,
      'response_time_ms', wd.response_time_ms
    ))
    FROM webhook_deliveries wd
    JOIN webhook_endpoints we ON wd.endpoint_id = we.id
    WHERE wd.event_id = wev.id
  ) as deliveries
FROM webhook_events wev
ORDER BY wev.created_at DESC
LIMIT 100;

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_webhook_endpoints_org ON webhook_endpoints(organization_id);
CREATE INDEX idx_webhook_endpoints_status ON webhook_endpoints(status);
CREATE INDEX idx_webhook_events_status ON webhook_events(status);
CREATE INDEX idx_webhook_events_type ON webhook_events(event_type);
CREATE INDEX idx_webhook_events_deal ON webhook_events(deal_id);
CREATE INDEX idx_webhook_events_created ON webhook_events(created_at DESC);
CREATE INDEX idx_webhook_deliveries_status ON webhook_deliveries(status);
CREATE INDEX idx_webhook_deliveries_retry ON webhook_deliveries(next_retry_at) WHERE status = 'pending';
CREATE INDEX idx_webhook_deliveries_event ON webhook_deliveries(event_id);
CREATE INDEX idx_webhook_deliveries_endpoint ON webhook_deliveries(endpoint_id);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE webhook_endpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_deliveries ENABLE ROW LEVEL SECURITY;

-- Endpoints are org-scoped
CREATE POLICY "Org access to webhook endpoints" ON webhook_endpoints
  FOR ALL USING (organization_id = current_setting('app.current_org_id')::UUID);

-- Events are accessible if you can access the deal
CREATE POLICY "Deal access to webhook events" ON webhook_events
  FOR SELECT USING (
    deal_id IS NULL OR 
    deal_id IN (SELECT id FROM deals WHERE organization_id = current_setting('app.current_org_id')::UUID)
  );
