-- ============================================================================
-- PIVT PRE-VERIFIED IDENTITY NETWORK
-- KYC Before the Deal - Network effects applied to compliance
-- ============================================================================
-- "The best onboarding is no onboarding. If you've worked with us before, 
--  we should already know who you are."
-- ============================================================================

-- ============================================================================
-- IDENTITY NETWORK RELATIONSHIPS
-- Track relationships between verified entities for trust propagation
-- ============================================================================

CREATE TABLE identity_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Relationship parties
  entity_a_id UUID NOT NULL REFERENCES verified_entities(id),
  entity_b_id UUID NOT NULL REFERENCES verified_entities(id),
  
  -- Relationship type
  relationship_type TEXT NOT NULL,
  relationship_direction TEXT DEFAULT 'bidirectional', -- 'a_to_b', 'b_to_a', 'bidirectional'
  
  -- Verification
  verified_by TEXT, -- 'deal_participation', 'manual_verification', 'corporate_records', 'self_declared'
  verification_source TEXT, -- Reference to source document/deal
  verified_at TIMESTAMPTZ,
  
  -- Trust propagation
  trust_weight DECIMAL(3,2) DEFAULT 0.5, -- How much trust flows through this relationship (0-1)
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'inactive', 'disputed'
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT different_entities CHECK (entity_a_id != entity_b_id),
  CONSTRAINT valid_relationship_type CHECK (relationship_type IN (
    'employer_employee', 'parent_subsidiary', 'fund_portfolio', 'fund_lp',
    'advisor_client', 'counsel_client', 'officer_company', 'director_company',
    'beneficial_owner', 'authorized_signatory', 'deal_counterparty'
  )),
  CONSTRAINT valid_direction CHECK (relationship_direction IN ('a_to_b', 'b_to_a', 'bidirectional'))
);

-- Unique constraint on relationship (regardless of direction)
CREATE UNIQUE INDEX idx_identity_relationships_unique 
ON identity_relationships(
  LEAST(entity_a_id, entity_b_id),
  GREATEST(entity_a_id, entity_b_id),
  relationship_type
);

-- ============================================================================
-- DEAL PARTICIPATION HISTORY
-- Track which entities have participated in which deals
-- ============================================================================

CREATE TABLE deal_participation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Participation details
  entity_id UUID NOT NULL REFERENCES verified_entities(id),
  deal_id UUID NOT NULL,
  
  -- Role in deal
  role TEXT NOT NULL, -- 'buyer', 'seller', 'target', 'advisor', 'counsel', 'lender', 'investor'
  role_details JSONB DEFAULT '{}',
  
  -- Participation status
  status TEXT DEFAULT 'active', -- 'active', 'completed', 'withdrawn'
  
  -- Verification through participation
  kyc_verified_through_deal BOOLEAN DEFAULT false,
  verification_timestamp TIMESTAMPTZ,
  
  -- Timestamps
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT valid_role CHECK (role IN (
    'buyer', 'seller', 'target', 'advisor', 'counsel', 'lender', 
    'investor', 'escrow_agent', 'paying_agent', 'management'
  ))
);

CREATE UNIQUE INDEX idx_deal_participation_unique ON deal_participation(entity_id, deal_id, role);

-- ============================================================================
-- NETWORK TRUST SCORE
-- Aggregate trust from network relationships
-- ============================================================================

CREATE TABLE network_trust_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id UUID NOT NULL REFERENCES verified_entities(id) UNIQUE,
  
  -- Network metrics
  direct_connections INTEGER DEFAULT 0, -- First-degree connections
  verified_connections INTEGER DEFAULT 0, -- Connections with verified entities
  deal_count INTEGER DEFAULT 0, -- Number of deals participated in
  successful_deal_count INTEGER DEFAULT 0, -- Deals completed successfully
  
  -- Trust scores
  base_trust_score INTEGER DEFAULT 0, -- From verified_entities
  network_trust_bonus INTEGER DEFAULT 0, -- Bonus from network (max 25)
  deal_history_bonus INTEGER DEFAULT 0, -- Bonus from deal history (max 15)
  total_network_score INTEGER DEFAULT 0, -- Combined score
  
  -- Network position
  is_hub_entity BOOLEAN DEFAULT false, -- High connectivity entity
  hub_score DECIMAL(5,2) DEFAULT 0, -- PageRank-style score
  
  -- Timestamps
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_network_bonus CHECK (network_trust_bonus >= 0 AND network_trust_bonus <= 25),
  CONSTRAINT valid_deal_bonus CHECK (deal_history_bonus >= 0 AND deal_history_bonus <= 15)
);

