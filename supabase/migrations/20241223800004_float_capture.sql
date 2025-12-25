-- ============================================================================
-- PIVT FLOAT CAPTURE INFRASTRUCTURE
-- The Hidden Revenue Engine - Every day of float is revenue
-- ============================================================================
-- "Float is the most underrated business model in finance. 
--  Berkshire built an empire on it. PIVT can too."
-- ============================================================================

-- ============================================================================
-- FLOAT ACCOUNTS
-- Track money in transit and its earning potential
-- ============================================================================

CREATE TABLE float_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Account Identity
  account_type TEXT NOT NULL, -- 'escrow', 'settlement', 'holding', 'reserve'
  account_name TEXT NOT NULL,
  account_number TEXT, -- External account reference
  
  -- Ownership
  deal_id UUID, -- Associated deal (if any)
  entity_id UUID, -- Associated entity (if any)
  
  -- Balance Tracking
  current_balance DECIMAL(15,2) DEFAULT 0,
  available_balance DECIMAL(15,2) DEFAULT 0, -- Balance available for investment
  reserved_balance DECIMAL(15,2) DEFAULT 0, -- Balance reserved for pending payments
  
  -- Float Configuration
  is_float_enabled BOOLEAN DEFAULT true, -- Can we invest this float?
  min_float_balance DECIMAL(15,2) DEFAULT 0, -- Minimum to keep liquid
  max_investment_pct DECIMAL(5,2) DEFAULT 80, -- Max % to invest
  
  -- Yield Tracking
  current_yield_rate DECIMAL(6,4), -- Current APY being earned
  total_yield_earned DECIMAL(15,2) DEFAULT 0, -- Lifetime yield
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'frozen', 'closed'
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_account_type CHECK (account_type IN ('escrow', 'settlement', 'holding', 'reserve')),
  CONSTRAINT valid_balances CHECK (current_balance >= 0 AND available_balance >= 0 AND reserved_balance >= 0),
  CONSTRAINT balance_consistency CHECK (current_balance = available_balance + reserved_balance)
);

-- ============================================================================
-- FLOAT TRANSACTIONS
-- Every movement of money through the system
-- ============================================================================

CREATE TABLE float_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Transaction Identity
  transaction_type TEXT NOT NULL,
  transaction_reference TEXT UNIQUE, -- External reference
  
  -- Accounts
  from_account_id UUID REFERENCES float_accounts(id),
  to_account_id UUID REFERENCES float_accounts(id),
  
  -- Amount
  amount DECIMAL(15,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  
  -- Float Calculation
  float_start_time TIMESTAMPTZ, -- When money entered float
  float_end_time TIMESTAMPTZ, -- When money left float
  float_days DECIMAL(10,4), -- Days in float
  float_value DECIMAL(15,4), -- Dollar value of float (amount * days * rate / 365)
  
  -- Associated Records
  deal_id UUID,
  payment_id UUID,
  
  -- Status
  status TEXT DEFAULT 'pending', -- 'pending', 'completed', 'reversed', 'failed'
  
  -- Timestamps
  initiated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT valid_transaction_type CHECK (transaction_type IN (
    'deposit', 'withdrawal', 'transfer', 'investment', 'yield', 'fee', 'adjustment'
  )),
  CONSTRAINT valid_amount CHECK (amount > 0),
  CONSTRAINT has_account CHECK (from_account_id IS NOT NULL OR to_account_id IS NOT NULL)
);

-- ============================================================================
-- FLOAT INVESTMENTS
-- Track how float is being invested
-- ============================================================================

CREATE TABLE float_investments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Investment Identity
  investment_type TEXT NOT NULL, -- 'money_market', 'treasury', 'repo', 'sweep'
  investment_reference TEXT, -- External reference
  
  -- Source
  float_account_id UUID NOT NULL REFERENCES float_accounts(id),
  
  -- Amount
  principal_amount DECIMAL(15,2) NOT NULL,
  current_value DECIMAL(15,2) NOT NULL,
  
  -- Yield
  yield_rate DECIMAL(6,4) NOT NULL, -- APY
  accrued_yield DECIMAL(15,4) DEFAULT 0,
  realized_yield DECIMAL(15,4) DEFAULT 0,
  
  -- Duration
  invested_at TIMESTAMPTZ DEFAULT NOW(),
  matures_at TIMESTAMPTZ, -- NULL for open-ended
  liquidated_at TIMESTAMPTZ,
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'matured', 'liquidated'
  
  -- Constraints
  CONSTRAINT valid_investment_type CHECK (investment_type IN (
    'money_market', 'treasury', 'repo', 'sweep', 'overnight'
  )),
  CONSTRAINT valid_principal CHECK (principal_amount > 0)
);

