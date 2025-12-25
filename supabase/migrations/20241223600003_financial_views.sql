-- =====================================================
-- PIVT Financial Metrics Infrastructure
-- Migration 3: Views for Financial Data Access
-- =====================================================

-- =====================================================
-- View: Canonical Metrics (Golden Values)
-- =====================================================

CREATE OR REPLACE VIEW v_deal_canonical_metrics AS
SELECT 
  df.id,
  df.deal_id,
  df.metric_type,
  md.display_name,
  md.category,
  md.subcategory,
  md.unit,
  md.format_pattern,
  df.value,
  df.period_type,
  df.period_label,
  df.is_projection,
  df.source_document_id,
  dd.name AS source_document_name,
  dd.document_type AS source_document_type,
  df.confidence_score,
  df.is_verified,
  df.verified_at,
  df.extraction_method,
  df.extraction_notes,
  df.canonical_reason,
  df.created_at,
  df.updated_at,
  -- PE Rating calculation
  CASE 
    WHEN md.higher_is_better = true THEN
      CASE 
        WHEN md.elite_min IS NOT NULL AND df.value >= md.elite_min THEN 'elite'
        WHEN md.strong_min IS NOT NULL AND df.value >= md.strong_min THEN 'strong'
        WHEN md.acceptable_min IS NOT NULL AND df.value >= md.acceptable_min THEN 'acceptable'
        WHEN md.weak_min IS NOT NULL AND df.value >= md.weak_min THEN 'weak'
        ELSE 'danger'
      END
    ELSE
      CASE 
        WHEN md.elite_min IS NOT NULL AND df.value <= md.elite_min THEN 'elite'
        WHEN md.strong_min IS NOT NULL AND df.value <= md.strong_min THEN 'strong'
        WHEN md.acceptable_min IS NOT NULL AND df.value <= md.acceptable_min THEN 'acceptable'
        WHEN md.weak_min IS NOT NULL AND df.value <= md.weak_min THEN 'weak'
        ELSE 'danger'
      END
  END AS pe_rating
FROM deal_financials df
JOIN metric_definitions md ON df.metric_type = md.metric_type
LEFT JOIN deal_documents dd ON df.source_document_id = dd.id
WHERE df.is_canonical = true
  AND df.deleted_at IS NULL
ORDER BY md.sort_order, df.period_label DESC;

-- =====================================================
-- View: Deal Financial Summary (Aggregated)
-- =====================================================

CREATE OR REPLACE VIEW v_deal_financial_summary AS
WITH canonical_metrics AS (
  SELECT * FROM v_deal_canonical_metrics
),
latest_annual AS (
  SELECT DISTINCT ON (deal_id, metric_type)
    deal_id,
    metric_type,
    value,
    period_label,
    pe_rating
  FROM canonical_metrics
  WHERE period_type = 'annual' AND is_projection = false
  ORDER BY deal_id, metric_type, period_label DESC
),
latest_projections AS (
  SELECT DISTINCT ON (deal_id, metric_type)
    deal_id,
    metric_type,
    value AS projected_value,
    period_label AS projection_period
  FROM canonical_metrics
  WHERE period_type = 'annual' AND is_projection = true
  ORDER BY deal_id, metric_type, period_label ASC
)
SELECT 
  d.id AS deal_id,
  d.name AS deal_name,
  
  -- Revenue metrics
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'revenue') AS revenue,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'revenue_growth_yoy') AS revenue_growth_rating,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'revenue_growth_yoy') AS revenue_growth_yoy,
  
  -- EBITDA metrics
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'ebitda') AS ebitda,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'ebitda_growth_yoy') AS ebitda_growth_rating,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'ebitda_growth_yoy') AS ebitda_growth_yoy,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'ebitda_margin') AS ebitda_margin,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'ebitda_margin') AS ebitda_margin_rating,
  
  -- Revenue quality
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'arr') AS arr,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'arr_growth') AS arr_growth,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'arr_growth') AS arr_growth_rating,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'recurring_revenue_pct') AS recurring_revenue_pct,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'nrr') AS nrr,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'nrr') AS nrr_rating,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'gross_churn') AS gross_churn,
  
  -- Margins
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'gross_margin') AS gross_margin,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'gross_margin') AS gross_margin_rating,
  
  -- Leverage
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'debt_to_ebitda') AS debt_to_ebitda,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'debt_to_ebitda') AS leverage_rating,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'interest_coverage') AS interest_coverage,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'interest_coverage') AS coverage_rating,
  
  -- Cash flow
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'fcf') AS fcf,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'fcf_conversion') AS fcf_conversion,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'fcf_conversion') AS fcf_conversion_rating,
  
  -- Transaction
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'purchase_price') AS purchase_price,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'enterprise_value') AS enterprise_value,
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'ev_to_ebitda') AS ev_to_ebitda,
  
  -- Concentration
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'top_customer_pct') AS top_customer_pct,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'top_customer_pct') AS concentration_rating,
  
  -- Unit economics
  (SELECT value FROM latest_annual WHERE deal_id = d.id AND metric_type = 'ltv_to_cac') AS ltv_to_cac,
  (SELECT pe_rating FROM latest_annual WHERE deal_id = d.id AND metric_type = 'ltv_to_cac') AS unit_economics_rating,
  
  -- Counts
  (SELECT COUNT(*) FROM deal_financials WHERE deal_id = d.id AND deleted_at IS NULL) AS total_metrics,
  (SELECT COUNT(*) FROM deal_financials WHERE deal_id = d.id AND is_canonical = true AND deleted_at IS NULL) AS canonical_metrics,
  (SELECT COUNT(*) FROM deal_financials WHERE deal_id = d.id AND is_verified = true AND deleted_at IS NULL) AS verified_metrics,
  (SELECT COUNT(*) FROM metric_discrepancies WHERE deal_id = d.id AND status = 'open') AS open_discrepancies,
  (SELECT COUNT(*) FROM deal_insights WHERE deal_id = d.id AND status = 'active') AS active_insights
  
