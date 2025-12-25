-- ============================================================
-- COMPUTATIONAL LAW ENGINE: Database Schema
-- Phase 2: Smart Funds Flow, Tax Withholding, Earnout, OFAC
-- ============================================================

-- Smart Funds Flow (replaces Excel Funds Flow Memo)
CREATE TABLE public.smart_funds_flow (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  version INTEGER DEFAULT 1,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'approved', 'executed')),
  total_consideration NUMERIC,
  net_to_sellers NUMERIC,
  created_by UUID REFERENCES public.profiles(id),
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMPTZ,
  executed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Funds Flow Line Items (the calculation layer)
CREATE TABLE public.funds_flow_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  funds_flow_id UUID REFERENCES public.smart_funds_flow(id) ON DELETE CASCADE,
  line_number INTEGER NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('source', 'deduction', 'distribution', 'holdback', 'fee')),
  description TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  formula TEXT,
  source_document_id UUID REFERENCES public.deal_documents(id),
  source_field TEXT,
  recipient_id UUID REFERENCES public.recipients(id),
  party_id UUID REFERENCES public.parties(id),
  verified BOOLEAN DEFAULT FALSE,
  verified_by UUID REFERENCES public.profiles(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- FIRPTA/Tax Withholding Determinations
CREATE TABLE public.tax_withholding_determinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES public.recipients(id),
  withholding_type TEXT NOT NULL CHECK (withholding_type IN ('firpta', 'federal', 'state', 'backup', 'fica')),
  applies BOOLEAN DEFAULT FALSE,
  rate NUMERIC,
  amount NUMERIC,
  determination_reason TEXT,
  w8_form_type TEXT,
  w9_received BOOLEAN DEFAULT FALSE,
  treaty_country TEXT,
  treaty_rate NUMERIC,
  usrphc_determination BOOLEAN,
  usrphc_analysis TEXT,
  withholding_certificate_requested BOOLEAN DEFAULT FALSE,
  withholding_certificate_received BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Earnout Schedules (extended milestone tracking)
CREATE TABLE public.earnout_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  milestone_id UUID REFERENCES public.earnout_milestones(id),
  schedule_date DATE NOT NULL,
  projected_value NUMERIC,
  actual_value NUMERIC,
  variance NUMERIC,
  variance_percentage NUMERIC,
  measurement_notes TEXT,
  data_source TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Working Capital True-Up Tracking
CREATE TABLE public.working_capital_true_ups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  target_working_capital NUMERIC,
  estimated_closing_working_capital NUMERIC,
  final_working_capital NUMERIC,
  adjustment_amount NUMERIC,
  adjustment_direction TEXT CHECK (adjustment_direction IN ('buyer_credit', 'seller_credit', 'none')),
  measurement_date DATE,
  true_up_deadline DATE,
  dispute_deadline DATE,
  dispute_filed BOOLEAN DEFAULT FALSE,
  dispute_resolution TEXT,
  status TEXT DEFAULT 'estimated' CHECK (status IN ('estimated', 'preliminary', 'final', 'disputed', 'settled')),
  accountant_id UUID REFERENCES public.parties(id),
  line_items JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Continuous OFAC Screening Results
CREATE TABLE public.ofac_screening_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id),
  party_id UUID REFERENCES public.parties(id),
  recipient_id UUID REFERENCES public.recipients(id),
  screen_type TEXT NOT NULL CHECK (screen_type IN ('initial', 'pre_disbursement', 'continuous', 'adhoc')),
  screened_name TEXT NOT NULL,
  screened_at TIMESTAMPTZ DEFAULT NOW(),
  match_found BOOLEAN DEFAULT FALSE,
  match_score NUMERIC,
  matched_list TEXT,
  matched_entity TEXT,
  matched_program TEXT,
  review_status TEXT DEFAULT 'pending' CHECK (review_status IN ('pending', 'cleared', 'blocked', 'escalated')),
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  blocked_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Wire Verification Records (closed-loop security)
CREATE TABLE public.wire_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID REFERENCES public.recipients(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES public.deals(id),
  verification_method TEXT NOT NULL CHECK (verification_method IN ('plaid', 'micro_deposit', 'callback', 'manual')),
  bank_name TEXT,
  account_last_four TEXT,
  routing_number_verified BOOLEAN DEFAULT FALSE,
  account_ownership_verified BOOLEAN DEFAULT FALSE,
  verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'failed', 'expired')),
  plaid_access_token TEXT,
  verified_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all new tables
