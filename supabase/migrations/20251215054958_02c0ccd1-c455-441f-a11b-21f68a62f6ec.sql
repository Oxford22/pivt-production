-- Carta integration tables
CREATE TABLE public.security_holdings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  carta_stakeholder_id TEXT,
  holder_name TEXT NOT NULL,
  security_class TEXT NOT NULL,
  share_count NUMERIC NOT NULL,
  vesting_status TEXT,
  vesting_schedule JSONB,
  exercise_price NUMERIC,
  tax_form_status TEXT DEFAULT 'pending',
  payment_preference JSONB,
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.carta_sync_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  sync_type TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  records_synced INTEGER DEFAULT 0,
  errors JSONB,
  started_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- JPMorgan payment tables
CREATE TABLE public.jpmorgan_wire_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
  jpm_reference_id TEXT,
  amount NUMERIC NOT NULL,
  currency TEXT DEFAULT 'USD',
  beneficiary_name TEXT NOT NULL,
  beneficiary_account TEXT NOT NULL,
  beneficiary_bank_code TEXT,
  wire_type TEXT DEFAULT 'domestic',
  fx_rate NUMERIC,
  status TEXT DEFAULT 'pending_approval',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.jpmorgan_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wire_request_id UUID REFERENCES public.jpmorgan_wire_requests(id) ON DELETE CASCADE,
  approver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approval_type TEXT NOT NULL,
  approved BOOLEAN,
  approved_at TIMESTAMPTZ,
  notes TEXT
);

-- Alloy compliance tables
CREATE TABLE public.compliance_journeys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID REFERENCES public.parties(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  alloy_journey_token TEXT,
  entity_type TEXT NOT NULL,
  status TEXT DEFAULT 'initiated',
  kyc_status TEXT,
  kyb_status TEXT,
  aml_status TEXT,
  sanctions_status TEXT,
  risk_score INTEGER,
  risk_factors JSONB,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- BAI2 reconciliation tables
CREATE TABLE public.bai2_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  account_number TEXT,
  bank_id TEXT,
  as_of_date DATE,
  transaction_count INTEGER DEFAULT 0,
  total_credits NUMERIC DEFAULT 0,
  total_debits NUMERIC DEFAULT 0,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.bai2_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bai2_file_id UUID REFERENCES public.bai2_files(id) ON DELETE CASCADE,
  type_code TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  funds_type TEXT,
  bank_reference TEXT,
  customer_reference TEXT,
  text_description TEXT,
  transaction_date DATE,
  matched_payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
  match_confidence NUMERIC,
  match_status TEXT DEFAULT 'unmatched',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- AIP Agent sessions
CREATE TABLE public.aip_agent_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  session_type TEXT NOT NULL,
  query TEXT,
  response JSONB,
  artifacts JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.security_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carta_sync_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jpmorgan_wire_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jpmorgan_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_journeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bai2_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bai2_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aip_agent_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for security_holdings (has_role takes uuid first, then role)
CREATE POLICY "Users can view security holdings for their deals" ON public.security_holdings
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.deals d WHERE d.id = deal_id AND d.created_by = auth.uid())
    OR public.has_role(auth.uid(), 'deal_admin'::app_role)
    OR public.has_role(auth.uid(), 'finance'::app_role)
  );

CREATE POLICY "Deal admins can manage security holdings" ON public.security_holdings
  FOR ALL USING (
    public.has_role(auth.uid(), 'deal_admin'::app_role) OR public.has_role(auth.uid(), 'finance'::app_role)
  );

-- RLS Policies for carta_sync_status
CREATE POLICY "Users can view carta sync status" ON public.carta_sync_status
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.deals d WHERE d.id = deal_id AND d.created_by = auth.uid())
    OR public.has_role(auth.uid(), 'deal_admin'::app_role)
  );

CREATE POLICY "Deal admins can manage carta sync" ON public.carta_sync_status
  FOR ALL USING (public.has_role(auth.uid(), 'deal_admin'::app_role));

