-- KYC Recipients table - links recipients to KYC workflows
CREATE TABLE IF NOT EXISTS public.kyc_recipients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES public.recipients(id) ON DELETE CASCADE,
  recipient_name TEXT NOT NULL,
  recipient_type TEXT NOT NULL DEFAULT 'individual',
  payout_amount NUMERIC,
  payout_percent NUMERIC,
  kyc_status TEXT NOT NULL DEFAULT 'not_started',
  risk_level TEXT DEFAULT 'low',
  blockers TEXT[] DEFAULT '{}',
  assigned_reviewer UUID REFERENCES public.profiles(id),
  verified_by UUID REFERENCES public.profiles(id),
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- KYC Screenings table
CREATE TABLE IF NOT EXISTS public.kyc_screenings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  kyc_recipient_id UUID NOT NULL REFERENCES public.kyc_recipients(id) ON DELETE CASCADE,
  screening_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  results JSONB DEFAULT '{}',
  match_candidates JSONB DEFAULT '[]',
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  dismissal_reason TEXT,
  run_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- KYC Bank Accounts table
CREATE TABLE IF NOT EXISTS public.kyc_bank_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  kyc_recipient_id UUID NOT NULL REFERENCES public.kyc_recipients(id) ON DELETE CASCADE,
  method TEXT NOT NULL DEFAULT 'ach',
  bank_name TEXT,
  country TEXT DEFAULT 'US',
  currency TEXT DEFAULT 'USD',
  account_last4 TEXT,
  routing_last4 TEXT,
  status TEXT NOT NULL DEFAULT 'missing',
  verified_by UUID REFERENCES public.profiles(id),
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- KYC Approvals table
CREATE TABLE IF NOT EXISTS public.kyc_approvals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  approval_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- KYC Secure Links table
CREATE TABLE IF NOT EXISTS public.kyc_secure_links (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  kyc_recipient_id UUID NOT NULL REFERENCES public.kyc_recipients(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  accessed_at TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.kyc_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_screenings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_secure_links ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view KYC recipients for their deals"
ON public.kyc_recipients FOR SELECT
USING (is_deal_participant(auth.uid(), deal_id));

CREATE POLICY "Deal admins can manage KYC recipients"
ON public.kyc_recipients FOR ALL
USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'compliance'));

CREATE POLICY "Users can view KYC screenings"
ON public.kyc_screenings FOR SELECT
USING (EXISTS (SELECT 1 FROM kyc_recipients kr WHERE kr.id = kyc_screenings.kyc_recipient_id AND is_deal_participant(auth.uid(), kr.deal_id)));

CREATE POLICY "Compliance can manage KYC screenings"
ON public.kyc_screenings FOR ALL
USING (EXISTS (SELECT 1 FROM kyc_recipients kr WHERE kr.id = kyc_screenings.kyc_recipient_id AND (has_deal_role(auth.uid(), kr.deal_id, 'deal_admin') OR has_deal_role(auth.uid(), kr.deal_id, 'compliance'))));

CREATE POLICY "Users can view KYC bank accounts"
ON public.kyc_bank_accounts FOR SELECT
USING (EXISTS (SELECT 1 FROM kyc_recipients kr WHERE kr.id = kyc_bank_accounts.kyc_recipient_id AND is_deal_participant(auth.uid(), kr.deal_id)));

CREATE POLICY "Finance can manage KYC bank accounts"
ON public.kyc_bank_accounts FOR ALL
USING (EXISTS (SELECT 1 FROM kyc_recipients kr WHERE kr.id = kyc_bank_accounts.kyc_recipient_id AND (has_deal_role(auth.uid(), kr.deal_id, 'deal_admin') OR has_deal_role(auth.uid(), kr.deal_id, 'finance'))));

CREATE POLICY "Users can view KYC approvals"
ON public.kyc_approvals FOR SELECT
USING (is_deal_participant(auth.uid(), deal_id));

CREATE POLICY "Deal admins can manage KYC approvals"
ON public.kyc_approvals FOR ALL
USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'compliance'));

CREATE POLICY "Users can view KYC secure links"
ON public.kyc_secure_links FOR SELECT
USING (EXISTS (SELECT 1 FROM kyc_recipients kr WHERE kr.id = kyc_secure_links.kyc_recipient_id AND is_deal_participant(auth.uid(), kr.deal_id)));

CREATE POLICY "Deal admins can manage KYC secure links"
ON public.kyc_secure_links FOR ALL
USING (EXISTS (SELECT 1 FROM kyc_recipients kr WHERE kr.id = kyc_secure_links.kyc_recipient_id AND (has_deal_role(auth.uid(), kr.deal_id, 'deal_admin') OR has_deal_role(auth.uid(), kr.deal_id, 'compliance'))));

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kyc_recipients_deal ON public.kyc_recipients(deal_id);
CREATE INDEX IF NOT EXISTS idx_kyc_screenings_recipient ON public.kyc_screenings(kyc_recipient_id);
CREATE INDEX IF NOT EXISTS idx_kyc_bank_recipient ON public.kyc_bank_accounts(kyc_recipient_id);
CREATE INDEX IF NOT EXISTS idx_kyc_approvals_deal ON public.kyc_approvals(deal_id);
CREATE INDEX IF NOT EXISTS idx_kyc_links_token ON public.kyc_secure_links(token);