-- ============================================================================
-- PIVT SANDBOX ENVIRONMENT
-- "A developer should be able to test the entire flow in an afternoon."
-- ============================================================================

-- ============================================================================
-- SANDBOX CONFIGURATION
-- ============================================================================

CREATE TABLE sandbox_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  is_sandbox BOOLEAN NOT NULL DEFAULT true,
  
  -- Test mode settings
  auto_approve_kyc BOOLEAN DEFAULT true,
  auto_confirm_payments BOOLEAN DEFAULT true,
  simulate_delays BOOLEAN DEFAULT false,
  delay_ms INTEGER DEFAULT 0,
  
  -- Failure simulation
  fail_rate_pct INTEGER DEFAULT 0 CHECK (fail_rate_pct >= 0 AND fail_rate_pct <= 100),
  fail_on_amount_above DECIMAL,
  
  -- Rate limits (more generous in sandbox)
  rate_limit_requests_per_min INTEGER DEFAULT 1000,
  rate_limit_documents_per_day INTEGER DEFAULT 1000,
  
  -- Data retention
  auto_cleanup_days INTEGER DEFAULT 30,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- TEST API KEYS
-- ============================================================================

CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  
  -- Key details
  key_prefix TEXT NOT NULL, -- 'sk_live_' or 'sk_test_'
  key_hash TEXT NOT NULL, -- SHA256 hash of full key
  key_hint TEXT NOT NULL, -- Last 4 characters
  name TEXT,
  
  -- Permissions
  permissions TEXT[] DEFAULT ARRAY['*'],
  
  -- Environment
  is_test BOOLEAN NOT NULL DEFAULT false,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'expired')),
  
  -- Usage tracking
  last_used_at TIMESTAMPTZ,
  total_requests BIGINT DEFAULT 0,
  
  -- Expiration
  expires_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

-- ============================================================================
-- SANDBOX TEST DATA TEMPLATES
-- ============================================================================

-- Pre-built test scenarios
CREATE TABLE sandbox_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN (
    'basic', 'complex', 'edge_case', 'error', 'performance'
  )),
  
  -- Scenario configuration
  deal_config JSONB NOT NULL,
  parties_config JSONB NOT NULL DEFAULT '[]',
  documents_config JSONB NOT NULL DEFAULT '[]',
  payments_config JSONB NOT NULL DEFAULT '[]',
  
  -- Expected outcomes
  expected_blockers INTEGER DEFAULT 0,
  expected_discrepancies INTEGER DEFAULT 0,
  expected_total_payment DECIMAL,
  
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert test scenarios
INSERT INTO sandbox_scenarios (name, description, category, deal_config, parties_config, documents_config, payments_config, expected_total_payment) VALUES
-- Basic Scenarios
('simple_acquisition', 'Simple 2-party acquisition with 5 shareholders', 'basic',
  '{"name": "Test Acquisition Co", "total_consideration": 50000000, "deal_type": "ma_acquisition"}',
  '[
    {"name": "Buyer Corp", "type": "corporation", "role": "buyer"},
    {"name": "Target Inc", "type": "corporation", "role": "target"},
    {"name": "John Smith", "type": "individual", "role": "shareholder", "ownership_pct": 40},
    {"name": "Jane Doe", "type": "individual", "role": "shareholder", "ownership_pct": 30},
    {"name": "Acme Ventures", "type": "fund", "role": "shareholder", "ownership_pct": 20},
    {"name": "Employee Pool", "type": "trust", "role": "shareholder", "ownership_pct": 10}
  ]',
  '[
    {"type": "spa", "name": "Stock Purchase Agreement.pdf"},
    {"type": "cap_table", "name": "Cap Table.xlsx"},
    {"type": "closing_statement", "name": "Closing Statement.pdf"}
  ]',
  '[
    {"recipient": "John Smith", "amount": 20000000},
    {"recipient": "Jane Doe", "amount": 15000000},
    {"recipient": "Acme Ventures", "amount": 10000000},
    {"recipient": "Employee Pool", "amount": 5000000}
  ]',
  50000000
),

('pe_buyout', 'PE buyout with preferred return waterfall', 'basic',
  '{"name": "PE Buyout Test", "total_consideration": 150000000, "deal_type": "pe_buyout"}',
  '[
    {"name": "PE Fund I", "type": "fund", "role": "buyer"},
    {"name": "Management Team", "type": "corporation", "role": "seller"},
    {"name": "Series A Investors", "type": "fund", "role": "shareholder", "ownership_pct": 35},
    {"name": "Series B Investors", "type": "fund", "role": "shareholder", "ownership_pct": 25},
    {"name": "Founders", "type": "individual", "role": "shareholder", "ownership_pct": 40}
  ]',
  '[
    {"type": "spa", "name": "Purchase Agreement.pdf"},
    {"type": "cap_table", "name": "Fully Diluted Cap Table.xlsx"},
    {"type": "waterfall", "name": "Waterfall Analysis.xlsx"},
    {"type": "closing_statement", "name": "Funds Flow.pdf"}
  ]',
  '[
    {"recipient": "Series A Investors", "amount": 60000000},
    {"recipient": "Series B Investors", "amount": 45000000},
    {"recipient": "Founders", "amount": 45000000}
  ]',
  150000000
),

