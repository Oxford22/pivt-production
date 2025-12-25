-- ============================================================
-- PIVT Wire Verification & Fraud Detection Migration
-- Multi-layer verification and fraud pattern detection
-- ============================================================

-- Recipient identities table
CREATE TABLE IF NOT EXISTS recipient_identities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES recipients(id) ON DELETE CASCADE,
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  
  -- Core identity
  legal_name TEXT NOT NULL,
  legal_name_normalized TEXT NOT NULL,
  entity_type TEXT NOT NULL, -- 'individual', 'corporation', 'trust', 'partnership', 'llc'
  jurisdiction TEXT,
  
  -- For individuals
  date_of_birth DATE,
  ssn_last_four TEXT, -- Encrypted, last 4 only
  government_id_type TEXT,
  government_id_verified BOOLEAN DEFAULT false,
  
  -- For entities
  ein TEXT, -- Encrypted
  state_of_incorporation TEXT,
  formation_date DATE,
  registered_agent TEXT,
  
  -- Address information (JSONB array)
  addresses JSONB NOT NULL DEFAULT '[]',
  
  -- Contact information
  email TEXT,
  email_verified BOOLEAN DEFAULT false,
  phone TEXT,
  phone_verified BOOLEAN DEFAULT false,
  
  -- Verification status
  kyc_status TEXT NOT NULL DEFAULT 'pending',
  kyc_provider TEXT,
  kyc_reference_id TEXT,
  kyc_completed_at TIMESTAMPTZ,
  kyc_expires_at TIMESTAMPTZ,
  kyc_documents JSONB DEFAULT '[]',
  
  -- Risk scoring
  risk_score INTEGER,
  risk_factors JSONB DEFAULT '[]',
  sanctions_checked BOOLEAN DEFAULT false,
  pep_checked BOOLEAN DEFAULT false,
  adverse_media_checked BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Bank accounts table
CREATE TABLE IF NOT EXISTS recipient_bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES recipients(id) ON DELETE CASCADE,
  identity_id UUID NOT NULL REFERENCES recipient_identities(id) ON DELETE CASCADE,
  
  -- Account details
  account_holder_name TEXT NOT NULL,
  account_holder_name_normalized TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  bank_country TEXT NOT NULL,
  
  -- Routing information (encrypted in production)
  routing_number TEXT,
  account_number TEXT NOT NULL,
  account_type TEXT,
  swift_code TEXT,
  iban TEXT,
  
  -- For international wires
  intermediary_bank_name TEXT,
  intermediary_routing_number TEXT,
  intermediary_swift_code TEXT,
  
  -- Verification
  verification_status TEXT NOT NULL DEFAULT 'pending',
  verification_method TEXT,
  verified_at TIMESTAMPTZ,
  
  -- Fraud signals
  name_match_score NUMERIC(5,2),
  name_match_details JSONB,
  fraud_flags JSONB DEFAULT '[]',
  
  -- Metadata
  is_primary BOOLEAN DEFAULT false,
  added_by UUID REFERENCES auth.users(id),
  added_at TIMESTAMPTZ DEFAULT now(),
  last_used_at TIMESTAMPTZ
);

-- Fraud check results table
CREATE TABLE IF NOT EXISTS fraud_check_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES recipients(id) ON DELETE CASCADE,
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  bank_account_id UUID REFERENCES recipient_bank_accounts(id),
  
  -- Check details
  check_type TEXT NOT NULL,
  evaluated_at TIMESTAMPTZ DEFAULT now(),
  
  -- Results
  overall_status TEXT NOT NULL, -- 'approved', 'flagged', 'escalate', 'blocked'
  rules_evaluated INTEGER NOT NULL,
  rules_passed INTEGER NOT NULL,
  rules_failed INTEGER NOT NULL,
  
  -- Detailed results
  rule_results JSONB NOT NULL,
  summary JSONB NOT NULL,
  
  -- Resolution
  requires_human_review BOOLEAN DEFAULT false,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  resolution TEXT,
  resolution_justification TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Bank account changes tracking