FROM deals d;

-- =====================================================
-- View: Extraction Coverage
-- =====================================================

CREATE OR REPLACE VIEW v_deal_extraction_coverage AS
WITH core_metrics AS (
  SELECT metric_type, display_name, category
  FROM metric_definitions
  WHERE is_core_metric = true
),
deal_coverage AS (
  SELECT 
    d.id AS deal_id,
    cm.metric_type,
    cm.display_name,
    cm.category,
    CASE WHEN df.id IS NOT NULL THEN true ELSE false END AS is_extracted,
    df.confidence_score,
    df.is_verified,
    df.source_document_id
  FROM deals d
  CROSS JOIN core_metrics cm
  LEFT JOIN deal_financials df ON d.id = df.deal_id 
    AND cm.metric_type = df.metric_type 
    AND df.is_canonical = true 
    AND df.deleted_at IS NULL
)
SELECT 
  deal_id,
  metric_type,
  display_name,
  category,
  is_extracted,
  confidence_score,
  is_verified,
  source_document_id
FROM deal_coverage
ORDER BY deal_id, category, display_name;

-- =====================================================
-- View: Deal Extraction Summary
-- =====================================================

CREATE OR REPLACE VIEW v_deal_extraction_summary AS
SELECT 
  deal_id,
  COUNT(*) FILTER (WHERE is_extracted = true) AS extracted_count,
  COUNT(*) AS total_core_metrics,
  ROUND(100.0 * COUNT(*) FILTER (WHERE is_extracted = true) / COUNT(*), 1) AS coverage_percentage,
  COUNT(*) FILTER (WHERE is_verified = true) AS verified_count,
  AVG(confidence_score) FILTER (WHERE is_extracted = true) AS avg_confidence
FROM v_deal_extraction_coverage
GROUP BY deal_id;

-- =====================================================
-- View: All Metrics with Details (for drill-down)
-- =====================================================

CREATE OR REPLACE VIEW v_deal_metrics_detail AS
SELECT 
  df.id,
  df.deal_id,
  df.metric_type,
  md.display_name,
  md.category,
  md.subcategory,
  md.unit,
  md.format_pattern,
  md.is_core_metric,
  df.value,
  df.period_type,
  df.period_label,
  df.is_projection,
  df.source_document_id,
  dd.name AS source_document_name,
  dd.document_type AS source_document_type,
  dth.trust_priority AS source_trust_priority,
  df.extraction_method,
  df.extraction_location,
  df.extraction_excerpt,
  df.confidence_score,
  df.is_verified,
  df.verified_by,
  df.verified_at,
  df.verification_notes,
  df.is_canonical,
  df.canonical_reason,
  df.extraction_notes,
  df.user_notes,
  df.created_at,
  df.updated_at,
  -- PE Rating
  CASE 
    WHEN md.higher_is_better = true THEN
      CASE 
        WHEN md.elite_min IS NOT NULL AND df.value >= md.elite_min THEN 'elite'
        WHEN md.strong_min IS NOT NULL AND df.value >= md.strong_min THEN 'strong'
        WHEN md.acceptable_min IS NOT NULL AND df.value >= md.acceptable_min THEN 'acceptable'
        WHEN md.weak_min IS NOT NULL AND df.value >= md.weak_min THEN 'weak'
        ELSE 'danger'
      END
    ELSE
      CASE 
        WHEN md.elite_min IS NOT NULL AND df.value <= md.elite_min THEN 'elite'
        WHEN md.strong_min IS NOT NULL AND df.value <= md.strong_min THEN 'strong'
        WHEN md.acceptable_min IS NOT NULL AND df.value <= md.acceptable_min THEN 'acceptable'
        WHEN md.weak_min IS NOT NULL AND df.value <= md.weak_min THEN 'weak'
        ELSE 'danger'
      END
  END AS pe_rating
