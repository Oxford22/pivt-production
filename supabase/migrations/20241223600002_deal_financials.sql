-- =====================================================
-- PIVT Financial Metrics Infrastructure
-- Migration 2: Deal Financials (Core Table)
-- =====================================================

-- Core table for all extracted financial metrics
CREATE TABLE IF NOT EXISTS deal_financials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  
  -- Metric identification
  metric_type TEXT NOT NULL REFERENCES metric_definitions(metric_type),
  value DECIMAL NOT NULL,
  
  -- Period information
  period_type TEXT NOT NULL DEFAULT 'annual', -- 'annual', 'quarterly', 'ltm', 'ytd', 'monthly', 'point_in_time'
  period_label TEXT, -- 'FY2024', 'Q3 2024', 'LTM Sep 2024', etc.
  period_start DATE,
  period_end DATE,
  is_projection BOOLEAN DEFAULT false, -- Historical vs projected
  
  -- Source tracking
  source_document_id UUID REFERENCES deal_documents(id),
  extraction_method TEXT NOT NULL DEFAULT 'ai_extraction', -- 'ai_extraction', 'manual_entry', 'calculated', 'imported'
  extraction_location TEXT, -- Page number, cell reference, etc.
  extraction_excerpt TEXT, -- The actual text extracted
  
  -- Confidence & verification
  confidence_score DECIMAL DEFAULT 0.8 CHECK (confidence_score >= 0 AND confidence_score <= 1),
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  verification_notes TEXT,
  
  -- Canonical selection
  is_canonical BOOLEAN DEFAULT false, -- The "golden" value for this metric/period
  canonical_reason TEXT, -- Why this was selected as canonical
  
  -- Notes & context
  extraction_notes TEXT,
  user_notes TEXT,
  
  -- Audit fields
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ,
  deleted_by UUID REFERENCES auth.users(id),
  deletion_reason TEXT
);

-- Indexes for performance
CREATE INDEX idx_deal_financials_deal_id ON deal_financials(deal_id);
CREATE INDEX idx_deal_financials_metric_type ON deal_financials(metric_type);
CREATE INDEX idx_deal_financials_canonical ON deal_financials(deal_id, metric_type, is_canonical) WHERE is_canonical = true;
CREATE INDEX idx_deal_financials_source ON deal_financials(source_document_id);
CREATE INDEX idx_deal_financials_period ON deal_financials(deal_id, period_type, period_label);
CREATE INDEX idx_deal_financials_not_deleted ON deal_financials(deal_id) WHERE deleted_at IS NULL;

-- Unique constraint: only one canonical value per deal/metric/period
CREATE UNIQUE INDEX idx_deal_financials_unique_canonical 
  ON deal_financials(deal_id, metric_type, period_type, COALESCE(period_label, ''))
  WHERE is_canonical = true AND deleted_at IS NULL;

-- =====================================================
-- Deal Multiples Table (Computed from financials)
-- =====================================================

CREATE TABLE IF NOT EXISTS deal_multiples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  
  -- Multiple identification
  multiple_type TEXT NOT NULL, -- 'ev_revenue', 'ev_ebitda', 'ev_arr', 'price_earnings'
  value DECIMAL NOT NULL,
  
  -- Source metrics
  numerator_metric_id UUID REFERENCES deal_financials(id),
  denominator_metric_id UUID REFERENCES deal_financials(id),
  
  -- Period
  period_label TEXT,
  is_projection BOOLEAN DEFAULT false,
  
  -- Metadata
  calculation_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_deal_multiples_deal_id ON deal_multiples(deal_id);
CREATE INDEX idx_deal_multiples_type ON deal_multiples(deal_id, multiple_type);

-- =====================================================
-- Document Trust Hierarchy
-- =====================================================

