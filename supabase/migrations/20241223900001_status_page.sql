-- ============================================================================
-- PIVT STATUS PAGE & RELIABILITY INFRASTRUCTURE
-- "Stripe's status page is a product. Ours will be too."
-- ============================================================================

-- ============================================================================
-- SERVICE COMPONENTS
-- ============================================================================

CREATE TABLE service_components (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN (
    'core', 'api', 'processing', 'payments', 'intelligence', 'integrations'
  )),
  status TEXT NOT NULL DEFAULT 'operational' CHECK (status IN (
    'operational', 'degraded', 'partial_outage', 'major_outage', 'maintenance'
  )),
  status_message TEXT,
  uptime_30d DECIMAL(5,2) DEFAULT 100.00,
  last_incident_at TIMESTAMPTZ,
  display_order INTEGER DEFAULT 0,
  is_public BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert core service components
INSERT INTO service_components (name, display_name, description, category, display_order) VALUES
-- Core Services
('api_gateway', 'API Gateway', 'Main API endpoint for all requests', 'core', 1),
('authentication', 'Authentication', 'User and API key authentication', 'core', 2),
('database', 'Database', 'Primary data storage', 'core', 3),
('file_storage', 'File Storage', 'Document and file storage', 'core', 4),

-- API Services
('deals_api', 'Deals API', 'Deal creation and management', 'api', 10),
('documents_api', 'Documents API', 'Document upload and retrieval', 'api', 11),
('parties_api', 'Parties API', 'Party management and KYC', 'api', 12),
('payments_api', 'Payments API', 'Payment staging and execution', 'api', 13),
('webhooks_api', 'Webhooks API', 'Webhook delivery and management', 'api', 14),

-- Processing Services
('document_classification', 'Document Classification', 'AI document type detection', 'processing', 20),
('document_extraction', 'Document Extraction', 'AI data extraction from documents', 'processing', 21),
('waterfall_calculation', 'Waterfall Calculation', 'Payment waterfall calculations', 'processing', 22),
('discrepancy_detection', 'Discrepancy Detection', 'Cross-document validation', 'processing', 23),

-- Payment Services
('payment_staging', 'Payment Staging', 'Pre-staging payments for execution', 'payments', 30),
('wire_execution', 'Wire Execution', 'Wire transfer processing', 'payments', 31),
('ach_execution', 'ACH Execution', 'ACH transfer processing', 'payments', 32),
('escrow_release', 'Escrow Release', 'Escrow fund release', 'payments', 33),

-- Intelligence Services
('kyc_verification', 'KYC Verification', 'Identity verification services', 'intelligence', 40),
('sanctions_screening', 'Sanctions Screening', 'OFAC and sanctions checks', 'intelligence', 41),
('risk_scoring', 'Risk Scoring', 'Entity and transaction risk assessment', 'intelligence', 42),
('anomaly_detection', 'Anomaly Detection', 'Fraud and anomaly detection', 'intelligence', 43),

-- Integrations
('plaid_integration', 'Plaid Integration', 'Bank account verification', 'integrations', 50),
('persona_integration', 'Persona Integration', 'Identity verification provider', 'integrations', 51),
('openai_integration', 'OpenAI Integration', 'AI model provider', 'integrations', 52);

-- ============================================================================
-- INCIDENTS
-- ============================================================================

CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'investigating' CHECK (status IN (
    'investigating', 'identified', 'monitoring', 'resolved', 'postmortem'
  )),
  severity TEXT NOT NULL CHECK (severity IN (
    'minor', 'major', 'critical'
  )),
  impact TEXT NOT NULL CHECK (impact IN (
    'none', 'minor', 'partial', 'major'
  )),
  affected_components UUID[] DEFAULT '{}',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  identified_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  postmortem_url TEXT,
  is_public BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INCIDENT UPDATES
-- ============================================================================

CREATE TABLE incident_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN (
    'investigating', 'identified', 'monitoring', 'resolved', 'postmortem'
  )),
  message TEXT NOT NULL,
  is_public BOOLEAN DEFAULT true,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SCHEDULED MAINTENANCE
-- ============================================================================