-- Complex Scenarios
('multi_tranche_closing', 'Multi-tranche closing with escrow holdback', 'complex',
  '{"name": "Multi-Tranche Deal", "total_consideration": 200000000, "deal_type": "ma_acquisition"}',
  '[
    {"name": "Strategic Buyer", "type": "corporation", "role": "buyer"},
    {"name": "Target Company", "type": "corporation", "role": "target"},
    {"name": "Escrow Agent Bank", "type": "corporation", "role": "escrow_agent"}
  ]',
  '[
    {"type": "spa", "name": "SPA with Escrow.pdf"},
    {"type": "closing_statement", "name": "Initial Closing Statement.pdf"},
    {"type": "closing_statement", "name": "Escrow Release Statement.pdf"}
  ]',
  '[
    {"recipient": "Shareholders", "amount": 180000000, "tranche": 1},
    {"recipient": "Escrow Agent Bank", "amount": 20000000, "tranche": 1},
    {"recipient": "Shareholders", "amount": 20000000, "tranche": 2, "condition": "escrow_release"}
  ]',
  200000000
),

('100_recipient_deal', 'Large cap table with 100 recipients', 'complex',
  '{"name": "Large Cap Table Test", "total_consideration": 500000000, "deal_type": "pe_buyout"}',
  '[]', -- Generated dynamically
  '[
    {"type": "cap_table", "name": "Full Cap Table.xlsx"},
    {"type": "waterfall", "name": "Waterfall Model.xlsx"}
  ]',
  '[]', -- Generated dynamically
  500000000
),

-- Edge Cases
('zero_payment_recipient', 'Deal with recipient receiving $0 due to waterfall', 'edge_case',
  '{"name": "Zero Payment Test", "total_consideration": 10000000, "deal_type": "pe_buyout"}',
  '[
    {"name": "Preferred Investor", "type": "fund", "role": "shareholder", "ownership_pct": 100, "liquidation_preference": 15000000}
  ]',
  '[{"type": "waterfall", "name": "Underwater Waterfall.xlsx"}]',
  '[{"recipient": "Common Shareholders", "amount": 0}]',
  10000000
),

('international_recipients', 'Deal with international wire recipients', 'edge_case',
  '{"name": "International Deal", "total_consideration": 75000000, "deal_type": "ma_acquisition", "currency": "USD"}',
  '[
    {"name": "UK Investor Ltd", "type": "corporation", "role": "shareholder", "country": "GB"},
    {"name": "German GmbH", "type": "corporation", "role": "shareholder", "country": "DE"},
    {"name": "Singapore Pte", "type": "corporation", "role": "shareholder", "country": "SG"}
  ]',
  '[{"type": "closing_statement", "name": "International Funds Flow.pdf"}]',
  '[
    {"recipient": "UK Investor Ltd", "amount": 25000000, "currency": "GBP"},
    {"recipient": "German GmbH", "amount": 25000000, "currency": "EUR"},
    {"recipient": "Singapore Pte", "amount": 25000000, "currency": "SGD"}
  ]',
  75000000
),

-- Error Scenarios
('kyc_failure', 'Deal with KYC verification failure', 'error',
  '{"name": "KYC Failure Test", "total_consideration": 25000000, "deal_type": "ma_acquisition"}',
  '[
    {"name": "Sanctioned Entity", "type": "corporation", "role": "shareholder", "sanctions_match": true}
  ]',
  '[]',
  '[]',
  25000000
),

('discrepancy_detection', 'Deal with document discrepancies', 'error',
  '{"name": "Discrepancy Test", "total_consideration": 100000000, "deal_type": "ma_acquisition"}',
  '[]',
  '[
    {"type": "spa", "name": "SPA.pdf", "purchase_price": 100000000},
    {"type": "closing_statement", "name": "Closing Statement.pdf", "purchase_price": 95000000}
  ]',
  '[]',
  100000000
);

-- ============================================================================
-- SANDBOX DATA GENERATION FUNCTIONS
-- ============================================================================

-- Generate a test deal from a scenario
CREATE OR REPLACE FUNCTION generate_sandbox_deal(
  p_organization_id UUID,
  p_scenario_name TEXT DEFAULT 'simple_acquisition'
) RETURNS UUID AS $$
DECLARE
  v_scenario sandbox_scenarios;
  v_deal_id UUID;
  v_party JSONB;
  v_doc JSONB;
  v_payment JSONB;
