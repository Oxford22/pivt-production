-- =====================================================
-- PIVT MUSK-SPEED: Pre-Verified Entities & KYC Pool
-- Target: KYC verification in <5 minutes (vs 24-48 hours)
-- =====================================================

-- Pre-verified entities pool
-- KYC happens at onboarding, not during deal
CREATE TABLE IF NOT EXISTS verified_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Entity identification
  entity_type TEXT NOT NULL CHECK (entity_type IN ('individual', 'company', 'trust', 'partnership', 'llc')),
  legal_name TEXT NOT NULL,
  dba_name TEXT,
  
  -- For individuals
  first_name TEXT,
  last_name TEXT,
  date_of_birth DATE,
  ssn_last_four TEXT, -- Only last 4 stored, full encrypted elsewhere
  
  -- For companies
  ein TEXT,
  state_of_formation TEXT,
  formation_date DATE,
  
  -- Contact
  email TEXT,
  phone TEXT,
  
  -- Address
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT DEFAULT 'US',
  
  -- KYC Status
  kyc_status TEXT NOT NULL DEFAULT 'pending' CHECK (kyc_status IN (
    'pending',      -- Not yet verified
    'in_progress',  -- Verification in progress
    'verified',     -- Fully verified
    'expired',      -- Verification expired
    'failed',       -- Verification failed
    'suspended'     -- Manually suspended
  )),
  kyc_verified_at TIMESTAMPTZ,
  kyc_expires_at TIMESTAMPTZ,
  kyc_provider TEXT, -- 'persona', 'alloy', 'jumio', 'manual'
  kyc_reference_id TEXT, -- External provider reference
  kyc_verification_level TEXT DEFAULT 'basic' CHECK (kyc_verification_level IN (
    'basic',        -- Name + DOB + Address
    'enhanced',     -- + ID verification
    'accredited',   -- + Accreditation verification
    'institutional' -- + Entity verification
  )),
  
  -- Trust Score (0-100)
  -- Degrades over time, boosted by successful transactions
  trust_score INTEGER DEFAULT 50 CHECK (trust_score >= 0 AND trust_score <= 100),
  trust_score_updated_at TIMESTAMPTZ DEFAULT NOW(),
  trust_score_factors JSONB DEFAULT '{}', -- Breakdown of score factors
  
  -- Risk flags
  risk_flags JSONB DEFAULT '[]', -- Array of risk indicators
  pep_status BOOLEAN DEFAULT false, -- Politically Exposed Person
  sanctions_clear BOOLEAN DEFAULT true,
  adverse_media_clear BOOLEAN DEFAULT true,
  
  -- Accreditation (for investors)
  is_accredited BOOLEAN DEFAULT false,
  accreditation_type TEXT, -- 'income', 'net_worth', 'professional', 'entity'
  accreditation_verified_at TIMESTAMPTZ,
  accreditation_expires_at TIMESTAMPTZ,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID,
  
  -- Soft delete
  is_active BOOLEAN DEFAULT true,
  deactivated_at TIMESTAMPTZ,
  deactivation_reason TEXT
);

-- Indexes for instant lookup
CREATE INDEX idx_verified_entities_kyc_status ON verified_entities(kyc_status) WHERE is_active = true;
CREATE INDEX idx_verified_entities_kyc_expires ON verified_entities(kyc_expires_at) WHERE kyc_status = 'verified';
CREATE INDEX idx_verified_entities_trust_score ON verified_entities(trust_score DESC) WHERE is_active = true;
CREATE INDEX idx_verified_entities_email ON verified_entities(email) WHERE is_active = true;
CREATE INDEX idx_verified_entities_legal_name ON verified_entities(legal_name) WHERE is_active = true;

