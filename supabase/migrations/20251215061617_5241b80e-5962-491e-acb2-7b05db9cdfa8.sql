-- 1. Closing Conditions Tracker
CREATE TABLE closing_conditions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  condition_name TEXT NOT NULL,
  category TEXT NOT NULL,
  responsible_party TEXT,
  responsible_email TEXT,
  status TEXT DEFAULT 'pending',
  due_date DATE,
  satisfied_date TIMESTAMP WITH TIME ZONE,
  priority INTEGER DEFAULT 1,
  notes TEXT,
  evidence_document_id UUID,
  ai_confidence DECIMAL(5,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Signature Requirements
CREATE TABLE signature_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  document_name TEXT NOT NULL,
  document_type TEXT,
  signer_name TEXT NOT NULL,
  signer_email TEXT,
  signer_role TEXT,
  signature_status TEXT DEFAULT 'pending',
  docusign_envelope_id TEXT,
  sent_at TIMESTAMP WITH TIME ZONE,
  signed_at TIMESTAMP WITH TIME ZONE,
  due_date DATE,
  is_blocking BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Closing Binder Items
CREATE TABLE closing_binder_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  document_id UUID REFERENCES deal_documents(id),
  section_number TEXT,
  section_name TEXT NOT NULL,
  document_title TEXT NOT NULL,
  document_status TEXT DEFAULT 'pending',
  responsible_party TEXT,
  due_date DATE,
  notes TEXT,
  sort_order INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Working Capital Adjustments
CREATE TABLE working_capital_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  target_working_capital DECIMAL(18,2),
  estimated_working_capital DECIMAL(18,2),
  actual_working_capital DECIMAL(18,2),
  adjustment_amount DECIMAL(18,2),
  calculation_methodology TEXT,
  measurement_date DATE,
  dispute_deadline DATE,
  status TEXT DEFAULT 'pending',
  line_items JSONB DEFAULT '[]',
  accountant_review_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Earnout Milestones
CREATE TABLE earnout_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  milestone_name TEXT NOT NULL,
  metric_type TEXT NOT NULL,
  target_value DECIMAL(18,2),
  current_value DECIMAL(18,2) DEFAULT 0,
  payout_amount DECIMAL(18,2),
  measurement_start_date DATE,
  measurement_end_date DATE,
  payment_due_date DATE,
  status TEXT DEFAULT 'active',
  progress_percentage DECIMAL(5,2) DEFAULT 0,
  is_at_risk BOOLEAN DEFAULT false,
  risk_factors TEXT[],
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Funds Flow Items
CREATE TABLE funds_flow_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  flow_order INTEGER NOT NULL,
  description TEXT NOT NULL,
  source_account TEXT,
  destination_account TEXT,
  amount DECIMAL(18,2) NOT NULL,
  wire_reference TEXT,
  payment_method TEXT DEFAULT 'wire',
  category TEXT,
  status TEXT DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Post-Closing Obligations
CREATE TABLE post_closing_obligations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  obligation_name TEXT NOT NULL,
  obligor_party TEXT NOT NULL,
  obligee_party TEXT,
  category TEXT NOT NULL,
  due_date DATE,
  reminder_days INTEGER[] DEFAULT '{30, 7, 1}',
  status TEXT DEFAULT 'pending',
  completed_date TIMESTAMP WITH TIME ZONE,
  evidence_document_id UUID,
  recurring BOOLEAN DEFAULT false,
  recurrence_pattern TEXT,
  priority TEXT DEFAULT 'normal',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE closing_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE signature_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE closing_binder_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE working_capital_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE earnout_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE funds_flow_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_closing_obligations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for closing_conditions
CREATE POLICY "Deal staff can manage closing conditions" ON closing_conditions
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_seller'::app_role)
  );

CREATE POLICY "Users can view closing conditions" ON closing_conditions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = closing_conditions.deal_id)
  );

-- RLS Policies for signature_requirements
CREATE POLICY "Deal staff can manage signatures" ON signature_requirements
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_seller'::app_role)
  );

CREATE POLICY "Users can view signatures" ON signature_requirements
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = signature_requirements.deal_id)
  );

-- RLS Policies for closing_binder_items
CREATE POLICY "Deal staff can manage binder" ON closing_binder_items
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_seller'::app_role)
  );

CREATE POLICY "Users can view binder" ON closing_binder_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = closing_binder_items.deal_id)
  );

-- RLS Policies for working_capital_adjustments
CREATE POLICY "Finance can manage working capital" ON working_capital_adjustments
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'finance'::app_role)
  );

CREATE POLICY "Users can view working capital" ON working_capital_adjustments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = working_capital_adjustments.deal_id)
  );

-- RLS Policies for earnout_milestones
CREATE POLICY "Deal staff can manage earnouts" ON earnout_milestones
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'finance'::app_role)
  );

CREATE POLICY "Users can view earnouts" ON earnout_milestones
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = earnout_milestones.deal_id)
  );

-- RLS Policies for funds_flow_items
CREATE POLICY "Finance can manage funds flow" ON funds_flow_items
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'finance'::app_role)
  );

CREATE POLICY "Users can view funds flow" ON funds_flow_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = funds_flow_items.deal_id)
  );

-- RLS Policies for post_closing_obligations
CREATE POLICY "Deal staff can manage obligations" ON post_closing_obligations
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_seller'::app_role)
  );

CREATE POLICY "Users can view obligations" ON post_closing_obligations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = post_closing_obligations.deal_id)
  );

-- Create updated_at triggers
CREATE TRIGGER update_closing_conditions_updated_at BEFORE UPDATE ON closing_conditions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_working_capital_updated_at BEFORE UPDATE ON working_capital_adjustments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_earnout_milestones_updated_at BEFORE UPDATE ON earnout_milestones
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_obligations_updated_at BEFORE UPDATE ON post_closing_obligations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();