CREATE TABLE scheduled_maintenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  affected_components UUID[] DEFAULT '{}',
  scheduled_start TIMESTAMPTZ NOT NULL,
  scheduled_end TIMESTAMPTZ NOT NULL,
  actual_start TIMESTAMPTZ,
  actual_end TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN (
    'scheduled', 'in_progress', 'completed', 'cancelled'
  )),
  is_public BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- UPTIME METRICS
-- ============================================================================

CREATE TABLE uptime_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id UUID NOT NULL REFERENCES service_components(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  uptime_pct DECIMAL(5,2) NOT NULL DEFAULT 100.00,
  total_requests BIGINT DEFAULT 0,
  successful_requests BIGINT DEFAULT 0,
  failed_requests BIGINT DEFAULT 0,
  avg_latency_ms INTEGER,
  p50_latency_ms INTEGER,
  p95_latency_ms INTEGER,
  p99_latency_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(component_id, date)
);

-- ============================================================================
-- LATENCY METRICS (Real-time)
-- ============================================================================

CREATE TABLE latency_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id UUID NOT NULL REFERENCES service_components(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  latency_ms INTEGER NOT NULL,
  status_code INTEGER,
  is_error BOOLEAN DEFAULT false,
  metadata JSONB DEFAULT '{}'
);

-- Index for time-series queries
CREATE INDEX idx_latency_metrics_component_time 
  ON latency_metrics(component_id, timestamp DESC);

-- Partition by time (for production, would use pg_partman)
-- This is a simplified version

-- ============================================================================
-- HEALTH CHECKS
-- ============================================================================

CREATE TABLE health_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id UUID NOT NULL REFERENCES service_components(id) ON DELETE CASCADE,
  check_type TEXT NOT NULL CHECK (check_type IN (
    'http', 'tcp', 'dns', 'custom'
  )),
  endpoint TEXT NOT NULL,
  interval_seconds INTEGER NOT NULL DEFAULT 60,
  timeout_seconds INTEGER NOT NULL DEFAULT 10,
  expected_status INTEGER DEFAULT 200,
  expected_body_contains TEXT,
  is_active BOOLEAN DEFAULT true,
  last_check_at TIMESTAMPTZ,
  last_status TEXT CHECK (last_status IN ('healthy', 'unhealthy', 'unknown')),
  consecutive_failures INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert health checks for each component
INSERT INTO health_checks (component_id, check_type, endpoint, interval_seconds) 
SELECT id, 'http', '/health', 30 FROM service_components WHERE category = 'api';

-- ============================================================================
-- SUBSCRIBER NOTIFICATIONS
-- ============================================================================

CREATE TABLE status_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  webhook_url TEXT,
  notify_on TEXT[] DEFAULT ARRAY['major', 'critical'],
  components UUID[] DEFAULT '{}', -- Empty = all components
  is_verified BOOLEAN DEFAULT false,
  verification_token TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Record a latency metric
CREATE OR REPLACE FUNCTION record_latency(
  p_component_name TEXT,
  p_endpoint TEXT,
  p_latency_ms INTEGER,
  p_status_code INTEGER DEFAULT 200,
  p_is_error BOOLEAN DEFAULT false
) RETURNS void AS $$
DECLARE
  v_component_id UUID;
BEGIN
  SELECT id INTO v_component_id FROM service_components WHERE name = p_component_name;
  
  IF v_component_id IS NULL THEN
    RETURN;
  END IF;
  
  INSERT INTO latency_metrics (component_id, endpoint, latency_ms, status_code, is_error)
  VALUES (v_component_id, p_endpoint, p_latency_ms, p_status_code, p_is_error);
END;
$$ LANGUAGE plpgsql;

-- Update component status
CREATE OR REPLACE FUNCTION update_component_status(
  p_component_name TEXT,
  p_status TEXT,
  p_message TEXT DEFAULT NULL
) RETURNS void AS $$
BEGIN
  UPDATE service_components
  SET 
    status = p_status,
    status_message = p_message,
    updated_at = NOW()
  WHERE name = p_component_name;
END;
$$ LANGUAGE plpgsql;