-- KYC verification history
CREATE TABLE IF NOT EXISTS kyc_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id UUID NOT NULL REFERENCES verified_entities(id) ON DELETE CASCADE,
  
  -- Verification details
  verification_type TEXT NOT NULL, -- 'initial', 'refresh', 'enhanced', 'manual_override'
  provider TEXT NOT NULL,
  provider_reference_id TEXT,
  
  -- Request
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  requested_by UUID,
  
  -- Response
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'expired')),
  completed_at TIMESTAMPTZ,
  
  -- Results
  result TEXT, -- 'pass', 'fail', 'review_required'
  result_details JSONB DEFAULT '{}',
  confidence_score DECIMAL(5,4), -- 0.0000 to 1.0000
  
  -- Checks performed
  checks_performed JSONB DEFAULT '[]', -- Array of check types
  checks_passed JSONB DEFAULT '[]',
  checks_failed JSONB DEFAULT '[]',
  
  -- Documents
  documents_submitted JSONB DEFAULT '[]',
  documents_verified JSONB DEFAULT '[]',
  
  -- Timing
  processing_time_ms INTEGER, -- Track latency
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_kyc_verifications_entity ON kyc_verifications(entity_id, requested_at DESC);
CREATE INDEX idx_kyc_verifications_status ON kyc_verifications(status) WHERE status = 'pending';

-- Trust score history (for audit trail)
CREATE TABLE IF NOT EXISTS trust_score_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id UUID NOT NULL REFERENCES verified_entities(id) ON DELETE CASCADE,
  
  previous_score INTEGER,
  new_score INTEGER NOT NULL,
  change_reason TEXT NOT NULL,
  change_factors JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_trust_score_history_entity ON trust_score_history(entity_id, created_at DESC);