CREATE TABLE IF NOT EXISTS document_trust_hierarchy (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_type TEXT NOT NULL UNIQUE,
  trust_priority INTEGER NOT NULL, -- Lower = more trusted
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed trust hierarchy (lower priority = more trusted)
INSERT INTO document_trust_hierarchy (document_type, trust_priority, description) VALUES
  ('qoe_report', 1, 'Quality of Earnings Report - highest trust'),
  ('audited_financials', 2, 'Audited financial statements'),
  ('management_financials', 3, 'Management-prepared financials'),
  ('cim', 4, 'Confidential Information Memorandum'),
  ('ic_memo', 5, 'Investment Committee Memo'),
  ('financial_model', 6, 'Financial model/projections'),
  ('loi', 7, 'Letter of Intent'),
  ('term_sheet', 8, 'Term Sheet'),
  ('closing_statement', 9, 'Closing Statement'),
  ('data_room_other', 10, 'Other data room documents')
ON CONFLICT (document_type) DO UPDATE SET
  trust_priority = EXCLUDED.trust_priority,
  description = EXCLUDED.description;

-- Add trust_priority to deal_documents if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'deal_documents' AND column_name = 'trust_priority') THEN
    ALTER TABLE deal_documents ADD COLUMN trust_priority INTEGER;
  END IF;
END $$;

-- =====================================================
-- Metric Discrepancies Table
-- =====================================================

CREATE TABLE IF NOT EXISTS metric_discrepancies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  
  -- Discrepancy details
  metric_type TEXT NOT NULL REFERENCES metric_definitions(metric_type),
  period_label TEXT,
  
  -- Conflicting values
  primary_metric_id UUID NOT NULL REFERENCES deal_financials(id),
  primary_value DECIMAL NOT NULL,
  primary_source TEXT,
  
  conflicting_metric_id UUID NOT NULL REFERENCES deal_financials(id),
  conflicting_value DECIMAL NOT NULL,
  conflicting_source TEXT,
  
  -- Variance analysis
  variance_amount DECIMAL NOT NULL,
  variance_percentage DECIMAL NOT NULL,
  
  -- Severity & status
  severity TEXT NOT NULL DEFAULT 'medium', -- 'low', 'medium', 'high', 'critical'
  status TEXT NOT NULL DEFAULT 'open', -- 'open', 'investigating', 'resolved', 'dismissed'
  
  -- Resolution
  resolution_type TEXT, -- 'use_primary', 'use_conflicting', 'use_average', 'manual_override', 'dismissed'
  resolved_value DECIMAL,
  resolution_notes TEXT,
  resolved_by UUID REFERENCES auth.users(id),
  resolved_at TIMESTAMPTZ,
  
  -- AI analysis
  ai_recommendation TEXT,
  ai_confidence DECIMAL,
  
  -- Audit
  detected_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_metric_discrepancies_deal_id ON metric_discrepancies(deal_id);
CREATE INDEX idx_metric_discrepancies_status ON metric_discrepancies(deal_id, status);
CREATE INDEX idx_metric_discrepancies_severity ON metric_discrepancies(deal_id, severity);

-- =====================================================
-- Metric History (Audit Log)
-- =====================================================

CREATE TABLE IF NOT EXISTS metric_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  metric_id UUID NOT NULL REFERENCES deal_financials(id) ON DELETE CASCADE,
  
  -- Change details
  change_type TEXT NOT NULL, -- 'created', 'updated', 'verified', 'canonical_set', 'deleted'
  field_changed TEXT,
  old_value TEXT,
  new_value TEXT,
  
  -- Context
  change_reason TEXT,
  changed_by UUID REFERENCES auth.users(id),
  changed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_metric_history_deal_id ON metric_history(deal_id);
CREATE INDEX idx_metric_history_metric_id ON metric_history(metric_id);
CREATE INDEX idx_metric_history_changed_at ON metric_history(changed_at DESC);

-- =====================================================
-- Deal Insights Table (AI-Generated)
-- =====================================================