CREATE TABLE IF NOT EXISTS bank_account_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_account_id UUID NOT NULL REFERENCES recipient_bank_accounts(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES recipients(id) ON DELETE CASCADE,
  
  change_type TEXT NOT NULL, -- 'created', 'updated', 'verified', 'flagged'
  previous_values JSONB,
  new_values JSONB,
  changed_by UUID REFERENCES auth.users(id),
  changed_at TIMESTAMPTZ DEFAULT now(),
  
  -- Risk assessment
  risk_level TEXT,
  requires_review BOOLEAN DEFAULT false
);

-- Sanctions screening results
CREATE TABLE IF NOT EXISTS sanctions_screenings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_id UUID NOT NULL REFERENCES recipient_identities(id) ON DELETE CASCADE,
  
  -- Screening details
  screened_at TIMESTAMPTZ DEFAULT now(),
  screening_provider TEXT NOT NULL,
  
  -- Results
  has_match BOOLEAN NOT NULL DEFAULT false,
  match_count INTEGER DEFAULT 0,
  matches JSONB DEFAULT '[]',
  
  -- Lists checked
  lists_checked TEXT[] NOT NULL,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'clear', -- 'clear', 'potential_match', 'confirmed_match'
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_recipient_identities_recipient ON recipient_identities(recipient_id);
CREATE INDEX IF NOT EXISTS idx_recipient_identities_deal ON recipient_identities(deal_id);
CREATE INDEX IF NOT EXISTS idx_recipient_identities_kyc_status ON recipient_identities(kyc_status);
CREATE INDEX IF NOT EXISTS idx_recipient_bank_accounts_recipient ON recipient_bank_accounts(recipient_id);
CREATE INDEX IF NOT EXISTS idx_recipient_bank_accounts_identity ON recipient_bank_accounts(identity_id);
CREATE INDEX IF NOT EXISTS idx_recipient_bank_accounts_status ON recipient_bank_accounts(verification_status);
CREATE INDEX IF NOT EXISTS idx_fraud_check_results_recipient ON fraud_check_results(recipient_id);
CREATE INDEX IF NOT EXISTS idx_fraud_check_results_deal ON fraud_check_results(deal_id);
CREATE INDEX IF NOT EXISTS idx_fraud_check_results_status ON fraud_check_results(overall_status);
CREATE INDEX IF NOT EXISTS idx_bank_account_changes_account ON bank_account_changes(bank_account_id);
CREATE INDEX IF NOT EXISTS idx_sanctions_screenings_identity ON sanctions_screenings(identity_id);

-- ============================================================
-- Name Normalization Function
-- ============================================================

CREATE OR REPLACE FUNCTION normalize_name(p_name TEXT) RETURNS TEXT AS $$
BEGIN
  RETURN LOWER(
    REGEXP_REPLACE(
      REGEXP_REPLACE(p_name, '[.,\/#!$%\^&\*;:{}=\-_`~()]', ' ', 'g'),
      '\s+', ' ', 'g'
    )
  );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Trigger to auto-normalize names
CREATE OR REPLACE FUNCTION normalize_identity_name()
RETURNS TRIGGER AS $$
BEGIN
  NEW.legal_name_normalized := normalize_name(NEW.legal_name);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER identity_name_normalize
  BEFORE INSERT OR UPDATE ON recipient_identities
  FOR EACH ROW
  EXECUTE FUNCTION normalize_identity_name();

CREATE OR REPLACE FUNCTION normalize_bank_account_name()
RETURNS TRIGGER AS $$
BEGIN
  NEW.account_holder_name_normalized := normalize_name(NEW.account_holder_name);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER bank_account_name_normalize
  BEFORE INSERT OR UPDATE ON recipient_bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION normalize_bank_account_name();

