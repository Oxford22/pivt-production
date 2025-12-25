-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('deal_admin', 'legal_buyer', 'legal_seller', 'finance', 'compliance', 'recipient');

-- Create enum for deal status
CREATE TYPE public.deal_status AS ENUM ('setup', 'in_progress', 'ready', 'executed', 'completed');

-- Create enum for KYC status
CREATE TYPE public.kyc_status AS ENUM ('not_started', 'submitted', 'in_review', 'approved', 'rejected');

-- Create enum for waterfall tier type
CREATE TYPE public.tier_type AS ENUM ('debt', 'preferred_equity', 'common_equity', 'other');

-- =====================================================
-- PROFILES TABLE
-- =====================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- =====================================================
-- USER ROLES TABLE
-- =====================================================
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  deal_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, role, deal_id)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Security definer function to check role for specific deal
CREATE OR REPLACE FUNCTION public.has_deal_role(_user_id UUID, _deal_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND deal_id = _deal_id
      AND role = _role
  )
$$;

-- User roles policies
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  USING (public.has_role(auth.uid(), 'deal_admin'));

CREATE POLICY "Admins can manage roles"
  ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'deal_admin'));

-- =====================================================
-- DEALS TABLE
-- =====================================================
CREATE TABLE public.deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  total_consideration DECIMAL(20, 2) NOT NULL,
  closing_date DATE NOT NULL,
  status deal_status NOT NULL DEFAULT 'setup',
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  waterfall_approved_buyer BOOLEAN DEFAULT false,
  waterfall_approved_seller BOOLEAN DEFAULT false,
  waterfall_approved_buyer_at TIMESTAMPTZ,
  waterfall_approved_seller_at TIMESTAMPTZ,
  waterfall_approved_buyer_by UUID REFERENCES public.profiles(id),
  waterfall_approved_seller_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;

-- Deals policies
CREATE POLICY "Users can view deals they're involved in"
  ON public.deals FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
        AND deal_id = deals.id
    )
  );

CREATE POLICY "Deal admins can create deals"
  ON public.deals FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'deal_admin'));

CREATE POLICY "Deal admins can update deals"
  ON public.deals FOR UPDATE
  USING (
    public.has_role(auth.uid(), 'deal_admin') OR
    public.has_deal_role(auth.uid(), id, 'deal_admin')
  );

-- =====================================================
-- WATERFALL TIERS TABLE
-- =====================================================
CREATE TABLE public.waterfall_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  tier_number INTEGER NOT NULL,
  tier_name TEXT NOT NULL,
  tier_type tier_type NOT NULL,
  total_amount DECIMAL(20, 2) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(deal_id, tier_number)
);

ALTER TABLE public.waterfall_tiers ENABLE ROW LEVEL SECURITY;

-- Add foreign key to user_roles after deals table exists
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_deal_fkey
  FOREIGN KEY (deal_id) REFERENCES public.deals(id) ON DELETE CASCADE;

-- Waterfall tiers policies
CREATE POLICY "Users can view tiers for their deals"
  ON public.waterfall_tiers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
        AND deal_id = waterfall_tiers.deal_id
    )
  );

CREATE POLICY "Legal counsel can manage waterfall tiers"
  ON public.waterfall_tiers FOR ALL
  USING (
    public.has_deal_role(auth.uid(), deal_id, 'legal_buyer') OR
    public.has_deal_role(auth.uid(), deal_id, 'legal_seller') OR
    public.has_deal_role(auth.uid(), deal_id, 'deal_admin')
  );

-- =====================================================
-- RECIPIENTS TABLE
-- =====================================================
CREATE TABLE public.recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  waterfall_tier_id UUID REFERENCES public.waterfall_tiers(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  recipient_type TEXT,
  gross_amount DECIMAL(20, 2),
  tax_withheld DECIMAL(20, 2) DEFAULT 0,
  net_amount DECIMAL(20, 2),
  percentage DECIMAL(5, 2),
  kyc_status kyc_status NOT NULL DEFAULT 'not_started',
  bank_validated BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.recipients ENABLE ROW LEVEL SECURITY;

-- Recipients policies
CREATE POLICY "Users can view recipients for their deals"
  ON public.recipients FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
        AND deal_id = recipients.deal_id
    ) OR
    user_id = auth.uid()
  );

