-- Modern Treasury Ledger Tables for Sources = Uses verification

-- Track MT ledgers per deal
CREATE TABLE public.mt_ledgers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  mt_ledger_id TEXT NOT NULL,
  name TEXT NOT NULL,
  currency TEXT DEFAULT 'USD',
  status TEXT DEFAULT 'active',
  total_sources NUMERIC DEFAULT 0,
  total_uses NUMERIC DEFAULT 0,
  is_balanced BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(deal_id)
);

-- Track MT ledger accounts (Sources & Uses)
CREATE TABLE public.mt_ledger_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ledger_id UUID REFERENCES public.mt_ledgers(id) ON DELETE CASCADE,
  mt_account_id TEXT,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('source', 'use')),
  category TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  normal_balance TEXT DEFAULT 'credit',
  status TEXT DEFAULT 'pending',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add MT counterparty tracking to recipients
ALTER TABLE public.recipients 
ADD COLUMN IF NOT EXISTS mt_counterparty_id TEXT,
ADD COLUMN IF NOT EXISTS mt_verified_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS mt_verification_status TEXT DEFAULT 'pending';

-- Enable RLS
ALTER TABLE public.mt_ledgers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mt_ledger_accounts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for mt_ledgers
CREATE POLICY "Users can view ledgers for their deals"
ON public.mt_ledgers FOR SELECT
USING (EXISTS (
  SELECT 1 FROM user_roles
  WHERE user_roles.user_id = auth.uid()
  AND user_roles.deal_id = mt_ledgers.deal_id
));

CREATE POLICY "Finance can manage ledgers"
ON public.mt_ledgers FOR ALL
USING (
  has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
  has_deal_role(auth.uid(), deal_id, 'finance')
);

-- RLS Policies for mt_ledger_accounts
CREATE POLICY "Users can view ledger accounts for their deals"
ON public.mt_ledger_accounts FOR SELECT
USING (EXISTS (
  SELECT 1 FROM mt_ledgers l
  JOIN user_roles ur ON ur.deal_id = l.deal_id
  WHERE l.id = mt_ledger_accounts.ledger_id
  AND ur.user_id = auth.uid()
));

CREATE POLICY "Finance can manage ledger accounts"
ON public.mt_ledger_accounts FOR ALL
USING (EXISTS (
  SELECT 1 FROM mt_ledgers l
  WHERE l.id = mt_ledger_accounts.ledger_id
  AND (has_deal_role(auth.uid(), l.deal_id, 'deal_admin') OR
       has_deal_role(auth.uid(), l.deal_id, 'finance'))
));

-- Trigger for updated_at
CREATE TRIGGER update_mt_ledgers_updated_at
BEFORE UPDATE ON public.mt_ledgers
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_mt_ledger_accounts_updated_at
BEFORE UPDATE ON public.mt_ledger_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();