-- Function to calculate trust score
CREATE OR REPLACE FUNCTION calculate_trust_score(p_entity_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_score INTEGER := 50; -- Base score
  v_entity RECORD;
  v_factors JSONB := '{}';
  v_days_since_kyc INTEGER;
  v_successful_deals INTEGER;
BEGIN
  SELECT * INTO v_entity FROM verified_entities WHERE id = p_entity_id;
  
  IF NOT FOUND THEN
    RETURN 0;
  END IF;
  
  -- Factor 1: KYC Status (+20 if verified)
  IF v_entity.kyc_status = 'verified' THEN
    v_score := v_score + 20;
    v_factors := v_factors || '{"kyc_verified": 20}'::jsonb;
  ELSIF v_entity.kyc_status = 'expired' THEN
    v_score := v_score - 10;
    v_factors := v_factors || '{"kyc_expired": -10}'::jsonb;
  END IF;
  
  -- Factor 2: Time since KYC (-1 per 30 days, max -15)
  IF v_entity.kyc_verified_at IS NOT NULL THEN
    v_days_since_kyc := EXTRACT(DAY FROM NOW() - v_entity.kyc_verified_at);
    v_score := v_score - LEAST(v_days_since_kyc / 30, 15);
    v_factors := v_factors || jsonb_build_object('time_decay', -LEAST(v_days_since_kyc / 30, 15));
  END IF;
  
  -- Factor 3: Verification level (+5 per level above basic)
  CASE v_entity.kyc_verification_level
    WHEN 'enhanced' THEN v_score := v_score + 5;
    WHEN 'accredited' THEN v_score := v_score + 10;
    WHEN 'institutional' THEN v_score := v_score + 15;
    ELSE NULL;
  END CASE;
  
  -- Factor 4: Risk flags (-10 per flag)
  IF jsonb_array_length(v_entity.risk_flags) > 0 THEN
    v_score := v_score - (jsonb_array_length(v_entity.risk_flags) * 10);
    v_factors := v_factors || jsonb_build_object('risk_flags', -(jsonb_array_length(v_entity.risk_flags) * 10));
  END IF;
  
  -- Factor 5: PEP status (-15)
  IF v_entity.pep_status THEN
    v_score := v_score - 15;
    v_factors := v_factors || '{"pep_status": -15}'::jsonb;
  END IF;
  
  -- Factor 6: Sanctions/Adverse media (-25 each)
  IF NOT v_entity.sanctions_clear THEN
    v_score := v_score - 25;
    v_factors := v_factors || '{"sanctions_flag": -25}'::jsonb;
  END IF;
  IF NOT v_entity.adverse_media_clear THEN
    v_score := v_score - 25;
    v_factors := v_factors || '{"adverse_media": -25}'::jsonb;
  END IF;
  
  -- Factor 7: Accreditation (+10)
  IF v_entity.is_accredited AND v_entity.accreditation_expires_at > NOW() THEN
    v_score := v_score + 10;
    v_factors := v_factors || '{"accredited": 10}'::jsonb;
  END IF;
  
  -- Clamp to 0-100
  v_score := GREATEST(0, LEAST(100, v_score));
  
  -- Update entity
  UPDATE verified_entities 
  SET trust_score = v_score,
      trust_score_updated_at = NOW(),
      trust_score_factors = v_factors
  WHERE id = p_entity_id;
  
  -- Log history
  INSERT INTO trust_score_history (entity_id, previous_score, new_score, change_reason, change_factors)
  VALUES (p_entity_id, v_entity.trust_score, v_score, 'recalculation', v_factors);
  
  RETURN v_score;
END;
$$ LANGUAGE plpgsql;

-- Function to check if entity is ready for instant KYC
CREATE OR REPLACE FUNCTION is_kyc_ready(p_entity_id UUID)
RETURNS TABLE (
  is_ready BOOLEAN,
  status TEXT,
  trust_score INTEGER,
  expires_in_days INTEGER,
  blocking_issues TEXT[]
) AS $$
DECLARE
  v_entity RECORD;
  v_issues TEXT[] := '{}';
BEGIN
  SELECT * INTO v_entity FROM verified_entities WHERE id = p_entity_id AND is_active = true;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'not_found'::TEXT, 0, 0, ARRAY['Entity not found']::TEXT[];
    RETURN;
  END IF;
  
  -- Check KYC status
  IF v_entity.kyc_status != 'verified' THEN
    v_issues := array_append(v_issues, 'KYC not verified: ' || v_entity.kyc_status);
  END IF;
  
  -- Check expiration
  IF v_entity.kyc_expires_at IS NOT NULL AND v_entity.kyc_expires_at < NOW() THEN
    v_issues := array_append(v_issues, 'KYC expired');
  END IF;
  
  -- Check trust score
  IF v_entity.trust_score < 50 THEN
    v_issues := array_append(v_issues, 'Trust score too low: ' || v_entity.trust_score);
  END IF;
  
  -- Check sanctions
  IF NOT v_entity.sanctions_clear THEN
    v_issues := array_append(v_issues, 'Sanctions flag');
  END IF;
  
  RETURN QUERY SELECT 
    array_length(v_issues, 1) IS NULL OR array_length(v_issues, 1) = 0,
    v_entity.kyc_status,
    v_entity.trust_score,
    CASE 
      WHEN v_entity.kyc_expires_at IS NULL THEN NULL
      ELSE EXTRACT(DAY FROM v_entity.kyc_expires_at - NOW())::INTEGER
    END,
    v_issues;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-expire KYC
CREATE OR REPLACE FUNCTION auto_expire_kyc()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.kyc_expires_at IS NOT NULL AND NEW.kyc_expires_at < NOW() AND NEW.kyc_status = 'verified' THEN
    NEW.kyc_status := 'expired';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_auto_expire_kyc
  BEFORE UPDATE ON verified_entities
  FOR EACH ROW
  EXECUTE FUNCTION auto_expire_kyc();

-- View for KYC-ready entities (instant lookup)
CREATE OR REPLACE VIEW v_kyc_ready_entities AS
SELECT 
  ve.*,
  CASE 
    WHEN ve.kyc_expires_at IS NULL THEN NULL
    ELSE EXTRACT(DAY FROM ve.kyc_expires_at - NOW())::INTEGER
  END as days_until_expiry,
  CASE
    WHEN ve.kyc_status = 'verified' 
      AND (ve.kyc_expires_at IS NULL OR ve.kyc_expires_at > NOW())
      AND ve.trust_score >= 50
      AND ve.sanctions_clear = true
    THEN true
    ELSE false
  END as is_instant_ready
FROM verified_entities ve
WHERE ve.is_active = true;

-- Enable RLS
ALTER TABLE verified_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE kyc_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_score_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies (adjust based on your auth setup)
CREATE POLICY "Users can view their own entities" ON verified_entities
  FOR SELECT USING (auth.uid() = created_by);

CREATE POLICY "Users can insert their own entities" ON verified_entities
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own entities" ON verified_entities
  FOR UPDATE USING (auth.uid() = created_by);

-- Grant access to service role for edge functions
GRANT ALL ON verified_entities TO service_role;
GRANT ALL ON kyc_verifications TO service_role;
GRANT ALL ON trust_score_history TO service_role;
GRANT EXECUTE ON FUNCTION calculate_trust_score TO service_role;
GRANT EXECUTE ON FUNCTION is_kyc_ready TO service_role;
