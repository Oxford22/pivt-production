-- ===========================================
-- COMPREHENSIVE ROW LEVEL SECURITY POLICIES
-- ===========================================

-- First, ensure RLS is enabled on all tables
ALTER TABLE IF EXISTS public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.cap_table_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.waterfall_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.deal_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.data_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.payment_blockers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.deal_discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.closing_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.compliance_journeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.kyc_data ENABLE ROW LEVEL SECURITY;

-- ===========================================
-- HELPER SECURITY DEFINER FUNCTIONS
-- ===========================================

-- Function to check if user belongs to the same organization
CREATE OR REPLACE FUNCTION public.same_organization(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id FROM public.profiles WHERE id = _user_id
$$;

-- Function to check if user has access to a deal (via roles)
CREATE OR REPLACE FUNCTION public.has_deal_access(_user_id uuid, _deal_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
    AND (deal_id = _deal_id OR deal_id IS NULL)
  )
$$;

-- Function to check if user is a party in the deal
CREATE OR REPLACE FUNCTION public.is_deal_participant(_user_id uuid, _deal_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND deal_id = _deal_id
  ) OR EXISTS (
    SELECT 1 FROM public.deals
    WHERE id = _deal_id AND created_by = _user_id
  )
$$;

-- ===========================================
-- DEALS TABLE POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view deals in their organization" ON public.deals;
CREATE POLICY "Users can view deals in their organization" ON public.deals
  FOR SELECT
  TO authenticated
  USING (
    organization_id = public.same_organization(auth.uid())
    OR public.has_deal_access(auth.uid(), id)
  );

DROP POLICY IF EXISTS "Users with deal_admin can create deals" ON public.deals;
CREATE POLICY "Users with deal_admin can create deals" ON public.deals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'deal_admin')
    AND (organization_id IS NULL OR organization_id = public.same_organization(auth.uid()))
  );

DROP POLICY IF EXISTS "Deal participants can update deals" ON public.deals;
CREATE POLICY "Deal participants can update deals" ON public.deals
  FOR UPDATE
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), id)
  );

DROP POLICY IF EXISTS "Only deal_admin can delete deals" ON public.deals;
CREATE POLICY "Only deal_admin can delete deals" ON public.deals
  FOR DELETE
  TO authenticated
  USING (
    public.has_deal_role(auth.uid(), id, 'deal_admin')
  );

-- ===========================================
-- PARTIES TABLE POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view parties for their deals" ON public.parties;
CREATE POLICY "Users can view parties for their deals" ON public.parties
  FOR SELECT
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

DROP POLICY IF EXISTS "Deal participants can manage parties" ON public.parties;
CREATE POLICY "Deal participants can manage parties" ON public.parties
  FOR ALL
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

-- ===========================================
-- RECIPIENTS TABLE POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view recipients for their deals" ON public.recipients;
CREATE POLICY "Users can view recipients for their deals" ON public.recipients
  FOR SELECT
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
    OR user_id = auth.uid()
  );

DROP POLICY IF EXISTS "Deal participants can manage recipients" ON public.recipients;
CREATE POLICY "Deal participants can manage recipients" ON public.recipients
  FOR ALL
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

-- ===========================================
-- PAYMENTS TABLE POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view payments for their deals" ON public.payments;
CREATE POLICY "Users can view payments for their deals" ON public.payments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.recipients r
      WHERE r.id = recipient_id
      AND (public.is_deal_participant(auth.uid(), r.deal_id) OR r.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Finance and admin can manage payments" ON public.payments;
CREATE POLICY "Finance and admin can manage payments" ON public.payments
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.recipients r
      WHERE r.id = recipient_id
      AND (
        public.has_deal_role(auth.uid(), r.deal_id, 'deal_admin')
        OR public.has_deal_role(auth.uid(), r.deal_id, 'finance')
      )
    )
  );

