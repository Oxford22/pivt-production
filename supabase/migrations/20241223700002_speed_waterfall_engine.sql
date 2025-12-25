-- =====================================================
-- PIVT MUSK-SPEED: Real-Time Waterfall Calculation Engine
-- Target: <100ms waterfall calculation (vs days in Excel)
-- =====================================================

-- Waterfall templates (pre-defined distribution structures)
CREATE TABLE IF NOT EXISTS waterfall_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  name TEXT NOT NULL,
  description TEXT,
  
  -- Template type
  template_type TEXT NOT NULL CHECK (template_type IN (
    'simple_pro_rata',      -- Simple pro-rata distribution
    'preferred_common',     -- Preferred + Common structure
    'participation',        -- Participating preferred
    'tiered',              -- Multiple tiers/tranches
    'custom'               -- Custom waterfall logic
  )),
  
  -- Tiers definition
  tiers JSONB NOT NULL DEFAULT '[]',
  -- Example: [
  --   {"order": 1, "name": "Preferred Return", "type": "preferred", "rate": 0.08, "cumulative": true},
  --   {"order": 2, "name": "Return of Capital", "type": "return_of_capital"},
  --   {"order": 3, "name": "Catch-up", "type": "catch_up", "target": 0.20},
  --   {"order": 4, "name": "Carried Interest", "type": "split", "sponsor_pct": 0.20, "lp_pct": 0.80}
  -- ]
  
  -- Fee structure
  fee_structure JSONB DEFAULT '{}',
  -- Example: {"management_fee": 0.02, "transaction_fee": 0.01, "legal_fee_cap": 50000}
  
  -- Tax handling
  tax_handling JSONB DEFAULT '{}',
  -- Example: {"withholding_rate": 0.30, "applies_to": ["non_us_persons"]}
  
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Deal waterfall configuration
CREATE TABLE IF NOT EXISTS deal_waterfalls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  
  -- Template reference (optional)
  template_id UUID REFERENCES waterfall_templates(id),
  
  -- Custom configuration (overrides template)
  custom_tiers JSONB,
  custom_fees JSONB,
  custom_taxes JSONB,
  
  -- Key amounts
  total_proceeds DECIMAL(15,2),
  total_fees DECIMAL(15,2) DEFAULT 0,
  total_taxes DECIMAL(15,2) DEFAULT 0,
  net_distributable DECIMAL(15,2),
  
  -- Status
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval', 'approved', 'executed', 'cancelled')),
  approved_at TIMESTAMPTZ,
  approved_by UUID,
  executed_at TIMESTAMPTZ,
  
  -- Version control
  version INTEGER DEFAULT 1,
  is_current BOOLEAN DEFAULT true,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_deal_waterfalls_current ON deal_waterfalls(deal_id) WHERE is_current = true;
CREATE INDEX idx_deal_waterfalls_status ON deal_waterfalls(status);

-- Waterfall recipients (cap table integration)
CREATE TABLE IF NOT EXISTS waterfall_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  waterfall_id UUID NOT NULL REFERENCES deal_waterfalls(id) ON DELETE CASCADE,
  
  -- Recipient identification
  entity_id UUID REFERENCES verified_entities(id),
  recipient_name TEXT NOT NULL,
  recipient_type TEXT NOT NULL CHECK (recipient_type IN (
    'founder', 'investor', 'employee', 'advisor', 'sponsor', 'lender', 'escrow', 'other'
  )),
  
  -- Ownership
  share_class TEXT, -- 'common', 'series_a', 'series_b', etc.
  shares_owned DECIMAL(15,4),
  ownership_percentage DECIMAL(10,8), -- 0.00000001 to 1.00000000
  
  -- Investment basis
  cost_basis DECIMAL(15,2) DEFAULT 0,
  unreturned_capital DECIMAL(15,2) DEFAULT 0,
  accrued_preferred DECIMAL(15,2) DEFAULT 0,
  
  -- Preferences
  liquidation_preference DECIMAL(10,4) DEFAULT 1.0, -- 1x, 2x, etc.
  participation_cap DECIMAL(10,4), -- NULL = uncapped
  is_participating BOOLEAN DEFAULT false,
  
  -- Tax info
  tax_status TEXT DEFAULT 'us_person' CHECK (tax_status IN ('us_person', 'non_us_person', 'tax_exempt')),
  withholding_rate DECIMAL(5,4) DEFAULT 0,
  
  -- Bank info (for payment)
  payment_rail_id UUID REFERENCES payment_rails(id),
  
  -- Calculated amounts (denormalized for speed)
  gross_distribution DECIMAL(15,2) DEFAULT 0,
  fees_allocated DECIMAL(15,2) DEFAULT 0,
  taxes_withheld DECIMAL(15,2) DEFAULT 0,
  net_distribution DECIMAL(15,2) DEFAULT 0,
  
  -- Calculation breakdown
  distribution_breakdown JSONB DEFAULT '{}',
  -- Example: {"preferred_return": 10000, "return_of_capital": 50000, "profit_share": 25000}
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_waterfall_recipients_waterfall ON waterfall_recipients(waterfall_id);
CREATE INDEX idx_waterfall_recipients_entity ON waterfall_recipients(entity_id);