BEGIN
  -- Get scenario
  SELECT * INTO v_scenario FROM sandbox_scenarios WHERE name = p_scenario_name;
  
  IF v_scenario IS NULL THEN
    RAISE EXCEPTION 'Scenario not found: %', p_scenario_name;
  END IF;
  
  -- Create deal
  INSERT INTO deals (
    organization_id,
    name,
    total_consideration,
    deal_type,
    status,
    is_sandbox
  ) VALUES (
    p_organization_id,
    (v_scenario.deal_config->>'name') || ' - ' || to_char(NOW(), 'YYYYMMDD-HH24MI'),
    (v_scenario.deal_config->>'total_consideration')::DECIMAL,
    v_scenario.deal_config->>'deal_type',
    'draft',
    true
  ) RETURNING id INTO v_deal_id;
  
  -- Create parties
  FOR v_party IN SELECT * FROM jsonb_array_elements(v_scenario.parties_config) LOOP
    INSERT INTO parties (
      deal_id,
      name,
      type,
      role,
      ownership_pct,
      kyc_status,
      is_sandbox
    ) VALUES (
      v_deal_id,
      v_party->>'name',
      v_party->>'type',
      v_party->>'role',
      (v_party->>'ownership_pct')::DECIMAL,
      CASE WHEN (v_party->>'sanctions_match')::BOOLEAN THEN 'failed' ELSE 'verified' END,
      true
    );
  END LOOP;
  
  -- Create documents (placeholder - actual files would be generated)
  FOR v_doc IN SELECT * FROM jsonb_array_elements(v_scenario.documents_config) LOOP
    INSERT INTO documents (
      deal_id,
      name,
      type,
      status,
      classification_confidence,
      is_sandbox
    ) VALUES (
      v_deal_id,
      v_doc->>'name',
      v_doc->>'type',
      'classified',
      0.95,
      true
    );
  END LOOP;
  
  -- Create payments
  FOR v_payment IN SELECT * FROM jsonb_array_elements(v_scenario.payments_config) LOOP
    INSERT INTO payments (
      deal_id,
      recipient_name,
      amount,
      status,
      is_sandbox
    ) VALUES (
      v_deal_id,
      v_payment->>'recipient',
      (v_payment->>'amount')::DECIMAL,
      'staged',
      true
    );
  END LOOP;
  
  RETURN v_deal_id;
END;
$$ LANGUAGE plpgsql;

-- Generate test parties with realistic data
CREATE OR REPLACE FUNCTION generate_test_parties(
  p_deal_id UUID,
  p_count INTEGER DEFAULT 10
) RETURNS void AS $$
DECLARE
  v_first_names TEXT[] := ARRAY['James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda', 'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen'];
  v_last_names TEXT[] := ARRAY['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'];
  v_company_suffixes TEXT[] := ARRAY['Holdings', 'Ventures', 'Capital', 'Partners', 'Investments', 'Group', 'LLC', 'Inc', 'Corp', 'Fund'];
  i INTEGER;
  v_name TEXT;
  v_type TEXT;
  v_ownership DECIMAL;
  v_remaining DECIMAL := 100;
BEGIN
  FOR i IN 1..p_count LOOP
    -- Alternate between individuals and entities
    IF i % 3 = 0 THEN
      v_type := 'corporation';
      v_name := v_last_names[1 + (random() * 19)::INTEGER] || ' ' || v_company_suffixes[1 + (random() * 9)::INTEGER];
    ELSIF i % 3 = 1 THEN
      v_type := 'fund';
      v_name := v_last_names[1 + (random() * 19)::INTEGER] || ' ' || v_company_suffixes[1 + (random() * 9)::INTEGER];
    ELSE
      v_type := 'individual';
      v_name := v_first_names[1 + (random() * 19)::INTEGER] || ' ' || v_last_names[1 + (random() * 19)::INTEGER];
    END IF;
    
    -- Calculate ownership (last one gets remainder)
    IF i = p_count THEN
      v_ownership := v_remaining;
    ELSE
      v_ownership := LEAST(v_remaining, ROUND((random() * 20 + 1)::DECIMAL, 2));
      v_remaining := v_remaining - v_ownership;
    END IF;
    
    INSERT INTO parties (
      deal_id,
      name,
      type,
      role,
      ownership_pct,
      kyc_status,
      trust_score,
      is_sandbox
    ) VALUES (
      p_deal_id,
      v_name,
      v_type,
      'shareholder',
      v_ownership,
      'verified',
      70 + (random() * 30)::INTEGER,
      true
    );
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Reset sandbox data for an organization
CREATE OR REPLACE FUNCTION reset_sandbox_data(
  p_organization_id UUID
) RETURNS void AS $$
BEGIN
  -- Delete all sandbox data for this org
  DELETE FROM payments WHERE deal_id IN (SELECT id FROM deals WHERE organization_id = p_organization_id AND is_sandbox = true);
  DELETE FROM documents WHERE deal_id IN (SELECT id FROM deals WHERE organization_id = p_organization_id AND is_sandbox = true);
  DELETE FROM parties WHERE deal_id IN (SELECT id FROM deals WHERE organization_id = p_organization_id AND is_sandbox = true);
  DELETE FROM deals WHERE organization_id = p_organization_id AND is_sandbox = true;
  
  -- Reset webhook events
  DELETE FROM webhook_events WHERE deal_id IN (SELECT id FROM deals WHERE organization_id = p_organization_id AND is_sandbox = true);
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TEST CREDIT CARDS (Stripe-style)
-- ============================================================================