ALTER TABLE public.smart_funds_flow ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funds_flow_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_withholding_determinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.earnout_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.working_capital_true_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ofac_screening_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wire_verifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Smart Funds Flow
CREATE POLICY "Users can view funds flow for their deals" ON public.smart_funds_flow
  FOR SELECT USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = smart_funds_flow.deal_id));

CREATE POLICY "Deal admins can manage funds flow" ON public.smart_funds_flow
  FOR ALL USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- RLS Policies for Funds Flow Line Items
CREATE POLICY "Users can view line items for their deals" ON public.funds_flow_line_items
  FOR SELECT USING (EXISTS (SELECT 1 FROM smart_funds_flow sff JOIN user_roles ur ON ur.deal_id = sff.deal_id WHERE sff.id = funds_flow_line_items.funds_flow_id AND ur.user_id = auth.uid()));

CREATE POLICY "Deal admins can manage line items" ON public.funds_flow_line_items
  FOR ALL USING (EXISTS (SELECT 1 FROM smart_funds_flow sff WHERE sff.id = funds_flow_line_items.funds_flow_id AND (has_deal_role(auth.uid(), sff.deal_id, 'deal_admin') OR has_deal_role(auth.uid(), sff.deal_id, 'finance'))));

-- RLS Policies for Tax Withholding
CREATE POLICY "Users can view tax withholding for their deals" ON public.tax_withholding_determinations
  FOR SELECT USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = tax_withholding_determinations.deal_id));

CREATE POLICY "Compliance can manage tax withholding" ON public.tax_withholding_determinations
  FOR ALL USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'compliance') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- RLS Policies for Earnout Schedules
CREATE POLICY "Users can view earnout schedules for their deals" ON public.earnout_schedules
  FOR SELECT USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = earnout_schedules.deal_id));

CREATE POLICY "Deal admins can manage earnout schedules" ON public.earnout_schedules
  FOR ALL USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- RLS Policies for Working Capital True-Ups
CREATE POLICY "Users can view working capital for their deals" ON public.working_capital_true_ups
  FOR SELECT USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = working_capital_true_ups.deal_id));

CREATE POLICY "Finance can manage working capital" ON public.working_capital_true_ups
  FOR ALL USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- RLS Policies for OFAC Screening
CREATE POLICY "Compliance can view OFAC results" ON public.ofac_screening_results
  FOR SELECT USING (has_role(auth.uid(), 'compliance') OR has_role(auth.uid(), 'deal_admin') OR 
    (deal_id IS NOT NULL AND EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = ofac_screening_results.deal_id)));

CREATE POLICY "Compliance can manage OFAC results" ON public.ofac_screening_results
  FOR ALL USING (has_role(auth.uid(), 'compliance') OR has_role(auth.uid(), 'deal_admin'));

-- RLS Policies for Wire Verifications
CREATE POLICY "Users can view wire verifications for their deals" ON public.wire_verifications
  FOR SELECT USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = wire_verifications.deal_id));

CREATE POLICY "Finance can manage wire verifications" ON public.wire_verifications
  FOR ALL USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- Add updated_at triggers
CREATE TRIGGER update_smart_funds_flow_updated_at BEFORE UPDATE ON public.smart_funds_flow
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tax_withholding_updated_at BEFORE UPDATE ON public.tax_withholding_determinations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_working_capital_updated_at BEFORE UPDATE ON public.working_capital_true_ups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();