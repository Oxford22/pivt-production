-- PIVT Production Database Schema - Phase 1

-- 1. Create new enums
CREATE TYPE organization_type AS ENUM ('law_firm', 'pe_fund', 'escrow_agent', 'company');
CREATE TYPE deal_type AS ENUM ('ma_acquisition', 'ma_merger', 'spac', 'fund_liquidation', 'secondary', 'earnout');
CREATE TYPE entity_type AS ENUM ('individual', 'corporation', 'llc', 'lp', 'trust', 'other');
CREATE TYPE tax_id_type AS ENUM ('ssn', 'ein', 'foreign_tin');
CREATE TYPE account_type AS ENUM ('checking', 'savings', 'brokerage');
CREATE TYPE verification_method AS ENUM ('plaid', 'micro_deposit', 'bank_letter', 'manual');
CREATE TYPE document_type_v2 AS ENUM ('cap_table', 'purchase_agreement', 'side_letter', 'closing_statement', 'w9', 'w8ben', 'w8bene', 'bank_letter', 'consent', 'other');
CREATE TYPE document_status_v2 AS ENUM ('uploaded', 'processing', 'parsed', 'verified', 'expired');
CREATE TYPE payment_status_v2 AS ENUM ('calculated', 'pending_approval', 'approved', 'pending_docs', 'ready', 'initiated', 'processing', 'completed', 'failed', 'cancelled');
CREATE TYPE payment_method AS ENUM ('wire', 'ach', 'check');
CREATE TYPE blocker_type AS ENUM ('missing_kyc', 'missing_tax_doc', 'missing_bank_info', 'missing_signature', 'waterfall_discrepancy', 'escrow_hold', 'manual_hold', 'other');
CREATE TYPE blocker_severity AS ENUM ('critical', 'warning', 'info');
CREATE TYPE integration_provider AS ENUM ('carta', 'pulley', 'plaid', 'persona', 'salesforce', 'quickbooks', 'docusign', 'modern_treasury');
CREATE TYPE integration_status AS ENUM ('connected', 'disconnected', 'error');
CREATE TYPE sync_status AS ENUM ('idle', 'syncing', 'error');
CREATE TYPE notification_type AS ENUM ('payment_ready', 'document_expired', 'kyc_failed', 'deal_closing', 'blocker_resolved', 'deal_created', 'payment_completed', 'signature_required');

-- 2. Create organizations table
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type organization_type NOT NULL,
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Add organization_id to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS first_name TEXT,
ADD COLUMN IF NOT EXISTS last_name TEXT,
ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ;

-- 4. Add organization_id to deals if not exists
ALTER TABLE public.deals
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS deal_type deal_type,
ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USD',
ADD COLUMN IF NOT EXISTS expected_close_date DATE,
ADD COLUMN IF NOT EXISTS actual_close_date DATE,
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- 5. Enhance parties table
ALTER TABLE public.parties
ADD COLUMN IF NOT EXISTS entity_type entity_type,
ADD COLUMN IF NOT EXISTS entity_name TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS tax_id_type tax_id_type,
ADD COLUMN IF NOT EXISTS tax_id_encrypted TEXT,
ADD COLUMN IF NOT EXISTS kyc_status TEXT DEFAULT 'not_started',
ADD COLUMN IF NOT EXISTS kyc_verified_at TIMESTAMPTZ;

-- 6. Create bank_accounts table
CREATE TABLE public.bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID NOT NULL REFERENCES public.parties(id) ON DELETE CASCADE,
  account_name TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_type account_type NOT NULL DEFAULT 'checking',
  routing_number_encrypted TEXT,
  account_number_encrypted TEXT,
  wire_instructions TEXT,
  is_verified BOOLEAN DEFAULT false,
  verified_at TIMESTAMPTZ,
  verification_method verification_method,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Create cap_table_entries table
CREATE TABLE public.cap_table_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  party_id UUID NOT NULL REFERENCES public.parties(id) ON DELETE CASCADE,
  source_document_id UUID REFERENCES public.deal_documents(id) ON DELETE SET NULL,
  share_class TEXT NOT NULL,
  shares_owned DECIMAL NOT NULL,
  ownership_percentage DECIMAL,
  liquidation_preference_multiple DECIMAL DEFAULT 1.0,
  participation_cap DECIMAL,
  is_participating BOOLEAN DEFAULT false,
  seniority INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Create waterfall_calculations table
CREATE TABLE public.waterfall_calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  total_proceeds DECIMAL NOT NULL,
  calculation_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  calculated_by UUID REFERENCES public.profiles(id),
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_current BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Enhance payments table
ALTER TABLE public.payments
ADD COLUMN IF NOT EXISTS bank_account_id UUID REFERENCES public.bank_accounts(id),
ADD COLUMN IF NOT EXISTS waterfall_calculation_id UUID REFERENCES public.waterfall_calculations(id),
ADD COLUMN IF NOT EXISTS gross_amount DECIMAL,
ADD COLUMN IF NOT EXISTS withholding_amount DECIMAL DEFAULT 0,
ADD COLUMN IF NOT EXISTS net_amount DECIMAL,
ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USD',
ADD COLUMN IF NOT EXISTS payment_method_type payment_method,
ADD COLUMN IF NOT EXISTS external_reference_id TEXT,
ADD COLUMN IF NOT EXISTS initiated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS failure_reason TEXT;

-- 10. Create payment_blockers table
CREATE TABLE public.payment_blockers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  blocker_type blocker_type NOT NULL,
  description TEXT NOT NULL,
  severity blocker_severity NOT NULL DEFAULT 'warning',
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Create org_integrations table (separate from existing integration_credentials)
CREATE TABLE public.org_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider integration_provider NOT NULL,
  status integration_status NOT NULL DEFAULT 'disconnected',
  credentials_encrypted JSONB,
  last_sync_at TIMESTAMPTZ,
  sync_status sync_status DEFAULT 'idle',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(organization_id, provider)
);