-- RLS Policies for jpmorgan_wire_requests
CREATE POLICY "Finance can view wire requests" ON public.jpmorgan_wire_requests
  FOR SELECT USING (
    public.has_role(auth.uid(), 'finance'::app_role) OR public.has_role(auth.uid(), 'deal_admin'::app_role)
  );

CREATE POLICY "Finance can manage wire requests" ON public.jpmorgan_wire_requests
  FOR ALL USING (public.has_role(auth.uid(), 'finance'::app_role) OR public.has_role(auth.uid(), 'deal_admin'::app_role));

-- RLS Policies for jpmorgan_approvals
CREATE POLICY "Finance can view approvals" ON public.jpmorgan_approvals
  FOR SELECT USING (
    public.has_role(auth.uid(), 'finance'::app_role) OR public.has_role(auth.uid(), 'deal_admin'::app_role)
  );

CREATE POLICY "Users can create their own approvals" ON public.jpmorgan_approvals
  FOR INSERT WITH CHECK (approver_id = auth.uid());

CREATE POLICY "Users can update their own approvals" ON public.jpmorgan_approvals
  FOR UPDATE USING (approver_id = auth.uid());

-- RLS Policies for compliance_journeys
CREATE POLICY "Compliance can view journeys" ON public.compliance_journeys
  FOR SELECT USING (
    public.has_role(auth.uid(), 'compliance'::app_role) OR public.has_role(auth.uid(), 'deal_admin'::app_role)
  );

CREATE POLICY "Compliance can manage journeys" ON public.compliance_journeys
  FOR ALL USING (public.has_role(auth.uid(), 'compliance'::app_role) OR public.has_role(auth.uid(), 'deal_admin'::app_role));

-- RLS Policies for bai2_files
CREATE POLICY "Finance can view bai2 files" ON public.bai2_files
  FOR SELECT USING (
    public.has_role(auth.uid(), 'finance'::app_role) OR public.has_role(auth.uid(), 'deal_admin'::app_role)
  );

CREATE POLICY "Finance can manage bai2 files" ON public.bai2_files
  FOR ALL USING (public.has_role(auth.uid(), 'finance'::app_role) OR public.has_role(auth.uid(), 'deal_admin'::app_role));

-- RLS Policies for bai2_transactions
CREATE POLICY "Finance can view bai2 transactions" ON public.bai2_transactions
  FOR SELECT USING (
    public.has_role(auth.uid(), 'finance'::app_role) OR public.has_role(auth.uid(), 'deal_admin'::app_role)
  );

CREATE POLICY "Finance can manage bai2 transactions" ON public.bai2_transactions
  FOR ALL USING (public.has_role(auth.uid(), 'finance'::app_role) OR public.has_role(auth.uid(), 'deal_admin'::app_role));

-- RLS Policies for aip_agent_sessions
CREATE POLICY "Users can view their own sessions" ON public.aip_agent_sessions
  FOR SELECT USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'deal_admin'::app_role));

CREATE POLICY "Users can create their own sessions" ON public.aip_agent_sessions
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Create indexes for performance
CREATE INDEX idx_security_holdings_deal ON public.security_holdings(deal_id);
CREATE INDEX idx_carta_sync_deal ON public.carta_sync_status(deal_id);
CREATE INDEX idx_jpm_wire_deal ON public.jpmorgan_wire_requests(deal_id);
CREATE INDEX idx_jpm_wire_status ON public.jpmorgan_wire_requests(status);
CREATE INDEX idx_compliance_deal ON public.compliance_journeys(deal_id);
CREATE INDEX idx_compliance_party ON public.compliance_journeys(party_id);
CREATE INDEX idx_bai2_files_deal ON public.bai2_files(deal_id);
CREATE INDEX idx_bai2_transactions_file ON public.bai2_transactions(bai2_file_id);
CREATE INDEX idx_bai2_transactions_match ON public.bai2_transactions(match_status);
CREATE INDEX idx_aip_sessions_deal ON public.aip_agent_sessions(deal_id);
CREATE INDEX idx_aip_sessions_user ON public.aip_agent_sessions(user_id);