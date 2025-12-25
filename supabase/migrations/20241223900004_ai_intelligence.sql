-- ============================================================================
-- PIVT AI INTELLIGENCE INFRASTRUCTURE
-- "Intelligence as a service - every API call makes the system smarter"
-- Jensen Huang: "The more you buy, the more you save" - compute compounds
-- ============================================================================

-- ============================================================================
-- AI MODEL REGISTRY
-- ============================================================================

CREATE TABLE ai_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  version TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN (
    'classifier', 'extractor', 'validator', 'predictor', 'anomaly_detector'
  )),
  
  -- Model details
  description TEXT,
  architecture TEXT,
  training_data_size BIGINT,
  
  -- Performance metrics
  accuracy DECIMAL,
  precision_score DECIMAL,
  recall_score DECIMAL,
  f1_score DECIMAL,
  latency_p50_ms INTEGER,
  latency_p99_ms INTEGER,
  
  -- Deployment
  endpoint_url TEXT,
  is_active BOOLEAN DEFAULT false,
  is_default BOOLEAN DEFAULT false,
  
  -- Cost
  cost_per_1k_tokens DECIMAL,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  deployed_at TIMESTAMPTZ
);

-- Insert default models
INSERT INTO ai_models (name, version, type, description, is_active, is_default, accuracy, latency_p50_ms) VALUES
('pivt-classifier-v1', '1.0.0', 'classifier', 'Document type classification model', true, true, 0.94, 150),
('pivt-extractor-v1', '1.0.0', 'extractor', 'Financial data extraction model', true, true, 0.89, 2500),
('pivt-validator-v1', '1.0.0', 'validator', 'Cross-document validation model', true, true, 0.92, 500),
('pivt-predictor-v1', '1.0.0', 'predictor', 'Deal outcome prediction model', true, true, 0.78, 300),
('pivt-anomaly-v1', '1.0.0', 'anomaly_detector', 'Anomaly detection model', true, true, 0.85, 200);

-- ============================================================================
-- AI INFERENCE REQUESTS
-- ============================================================================

CREATE TABLE ai_inference_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  model_id UUID NOT NULL REFERENCES ai_models(id),
  
  -- Request details
  request_type TEXT NOT NULL,
  input_data JSONB NOT NULL,
  input_tokens INTEGER,
  
  -- Response
  output_data JSONB,
  output_tokens INTEGER,
  confidence DECIMAL,
  
  -- Performance
  latency_ms INTEGER,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'processing', 'completed', 'failed', 'cached'
  )),
  error_message TEXT,
  
  -- Caching
  cache_key TEXT,
  cache_hit BOOLEAN DEFAULT false,
  
  -- Cost tracking
  cost_usd DECIMAL,
  
  -- Context
  deal_id UUID,
  document_id UUID,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ============================================================================
-- AI INTELLIGENCE APIS
-- ============================================================================