-- ============================================================================
-- INSTITUTIONAL VERIFICATION
-- Pre-verified institutional entities (PE funds, law firms, banks)
-- ============================================================================

CREATE TABLE institutional_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id UUID NOT NULL REFERENCES verified_entities(id),
  
  -- Institution type
  institution_type TEXT NOT NULL,
  
  -- Verification details
  regulatory_id TEXT, -- SEC CRD, State Bar number, etc.
  regulatory_body TEXT, -- 'SEC', 'FINRA', 'State Bar', etc.
  regulatory_status TEXT, -- 'active', 'inactive', 'suspended'
  
  -- Verification
  verified_at TIMESTAMPTZ,
  verified_by TEXT, -- 'automated', 'manual', 'api'
  verification_source TEXT, -- URL or reference
  last_checked_at TIMESTAMPTZ,
  
  -- Auto-verification for employees
  auto_verify_employees BOOLEAN DEFAULT false,
  employee_verification_level TEXT DEFAULT 'basic', -- Level granted to employees
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT valid_institution_type CHECK (institution_type IN (
    'pe_fund', 'vc_fund', 'hedge_fund', 'family_office',
    'law_firm', 'accounting_firm', 'investment_bank',
    'commercial_bank', 'escrow_company', 'title_company',
    'registered_agent', 'corporate_services'
  ))
);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to calculate network trust score for an entity
CREATE OR REPLACE FUNCTION calculate_network_trust(p_entity_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_base_score INTEGER;
  v_network_bonus INTEGER := 0;
  v_deal_bonus INTEGER := 0;
  v_direct_connections INTEGER;
  v_verified_connections INTEGER;
  v_deal_count INTEGER;
  v_successful_deals INTEGER;
BEGIN
  -- Get base trust score
  SELECT trust_score INTO v_base_score
  FROM verified_entities
  WHERE id = p_entity_id;
  
  IF v_base_score IS NULL THEN
    RETURN 0;
  END IF;
  
  -- Count direct connections
  SELECT COUNT(*) INTO v_direct_connections
  FROM identity_relationships
  WHERE (entity_a_id = p_entity_id OR entity_b_id = p_entity_id)
    AND status = 'active';
  
  -- Count verified connections (connections with trust_score >= 50)
  SELECT COUNT(*) INTO v_verified_connections
  FROM identity_relationships ir
  JOIN verified_entities ve ON (
    CASE WHEN ir.entity_a_id = p_entity_id THEN ir.entity_b_id ELSE ir.entity_a_id END = ve.id
  )
  WHERE (ir.entity_a_id = p_entity_id OR ir.entity_b_id = p_entity_id)
    AND ir.status = 'active'
    AND ve.trust_score >= 50;
  
  -- Count deal participation
  SELECT COUNT(*), COUNT(*) FILTER (WHERE status = 'completed')
  INTO v_deal_count, v_successful_deals
  FROM deal_participation
  WHERE entity_id = p_entity_id;
  
  -- Calculate network bonus (max 25)
  -- +2 per verified connection, +1 per unverified connection
  v_network_bonus := LEAST(25, 
    (v_verified_connections * 2) + 
    ((v_direct_connections - v_verified_connections) * 1)
  );
  
  -- Calculate deal history bonus (max 15)
  -- +3 per successful deal, +1 per active deal
  v_deal_bonus := LEAST(15,
    (v_successful_deals * 3) +
    ((v_deal_count - v_successful_deals) * 1)
  );
  
  -- Update network_trust_scores table
  INSERT INTO network_trust_scores (
    entity_id,
    direct_connections,
    verified_connections,
    deal_count,
    successful_deal_count,
    base_trust_score,
    network_trust_bonus,
    deal_history_bonus,
    total_network_score,
    is_hub_entity,
    calculated_at
  ) VALUES (
    p_entity_id,
    v_direct_connections,
    v_verified_connections,
    v_deal_count,
    v_successful_deals,
    v_base_score,
    v_network_bonus,
    v_deal_bonus,
    LEAST(100, v_base_score + v_network_bonus + v_deal_bonus),
    v_direct_connections >= 10,
    NOW()
  )
  ON CONFLICT (entity_id) DO UPDATE SET
    direct_connections = EXCLUDED.direct_connections,
    verified_connections = EXCLUDED.verified_connections,
    deal_count = EXCLUDED.deal_count,
    successful_deal_count = EXCLUDED.successful_deal_count,
    base_trust_score = EXCLUDED.base_trust_score,
    network_trust_bonus = EXCLUDED.network_trust_bonus,
    deal_history_bonus = EXCLUDED.deal_history_bonus,
    total_network_score = EXCLUDED.total_network_score,
    is_hub_entity = EXCLUDED.is_hub_entity,
    calculated_at = NOW();
  
  RETURN LEAST(100, v_base_score + v_network_bonus + v_deal_bonus);
END;
$$ LANGUAGE plpgsql;

-- Function to check if entity is instant-ready (network-enhanced)
CREATE OR REPLACE FUNCTION is_network_kyc_ready(p_entity_id UUID)
RETURNS TABLE (
  is_ready BOOLEAN,
  total_score INTEGER,
  base_score INTEGER,
  network_bonus INTEGER,
  deal_bonus INTEGER,
  verification_level TEXT,
  blocking_issues TEXT[]
) AS $$
DECLARE
  v_entity RECORD;
  v_network RECORD;
  v_issues TEXT[] := ARRAY[]::TEXT[];
  v_total_score INTEGER;
BEGIN
  -- Get entity
  SELECT * INTO v_entity FROM verified_entities WHERE id = p_entity_id;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT 
      false, 0, 0, 0, 0, 'none'::TEXT, 
      ARRAY['Entity not found']::TEXT[];
    RETURN;
  END IF;
  
  -- Calculate network trust (updates network_trust_scores)
  v_total_score := calculate_network_trust(p_entity_id);
  
  -- Get network scores
  SELECT * INTO v_network FROM network_trust_scores WHERE entity_id = p_entity_id;
  
  -- Check blocking issues
  IF v_entity.kyc_status != 'verified' THEN
    v_issues := array_append(v_issues, 'KYC not verified');
  END IF;
  
  IF v_entity.kyc_expires_at IS NOT NULL AND v_entity.kyc_expires_at < NOW() THEN
    v_issues := array_append(v_issues, 'KYC expired');
  END IF;
  
  IF NOT v_entity.sanctions_clear THEN
    v_issues := array_append(v_issues, 'Sanctions flag');
  END IF;
  
  IF v_total_score < 50 THEN
    v_issues := array_append(v_issues, 'Total score below threshold (50)');
  END IF;
  
  RETURN QUERY SELECT
    (array_length(v_issues, 1) IS NULL OR array_length(v_issues, 1) = 0),
    v_total_score,
    COALESCE(v_network.base_trust_score, v_entity.trust_score),
    COALESCE(v_network.network_trust_bonus, 0),
    COALESCE(v_network.deal_history_bonus, 0),
    v_entity.kyc_verification_level,
    v_issues;
END;
$$ LANGUAGE plpgsql;

-- Function to add deal participation and create relationships
CREATE OR REPLACE FUNCTION record_deal_participation(
  p_entity_id UUID,
  p_deal_id UUID,
  p_role TEXT,
  p_role_details JSONB DEFAULT '{}'
) RETURNS UUID AS $$
DECLARE
  v_participation_id UUID;
  v_other_participant RECORD;
BEGIN
  -- Insert participation
  INSERT INTO deal_participation (
    entity_id, deal_id, role, role_details
  ) VALUES (
    p_entity_id, p_deal_id, p_role, p_role_details
  )
  ON CONFLICT (entity_id, deal_id, role) DO UPDATE SET
    role_details = p_role_details,
    status = 'active'
  RETURNING id INTO v_participation_id;
  
  -- Create relationships with other deal participants
  FOR v_other_participant IN
    SELECT entity_id FROM deal_participation
    WHERE deal_id = p_deal_id
      AND entity_id != p_entity_id
      AND status = 'active'
  LOOP
    -- Insert relationship if not exists
    INSERT INTO identity_relationships (
      entity_a_id,
      entity_b_id,
      relationship_type,
      verified_by,
      verification_source,
      verified_at,
      trust_weight
    ) VALUES (
      LEAST(p_entity_id, v_other_participant.entity_id),
      GREATEST(p_entity_id, v_other_participant.entity_id),
      'deal_counterparty',
      'deal_participation',
      p_deal_id::TEXT,
      NOW(),
      0.3 -- Lower trust weight for deal counterparties
    )
    ON CONFLICT DO NOTHING;
  END LOOP;
  
  -- Recalculate network trust
  PERFORM calculate_network_trust(p_entity_id);
  
  RETURN v_participation_id;
END;
$$ LANGUAGE plpgsql;

-- Function to verify employee through institutional verification
CREATE OR REPLACE FUNCTION verify_employee_through_institution(
  p_employee_entity_id UUID,
  p_institution_entity_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_institution RECORD;
BEGIN
  -- Check if institution has auto-verify enabled
  SELECT * INTO v_institution
  FROM institutional_verifications
  WHERE entity_id = p_institution_entity_id
    AND auto_verify_employees = true
    AND (expires_at IS NULL OR expires_at > NOW());
  
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  
  -- Update employee's KYC status
  UPDATE verified_entities SET
    kyc_status = 'verified',
    kyc_verified_at = NOW(),
    kyc_verification_level = v_institution.employee_verification_level,
    kyc_provider = 'institutional_' || v_institution.institution_type
  WHERE id = p_employee_entity_id
    AND kyc_status != 'verified';
  
  -- Create employer-employee relationship
  INSERT INTO identity_relationships (
    entity_a_id,
    entity_b_id,
    relationship_type,
    relationship_direction,
    verified_by,
    verification_source,
    verified_at,
    trust_weight
  ) VALUES (
    p_institution_entity_id,
    p_employee_entity_id,
    'employer_employee',
    'a_to_b',
    'institutional_verification',
    v_institution.id::TEXT,
    NOW(),
    0.8 -- High trust weight for institutional relationships
  )
  ON CONFLICT DO NOTHING;
  
  -- Recalculate trust scores
  PERFORM calculate_network_trust(p_employee_entity_id);
  
  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Function to get network statistics
CREATE OR REPLACE FUNCTION get_network_statistics()
RETURNS TABLE (
  total_entities BIGINT,
  verified_entities BIGINT,
  total_relationships BIGINT,
  total_deals BIGINT,
  avg_connections_per_entity DECIMAL,
  hub_entities BIGINT,
  institutional_entities BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM verified_entities),
    (SELECT COUNT(*) FROM verified_entities WHERE kyc_status = 'verified'),
    (SELECT COUNT(*) FROM identity_relationships WHERE status = 'active'),
    (SELECT COUNT(DISTINCT deal_id) FROM deal_participation),
    (SELECT AVG(direct_connections)::DECIMAL FROM network_trust_scores),
    (SELECT COUNT(*) FROM network_trust_scores WHERE is_hub_entity),
    (SELECT COUNT(*) FROM institutional_verifications WHERE expires_at IS NULL OR expires_at > NOW());
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_identity_relationships_entity_a ON identity_relationships(entity_a_id);
CREATE INDEX idx_identity_relationships_entity_b ON identity_relationships(entity_b_id);
CREATE INDEX idx_identity_relationships_type ON identity_relationships(relationship_type);
CREATE INDEX idx_deal_participation_entity ON deal_participation(entity_id);
CREATE INDEX idx_deal_participation_deal ON deal_participation(deal_id);
CREATE INDEX idx_network_trust_scores_total ON network_trust_scores(total_network_score DESC);
CREATE INDEX idx_network_trust_scores_hub ON network_trust_scores(is_hub_entity) WHERE is_hub_entity;
CREATE INDEX idx_institutional_verifications_entity ON institutional_verifications(entity_id);
CREATE INDEX idx_institutional_verifications_type ON institutional_verifications(institution_type);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE identity_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_participation ENABLE ROW LEVEL SECURITY;
ALTER TABLE network_trust_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutional_verifications ENABLE ROW LEVEL SECURITY;

-- Relationships readable by authenticated users
CREATE POLICY "Relationships readable by authenticated users"
  ON identity_relationships FOR SELECT
  TO authenticated
  USING (true);

-- Deal participation readable by authenticated users
CREATE POLICY "Deal participation readable by authenticated users"
  ON deal_participation FOR SELECT
  TO authenticated
  USING (true);

-- Network scores readable by authenticated users
CREATE POLICY "Network scores readable by authenticated users"
  ON network_trust_scores FOR SELECT
  TO authenticated
  USING (true);

-- Institutional verifications readable by authenticated users
CREATE POLICY "Institutional verifications readable by authenticated users"
  ON institutional_verifications FOR SELECT
  TO authenticated
  USING (true);

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE identity_relationships IS 'Network of relationships between verified entities for trust propagation.';
COMMENT ON TABLE deal_participation IS 'Track entity participation in deals for network building and trust scoring.';
COMMENT ON TABLE network_trust_scores IS 'Aggregate trust scores including network effects and deal history.';
COMMENT ON TABLE institutional_verifications IS 'Pre-verified institutional entities that can auto-verify employees.';
COMMENT ON FUNCTION calculate_network_trust IS 'Calculate total trust score including network effects and deal history.';
COMMENT ON FUNCTION is_network_kyc_ready IS 'Check if entity is ready for instant KYC with network-enhanced scoring.';