-- ===========================================
-- BANK ACCOUNTS TABLE POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view bank accounts for parties in their deals" ON public.bank_accounts;
CREATE POLICY "Users can view bank accounts for parties in their deals" ON public.bank_accounts
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.parties p
      WHERE p.id = party_id
      AND public.is_deal_participant(auth.uid(), p.deal_id)
    )
  );

DROP POLICY IF EXISTS "Finance can manage bank accounts" ON public.bank_accounts;
CREATE POLICY "Finance can manage bank accounts" ON public.bank_accounts
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.parties p
      WHERE p.id = party_id
      AND (
        public.has_deal_role(auth.uid(), p.deal_id, 'deal_admin')
        OR public.has_deal_role(auth.uid(), p.deal_id, 'finance')
      )
    )
  );

-- ===========================================
-- CAP TABLE ENTRIES POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view cap table for their deals" ON public.cap_table_entries;
CREATE POLICY "Users can view cap table for their deals" ON public.cap_table_entries
  FOR SELECT
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

DROP POLICY IF EXISTS "Deal admins can manage cap table" ON public.cap_table_entries;
CREATE POLICY "Deal admins can manage cap table" ON public.cap_table_entries
  FOR ALL
  TO authenticated
  USING (
    public.has_deal_role(auth.uid(), deal_id, 'deal_admin')
  );

-- ===========================================
-- WATERFALL TIERS POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view waterfall tiers for their deals" ON public.waterfall_tiers;
CREATE POLICY "Users can view waterfall tiers for their deals" ON public.waterfall_tiers
  FOR SELECT
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

DROP POLICY IF EXISTS "Deal admins can manage waterfall tiers" ON public.waterfall_tiers;
CREATE POLICY "Deal admins can manage waterfall tiers" ON public.waterfall_tiers
  FOR ALL
  TO authenticated
  USING (
    public.has_deal_role(auth.uid(), deal_id, 'deal_admin')
  );

-- ===========================================
-- DEAL DOCUMENTS POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view documents for their deals" ON public.deal_documents;
CREATE POLICY "Users can view documents for their deals" ON public.deal_documents
  FOR SELECT
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

DROP POLICY IF EXISTS "Deal participants can upload documents" ON public.deal_documents;
CREATE POLICY "Deal participants can upload documents" ON public.deal_documents
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_deal_participant(auth.uid(), deal_id)
  );

DROP POLICY IF EXISTS "Deal participants can update documents" ON public.deal_documents;
CREATE POLICY "Deal participants can update documents" ON public.deal_documents
  FOR UPDATE
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

-- ===========================================
-- AUDIT LOG POLICIES (Insert-only for non-admins)
-- ===========================================
DROP POLICY IF EXISTS "Anyone authenticated can insert audit logs" ON public.audit_log;
CREATE POLICY "Anyone authenticated can insert audit logs" ON public.audit_log
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can read audit logs for their deals" ON public.audit_log;
CREATE POLICY "Users can read audit logs for their deals" ON public.audit_log
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR (deal_id IS NOT NULL AND public.is_deal_participant(auth.uid(), deal_id))
  );

-- ===========================================
-- NOTIFICATIONS POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
CREATE POLICY "Users can update their own notifications" ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- ===========================================
-- PAYMENT BLOCKERS POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view blockers for their payments" ON public.payment_blockers;
CREATE POLICY "Users can view blockers for their payments" ON public.payment_blockers
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.payments p
      JOIN public.recipients r ON p.recipient_id = r.id
      WHERE p.id = payment_id
      AND public.is_deal_participant(auth.uid(), r.deal_id)
    )
  );

DROP POLICY IF EXISTS "Deal participants can manage blockers" ON public.payment_blockers;
CREATE POLICY "Deal participants can manage blockers" ON public.payment_blockers
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.payments p
      JOIN public.recipients r ON p.recipient_id = r.id
      WHERE p.id = payment_id
      AND public.is_deal_participant(auth.uid(), r.deal_id)
    )
  );