-- 13. Enable RLS on all new tables
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cap_table_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waterfall_calculations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_blockers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.org_integrations ENABLE ROW LEVEL SECURITY;

-- 14. Create helper function to get user's organization
CREATE OR REPLACE FUNCTION public.get_user_organization_id(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id FROM public.profiles WHERE id = _user_id
$$;

-- 15. Create helper function to check if user belongs to organization
CREATE OR REPLACE FUNCTION public.user_belongs_to_org(_user_id uuid, _org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = _user_id AND organization_id = _org_id
  )
$$;

-- 16. RLS Policies for organizations
CREATE POLICY "Users can view their organization"
ON public.organizations FOR SELECT
USING (id = public.get_user_organization_id(auth.uid()));

CREATE POLICY "Admins can update their organization"
ON public.organizations FOR UPDATE
USING (id = public.get_user_organization_id(auth.uid()) AND public.has_role(auth.uid(), 'deal_admin'::app_role));

-- 17. RLS Policies for bank_accounts
CREATE POLICY "Users can view bank accounts for their deals"
ON public.bank_accounts FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.parties p
  JOIN public.user_roles ur ON ur.deal_id = p.deal_id
  WHERE p.id = bank_accounts.party_id AND ur.user_id = auth.uid()
));

CREATE POLICY "Finance can manage bank accounts"
ON public.bank_accounts FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.parties p
  JOIN public.user_roles ur ON ur.deal_id = p.deal_id
  WHERE p.id = bank_accounts.party_id 
  AND ur.user_id = auth.uid()
  AND ur.role IN ('deal_admin', 'finance')
));

-- 18. RLS Policies for cap_table_entries
CREATE POLICY "Users can view cap table for their deals"
ON public.cap_table_entries FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.user_roles
  WHERE user_id = auth.uid() AND deal_id = cap_table_entries.deal_id
));

CREATE POLICY "Deal admins can manage cap table"
ON public.cap_table_entries FOR ALL
USING (public.has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) 
  OR public.has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role)
  OR public.has_deal_role(auth.uid(), deal_id, 'legal_seller'::app_role));

-- 19. RLS Policies for waterfall_calculations
CREATE POLICY "Users can view waterfall calculations for their deals"
ON public.waterfall_calculations FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.user_roles
  WHERE user_id = auth.uid() AND deal_id = waterfall_calculations.deal_id
));

CREATE POLICY "Finance can manage waterfall calculations"
ON public.waterfall_calculations FOR ALL
USING (public.has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role)
  OR public.has_deal_role(auth.uid(), deal_id, 'finance'::app_role));

-- 20. RLS Policies for payment_blockers
CREATE POLICY "Users can view blockers for their deal payments"
ON public.payment_blockers FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.payments p
  JOIN public.user_roles ur ON ur.deal_id = p.deal_id
  WHERE p.id = payment_blockers.payment_id AND ur.user_id = auth.uid()
));

CREATE POLICY "Finance can manage payment blockers"
ON public.payment_blockers FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.payments p
  JOIN public.user_roles ur ON ur.deal_id = p.deal_id
  WHERE p.id = payment_blockers.payment_id 
  AND ur.user_id = auth.uid()
  AND ur.role IN ('deal_admin', 'finance')
));

-- 21. RLS Policies for notifications
CREATE POLICY "Users can view their own notifications"
ON public.notifications FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can update their own notifications"
ON public.notifications FOR UPDATE
USING (user_id = auth.uid());

CREATE POLICY "System can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (true);

-- 22. RLS Policies for org_integrations
CREATE POLICY "Users can view their org integrations"
ON public.org_integrations FOR SELECT
USING (organization_id = public.get_user_organization_id(auth.uid()));

CREATE POLICY "Admins can manage org integrations"
ON public.org_integrations FOR ALL
USING (organization_id = public.get_user_organization_id(auth.uid()) 
  AND public.has_role(auth.uid(), 'deal_admin'::app_role));

-- 23. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_organization ON public.profiles(organization_id);
CREATE INDEX IF NOT EXISTS idx_deals_organization ON public.deals(organization_id);
CREATE INDEX IF NOT EXISTS idx_bank_accounts_party ON public.bank_accounts(party_id);
CREATE INDEX IF NOT EXISTS idx_cap_table_deal ON public.cap_table_entries(deal_id);
CREATE INDEX IF NOT EXISTS idx_cap_table_party ON public.cap_table_entries(party_id);
CREATE INDEX IF NOT EXISTS idx_waterfall_deal ON public.waterfall_calculations(deal_id);
CREATE INDEX IF NOT EXISTS idx_waterfall_current ON public.waterfall_calculations(deal_id, is_current) WHERE is_current = true;
CREATE INDEX IF NOT EXISTS idx_payment_blockers_payment ON public.payment_blockers(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_blockers_unresolved ON public.payment_blockers(payment_id) WHERE resolved = false;
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(user_id) WHERE read = false;
CREATE INDEX IF NOT EXISTS idx_org_integrations_org ON public.org_integrations(organization_id);

-- 24. Create updated_at triggers for new tables
CREATE TRIGGER update_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bank_accounts_updated_at
  BEFORE UPDATE ON public.bank_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_cap_table_entries_updated_at
  BEFORE UPDATE ON public.cap_table_entries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_org_integrations_updated_at
  BEFORE UPDATE ON public.org_integrations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();