-- Calculate daily uptime
CREATE OR REPLACE FUNCTION calculate_daily_uptime(
  p_component_id UUID,
  p_date DATE
) RETURNS DECIMAL AS $$
DECLARE
  v_total INTEGER;
  v_successful INTEGER;
  v_uptime DECIMAL;
BEGIN
  SELECT 
    COUNT(*),
    COUNT(*) FILTER (WHERE NOT is_error)
  INTO v_total, v_successful
  FROM latency_metrics
  WHERE component_id = p_component_id
    AND timestamp::DATE = p_date;
  
  IF v_total = 0 THEN
    RETURN 100.00;
  END IF;
  
  v_uptime := (v_successful::DECIMAL / v_total::DECIMAL) * 100;
  
  -- Upsert daily metric
  INSERT INTO uptime_metrics (component_id, date, uptime_pct, total_requests, successful_requests, failed_requests)
  VALUES (p_component_id, p_date, v_uptime, v_total, v_successful, v_total - v_successful)
  ON CONFLICT (component_id, date) DO UPDATE SET
    uptime_pct = EXCLUDED.uptime_pct,
    total_requests = EXCLUDED.total_requests,
    successful_requests = EXCLUDED.successful_requests,
    failed_requests = EXCLUDED.failed_requests;
  
  RETURN v_uptime;
END;
$$ LANGUAGE plpgsql;