CREATE TABLE test_payment_methods (
  number TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  brand TEXT NOT NULL,
  behavior TEXT NOT NULL,
  description TEXT
);

INSERT INTO test_payment_methods (number, type, brand, behavior, description) VALUES
-- Success cases
('4242424242424242', 'card', 'visa', 'success', 'Always succeeds'),
('5555555555554444', 'card', 'mastercard', 'success', 'Always succeeds'),
('378282246310005', 'card', 'amex', 'success', 'Always succeeds'),

-- Failure cases
('4000000000000002', 'card', 'visa', 'decline', 'Card declined'),
('4000000000009995', 'card', 'visa', 'insufficient_funds', 'Insufficient funds'),
('4000000000000069', 'card', 'visa', 'expired_card', 'Expired card'),
('4000000000000127', 'card', 'visa', 'incorrect_cvc', 'Incorrect CVC'),

-- Special cases
('4000000000000341', 'card', 'visa', 'attach_fail', 'Attaching fails'),
('4000000000003220', 'card', 'visa', '3ds_required', 'Requires 3D Secure');

-- Test bank accounts
CREATE TABLE test_bank_accounts (
  routing_number TEXT NOT NULL,
  account_number TEXT NOT NULL,
  behavior TEXT NOT NULL,
  description TEXT,
  PRIMARY KEY (routing_number, account_number)
);

INSERT INTO test_bank_accounts (routing_number, account_number, behavior, description) VALUES
('110000000', '000123456789', 'success', 'Always succeeds'),
('110000000', '000111111116', 'insufficient_funds', 'Insufficient funds'),
('110000000', '000111111113', 'account_closed', 'Account closed'),
('110000000', '000222222227', 'no_account', 'No account found'),
('110000000', '000333333335', 'debit_not_authorized', 'Debit not authorized');

-- ============================================================================
-- SANDBOX METRICS
-- ============================================================================

CREATE TABLE sandbox_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  
  -- API usage
  api_requests INTEGER DEFAULT 0,
  api_errors INTEGER DEFAULT 0,
  
  -- Resource usage
  deals_created INTEGER DEFAULT 0,
  documents_processed INTEGER DEFAULT 0,
  payments_staged INTEGER DEFAULT 0,
  
  -- AI usage
  classifications INTEGER DEFAULT 0,
  extractions INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, date)
);

-- Track sandbox API usage
CREATE OR REPLACE FUNCTION track_sandbox_usage(
  p_organization_id UUID,
  p_metric TEXT,
  p_count INTEGER DEFAULT 1
) RETURNS void AS $$
BEGIN
  INSERT INTO sandbox_usage (organization_id, date)
  VALUES (p_organization_id, CURRENT_DATE)
  ON CONFLICT (organization_id, date) DO NOTHING;
  
  EXECUTE format(
    'UPDATE sandbox_usage SET %I = %I + $1 WHERE organization_id = $2 AND date = CURRENT_DATE',
    p_metric, p_metric
  ) USING p_count, p_organization_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_api_keys_org ON api_keys(organization_id);
CREATE INDEX idx_api_keys_prefix ON api_keys(key_prefix);
CREATE INDEX idx_sandbox_config_org ON sandbox_config(organization_id);
CREATE INDEX idx_sandbox_usage_org_date ON sandbox_usage(organization_id, date);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE sandbox_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE sandbox_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org access to sandbox config" ON sandbox_config
  FOR ALL USING (organization_id = current_setting('app.current_org_id')::UUID);

CREATE POLICY "Org access to api keys" ON api_keys
  FOR ALL USING (organization_id = current_setting('app.current_org_id')::UUID);

CREATE POLICY "Org access to sandbox usage" ON sandbox_usage
  FOR SELECT USING (organization_id = current_setting('app.current_org_id')::UUID);