CREATE POLICY "Recipients can view their own record"
  ON public.recipients FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Deal staff can manage recipients"
  ON public.recipients FOR ALL
  USING (
    public.has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
    public.has_deal_role(auth.uid(), deal_id, 'finance') OR
    public.has_deal_role(auth.uid(), deal_id, 'compliance')
  );

-- =====================================================
-- KYC DOCUMENTS TABLE
-- =====================================================
CREATE TABLE public.kyc_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES public.recipients(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;

-- KYC documents policies
CREATE POLICY "Recipients can view their own documents"
  ON public.kyc_documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.recipients
      WHERE id = kyc_documents.recipient_id
        AND user_id = auth.uid()
    )
  );

CREATE POLICY "Compliance can view all KYC documents"
  ON public.kyc_documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.recipients r
      JOIN public.user_roles ur ON ur.deal_id = r.deal_id
      WHERE r.id = kyc_documents.recipient_id
        AND ur.user_id = auth.uid()
        AND ur.role = 'compliance'
    )
  );

CREATE POLICY "Recipients can upload their documents"
  ON public.kyc_documents FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.recipients
      WHERE id = recipient_id
        AND user_id = auth.uid()
    )
  );

-- =====================================================
-- KYC DATA TABLE
-- =====================================================
CREATE TABLE public.kyc_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL UNIQUE REFERENCES public.recipients(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT,
  tax_id TEXT,
  phone TEXT,
  bank_name TEXT,
  account_number TEXT,
  routing_number TEXT,
  swift_bic TEXT,
  iban TEXT,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.kyc_data ENABLE ROW LEVEL SECURITY;

-- KYC data policies
CREATE POLICY "Recipients can view their own KYC data"
  ON public.kyc_data FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.recipients
      WHERE id = kyc_data.recipient_id
        AND user_id = auth.uid()
    )
  );

CREATE POLICY "Compliance can view all KYC data"
  ON public.kyc_data FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.recipients r
      JOIN public.user_roles ur ON ur.deal_id = r.deal_id
      WHERE r.id = kyc_data.recipient_id
        AND ur.user_id = auth.uid()
        AND ur.role = 'compliance'
    )
  );

CREATE POLICY "Recipients can manage their own KYC data"
  ON public.kyc_data FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.recipients
      WHERE id = recipient_id
        AND user_id = auth.uid()
    )
  );

-- =====================================================
-- MESSAGES TABLE
-- =====================================================
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  conversation_type TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  reference_type TEXT,
  reference_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- Messages policies
CREATE POLICY "Users can view messages for their deals"
  ON public.messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
        AND deal_id = messages.deal_id
    )
  );

CREATE POLICY "Users can send messages to their deals"
  ON public.messages FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
        AND deal_id = deal_id
    ) AND
    user_id = auth.uid()
  );

-- =====================================================
-- AUDIT LOG TABLE
-- =====================================================
CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  action_description TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Audit log policies
CREATE POLICY "Users can view audit logs for their deals"
  ON public.audit_log FOR SELECT
  USING (
    deal_id IS NULL OR
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
        AND deal_id = audit_log.deal_id
    )
  );

CREATE POLICY "System can insert audit logs"
  ON public.audit_log FOR INSERT
  WITH CHECK (true);

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_deals_updated_at
  BEFORE UPDATE ON public.deals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_waterfall_tiers_updated_at
  BEFORE UPDATE ON public.waterfall_tiers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_recipients_updated_at
  BEFORE UPDATE ON public.recipients
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_kyc_data_updated_at
  BEFORE UPDATE ON public.kyc_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger to create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_deal_id ON public.user_roles(deal_id);
CREATE INDEX idx_deals_created_by ON public.deals(created_by);
CREATE INDEX idx_deals_status ON public.deals(status);
CREATE INDEX idx_waterfall_tiers_deal_id ON public.waterfall_tiers(deal_id);
CREATE INDEX idx_recipients_deal_id ON public.recipients(deal_id);
CREATE INDEX idx_recipients_user_id ON public.recipients(user_id);
CREATE INDEX idx_recipients_kyc_status ON public.recipients(kyc_status);
CREATE INDEX idx_kyc_documents_recipient_id ON public.kyc_documents(recipient_id);
CREATE INDEX idx_messages_deal_id ON public.messages(deal_id);
CREATE INDEX idx_messages_created_at ON public.messages(created_at);
CREATE INDEX idx_audit_log_deal_id ON public.audit_log(deal_id);
CREATE INDEX idx_audit_log_created_at ON public.audit_log(created_at);