-- Get current system status
CREATE OR REPLACE FUNCTION get_system_status()
RETURNS TABLE (
  overall_status TEXT,
  components_operational INTEGER,
  components_degraded INTEGER,
  components_outage INTEGER,
  active_incidents INTEGER,
  scheduled_maintenance INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    CASE 
      WHEN EXISTS (SELECT 1 FROM service_components WHERE status = 'major_outage' AND is_public) THEN 'major_outage'
      WHEN EXISTS (SELECT 1 FROM service_components WHERE status = 'partial_outage' AND is_public) THEN 'partial_outage'
      WHEN EXISTS (SELECT 1 FROM service_components WHERE status = 'degraded' AND is_public) THEN 'degraded'
      WHEN EXISTS (SELECT 1 FROM service_components WHERE status = 'maintenance' AND is_public) THEN 'maintenance'
      ELSE 'operational'
    END,
    (SELECT COUNT(*)::INTEGER FROM service_components WHERE status = 'operational' AND is_public),
    (SELECT COUNT(*)::INTEGER FROM service_components WHERE status = 'degraded' AND is_public),
    (SELECT COUNT(*)::INTEGER FROM service_components WHERE status IN ('partial_outage', 'major_outage') AND is_public),
    (SELECT COUNT(*)::INTEGER FROM incidents WHERE status NOT IN ('resolved', 'postmortem') AND is_public),
    (SELECT COUNT(*)::INTEGER FROM scheduled_maintenance WHERE status = 'scheduled' AND scheduled_start > NOW() AND is_public);
END;
$$ LANGUAGE plpgsql;

-- Get component uptime history
CREATE OR REPLACE FUNCTION get_uptime_history(
  p_component_name TEXT,
  p_days INTEGER DEFAULT 90
)
RETURNS TABLE (
  date DATE,
  uptime_pct DECIMAL,
  total_requests BIGINT,
  avg_latency_ms INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    um.date,
    um.uptime_pct,
    um.total_requests,
    um.avg_latency_ms
  FROM uptime_metrics um
  JOIN service_components sc ON um.component_id = sc.id
  WHERE sc.name = p_component_name
    AND um.date >= CURRENT_DATE - p_days
  ORDER BY um.date DESC;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- VIEWS
-- ============================================================================

-- Public status page view
CREATE OR REPLACE VIEW v_public_status AS
SELECT
  sc.name,
  sc.display_name,
  sc.description,
  sc.category,
  sc.status,
  sc.status_message,
  sc.uptime_30d,
  sc.display_order
FROM service_components sc
WHERE sc.is_public = true
ORDER BY sc.display_order;

-- Active incidents view
CREATE OR REPLACE VIEW v_active_incidents AS
SELECT
  i.id,
  i.title,
  i.status,
  i.severity,
  i.impact,
  i.started_at,
  i.identified_at,
  (
    SELECT json_agg(json_build_object(
      'id', iu.id,
      'status', iu.status,
      'message', iu.message,
      'created_at', iu.created_at
    ) ORDER BY iu.created_at DESC)
    FROM incident_updates iu
    WHERE iu.incident_id = i.id AND iu.is_public = true
  ) as updates,
  (
    SELECT json_agg(sc.display_name)
    FROM service_components sc
    WHERE sc.id = ANY(i.affected_components)
  ) as affected_component_names
FROM incidents i
WHERE i.status NOT IN ('resolved', 'postmortem')
  AND i.is_public = true
ORDER BY 
  CASE i.severity 
    WHEN 'critical' THEN 1 
    WHEN 'major' THEN 2 
    ELSE 3 
  END,
  i.started_at DESC;

-- Upcoming maintenance view
CREATE OR REPLACE VIEW v_upcoming_maintenance AS
SELECT
  sm.id,
  sm.title,
  sm.description,
  sm.scheduled_start,
  sm.scheduled_end,
  sm.status,
  (
    SELECT json_agg(sc.display_name)
    FROM service_components sc
    WHERE sc.id = ANY(sm.affected_components)
  ) as affected_component_names
FROM scheduled_maintenance sm
WHERE sm.status IN ('scheduled', 'in_progress')
  AND sm.is_public = true
  AND sm.scheduled_start > NOW() - INTERVAL '1 day'
ORDER BY sm.scheduled_start;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Update component status when incident is created/updated
CREATE OR REPLACE FUNCTION update_component_on_incident()
RETURNS TRIGGER AS $$
DECLARE
  v_component_id UUID;
  v_new_status TEXT;
BEGIN
  -- Determine new status based on incident severity
  v_new_status := CASE NEW.severity
    WHEN 'critical' THEN 'major_outage'
    WHEN 'major' THEN 'partial_outage'
    ELSE 'degraded'
  END;
  
  -- If incident is resolved, check if there are other active incidents
  IF NEW.status IN ('resolved', 'postmortem') THEN
    FOREACH v_component_id IN ARRAY NEW.affected_components LOOP
      -- Only set to operational if no other active incidents affect this component
      IF NOT EXISTS (
        SELECT 1 FROM incidents 
        WHERE v_component_id = ANY(affected_components)
          AND status NOT IN ('resolved', 'postmortem')
          AND id != NEW.id
      ) THEN
        UPDATE service_components SET status = 'operational', status_message = NULL WHERE id = v_component_id;
      END IF;
    END LOOP;
  ELSE
    -- Update affected components to degraded/outage status
    UPDATE service_components 
    SET status = v_new_status, status_message = NEW.title
    WHERE id = ANY(NEW.affected_components);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_component_on_incident
AFTER INSERT OR UPDATE ON incidents
FOR EACH ROW EXECUTE FUNCTION update_component_on_incident();

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_incidents_status ON incidents(status) WHERE status NOT IN ('resolved', 'postmortem');
CREATE INDEX idx_incidents_started ON incidents(started_at DESC);
CREATE INDEX idx_incident_updates_incident ON incident_updates(incident_id);
CREATE INDEX idx_uptime_metrics_date ON uptime_metrics(date DESC);
CREATE INDEX idx_scheduled_maintenance_start ON scheduled_maintenance(scheduled_start);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE service_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_maintenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE uptime_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE latency_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_subscribers ENABLE ROW LEVEL SECURITY;

-- Public read access for status page
CREATE POLICY "Public read access to components" ON service_components
  FOR SELECT USING (is_public = true);

CREATE POLICY "Public read access to incidents" ON incidents
  FOR SELECT USING (is_public = true);

CREATE POLICY "Public read access to incident updates" ON incident_updates
  FOR SELECT USING (is_public = true);

CREATE POLICY "Public read access to maintenance" ON scheduled_maintenance
  FOR SELECT USING (is_public = true);

CREATE POLICY "Public read access to uptime" ON uptime_metrics
  FOR SELECT USING (true);
