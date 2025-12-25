-- 1. Seller Notes (Deferred Purchase Price)
CREATE TABLE public.seller_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  note_name TEXT NOT NULL,
  principal_amount DECIMAL(18,2) NOT NULL,
  interest_rate DECIMAL(5,4) DEFAULT 0,
  interest_type TEXT DEFAULT 'simple',
  term_months INTEGER NOT NULL,
  payment_frequency TEXT DEFAULT 'monthly',
  start_date DATE NOT NULL,
  maturity_date DATE NOT NULL,
  collateral TEXT,
  subordination_terms TEXT,
  prepayment_allowed BOOLEAN DEFAULT true,
  prepayment_penalty_percentage DECIMAL(5,2),
  current_outstanding_principal DECIMAL(18,2),
  current_accrued_interest DECIMAL(18,2) DEFAULT 0,
  payee_party_id UUID REFERENCES public.parties(id),
  payor_party_id UUID REFERENCES public.parties(id),
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Seller Note Payment Schedule
CREATE TABLE public.seller_note_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_note_id UUID REFERENCES public.seller_notes(id) ON DELETE CASCADE,
  payment_number INTEGER NOT NULL,
  scheduled_date DATE NOT NULL,
  principal_amount DECIMAL(18,2) NOT NULL,
  interest_amount DECIMAL(18,2) NOT NULL,
  total_payment DECIMAL(18,2) NOT NULL,
  actual_payment_date DATE,
  actual_amount_paid DECIMAL(18,2),
  status TEXT DEFAULT 'scheduled',
  wire_reference TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Rollover Equity
CREATE TABLE public.rollover_equity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  party_id UUID REFERENCES public.parties(id),
  security_class TEXT NOT NULL,
  share_count INTEGER NOT NULL,
  ownership_percentage DECIMAL(8,5),
  rollover_value DECIMAL(18,2),
  original_cost_basis DECIMAL(18,2),
  vesting_schedule JSONB,
  vesting_cliff_months INTEGER,
  acceleration_terms TEXT,
  board_seat_rights BOOLEAN DEFAULT false,
  anti_dilution_protection TEXT,
  tag_along_rights BOOLEAN DEFAULT false,
  drag_along_obligations BOOLEAN DEFAULT false,
  lockup_period_months INTEGER,
  lockup_end_date DATE,
  transfer_restrictions TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. Indemnification Claims
CREATE TABLE public.indemnification_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  escrow_account_id UUID,
  claim_type TEXT NOT NULL,
  claim_category TEXT,
  claiming_party_id UUID REFERENCES public.parties(id),
  indemnifying_party_id UUID REFERENCES public.parties(id),
  claim_amount DECIMAL(18,2) NOT NULL,
  approved_amount DECIMAL(18,2),
  claim_description TEXT NOT NULL,
  submission_date DATE NOT NULL,
  response_deadline DATE,
  resolution_date DATE,
  status TEXT DEFAULT 'submitted',
  basket_type TEXT DEFAULT 'deductible',
  basket_threshold DECIMAL(18,2),
  cap_type TEXT DEFAULT 'overall',
  cap_amount DECIMAL(18,2),
  survival_period_months INTEGER,
  survival_expiration DATE,
  supporting_documents TEXT[],
  dispute_notes TEXT,
  arbitration_required BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.seller_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_note_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rollover_equity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indemnification_claims ENABLE ROW LEVEL SECURITY;

-- RLS Policies for seller_notes
CREATE POLICY "Users can view seller notes for their deals"
  ON public.seller_notes FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.deal_id = seller_notes.deal_id
  ));

CREATE POLICY "Deal staff can manage seller notes"
  ON public.seller_notes FOR ALL
  USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
    has_deal_role(auth.uid(), deal_id, 'finance') OR
    has_deal_role(auth.uid(), deal_id, 'legal_buyer') OR
    has_deal_role(auth.uid(), deal_id, 'legal_seller')
  );

-- RLS Policies for seller_note_payments
CREATE POLICY "Users can view seller note payments"
  ON public.seller_note_payments FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM seller_notes sn
    JOIN user_roles ur ON ur.deal_id = sn.deal_id
    WHERE sn.id = seller_note_payments.seller_note_id
    AND ur.user_id = auth.uid()
  ));

CREATE POLICY "Finance can manage seller note payments"
  ON public.seller_note_payments FOR ALL
  USING (EXISTS (
    SELECT 1 FROM seller_notes sn
    WHERE sn.id = seller_note_payments.seller_note_id
    AND (has_deal_role(auth.uid(), sn.deal_id, 'deal_admin') OR has_deal_role(auth.uid(), sn.deal_id, 'finance'))
  ));

-- RLS Policies for rollover_equity
CREATE POLICY "Users can view rollover equity for their deals"
  ON public.rollover_equity FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.deal_id = rollover_equity.deal_id
  ));

CREATE POLICY "Deal staff can manage rollover equity"
  ON public.rollover_equity FOR ALL
  USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
    has_deal_role(auth.uid(), deal_id, 'legal_buyer') OR
    has_deal_role(auth.uid(), deal_id, 'legal_seller')
  );

-- RLS Policies for indemnification_claims
CREATE POLICY "Users can view indemnification claims for their deals"
  ON public.indemnification_claims FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.deal_id = indemnification_claims.deal_id
  ));

CREATE POLICY "Deal staff can manage indemnification claims"
  ON public.indemnification_claims FOR ALL
  USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
    has_deal_role(auth.uid(), deal_id, 'legal_buyer') OR
    has_deal_role(auth.uid(), deal_id, 'legal_seller') OR
    has_deal_role(auth.uid(), deal_id, 'compliance')
  );

-- Triggers for updated_at
CREATE TRIGGER update_seller_notes_updated_at
  BEFORE UPDATE ON public.seller_notes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_rollover_equity_updated_at
  BEFORE UPDATE ON public.rollover_equity
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_indemnification_claims_updated_at
  BEFORE UPDATE ON public.indemnification_claims
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();