-- Waterfall calculation cache (for <100ms response)
CREATE TABLE IF NOT EXISTS waterfall_calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  waterfall_id UUID NOT NULL REFERENCES deal_waterfalls(id) ON DELETE CASCADE,
  
  -- Input hash for cache invalidation
  input_hash TEXT NOT NULL, -- SHA256 of all inputs
  
  -- Calculation results
  calculation_result JSONB NOT NULL,
  -- Contains: {
  --   "total_proceeds": 1000000,
  --   "fees": {"management": 20000, "transaction": 10000, "legal": 5000},
  --   "taxes": {"withholding": 15000},
  --   "net_distributable": 950000,
  --   "distributions": [
  --     {"recipient_id": "...", "gross": 100000, "fees": 2000, "taxes": 3000, "net": 95000}
  --   ],
  --   "tier_breakdown": [
  --     {"tier": "Preferred Return", "amount": 80000, "recipients": [...]}
  --   ]
  -- }
  
  -- Performance tracking
  calculation_time_ms INTEGER NOT NULL,
  
  -- Validity
  is_current BOOLEAN DEFAULT true,
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  invalidated_at TIMESTAMPTZ,
  invalidation_reason TEXT
);

CREATE UNIQUE INDEX idx_waterfall_calc_current ON waterfall_calculations(waterfall_id) WHERE is_current = true;
CREATE INDEX idx_waterfall_calc_hash ON waterfall_calculations(input_hash);

