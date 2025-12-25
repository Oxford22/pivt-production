-- ============================================================================
-- PIVT TRAINING DATA CAPTURE SYSTEM
-- "Every interaction is training data. Every correction improves the model."
-- This is the data moat - the more deals processed, the smarter the system.
-- ============================================================================

-- ============================================================================
-- TRAINING DATA CAPTURE
-- ============================================================================

-- Raw training examples from document processing
CREATE TABLE training_examples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  
  -- Source context
  deal_id UUID,
  document_id UUID,
  source_type TEXT NOT NULL CHECK (source_type IN (
    'classification', 'extraction', 'validation', 'correction', 'feedback'
  )),
  
  -- Input/Output pair
  input_data JSONB NOT NULL,
  output_data JSONB NOT NULL,
  
  -- Quality indicators
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID,
  verified_at TIMESTAMPTZ,
  confidence_score DECIMAL,
  
  -- Labels
  labels TEXT[] DEFAULT '{}',
  
  -- Model that generated this (if AI-generated)
  model_id UUID REFERENCES ai_models(id),
  model_version TEXT,
  
  -- Usage tracking
  used_in_training BOOLEAN DEFAULT false,
  training_batch_id UUID,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Human corrections to AI outputs (most valuable training data)
CREATE TABLE human_corrections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  
  -- What was corrected
  inference_request_id UUID REFERENCES ai_inference_requests(id),
  document_id UUID,
  field_name TEXT NOT NULL,
  
  -- Original AI output
  ai_value JSONB NOT NULL,
  ai_confidence DECIMAL,
  
  -- Human correction
  corrected_value JSONB NOT NULL,
  correction_reason TEXT,
  corrected_by UUID NOT NULL,
  
  -- Context for learning
  context_before TEXT,
  context_after TEXT,
  source_page INTEGER,
  
  -- Quality
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID,
  
  -- Training usage
  used_in_training BOOLEAN DEFAULT false,
  improvement_measured BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document type classification training data
CREATE TABLE classification_training (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Document info
  filename TEXT,
  file_extension TEXT,
  file_size_bytes BIGINT,
  
  -- Content features
  first_page_text TEXT,
  text_sample TEXT,
  page_count INTEGER,
  has_tables BOOLEAN,
  has_signatures BOOLEAN,
  
  -- Classification
  document_type TEXT NOT NULL,
  sub_type TEXT,
  confidence DECIMAL,
  
  -- Verification
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID,
  
  -- Metadata
  industry TEXT,
  deal_type TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Financial metric extraction training data
CREATE TABLE extraction_training (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Source text
  source_text TEXT NOT NULL,
  context_before TEXT,
  context_after TEXT,
  
  -- Document context
  document_type TEXT,
  page_number INTEGER,
  
  -- Extracted value
  metric_name TEXT NOT NULL,
  extracted_value TEXT NOT NULL,
  normalized_value DECIMAL,
  unit TEXT,
  
  -- Quality
  confidence DECIMAL,
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID,
  
  -- Patterns learned
  extraction_pattern TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- FEEDBACK COLLECTION
-- ============================================================================

-- User feedback on AI outputs
CREATE TABLE ai_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  user_id UUID NOT NULL,
  
  -- What is being rated
  inference_request_id UUID REFERENCES ai_inference_requests(id),
  feature_type TEXT NOT NULL CHECK (feature_type IN (
    'classification', 'extraction', 'validation', 'prediction', 'anomaly'
  )),
  
  -- Rating
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  is_helpful BOOLEAN,
  is_accurate BOOLEAN,
  
  -- Detailed feedback
  feedback_text TEXT,
  improvement_suggestion TEXT,
  
  -- Context
  deal_id UUID,
  document_id UUID,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- TRAINING BATCHES
-- ============================================================================

CREATE TABLE training_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Batch details
  name TEXT NOT NULL,
  description TEXT,
  model_type TEXT NOT NULL,
  
  -- Data selection
  example_count INTEGER NOT NULL,
  date_range_start TIMESTAMPTZ,
  date_range_end TIMESTAMPTZ,
  filters JSONB DEFAULT '{}',
  
  -- Training status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', 'preparing', 'training', 'evaluating', 'completed', 'failed'
  )),
  
  -- Results
  training_metrics JSONB,
  evaluation_metrics JSONB,
  improvement_pct DECIMAL,
  
  -- Model output
  output_model_id UUID REFERENCES ai_models(id),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Capture training example from document classification