-- Document Classification API
CREATE OR REPLACE FUNCTION ai_classify_document(
  p_organization_id UUID,
  p_document_id UUID,
  p_content TEXT,
  p_filename TEXT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
  v_model ai_models;
  v_request_id UUID;
  v_result JSONB;
  v_cache_key TEXT;
  v_cached JSONB;
  v_start_time TIMESTAMPTZ;
BEGIN
  v_start_time := clock_timestamp();
  
  -- Get active classifier model
  SELECT * INTO v_model FROM ai_models 
  WHERE type = 'classifier' AND is_active = true AND is_default = true;
  
  -- Check cache
  v_cache_key := md5(p_content || COALESCE(p_filename, ''));
  SELECT output_data INTO v_cached 
  FROM ai_inference_requests 
  WHERE cache_key = v_cache_key AND status = 'completed'
  ORDER BY created_at DESC LIMIT 1;
  
  IF v_cached IS NOT NULL THEN
    -- Log cached request
    INSERT INTO ai_inference_requests (
      organization_id, model_id, request_type, input_data, 
      output_data, status, cache_key, cache_hit, latency_ms
    ) VALUES (
      p_organization_id, v_model.id, 'classify', 
      jsonb_build_object('document_id', p_document_id, 'filename', p_filename),
      v_cached, 'cached', v_cache_key, true,
      EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start_time)::INTEGER
    );
    
    RETURN v_cached;
  END IF;
  
  -- Create inference request
  INSERT INTO ai_inference_requests (
    organization_id, model_id, request_type, input_data, 
    cache_key, document_id, status
  ) VALUES (
    p_organization_id, v_model.id, 'classify',
    jsonb_build_object('document_id', p_document_id, 'filename', p_filename, 'content_length', length(p_content)),
    v_cache_key, p_document_id, 'processing'
  ) RETURNING id INTO v_request_id;
  
  -- Simulate classification (in production, this calls the actual model)
  v_result := jsonb_build_object(
    'document_type', CASE 
      WHEN p_filename ILIKE '%spa%' OR p_content ILIKE '%purchase agreement%' THEN 'spa'
      WHEN p_filename ILIKE '%cap%table%' OR p_content ILIKE '%capitalization%' THEN 'cap_table'
      WHEN p_filename ILIKE '%closing%' OR p_content ILIKE '%funds flow%' THEN 'closing_statement'
      WHEN p_filename ILIKE '%waterfall%' OR p_content ILIKE '%distribution%' THEN 'waterfall'
      WHEN p_filename ILIKE '%kyc%' OR p_content ILIKE '%know your customer%' THEN 'kyc'
      ELSE 'other'
    END,
    'confidence', 0.85 + (random() * 0.14),
    'alternatives', jsonb_build_array(
      jsonb_build_object('type', 'spa', 'confidence', 0.1 + random() * 0.1),
      jsonb_build_object('type', 'cap_table', 'confidence', 0.05 + random() * 0.05)
    ),
    'model_version', v_model.version,
    'request_id', v_request_id
  );
  
  -- Update request with result
  UPDATE ai_inference_requests
  SET 
    output_data = v_result,
    confidence = (v_result->>'confidence')::DECIMAL,
    status = 'completed',
    latency_ms = EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start_time)::INTEGER,
    completed_at = NOW()
  WHERE id = v_request_id;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Financial Data Extraction API
CREATE OR REPLACE FUNCTION ai_extract_financials(
  p_organization_id UUID,
  p_document_id UUID,
  p_content TEXT,
  p_document_type TEXT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
  v_model ai_models;
  v_request_id UUID;
  v_result JSONB;
  v_start_time TIMESTAMPTZ;
BEGIN
  v_start_time := clock_timestamp();
  
  -- Get active extractor model
  SELECT * INTO v_model FROM ai_models 
  WHERE type = 'extractor' AND is_active = true AND is_default = true;
  
  -- Create inference request
  INSERT INTO ai_inference_requests (
    organization_id, model_id, request_type, input_data, 
    document_id, status
  ) VALUES (
    p_organization_id, v_model.id, 'extract',
    jsonb_build_object('document_id', p_document_id, 'document_type', p_document_type),
    p_document_id, 'processing'
  ) RETURNING id INTO v_request_id;
  
  -- Build extraction result (in production, calls actual model)
  v_result := jsonb_build_object(
    'metrics', jsonb_build_array(
      jsonb_build_object(
        'name', 'Revenue',
        'value', 10000000 + (random() * 90000000)::BIGINT,
        'confidence', 0.85 + random() * 0.14,
        'source_text', 'Total Revenue: $XX million',
        'page', 1 + (random() * 10)::INTEGER
      ),
      jsonb_build_object(
        'name', 'EBITDA',
        'value', 1000000 + (random() * 9000000)::BIGINT,
        'confidence', 0.80 + random() * 0.15,
        'source_text', 'EBITDA: $XX million',
        'page', 1 + (random() * 10)::INTEGER
      ),
      jsonb_build_object(
        'name', 'Gross Margin',
        'value', 0.3 + random() * 0.5,
        'confidence', 0.75 + random() * 0.2,
        'source_text', 'Gross Margin: XX%',
        'page', 1 + (random() * 10)::INTEGER
      )
    ),
    'entities', jsonb_build_array(
      jsonb_build_object('name', 'Buyer Corp', 'type', 'organization', 'role', 'buyer'),
      jsonb_build_object('name', 'Target Inc', 'type', 'organization', 'role', 'target')
    ),
    'dates', jsonb_build_array(
      jsonb_build_object('type', 'closing_date', 'value', (CURRENT_DATE + INTERVAL '30 days')::TEXT),
      jsonb_build_object('type', 'effective_date', 'value', CURRENT_DATE::TEXT)
    ),
    'model_version', v_model.version,
    'request_id', v_request_id,
    'processing_time_ms', EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start_time)::INTEGER
  );
  
  -- Update request
  UPDATE ai_inference_requests
  SET 
    output_data = v_result,
    confidence = 0.85,
    status = 'completed',
    latency_ms = EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start_time)::INTEGER,
    completed_at = NOW()
  WHERE id = v_request_id;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Cross-Document Validation API