-- ============================================================================
-- FLOAT METRICS
-- Daily aggregation of float performance
-- ============================================================================

CREATE TABLE float_metrics_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Date
  metric_date DATE NOT NULL,
  
  -- Aggregate Balances
  total_float_balance DECIMAL(15,2), -- Total money in float
  total_invested DECIMAL(15,2), -- Amount currently invested
  total_available DECIMAL(15,2), -- Amount available for investment
  
  -- Flow Metrics
  inflows DECIMAL(15,2) DEFAULT 0, -- Money entering float
  outflows DECIMAL(15,2) DEFAULT 0, -- Money leaving float
  net_flow DECIMAL(15,2) DEFAULT 0,
  
  -- Yield Metrics
  daily_yield DECIMAL(15,4) DEFAULT 0, -- Yield earned this day
  cumulative_yield DECIMAL(15,4) DEFAULT 0, -- Cumulative yield
  effective_yield_rate DECIMAL(6,4), -- Effective APY
  
  -- Float Value
  avg_float_days DECIMAL(10,4), -- Average days money sits in float
  float_value_captured DECIMAL(15,4), -- Dollar value of float captured
  
  -- Deal Metrics
  deals_with_float INTEGER DEFAULT 0,
  avg_deal_float_days DECIMAL(10,4),
  
  -- Timestamps
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_metric_date UNIQUE (metric_date)
);

-- ============================================================================
-- FLOAT OPTIMIZATION RULES
-- Rules for maximizing float value
-- ============================================================================

CREATE TABLE float_optimization_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Rule Identity
  rule_name TEXT NOT NULL UNIQUE,
  rule_type TEXT NOT NULL, -- 'investment', 'timing', 'routing', 'threshold'
  
  -- Conditions
  conditions JSONB NOT NULL, -- When to apply this rule
  
  -- Actions
  actions JSONB NOT NULL, -- What to do
  
  -- Priority
  priority INTEGER DEFAULT 100, -- Lower = higher priority
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  
  -- Performance
  times_applied INTEGER DEFAULT 0,
  total_value_captured DECIMAL(15,4) DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default optimization rules
INSERT INTO float_optimization_rules (rule_name, rule_type, conditions, actions, priority) VALUES
  (
    'sweep_overnight',
    'investment',
    '{"min_balance": 100000, "time_window": "overnight"}',
    '{"action": "invest", "type": "overnight", "target_yield": 0.05}',
    10
  ),
  (
    'money_market_large',
    'investment',
    '{"min_balance": 1000000, "expected_hold_days": 7}',
    '{"action": "invest", "type": "money_market", "target_yield": 0.052}',
    20
  ),
  (
    'treasury_extended',
    'investment',
    '{"min_balance": 5000000, "expected_hold_days": 30}',
    '{"action": "invest", "type": "treasury", "target_yield": 0.054}',
    30
  ),
  (
    'delay_outbound_ach',
    'timing',
    '{"payment_method": "ach", "amount_under": 100000}',
    '{"delay_hours": 24, "reason": "batch_optimization"}',
    50
  ),
  (
    'accelerate_inbound',
    'timing',
    '{"direction": "inbound", "amount_over": 50000}',
    '{"use_method": "wire", "reason": "float_capture"}',
    40
  );

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to calculate float value
CREATE OR REPLACE FUNCTION calculate_float_value(
  p_amount DECIMAL,
  p_days DECIMAL,
  p_yield_rate DECIMAL DEFAULT 0.05
) RETURNS DECIMAL AS $$
BEGIN
  RETURN ROUND(p_amount * p_days * p_yield_rate / 365, 4);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to record a float transaction