-- ===========================================
-- DEAL DISCREPANCIES POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view discrepancies for their deals" ON public.deal_discrepancies;
CREATE POLICY "Users can view discrepancies for their deals" ON public.deal_discrepancies
  FOR SELECT
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

DROP POLICY IF EXISTS "Deal participants can manage discrepancies" ON public.deal_discrepancies;
CREATE POLICY "Deal participants can manage discrepancies" ON public.deal_discrepancies
  FOR ALL
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

-- ===========================================
-- CLOSING CONDITIONS POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view closing conditions for their deals" ON public.closing_conditions;
CREATE POLICY "Users can view closing conditions for their deals" ON public.closing_conditions
  FOR SELECT
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

DROP POLICY IF EXISTS "Deal participants can manage closing conditions" ON public.closing_conditions;
CREATE POLICY "Deal participants can manage closing conditions" ON public.closing_conditions
  FOR ALL
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

-- ===========================================
-- COMPLIANCE JOURNEYS POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view compliance journeys for their deals" ON public.compliance_journeys;
CREATE POLICY "Users can view compliance journeys for their deals" ON public.compliance_journeys
  FOR SELECT
  TO authenticated
  USING (
    public.is_deal_participant(auth.uid(), deal_id)
  );

DROP POLICY IF EXISTS "Compliance can manage journeys" ON public.compliance_journeys;
CREATE POLICY "Compliance can manage journeys" ON public.compliance_journeys
  FOR ALL
  TO authenticated
  USING (
    public.has_deal_role(auth.uid(), deal_id, 'compliance')
    OR public.has_deal_role(auth.uid(), deal_id, 'deal_admin')
  );

-- ===========================================
-- USER ROLES POLICIES (Self-read, admin manage)
-- ===========================================
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles" ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Deal admins can view roles for their deals" ON public.user_roles;
CREATE POLICY "Deal admins can view roles for their deals" ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (
    deal_id IS NOT NULL AND public.has_deal_role(auth.uid(), deal_id, 'deal_admin')
  );

DROP POLICY IF EXISTS "Deal admins can manage roles for their deals" ON public.user_roles;
CREATE POLICY "Deal admins can manage roles for their deals" ON public.user_roles
  FOR ALL
  TO authenticated
  USING (
    deal_id IS NOT NULL AND public.has_deal_role(auth.uid(), deal_id, 'deal_admin')
  );

-- ===========================================
-- PROFILES POLICIES
-- ===========================================
DROP POLICY IF EXISTS "Users can view profiles in their org" ON public.profiles;
CREATE POLICY "Users can view profiles in their org" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR organization_id = public.same_organization(auth.uid())
    OR public.shares_deal_with(auth.uid(), id)
  );

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid());

-- ===========================================
-- KYC DATA POLICIES (Extra strict - compliance only)
-- ===========================================
DROP POLICY IF EXISTS "Users can view own KYC data" ON public.kyc_data;
CREATE POLICY "Users can view own KYC data" ON public.kyc_data
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.recipients r
      WHERE r.id = recipient_id AND r.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.recipients r
      WHERE r.id = recipient_id
      AND (
        public.has_deal_role(auth.uid(), r.deal_id, 'compliance')
        OR public.has_deal_role(auth.uid(), r.deal_id, 'deal_admin')
      )
    )
  );

DROP POLICY IF EXISTS "Users can update own KYC data" ON public.kyc_data;
CREATE POLICY "Users can update own KYC data" ON public.kyc_data
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.recipients r
      WHERE r.id = recipient_id AND r.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Compliance can manage KYC data" ON public.kyc_data;
CREATE POLICY "Compliance can manage KYC data" ON public.kyc_data
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.recipients r
      WHERE r.id = recipient_id
      AND (
        public.has_deal_role(auth.uid(), r.deal_id, 'compliance')
        OR public.has_deal_role(auth.uid(), r.deal_id, 'deal_admin')
      )
    )
  );