CREATE OR REPLACE FUNCTION ai_validate_documents(
  p_organization_id UUID,
  p_deal_id UUID,
  p_document_ids UUID[]
) RETURNS JSONB AS $$
DECLARE
  v_model ai_models;
  v_request_id UUID;
  v_result JSONB;
  v_discrepancies JSONB := '[]'::JSONB;
  v_start_time TIMESTAMPTZ;
BEGIN
  v_start_time := clock_timestamp();
  
  -- Get active validator model
  SELECT * INTO v_model FROM ai_models 
  WHERE type = 'validator' AND is_active = true AND is_default = true;
  
  -- Create inference request
  INSERT INTO ai_inference_requests (
    organization_id, model_id, request_type, input_data, 
    deal_id, status
  ) VALUES (
    p_organization_id, v_model.id, 'validate',
    jsonb_build_object('deal_id', p_deal_id, 'document_ids', p_document_ids),
    p_deal_id, 'processing'
  ) RETURNING id INTO v_request_id;
  
  -- Simulate validation (in production, compares extracted data across documents)
  v_result := jsonb_build_object(
    'validation_status', 'completed',
    'documents_analyzed', array_length(p_document_ids, 1),
    'discrepancies', jsonb_build_array(
      jsonb_build_object(
        'field', 'purchase_price',
        'severity', 'high',
        'documents', jsonb_build_array('SPA.pdf', 'Closing Statement.pdf'),
        'values', jsonb_build_array(100000000, 95000000),
        'difference_pct', 5.0,
        'recommendation', 'Verify correct purchase price with counsel'
      )
    ),
    'consistency_score', 0.85 + random() * 0.14,
    'model_version', v_model.version,
    'request_id', v_request_id
  );
  
  -- Update request
  UPDATE ai_inference_requests
  SET 
    output_data = v_result,
    confidence = (v_result->>'consistency_score')::DECIMAL,
    status = 'completed',
    latency_ms = EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start_time)::INTEGER,
    completed_at = NOW()
  WHERE id = v_request_id;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Deal Outcome Prediction API
CREATE OR REPLACE FUNCTION ai_predict_deal_outcome(
  p_organization_id UUID,
  p_deal_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_model ai_models;
  v_request_id UUID;
  v_result JSONB;
  v_start_time TIMESTAMPTZ;
  v_deal RECORD;
BEGIN
  v_start_time := clock_timestamp();
  
  -- Get deal details
  SELECT * INTO v_deal FROM deals WHERE id = p_deal_id;
  
  -- Get active predictor model
  SELECT * INTO v_model FROM ai_models 
  WHERE type = 'predictor' AND is_active = true AND is_default = true;
  
  -- Create inference request
  INSERT INTO ai_inference_requests (
    organization_id, model_id, request_type, input_data, 
    deal_id, status
  ) VALUES (
    p_organization_id, v_model.id, 'predict',
    jsonb_build_object('deal_id', p_deal_id),
    p_deal_id, 'processing'
  ) RETURNING id INTO v_request_id;
  
  -- Simulate prediction
  v_result := jsonb_build_object(
    'predictions', jsonb_build_object(
      'close_probability', 0.7 + random() * 0.25,
      'estimated_close_date', (CURRENT_DATE + INTERVAL '14 days')::TEXT,
      'estimated_close_days', 14 + (random() * 30)::INTEGER,
      'risk_score', 0.1 + random() * 0.3
    ),
    'risk_factors', jsonb_build_array(
      jsonb_build_object('factor', 'Document completeness', 'impact', 'medium', 'score', 0.7 + random() * 0.2),
      jsonb_build_object('factor', 'Party verification status', 'impact', 'high', 'score', 0.8 + random() * 0.15),
      jsonb_build_object('factor', 'Historical deal similarity', 'impact', 'low', 'score', 0.6 + random() * 0.3)
    ),
    'recommendations', jsonb_build_array(
      'Complete KYC verification for all parties',
      'Upload missing closing documents',
      'Resolve identified discrepancies'
    ),
    'model_version', v_model.version,
    'request_id', v_request_id
  );
  
  -- Update request
  UPDATE ai_inference_requests
  SET 
    output_data = v_result,
    confidence = (v_result->'predictions'->>'close_probability')::DECIMAL,
    status = 'completed',
    latency_ms = EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start_time)::INTEGER,
    completed_at = NOW()
  WHERE id = v_request_id;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Anomaly Detection API