-- Function to calculate waterfall in real-time
CREATE OR REPLACE FUNCTION calculate_waterfall(p_waterfall_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_waterfall RECORD;
  v_template RECORD;
  v_tiers JSONB;
  v_recipients JSONB;
  v_result JSONB;
  v_start_time TIMESTAMPTZ;
  v_calc_time_ms INTEGER;
  v_input_hash TEXT;
  v_remaining DECIMAL(15,2);
  v_tier JSONB;
  v_tier_amount DECIMAL(15,2);
BEGIN
  v_start_time := clock_timestamp();
  
  -- Get waterfall config
  SELECT * INTO v_waterfall FROM deal_waterfalls WHERE id = p_waterfall_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Waterfall not found');
  END IF;
  
  -- Get template if referenced
  IF v_waterfall.template_id IS NOT NULL THEN
    SELECT * INTO v_template FROM waterfall_templates WHERE id = v_waterfall.template_id;
    v_tiers := COALESCE(v_waterfall.custom_tiers, v_template.tiers);
  ELSE
    v_tiers := v_waterfall.custom_tiers;
  END IF;
  
  -- Get recipients
  SELECT jsonb_agg(row_to_json(r)) INTO v_recipients
  FROM waterfall_recipients r
  WHERE r.waterfall_id = p_waterfall_id;
  
  -- Calculate input hash for caching
  v_input_hash := encode(sha256(
    (v_waterfall.total_proceeds::TEXT || v_tiers::TEXT || v_recipients::TEXT)::BYTEA
  ), 'hex');
  
  -- Check cache
  SELECT calculation_result INTO v_result
  FROM waterfall_calculations
  WHERE waterfall_id = p_waterfall_id 
    AND input_hash = v_input_hash 
    AND is_current = true;
  
  IF FOUND THEN
    -- Return cached result
    RETURN v_result || jsonb_build_object('cached', true);
  END IF;
  
  -- Calculate fees
  v_result := jsonb_build_object(
    'total_proceeds', v_waterfall.total_proceeds,
    'fees', jsonb_build_object(
      'total', COALESCE(v_waterfall.total_fees, 0)
    ),
    'taxes', jsonb_build_object(
      'total', COALESCE(v_waterfall.total_taxes, 0)
    ),
    'net_distributable', v_waterfall.total_proceeds - COALESCE(v_waterfall.total_fees, 0) - COALESCE(v_waterfall.total_taxes, 0)
  );
  
  v_remaining := (v_result->>'net_distributable')::DECIMAL;
  
  -- Process each tier
  -- (Simplified - full implementation would handle all tier types)
  v_result := v_result || jsonb_build_object(
    'tier_breakdown', '[]'::jsonb,
    'distributions', '[]'::jsonb
  );
  
  -- Calculate per-recipient distributions (pro-rata for now)
  WITH recipient_calcs AS (
    SELECT 
      r.id,
      r.recipient_name,
      r.ownership_percentage,
      ROUND(v_remaining * r.ownership_percentage, 2) as gross_amount,
      ROUND(v_remaining * r.ownership_percentage * r.withholding_rate, 2) as tax_withheld,
      ROUND(v_remaining * r.ownership_percentage * (1 - r.withholding_rate), 2) as net_amount
    FROM waterfall_recipients r
    WHERE r.waterfall_id = p_waterfall_id
  )
  SELECT jsonb_agg(jsonb_build_object(
    'recipient_id', id,
    'recipient_name', recipient_name,
    'ownership_pct', ownership_percentage,
    'gross', gross_amount,
    'taxes', tax_withheld,
    'net', net_amount
  )) INTO v_result
  FROM recipient_calcs;
  
  -- Update recipients with calculated amounts
  UPDATE waterfall_recipients wr
  SET 
    gross_distribution = (v_remaining * wr.ownership_percentage),
    taxes_withheld = (v_remaining * wr.ownership_percentage * wr.withholding_rate),
    net_distribution = (v_remaining * wr.ownership_percentage * (1 - wr.withholding_rate)),
    updated_at = NOW()
  WHERE wr.waterfall_id = p_waterfall_id;
  
  -- Calculate time
  v_calc_time_ms := EXTRACT(MILLISECONDS FROM clock_timestamp() - v_start_time)::INTEGER;
  
  -- Build final result
  v_result := jsonb_build_object(
    'total_proceeds', v_waterfall.total_proceeds,
    'total_fees', COALESCE(v_waterfall.total_fees, 0),
    'total_taxes', COALESCE(v_waterfall.total_taxes, 0),
    'net_distributable', v_remaining,
    'distributions', COALESCE(v_result, '[]'::jsonb),
    'calculation_time_ms', v_calc_time_ms,
    'cached', false
  );
  
  -- Invalidate old cache
  UPDATE waterfall_calculations
  SET is_current = false, invalidated_at = NOW(), invalidation_reason = 'new_calculation'
  WHERE waterfall_id = p_waterfall_id AND is_current = true;
  
  -- Save to cache
  INSERT INTO waterfall_calculations (
    waterfall_id, input_hash, calculation_result, calculation_time_ms
  ) VALUES (
    p_waterfall_id, v_input_hash, v_result, v_calc_time_ms
  );
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- Function to invalidate waterfall cache on changes
CREATE OR REPLACE FUNCTION invalidate_waterfall_cache()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE waterfall_calculations
  SET is_current = false, invalidated_at = NOW(), invalidation_reason = TG_TABLE_NAME || '_changed'
  WHERE waterfall_id = COALESCE(NEW.waterfall_id, OLD.waterfall_id, NEW.id, OLD.id)
    AND is_current = true;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for cache invalidation
CREATE TRIGGER trg_invalidate_waterfall_cache_recipients
  AFTER INSERT OR UPDATE OR DELETE ON waterfall_recipients
  FOR EACH ROW
  EXECUTE FUNCTION invalidate_waterfall_cache();

CREATE TRIGGER trg_invalidate_waterfall_cache_waterfall
  AFTER UPDATE ON deal_waterfalls
  FOR EACH ROW
  EXECUTE FUNCTION invalidate_waterfall_cache();

-- View for quick waterfall summary
CREATE OR REPLACE VIEW v_waterfall_summary AS
SELECT 
  dw.id as waterfall_id,
  dw.deal_id,
  d.name as deal_name,
  dw.total_proceeds,
  dw.total_fees,
  dw.total_taxes,
  dw.net_distributable,
  dw.status,
  COUNT(wr.id) as recipient_count,
  SUM(wr.net_distribution) as total_distributed,
  wc.calculation_time_ms as last_calc_time_ms,
  wc.calculated_at as last_calculated_at
FROM deal_waterfalls dw
LEFT JOIN deals d ON d.id = dw.deal_id
LEFT JOIN waterfall_recipients wr ON wr.waterfall_id = dw.id
LEFT JOIN waterfall_calculations wc ON wc.waterfall_id = dw.id AND wc.is_current = true
WHERE dw.is_current = true
GROUP BY dw.id, d.name, wc.calculation_time_ms, wc.calculated_at;

-- Enable RLS
ALTER TABLE waterfall_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_waterfalls ENABLE ROW LEVEL SECURITY;
ALTER TABLE waterfall_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE waterfall_calculations ENABLE ROW LEVEL SECURITY;

-- Grant access
GRANT ALL ON waterfall_templates TO service_role;
GRANT ALL ON deal_waterfalls TO service_role;
GRANT ALL ON waterfall_recipients TO service_role;
GRANT ALL ON waterfall_calculations TO service_role;
GRANT EXECUTE ON FUNCTION calculate_waterfall TO service_role;