CREATE OR REPLACE FUNCTION record_float_transaction(
  p_transaction_type TEXT,
  p_from_account_id UUID,
  p_to_account_id UUID,
  p_amount DECIMAL,
  p_deal_id UUID DEFAULT NULL,
  p_payment_id UUID DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_transaction_id UUID;
  v_from_yield_rate DECIMAL;
  v_float_start TIMESTAMPTZ;
BEGIN
  -- Get yield rate from source account
  IF p_from_account_id IS NOT NULL THEN
    SELECT current_yield_rate, NOW() INTO v_from_yield_rate, v_float_start
    FROM float_accounts WHERE id = p_from_account_id;
  END IF;
  
  -- Insert transaction
  INSERT INTO float_transactions (
    transaction_type,
    from_account_id,
    to_account_id,
    amount,
    deal_id,
    payment_id,
    float_start_time,
    status
  ) VALUES (
    p_transaction_type,
    p_from_account_id,
    p_to_account_id,
    p_amount,
    p_deal_id,
    p_payment_id,
    v_float_start,
    'pending'
  )
  RETURNING id INTO v_transaction_id;
  
  -- Update account balances
  IF p_from_account_id IS NOT NULL THEN
    UPDATE float_accounts SET
      current_balance = current_balance - p_amount,
      available_balance = available_balance - p_amount,
      updated_at = NOW()
    WHERE id = p_from_account_id;
  END IF;
  
  IF p_to_account_id IS NOT NULL THEN
    UPDATE float_accounts SET
      current_balance = current_balance + p_amount,
      available_balance = available_balance + p_amount,
      updated_at = NOW()
    WHERE id = p_to_account_id;
  END IF;
  
  RETURN v_transaction_id;
END;
$$ LANGUAGE plpgsql;

-- Function to complete a float transaction and calculate float value
CREATE OR REPLACE FUNCTION complete_float_transaction(p_transaction_id UUID)
RETURNS DECIMAL AS $$
DECLARE
  v_transaction RECORD;
  v_float_days DECIMAL;
  v_float_value DECIMAL;
  v_yield_rate DECIMAL := 0.05; -- Default 5% APY
BEGIN
  -- Get transaction
  SELECT * INTO v_transaction FROM float_transactions WHERE id = p_transaction_id;
  
  IF NOT FOUND OR v_transaction.status != 'pending' THEN
    RETURN 0;
  END IF;
  
  -- Get yield rate from source account
  IF v_transaction.from_account_id IS NOT NULL THEN
    SELECT COALESCE(current_yield_rate, 0.05) INTO v_yield_rate
    FROM float_accounts WHERE id = v_transaction.from_account_id;
  END IF;
  
  -- Calculate float days
  v_float_days := EXTRACT(EPOCH FROM (NOW() - v_transaction.float_start_time)) / 86400;
  
  -- Calculate float value
  v_float_value := calculate_float_value(v_transaction.amount, v_float_days, v_yield_rate);
  
  -- Update transaction
  UPDATE float_transactions SET
    float_end_time = NOW(),
    float_days = v_float_days,
    float_value = v_float_value,
    status = 'completed',
    completed_at = NOW()
  WHERE id = p_transaction_id;
  
  -- Update account yield
  IF v_transaction.from_account_id IS NOT NULL THEN
    UPDATE float_accounts SET
      total_yield_earned = total_yield_earned + v_float_value
    WHERE id = v_transaction.from_account_id;
  END IF;
  
  RETURN v_float_value;
END;
$$ LANGUAGE plpgsql;

-- Function to invest available float
CREATE OR REPLACE FUNCTION invest_float(
  p_account_id UUID,
  p_investment_type TEXT,
  p_amount DECIMAL DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_account RECORD;
  v_invest_amount DECIMAL;
  v_yield_rate DECIMAL;
  v_investment_id UUID;
BEGIN
  -- Get account
  SELECT * INTO v_account FROM float_accounts WHERE id = p_account_id;
  
  IF NOT FOUND OR NOT v_account.is_float_enabled THEN
    RETURN NULL;
  END IF;
  
  -- Calculate investment amount
  IF p_amount IS NULL THEN
    v_invest_amount := LEAST(
      v_account.available_balance - v_account.min_float_balance,
      v_account.current_balance * v_account.max_investment_pct / 100
    );
  ELSE
    v_invest_amount := LEAST(p_amount, v_account.available_balance - v_account.min_float_balance);
  END IF;
  
  IF v_invest_amount <= 0 THEN
    RETURN NULL;
  END IF;
  
  -- Get yield rate based on investment type
  v_yield_rate := CASE p_investment_type
    WHEN 'overnight' THEN 0.050
    WHEN 'money_market' THEN 0.052
    WHEN 'treasury' THEN 0.054
    WHEN 'repo' THEN 0.051
    WHEN 'sweep' THEN 0.048
    ELSE 0.050
  END;
  
  -- Create investment
  INSERT INTO float_investments (
    investment_type,
    float_account_id,
    principal_amount,
    current_value,
    yield_rate
  ) VALUES (
    p_investment_type,
    p_account_id,
    v_invest_amount,
    v_invest_amount,
    v_yield_rate
  )
  RETURNING id INTO v_investment_id;
  
  -- Update account
  UPDATE float_accounts SET
    available_balance = available_balance - v_invest_amount,
    reserved_balance = reserved_balance + v_invest_amount,
    current_yield_rate = v_yield_rate,
    updated_at = NOW()
  WHERE id = p_account_id;
  
  RETURN v_investment_id;
END;
$$ LANGUAGE plpgsql;

-- Function to liquidate investment
CREATE OR REPLACE FUNCTION liquidate_investment(p_investment_id UUID)
RETURNS DECIMAL AS $$
DECLARE
  v_investment RECORD;
  v_days_invested DECIMAL;
  v_yield_earned DECIMAL;
  v_total_return DECIMAL;
BEGIN
  -- Get investment
  SELECT * INTO v_investment FROM float_investments WHERE id = p_investment_id;
  
  IF NOT FOUND OR v_investment.status != 'active' THEN
    RETURN 0;
  END IF;
  
  -- Calculate yield
  v_days_invested := EXTRACT(EPOCH FROM (NOW() - v_investment.invested_at)) / 86400;
  v_yield_earned := calculate_float_value(
    v_investment.principal_amount, 
    v_days_invested, 
    v_investment.yield_rate
  );
  v_total_return := v_investment.principal_amount + v_yield_earned;
  
  -- Update investment
  UPDATE float_investments SET
    current_value = v_total_return,
    accrued_yield = v_yield_earned,
    realized_yield = v_yield_earned,
    liquidated_at = NOW(),
    status = 'liquidated'
  WHERE id = p_investment_id;
  
  -- Update account
  UPDATE float_accounts SET
    available_balance = available_balance + v_total_return,
    reserved_balance = reserved_balance - v_investment.principal_amount,
    total_yield_earned = total_yield_earned + v_yield_earned,
    updated_at = NOW()
  WHERE id = v_investment.float_account_id;
  
  RETURN v_yield_earned;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate daily float metrics
CREATE OR REPLACE FUNCTION calculate_daily_float_metrics(p_date DATE DEFAULT CURRENT_DATE)
RETURNS UUID AS $$
DECLARE
  v_metrics_id UUID;
  v_total_balance DECIMAL;
  v_total_invested DECIMAL;
  v_inflows DECIMAL;
  v_outflows DECIMAL;
  v_daily_yield DECIMAL;
  v_cumulative_yield DECIMAL;
  v_avg_float_days DECIMAL;
  v_float_value DECIMAL;
BEGIN
  -- Calculate totals
  SELECT 
    COALESCE(SUM(current_balance), 0),
    COALESCE(SUM(reserved_balance), 0)
  INTO v_total_balance, v_total_invested
  FROM float_accounts
  WHERE status = 'active';
  
  -- Calculate flows
  SELECT 
    COALESCE(SUM(CASE WHEN to_account_id IS NOT NULL THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN from_account_id IS NOT NULL THEN amount ELSE 0 END), 0)
  INTO v_inflows, v_outflows
  FROM float_transactions
  WHERE DATE(completed_at) = p_date
    AND status = 'completed';
  
  -- Calculate daily yield
  SELECT COALESCE(SUM(float_value), 0)
  INTO v_daily_yield
  FROM float_transactions
  WHERE DATE(completed_at) = p_date
    AND status = 'completed';
  
  -- Get cumulative yield
  SELECT COALESCE(SUM(total_yield_earned), 0)
  INTO v_cumulative_yield
  FROM float_accounts;
  
  -- Calculate average float days
  SELECT COALESCE(AVG(float_days), 0)
  INTO v_avg_float_days
  FROM float_transactions
  WHERE DATE(completed_at) = p_date
    AND status = 'completed'
    AND float_days IS NOT NULL;
  
  -- Calculate float value captured
  v_float_value := calculate_float_value(v_total_balance, 1, 0.05);
  
  -- Insert or update metrics
  INSERT INTO float_metrics_daily (
    metric_date,
    total_float_balance,
    total_invested,
    total_available,
    inflows,
    outflows,
    net_flow,
    daily_yield,
    cumulative_yield,
    effective_yield_rate,
    avg_float_days,
    float_value_captured
  ) VALUES (
    p_date,
    v_total_balance,
    v_total_invested,
    v_total_balance - v_total_invested,
    v_inflows,
    v_outflows,
    v_inflows - v_outflows,
    v_daily_yield,
    v_cumulative_yield,
    CASE WHEN v_total_balance > 0 THEN v_daily_yield * 365 / v_total_balance ELSE 0 END,
    v_avg_float_days,
    v_float_value
  )
  ON CONFLICT (metric_date) DO UPDATE SET
    total_float_balance = EXCLUDED.total_float_balance,
    total_invested = EXCLUDED.total_invested,
    total_available = EXCLUDED.total_available,
    inflows = EXCLUDED.inflows,
    outflows = EXCLUDED.outflows,
    net_flow = EXCLUDED.net_flow,
    daily_yield = EXCLUDED.daily_yield,
    cumulative_yield = EXCLUDED.cumulative_yield,
    effective_yield_rate = EXCLUDED.effective_yield_rate,
    avg_float_days = EXCLUDED.avg_float_days,
    float_value_captured = EXCLUDED.float_value_captured,
    calculated_at = NOW()
  RETURNING id INTO v_metrics_id;
  
  RETURN v_metrics_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get float summary
CREATE OR REPLACE FUNCTION get_float_summary()
RETURNS TABLE (
  total_float_balance DECIMAL,
  total_invested DECIMAL,
  total_available DECIMAL,
  total_yield_earned DECIMAL,
  avg_yield_rate DECIMAL,
  active_accounts INTEGER,
  active_investments INTEGER,
  projected_annual_yield DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(fa.current_balance), 0)::DECIMAL,
    COALESCE(SUM(fa.reserved_balance), 0)::DECIMAL,
    COALESCE(SUM(fa.available_balance), 0)::DECIMAL,
    COALESCE(SUM(fa.total_yield_earned), 0)::DECIMAL,
    COALESCE(AVG(fa.current_yield_rate), 0)::DECIMAL,
    COUNT(fa.id)::INTEGER,
    (SELECT COUNT(*) FROM float_investments WHERE status = 'active')::INTEGER,
    (COALESCE(SUM(fa.current_balance), 0) * 0.05)::DECIMAL -- 5% projected
  FROM float_accounts fa
  WHERE fa.status = 'active';
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_float_accounts_deal ON float_accounts(deal_id) WHERE deal_id IS NOT NULL;
CREATE INDEX idx_float_accounts_entity ON float_accounts(entity_id) WHERE entity_id IS NOT NULL;
CREATE INDEX idx_float_accounts_status ON float_accounts(status);
CREATE INDEX idx_float_transactions_accounts ON float_transactions(from_account_id, to_account_id);
CREATE INDEX idx_float_transactions_deal ON float_transactions(deal_id) WHERE deal_id IS NOT NULL;
CREATE INDEX idx_float_transactions_status ON float_transactions(status);
CREATE INDEX idx_float_transactions_completed ON float_transactions(completed_at) WHERE status = 'completed';
CREATE INDEX idx_float_investments_account ON float_investments(float_account_id);
CREATE INDEX idx_float_investments_status ON float_investments(status);
CREATE INDEX idx_float_metrics_date ON float_metrics_daily(metric_date DESC);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE float_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE float_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE float_investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE float_metrics_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE float_optimization_rules ENABLE ROW LEVEL SECURITY;

-- Float accounts readable by authenticated users
CREATE POLICY "Float accounts readable by authenticated users"
  ON float_accounts FOR SELECT
  TO authenticated
  USING (true);

-- Float transactions readable by authenticated users
CREATE POLICY "Float transactions readable by authenticated users"
  ON float_transactions FOR SELECT
  TO authenticated
  USING (true);

-- Float investments readable by authenticated users
CREATE POLICY "Float investments readable by authenticated users"
  ON float_investments FOR SELECT
  TO authenticated
  USING (true);

-- Float metrics readable by authenticated users
CREATE POLICY "Float metrics readable by authenticated users"
  ON float_metrics_daily FOR SELECT
  TO authenticated
  USING (true);

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE float_accounts IS 'Track money in transit and its earning potential. Every dollar sitting is earning.';
COMMENT ON TABLE float_transactions IS 'Every movement of money through the system with float value calculation.';
COMMENT ON TABLE float_investments IS 'Track how float is being invested to maximize yield.';
COMMENT ON TABLE float_metrics_daily IS 'Daily aggregation of float performance for reporting and optimization.';
COMMENT ON FUNCTION calculate_float_value IS 'Calculate the dollar value of float: amount * days * rate / 365.';
COMMENT ON FUNCTION invest_float IS 'Invest available float in yield-generating instruments.';
COMMENT ON FUNCTION get_float_summary IS 'Get current float summary including projected annual yield.';