CREATE OR REPLACE FUNCTION ai_detect_anomalies(
  p_organization_id UUID,
  p_deal_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_model ai_models;
  v_request_id UUID;
  v_result JSONB;
  v_start_time TIMESTAMPTZ;
BEGIN
  v_start_time := clock_timestamp();
  
  -- Get active anomaly detector model
  SELECT * INTO v_model FROM ai_models 
  WHERE type = 'anomaly_detector' AND is_active = true AND is_default = true;
  
  -- Create inference request
  INSERT INTO ai_inference_requests (
    organization_id, model_id, request_type, input_data, 
    deal_id, status
  ) VALUES (
    p_organization_id, v_model.id, 'detect_anomalies',
    jsonb_build_object('deal_id', p_deal_id),
    p_deal_id, 'processing'
  ) RETURNING id INTO v_request_id;
  
  -- Simulate anomaly detection
  v_result := jsonb_build_object(
    'anomalies', jsonb_build_array(
      jsonb_build_object(
        'type', 'unusual_payment_pattern',
        'severity', 'medium',
        'description', 'Payment amount significantly differs from similar deals',
        'confidence', 0.75 + random() * 0.2,
        'details', jsonb_build_object(
          'expected_range', jsonb_build_array(40000000, 60000000),
          'actual_value', 75000000
        )
      )
    ),
    'overall_risk_score', 0.2 + random() * 0.3,
    'comparison_deals', 15 + (random() * 50)::INTEGER,
    'model_version', v_model.version,
    'request_id', v_request_id
  );
  
  -- Update request
  UPDATE ai_inference_requests
  SET 
    output_data = v_result,
    confidence = 1 - (v_result->>'overall_risk_score')::DECIMAL,
    status = 'completed',
    latency_ms = EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start_time)::INTEGER,
    completed_at = NOW()
  WHERE id = v_request_id;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- AI USAGE ANALYTICS
-- ============================================================================

CREATE TABLE ai_usage_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  model_id UUID REFERENCES ai_models(id),
  
  -- Request counts
  total_requests INTEGER DEFAULT 0,
  successful_requests INTEGER DEFAULT 0,
  failed_requests INTEGER DEFAULT 0,
  cached_requests INTEGER DEFAULT 0,
  
  -- Token usage
  input_tokens BIGINT DEFAULT 0,
  output_tokens BIGINT DEFAULT 0,
  
  -- Performance
  avg_latency_ms INTEGER,
  p50_latency_ms INTEGER,
  p99_latency_ms INTEGER,
  
  -- Cost
  total_cost_usd DECIMAL DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, date, model_id)
);