-- ============================================================
-- Bank Account Change Tracking
-- ============================================================

CREATE OR REPLACE FUNCTION track_bank_account_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO bank_account_changes (
      bank_account_id, recipient_id, change_type, new_values, changed_by
    ) VALUES (
      NEW.id, NEW.recipient_id, 'created',
      jsonb_build_object(
        'account_holder_name', NEW.account_holder_name,
        'bank_name', NEW.bank_name,
        'routing_number', NEW.routing_number,
        'account_number', RIGHT(NEW.account_number, 4)
      ),
      NEW.added_by
    );
  ELSIF TG_OP = 'UPDATE' THEN
    -- Track significant changes
    IF OLD.account_holder_name != NEW.account_holder_name OR
       OLD.routing_number != NEW.routing_number OR
       OLD.account_number != NEW.account_number THEN
      INSERT INTO bank_account_changes (
        bank_account_id, recipient_id, change_type,
        previous_values, new_values, changed_by, requires_review
      ) VALUES (
        NEW.id, NEW.recipient_id, 'updated',
        jsonb_build_object(
          'account_holder_name', OLD.account_holder_name,
          'bank_name', OLD.bank_name,
          'routing_number', OLD.routing_number,
          'account_number', RIGHT(OLD.account_number, 4)
        ),
        jsonb_build_object(
          'account_holder_name', NEW.account_holder_name,
          'bank_name', NEW.bank_name,
          'routing_number', NEW.routing_number,
          'account_number', RIGHT(NEW.account_number, 4)
        ),
        auth.uid(),
        true
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER bank_account_change_tracking
  AFTER INSERT OR UPDATE ON recipient_bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION track_bank_account_changes();

-- ============================================================
-- Row-Level Security
-- ============================================================

ALTER TABLE recipient_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipient_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_check_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_account_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE sanctions_screenings ENABLE ROW LEVEL SECURITY;

-- Policies for recipient_identities
CREATE POLICY "identity_select" ON recipient_identities
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "identity_insert" ON recipient_identities
  FOR INSERT WITH CHECK (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members 
        WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager')
      )
    )
  );

CREATE POLICY "identity_update" ON recipient_identities
  FOR UPDATE USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members 
        WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager')
      )
    )
  );

-- Policies for bank accounts
CREATE POLICY "bank_account_select" ON recipient_bank_accounts
  FOR SELECT USING (
    recipient_id IN (
      SELECT id FROM recipients WHERE deal_id IN (
        SELECT id FROM deals WHERE organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "bank_account_insert" ON recipient_bank_accounts
  FOR INSERT WITH CHECK (
    recipient_id IN (
      SELECT id FROM recipients WHERE deal_id IN (
        SELECT id FROM deals WHERE organization_id IN (
          SELECT organization_id FROM organization_members 
          WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager')
        )
      )
    )
  );

-- Policies for fraud check results
CREATE POLICY "fraud_check_select" ON fraud_check_results
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

-- Policies for bank account changes
CREATE POLICY "bank_changes_select" ON bank_account_changes
  FOR SELECT USING (
    recipient_id IN (
      SELECT id FROM recipients WHERE deal_id IN (
        SELECT id FROM deals WHERE organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
      )
    )
  );

-- Policies for sanctions screenings
CREATE POLICY "sanctions_select" ON sanctions_screenings
  FOR SELECT USING (
    identity_id IN (
      SELECT id FROM recipient_identities WHERE deal_id IN (
        SELECT id FROM deals WHERE organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
      )
    )
  );

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON recipient_identities TO authenticated;
GRANT SELECT, INSERT, UPDATE ON recipient_bank_accounts TO authenticated;
GRANT SELECT, INSERT ON fraud_check_results TO authenticated;
GRANT SELECT ON bank_account_changes TO authenticated;
GRANT SELECT, INSERT ON sanctions_screenings TO authenticated;
