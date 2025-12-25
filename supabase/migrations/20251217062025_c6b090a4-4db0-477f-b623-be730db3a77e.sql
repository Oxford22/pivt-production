-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view waterfall calculations for their deals" ON waterfall_calculations;
DROP POLICY IF EXISTS "Deal admins can manage waterfall calculations" ON waterfall_calculations;

-- Option exercise scenarios
CREATE TABLE IF NOT EXISTS option_exercise_scenarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid REFERENCES deals(id) ON DELETE CASCADE,
  golden_cap_table_entry_id uuid,
  stakeholder_name text NOT NULL,
  option_shares numeric NOT NULL,
  exercise_price numeric NOT NULL,
  deal_price_per_share numeric NOT NULL,
  is_in_the_money boolean,
  spread_per_share numeric,
  total_spread_value numeric,
  exercise_method text,
  cash_required numeric,
  shares_after_exercise numeric,
  tax_type text,
  federal_withholding numeric,
  state_withholding numeric,
  fica_withholding numeric,
  net_proceeds numeric,
  created_at timestamptz DEFAULT now()
);

-- Vesting acceleration tracking
CREATE TABLE IF NOT EXISTS vesting_accelerations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid REFERENCES deals(id) ON DELETE CASCADE,
  golden_cap_table_entry_id uuid,
  stakeholder_name text NOT NULL,
  trigger_type text,
  original_vested_shares numeric,
  original_unvested_shares numeric,
  acceleration_percentage numeric,
  accelerated_shares numeric,
  new_total_vested numeric,
  acceleration_date date,
  reason text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on new tables
ALTER TABLE option_exercise_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE vesting_accelerations ENABLE ROW LEVEL SECURITY;

-- Recreate waterfall policies
CREATE POLICY "Users can view waterfall calculations for their deals" ON waterfall_calculations
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = waterfall_calculations.deal_id
  ));

CREATE POLICY "Deal admins can manage waterfall calculations" ON waterfall_calculations
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin') OR 
    has_deal_role(auth.uid(), deal_id, 'finance')
  );

-- Option scenarios policies
CREATE POLICY "Users can view option scenarios for their deals" ON option_exercise_scenarios
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = option_exercise_scenarios.deal_id
  ));

CREATE POLICY "Deal admins can manage option scenarios" ON option_exercise_scenarios
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin') OR 
    has_deal_role(auth.uid(), deal_id, 'finance')
  );

-- Vesting acceleration policies
CREATE POLICY "Users can view vesting accelerations for their deals" ON vesting_accelerations
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = vesting_accelerations.deal_id
  ));

CREATE POLICY "Deal admins can manage vesting accelerations" ON vesting_accelerations
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin') OR 
    has_deal_role(auth.uid(), deal_id, 'finance')
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_option_scenarios_deal ON option_exercise_scenarios(deal_id);
CREATE INDEX IF NOT EXISTS idx_vesting_accelerations_deal ON vesting_accelerations(deal_id);