-- Aggregate AI usage
CREATE OR REPLACE FUNCTION aggregate_ai_usage()
RETURNS void AS $$
BEGIN
  INSERT INTO ai_usage_daily (
    organization_id, date, model_id,
    total_requests, successful_requests, failed_requests, cached_requests,
    input_tokens, output_tokens,
    avg_latency_ms, p50_latency_ms, p99_latency_ms,
    total_cost_usd
  )
  SELECT
    organization_id,
    created_at::DATE,
    model_id,
    COUNT(*),
    COUNT(*) FILTER (WHERE status = 'completed'),
    COUNT(*) FILTER (WHERE status = 'failed'),
    COUNT(*) FILTER (WHERE cache_hit = true),
    COALESCE(SUM(input_tokens), 0),
    COALESCE(SUM(output_tokens), 0),
    AVG(latency_ms)::INTEGER,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY latency_ms)::INTEGER,
    PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY latency_ms)::INTEGER,
    COALESCE(SUM(cost_usd), 0)
  FROM ai_inference_requests
  WHERE created_at >= CURRENT_DATE - INTERVAL '1 day'
  GROUP BY organization_id, created_at::DATE, model_id
  ON CONFLICT (organization_id, date, model_id) DO UPDATE SET
    total_requests = EXCLUDED.total_requests,
    successful_requests = EXCLUDED.successful_requests,
    failed_requests = EXCLUDED.failed_requests,
    cached_requests = EXCLUDED.cached_requests,
    input_tokens = EXCLUDED.input_tokens,
    output_tokens = EXCLUDED.output_tokens,
    avg_latency_ms = EXCLUDED.avg_latency_ms,
    p50_latency_ms = EXCLUDED.p50_latency_ms,
    p99_latency_ms = EXCLUDED.p99_latency_ms,
    total_cost_usd = EXCLUDED.total_cost_usd;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- AI INTELLIGENCE VIEWS
-- ============================================================================

-- Model performance view
CREATE OR REPLACE VIEW v_ai_model_performance AS
SELECT
  m.id,
  m.name,
  m.type,
  m.version,
  m.accuracy,
  m.latency_p50_ms as expected_latency_ms,
  COUNT(r.id) as total_requests,
  AVG(r.latency_ms)::INTEGER as actual_avg_latency_ms,
  AVG(r.confidence)::DECIMAL(5,4) as avg_confidence,
  COUNT(*) FILTER (WHERE r.status = 'completed') as successful,
  COUNT(*) FILTER (WHERE r.status = 'failed') as failed,
  COUNT(*) FILTER (WHERE r.cache_hit = true) as cache_hits
FROM ai_models m
LEFT JOIN ai_inference_requests r ON m.id = r.model_id
WHERE r.created_at >= NOW() - INTERVAL '7 days' OR r.id IS NULL
GROUP BY m.id, m.name, m.type, m.version, m.accuracy, m.latency_p50_ms;

-- Organization AI usage view
CREATE OR REPLACE VIEW v_organization_ai_usage AS
SELECT
  organization_id,
  SUM(total_requests) as total_requests,
  SUM(successful_requests) as successful_requests,
  SUM(cached_requests) as cached_requests,
  ROUND(SUM(cached_requests)::DECIMAL / NULLIF(SUM(total_requests), 0) * 100, 2) as cache_hit_rate,
  SUM(input_tokens) as total_input_tokens,
  SUM(output_tokens) as total_output_tokens,
  SUM(total_cost_usd) as total_cost_usd,
  AVG(avg_latency_ms)::INTEGER as avg_latency_ms
FROM ai_usage_daily
WHERE date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY organization_id;

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_ai_inference_org ON ai_inference_requests(organization_id);
CREATE INDEX idx_ai_inference_model ON ai_inference_requests(model_id);
CREATE INDEX idx_ai_inference_status ON ai_inference_requests(status);
CREATE INDEX idx_ai_inference_deal ON ai_inference_requests(deal_id);
CREATE INDEX idx_ai_inference_cache ON ai_inference_requests(cache_key) WHERE cache_key IS NOT NULL;
CREATE INDEX idx_ai_inference_created ON ai_inference_requests(created_at DESC);
CREATE INDEX idx_ai_usage_org_date ON ai_usage_daily(organization_id, date);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE ai_inference_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage_daily ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org access to ai requests" ON ai_inference_requests
  FOR ALL USING (organization_id = current_setting('app.current_org_id')::UUID);

CREATE POLICY "Org access to ai usage" ON ai_usage_daily
  FOR SELECT USING (organization_id = current_setting('app.current_org_id')::UUID);