CREATE TABLE IF NOT EXISTS deal_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  
  -- Insight details
  insight_type TEXT NOT NULL, -- 'discrepancy_alert', 'trend_analysis', 'risk_flag', 'recommendation', 'data_quality'
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  
  -- Severity & status
  severity TEXT NOT NULL DEFAULT 'info', -- 'info', 'warning', 'critical'
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'acknowledged', 'resolved', 'dismissed'
  
  -- Related entities
  related_metrics JSONB, -- Array of metric IDs
  related_documents JSONB, -- Array of document IDs
  related_discrepancies JSONB, -- Array of discrepancy IDs
  
  -- AI metadata
  ai_model TEXT,
  ai_confidence DECIMAL,
  
  -- User interaction
  acknowledged_by UUID REFERENCES auth.users(id),
  acknowledged_at TIMESTAMPTZ,
  dismissed_by UUID REFERENCES auth.users(id),
  dismissed_at TIMESTAMPTZ,
  dismissal_reason TEXT,
  
  -- Audit
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_deal_insights_deal_id ON deal_insights(deal_id);
CREATE INDEX idx_deal_insights_status ON deal_insights(deal_id, status);
CREATE INDEX idx_deal_insights_severity ON deal_insights(deal_id, severity);
CREATE INDEX idx_deal_insights_type ON deal_insights(deal_id, insight_type);

-- =====================================================
-- Enable RLS on all tables
-- =====================================================

ALTER TABLE deal_financials ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_multiples ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_trust_hierarchy ENABLE ROW LEVEL SECURITY;
ALTER TABLE metric_discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE metric_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_insights ENABLE ROW LEVEL SECURITY;

-- RLS Policies (users can access their organization's deals)
CREATE POLICY "deal_financials_org_access" ON deal_financials
  FOR ALL USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "deal_multiples_org_access" ON deal_multiples
  FOR ALL USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "document_trust_hierarchy_public_read" ON document_trust_hierarchy
  FOR SELECT USING (true);

CREATE POLICY "metric_discrepancies_org_access" ON metric_discrepancies
  FOR ALL USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "metric_history_org_access" ON metric_history
  FOR ALL USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "deal_insights_org_access" ON deal_insights
  FOR ALL USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

-- =====================================================
-- Trigger: Update timestamps
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER deal_financials_updated_at
  BEFORE UPDATE ON deal_financials
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER deal_multiples_updated_at
  BEFORE UPDATE ON deal_multiples
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER metric_discrepancies_updated_at
  BEFORE UPDATE ON metric_discrepancies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER deal_insights_updated_at
  BEFORE UPDATE ON deal_insights
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =====================================================
-- Trigger: Log metric changes to history
-- =====================================================

CREATE OR REPLACE FUNCTION log_metric_change()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO metric_history (deal_id, metric_id, change_type, new_value, changed_by)
    VALUES (NEW.deal_id, NEW.id, 'created', NEW.value::TEXT, NEW.created_by);
  ELSIF TG_OP = 'UPDATE' THEN
    -- Log value changes
    IF OLD.value IS DISTINCT FROM NEW.value THEN
      INSERT INTO metric_history (deal_id, metric_id, change_type, field_changed, old_value, new_value, changed_by)
      VALUES (NEW.deal_id, NEW.id, 'updated', 'value', OLD.value::TEXT, NEW.value::TEXT, NEW.updated_by);
    END IF;
    
    -- Log verification
    IF OLD.is_verified IS DISTINCT FROM NEW.is_verified AND NEW.is_verified = true THEN
      INSERT INTO metric_history (deal_id, metric_id, change_type, changed_by, change_reason)
      VALUES (NEW.deal_id, NEW.id, 'verified', NEW.verified_by, NEW.verification_notes);
    END IF;
    
    -- Log canonical changes
    IF OLD.is_canonical IS DISTINCT FROM NEW.is_canonical AND NEW.is_canonical = true THEN
      INSERT INTO metric_history (deal_id, metric_id, change_type, changed_by, change_reason)
      VALUES (NEW.deal_id, NEW.id, 'canonical_set', NEW.updated_by, NEW.canonical_reason);
    END IF;
    
    -- Log soft deletes
    IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
      INSERT INTO metric_history (deal_id, metric_id, change_type, changed_by, change_reason)
      VALUES (NEW.deal_id, NEW.id, 'deleted', NEW.deleted_by, NEW.deletion_reason);
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER deal_financials_history
  AFTER INSERT OR UPDATE ON deal_financials
  FOR EACH ROW EXECUTE FUNCTION log_metric_change();
