-- Conflict detection results
CREATE TABLE public.detected_conflicts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id),
  conflict_type TEXT NOT NULL, -- 'shared_bank_account' | 'email_domain_match' | 'cross_deal_recipient' | 'related_party'
  severity TEXT NOT NULL, -- 'critical' | 'high' | 'medium' | 'low'
  entity_a_type TEXT,
  entity_a_id UUID,
  entity_b_type TEXT,
  entity_b_id UUID,
  description TEXT,
  evidence JSONB DEFAULT '{}',
  status TEXT DEFAULT 'open', -- 'open' | 'resolved' | 'dismissed'
  resolved_by UUID REFERENCES profiles(id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.detected_conflicts ENABLE ROW LEVEL SECURITY;

-- RLS policies for detected_conflicts
CREATE POLICY "Compliance can manage conflicts" ON public.detected_conflicts
  FOR ALL USING (
    has_role(auth.uid(), 'compliance'::app_role) OR 
    has_role(auth.uid(), 'deal_admin'::app_role)
  );

CREATE POLICY "Users can view conflicts for their deals" ON public.detected_conflicts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND user_roles.deal_id = detected_conflicts.deal_id
    )
  );

-- Entity resolution matches
CREATE TABLE public.entity_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL, -- 'recipient' | 'party'
  entity_a_id UUID NOT NULL,
  entity_b_id UUID NOT NULL,
  confidence_score NUMERIC NOT NULL,
  match_evidence JSONB DEFAULT '{}',
  status TEXT DEFAULT 'pending', -- 'pending' | 'merged' | 'not_match'
  merged_to_id UUID,
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.entity_matches ENABLE ROW LEVEL SECURITY;

-- RLS policies for entity_matches
CREATE POLICY "Admins can manage entity matches" ON public.entity_matches
  FOR ALL USING (
    has_role(auth.uid(), 'deal_admin'::app_role) OR 
    has_role(auth.uid(), 'compliance'::app_role)
  );

CREATE POLICY "Users can view entity matches" ON public.entity_matches
  FOR SELECT USING (true);

-- Fraud scores for recipients
ALTER TABLE public.recipients ADD COLUMN IF NOT EXISTS fraud_score NUMERIC DEFAULT 0;
ALTER TABLE public.recipients ADD COLUMN IF NOT EXISTS fraud_score_factors JSONB DEFAULT '[]';
ALTER TABLE public.recipients ADD COLUMN IF NOT EXISTS fraud_score_updated_at TIMESTAMPTZ;

-- Payment workflows need fraud score tracking
ALTER TABLE public.payment_workflows ADD COLUMN IF NOT EXISTS fraud_score NUMERIC DEFAULT 0;
ALTER TABLE public.payment_workflows ADD COLUMN IF NOT EXISTS fraud_check_passed BOOLEAN DEFAULT false;
ALTER TABLE public.payment_workflows ADD COLUMN IF NOT EXISTS fraud_check_at TIMESTAMPTZ;