CREATE OR REPLACE FUNCTION capture_classification_training(
  p_organization_id UUID,
  p_document_id UUID,
  p_filename TEXT,
  p_content TEXT,
  p_document_type TEXT,
  p_confidence DECIMAL,
  p_is_verified BOOLEAN DEFAULT false,
  p_verified_by UUID DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO classification_training (
    filename,
    file_extension,
    first_page_text,
    text_sample,
    document_type,
    confidence,
    is_verified,
    verified_by
  ) VALUES (
    p_filename,
    LOWER(SUBSTRING(p_filename FROM '\.([^.]+)$')),
    LEFT(p_content, 2000),
    LEFT(p_content, 500),
    p_document_type,
    p_confidence,
    p_is_verified,
    p_verified_by
  ) RETURNING id INTO v_id;
  
  -- Also create a training example
  INSERT INTO training_examples (
    organization_id,
    document_id,
    source_type,
    input_data,
    output_data,
    is_verified,
    verified_by,
    confidence_score
  ) VALUES (
    p_organization_id,
    p_document_id,
    'classification',
    jsonb_build_object('filename', p_filename, 'content_sample', LEFT(p_content, 1000)),
    jsonb_build_object('document_type', p_document_type),
    p_is_verified,
    p_verified_by,
    p_confidence
  );
  
  RETURN v_id;
END;
$$ LANGUAGE plpgsql;

-- Capture training example from extraction
CREATE OR REPLACE FUNCTION capture_extraction_training(
  p_organization_id UUID,
  p_document_id UUID,
  p_source_text TEXT,
  p_context_before TEXT,
  p_context_after TEXT,
  p_metric_name TEXT,
  p_extracted_value TEXT,
  p_normalized_value DECIMAL,
  p_confidence DECIMAL,
  p_document_type TEXT DEFAULT NULL,
  p_page_number INTEGER DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO extraction_training (
    source_text,
    context_before,
    context_after,
    document_type,
    page_number,
    metric_name,
    extracted_value,
    normalized_value,
    confidence
  ) VALUES (
    p_source_text,
    p_context_before,
    p_context_after,
    p_document_type,
    p_page_number,
    p_metric_name,
    p_extracted_value,
    p_normalized_value,
    p_confidence
  ) RETURNING id INTO v_id;
  
  -- Also create a training example
  INSERT INTO training_examples (
    organization_id,
    document_id,
    source_type,
    input_data,
    output_data,
    confidence_score
  ) VALUES (
    p_organization_id,
    p_document_id,
    'extraction',
    jsonb_build_object(
      'source_text', p_source_text,
      'context_before', p_context_before,
      'context_after', p_context_after
    ),
    jsonb_build_object(
      'metric_name', p_metric_name,
      'value', p_extracted_value,
      'normalized', p_normalized_value
    ),
    p_confidence
  );
  
  RETURN v_id;
END;
$$ LANGUAGE plpgsql;

-- Record human correction (most valuable training data)
CREATE OR REPLACE FUNCTION record_human_correction(
  p_organization_id UUID,
  p_inference_request_id UUID,
  p_document_id UUID,
  p_field_name TEXT,
  p_ai_value JSONB,
  p_ai_confidence DECIMAL,
  p_corrected_value JSONB,
  p_correction_reason TEXT,
  p_corrected_by UUID,
  p_context_before TEXT DEFAULT NULL,
  p_context_after TEXT DEFAULT NULL,
  p_source_page INTEGER DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO human_corrections (
    organization_id,
    inference_request_id,
    document_id,
    field_name,
    ai_value,
    ai_confidence,
    corrected_value,
    correction_reason,
    corrected_by,
    context_before,
    context_after,
    source_page
  ) VALUES (
    p_organization_id,
    p_inference_request_id,
    p_document_id,
    p_field_name,
    p_ai_value,
    p_ai_confidence,
    p_corrected_value,
    p_correction_reason,
    p_corrected_by,
    p_context_before,
    p_context_after,
    p_source_page
  ) RETURNING id INTO v_id;
  
  -- Create high-value training example
  INSERT INTO training_examples (
    organization_id,
    document_id,
    source_type,
    input_data,
    output_data,
    is_verified,
    verified_by,
    verified_at,
    labels
  ) VALUES (
    p_organization_id,
    p_document_id,
    'correction',
    jsonb_build_object(
      'field', p_field_name,
      'ai_output', p_ai_value,
      'context_before', p_context_before,
      'context_after', p_context_after
    ),
    p_corrected_value,
    true,
    p_corrected_by,
    NOW(),
    ARRAY['human_correction', 'high_value']
  );
  
  RETURN v_id;
END;
$$ LANGUAGE plpgsql;

-- Get training data statistics
CREATE OR REPLACE FUNCTION get_training_data_stats()
RETURNS JSONB AS $$
DECLARE
  v_stats JSONB;
BEGIN
  SELECT jsonb_build_object(
    'total_examples', (SELECT COUNT(*) FROM training_examples),
    'verified_examples', (SELECT COUNT(*) FROM training_examples WHERE is_verified = true),
    'human_corrections', (SELECT COUNT(*) FROM human_corrections),
    'classification_examples', (SELECT COUNT(*) FROM classification_training),
    'extraction_examples', (SELECT COUNT(*) FROM extraction_training),
    'feedback_count', (SELECT COUNT(*) FROM ai_feedback),
    'avg_feedback_rating', (SELECT AVG(rating) FROM ai_feedback WHERE rating IS NOT NULL),
    'by_source_type', (
      SELECT jsonb_object_agg(source_type, cnt)
      FROM (SELECT source_type, COUNT(*) as cnt FROM training_examples GROUP BY source_type) t
    ),
    'by_verification_status', jsonb_build_object(
      'verified', (SELECT COUNT(*) FROM training_examples WHERE is_verified = true),
      'unverified', (SELECT COUNT(*) FROM training_examples WHERE is_verified = false)
    ),
    'recent_24h', (SELECT COUNT(*) FROM training_examples WHERE created_at >= NOW() - INTERVAL '24 hours'),
    'recent_7d', (SELECT COUNT(*) FROM training_examples WHERE created_at >= NOW() - INTERVAL '7 days')
  ) INTO v_stats;
  
  RETURN v_stats;
END;
$$ LANGUAGE plpgsql;

-- Prepare training batch
CREATE OR REPLACE FUNCTION prepare_training_batch(
  p_name TEXT,
  p_model_type TEXT,
  p_min_confidence DECIMAL DEFAULT 0.8,
  p_verified_only BOOLEAN DEFAULT true,
  p_date_start TIMESTAMPTZ DEFAULT NULL,
  p_date_end TIMESTAMPTZ DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_batch_id UUID;
  v_count INTEGER;
BEGIN
  -- Count matching examples
  SELECT COUNT(*) INTO v_count
  FROM training_examples
  WHERE (p_verified_only = false OR is_verified = true)
    AND (p_min_confidence IS NULL OR confidence_score >= p_min_confidence)
    AND (p_date_start IS NULL OR created_at >= p_date_start)
    AND (p_date_end IS NULL OR created_at <= p_date_end)
    AND used_in_training = false;
  
  -- Create batch
  INSERT INTO training_batches (
    name,
    model_type,
    example_count,
    date_range_start,
    date_range_end,
    filters,
    status
  ) VALUES (
    p_name,
    p_model_type,
    v_count,
    p_date_start,
    p_date_end,
    jsonb_build_object(
      'min_confidence', p_min_confidence,
      'verified_only', p_verified_only
    ),
    'pending'
  ) RETURNING id INTO v_batch_id;
  
  -- Mark examples as part of this batch
  UPDATE training_examples
  SET training_batch_id = v_batch_id
  WHERE (p_verified_only = false OR is_verified = true)
    AND (p_min_confidence IS NULL OR confidence_score >= p_min_confidence)
    AND (p_date_start IS NULL OR created_at >= p_date_start)
    AND (p_date_end IS NULL OR created_at <= p_date_end)
    AND used_in_training = false;
  
  RETURN v_batch_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- VIEWS
-- ============================================================================

-- Training data quality view
CREATE OR REPLACE VIEW v_training_data_quality AS
SELECT
  source_type,
  COUNT(*) as total_examples,
  COUNT(*) FILTER (WHERE is_verified = true) as verified_count,
  ROUND(AVG(confidence_score)::DECIMAL, 4) as avg_confidence,
  COUNT(*) FILTER (WHERE used_in_training = true) as used_in_training,
  MIN(created_at) as oldest_example,
  MAX(created_at) as newest_example
FROM training_examples
GROUP BY source_type
ORDER BY total_examples DESC;

-- Human corrections analysis
CREATE OR REPLACE VIEW v_correction_analysis AS
SELECT
  field_name,
  COUNT(*) as correction_count,
  AVG(ai_confidence)::DECIMAL(5,4) as avg_ai_confidence_before,
  COUNT(*) FILTER (WHERE is_verified = true) as verified_corrections,
  COUNT(*) FILTER (WHERE used_in_training = true) as used_for_training
FROM human_corrections
GROUP BY field_name
ORDER BY correction_count DESC;

-- Model improvement tracking
CREATE OR REPLACE VIEW v_model_improvement AS
SELECT
  tb.id as batch_id,
  tb.name as batch_name,
  tb.model_type,
  tb.example_count,
  tb.status,
  tb.improvement_pct,
  m.name as output_model_name,
  m.accuracy as new_model_accuracy,
  tb.created_at,
  tb.completed_at
FROM training_batches tb
LEFT JOIN ai_models m ON tb.output_model_id = m.id
ORDER BY tb.created_at DESC;

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_training_examples_org ON training_examples(organization_id);
CREATE INDEX idx_training_examples_source ON training_examples(source_type);
CREATE INDEX idx_training_examples_verified ON training_examples(is_verified);
CREATE INDEX idx_training_examples_used ON training_examples(used_in_training);
CREATE INDEX idx_training_examples_batch ON training_examples(training_batch_id);
CREATE INDEX idx_training_examples_created ON training_examples(created_at DESC);

CREATE INDEX idx_human_corrections_org ON human_corrections(organization_id);
CREATE INDEX idx_human_corrections_field ON human_corrections(field_name);
CREATE INDEX idx_human_corrections_used ON human_corrections(used_in_training);

CREATE INDEX idx_classification_training_type ON classification_training(document_type);
CREATE INDEX idx_extraction_training_metric ON extraction_training(metric_name);

CREATE INDEX idx_ai_feedback_org ON ai_feedback(organization_id);
CREATE INDEX idx_ai_feedback_feature ON ai_feedback(feature_type);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE training_examples ENABLE ROW LEVEL SECURITY;
ALTER TABLE human_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_feedback ENABLE ROW LEVEL SECURITY;

-- Training data is org-scoped
CREATE POLICY "Org access to training examples" ON training_examples
  FOR ALL USING (organization_id = current_setting('app.current_org_id')::UUID);

CREATE POLICY "Org access to human corrections" ON human_corrections
  FOR ALL USING (organization_id = current_setting('app.current_org_id')::UUID);

CREATE POLICY "Org access to ai feedback" ON ai_feedback
  FOR ALL USING (organization_id = current_setting('app.current_org_id')::UUID);