FROM deal_financials df
JOIN metric_definitions md ON df.metric_type = md.metric_type
LEFT JOIN deal_documents dd ON df.source_document_id = dd.id
LEFT JOIN document_trust_hierarchy dth ON dd.document_type = dth.document_type
WHERE df.deleted_at IS NULL
ORDER BY md.sort_order, df.is_canonical DESC, df.confidence_score DESC;

-- =====================================================
-- View: Discrepancies with Context
-- =====================================================

CREATE OR REPLACE VIEW v_metric_discrepancies_detail AS
SELECT 
  disc.id,
  disc.deal_id,
  disc.metric_type,
  md.display_name AS metric_name,
  md.category,
  md.unit,
  disc.period_label,
  disc.primary_value,
  disc.primary_source,
  prim_doc.name AS primary_document_name,
  disc.conflicting_value,
  disc.conflicting_source,
  conf_doc.name AS conflicting_document_name,
  disc.variance_amount,
  disc.variance_percentage,
  disc.severity,
  disc.status,
  disc.resolution_type,
  disc.resolved_value,
  disc.resolution_notes,
  disc.resolved_by,
  disc.resolved_at,
  disc.ai_recommendation,
  disc.ai_confidence,
  disc.detected_at,
  disc.created_at,
  disc.updated_at
FROM metric_discrepancies disc
JOIN metric_definitions md ON disc.metric_type = md.metric_type
LEFT JOIN deal_financials prim ON disc.primary_metric_id = prim.id
LEFT JOIN deal_documents prim_doc ON prim.source_document_id = prim_doc.id
LEFT JOIN deal_financials conf ON disc.conflicting_metric_id = conf.id
LEFT JOIN deal_documents conf_doc ON conf.source_document_id = conf_doc.id
ORDER BY 
  CASE disc.severity 
    WHEN 'critical' THEN 1 
    WHEN 'high' THEN 2 
    WHEN 'medium' THEN 3 
    WHEN 'low' THEN 4 
  END,
  disc.detected_at DESC;

-- =====================================================
-- Function: Calculate PE Score for a Deal
-- =====================================================

CREATE OR REPLACE FUNCTION calculate_pe_score(p_deal_id UUID)
RETURNS TABLE (
  overall_score INTEGER,
  growth_score INTEGER,
  margins_score INTEGER,
  leverage_score INTEGER,
  revenue_quality_score INTEGER,
  cash_flow_score INTEGER,
  strengths TEXT[],
  weaknesses TEXT[]
) AS $$
DECLARE
  v_metrics RECORD;
  v_score INTEGER := 0;
  v_count INTEGER := 0;
  v_strengths TEXT[] := '{}';
  v_weaknesses TEXT[] := '{}';
BEGIN
  -- Calculate scores based on PE ratings
  FOR v_metrics IN 
    SELECT metric_type, display_name, pe_rating, category
    FROM v_deal_canonical_metrics
    WHERE deal_id = p_deal_id
  LOOP
    v_count := v_count + 1;
    
    CASE v_metrics.pe_rating
      WHEN 'elite' THEN 
        v_score := v_score + 100;
        v_strengths := array_append(v_strengths, v_metrics.display_name || ' (Elite)');
      WHEN 'strong' THEN 
        v_score := v_score + 80;
        v_strengths := array_append(v_strengths, v_metrics.display_name || ' (Strong)');
      WHEN 'acceptable' THEN 
        v_score := v_score + 60;
      WHEN 'weak' THEN 
        v_score := v_score + 40;
        v_weaknesses := array_append(v_weaknesses, v_metrics.display_name || ' (Weak)');
      WHEN 'danger' THEN 
        v_score := v_score + 20;
        v_weaknesses := array_append(v_weaknesses, v_metrics.display_name || ' (Danger)');
      ELSE
        v_score := v_score + 50;
    END CASE;
  END LOOP;
  
  IF v_count > 0 THEN
    overall_score := v_score / v_count;
  ELSE
    overall_score := 0;
  END IF;
  
  -- Calculate category scores (simplified)
  growth_score := overall_score;
  margins_score := overall_score;
  leverage_score := overall_score;
  revenue_quality_score := overall_score;
  cash_flow_score := overall_score;
  
  strengths := v_strengths[1:3]; -- Top 3 strengths
  weaknesses := v_weaknesses[1:3]; -- Top 3 weaknesses
  
  RETURN NEXT;
END;
$$ LANGUAGE plpgsql;
