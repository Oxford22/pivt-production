
-- Phase 2: PE Firm Tables (continuing from partial migration)
CREATE TABLE IF NOT EXISTS public.portfolio_companies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name TEXT NOT NULL,
  deal_id UUID REFERENCES public.deals(id),
  acquisition_date DATE,
  investment_amount NUMERIC,
  ownership_percentage NUMERIC,
  sector TEXT,
  status TEXT DEFAULT 'active',
  exit_date DATE,
  exit_value NUMERIC,
  irr NUMERIC,
  moic NUMERIC,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.entity_hierarchy (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  parent_entity_id UUID,
  child_entity_id UUID NOT NULL,
  relationship_type TEXT DEFAULT 'subsidiary',
  ownership_percentage NUMERIC DEFAULT 100,
  effective_date DATE,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cash_flow_projections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  projection_date DATE NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  amount NUMERIC NOT NULL,
  probability NUMERIC DEFAULT 100,
  source_type TEXT,
  source_id UUID,
  lp_reportable BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.esg_scores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  portfolio_company_id UUID,
  environmental_score NUMERIC,
  social_score NUMERIC,
  governance_score NUMERIC,
  overall_score NUMERIC,
  assessment_date DATE,
  assessor TEXT,
  methodology TEXT,
  key_findings JSONB DEFAULT '[]',
  improvement_areas JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accounting_sync_status (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID REFERENCES public.deals(id),
  provider TEXT NOT NULL,
  sync_type TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  records_synced INTEGER DEFAULT 0,
  last_sync_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.docusign_envelopes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  envelope_id TEXT NOT NULL,
  status TEXT DEFAULT 'created',
  subject TEXT,
  message TEXT,
  documents JSONB DEFAULT '[]',
  recipients JSONB DEFAULT '[]',
  sent_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  voided_at TIMESTAMP WITH TIME ZONE,
  webhook_events JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add version control to deal_documents (ignore if exists)
ALTER TABLE public.deal_documents ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1;
ALTER TABLE public.deal_documents ADD COLUMN IF NOT EXISTS parent_document_id UUID;
ALTER TABLE public.deal_documents ADD COLUMN IF NOT EXISTS diff_summary TEXT;

-- Enable RLS on all new tables
ALTER TABLE public.portfolio_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entity_hierarchy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_flow_projections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.esg_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounting_sync_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.docusign_envelopes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for new tables
CREATE POLICY "Deal admins can manage portfolio companies" ON public.portfolio_companies FOR ALL 
USING (has_role(auth.uid(), 'deal_admin'));

CREATE POLICY "Users can view portfolio companies" ON public.portfolio_companies FOR SELECT 
USING (deal_id IS NULL OR EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = portfolio_companies.deal_id));

CREATE POLICY "Deal admins can manage entity hierarchy" ON public.entity_hierarchy FOR ALL 
USING (has_role(auth.uid(), 'deal_admin'));

CREATE POLICY "Users can view entity hierarchy" ON public.entity_hierarchy FOR SELECT USING (true);

CREATE POLICY "Deal staff can manage cash flow projections" ON public.cash_flow_projections FOR ALL 
USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

CREATE POLICY "Users can view cash flow projections" ON public.cash_flow_projections FOR SELECT 
USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = cash_flow_projections.deal_id));

CREATE POLICY "Deal staff can manage ESG scores" ON public.esg_scores FOR ALL 
USING (deal_id IS NULL OR has_deal_role(auth.uid(), deal_id, 'deal_admin'));

CREATE POLICY "Users can view ESG scores" ON public.esg_scores FOR SELECT 
USING (deal_id IS NULL OR EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = esg_scores.deal_id));

CREATE POLICY "Users can manage accounting sync" ON public.accounting_sync_status FOR ALL 
USING (deal_id IS NULL OR has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

CREATE POLICY "Users can view accounting sync" ON public.accounting_sync_status FOR SELECT 
USING (deal_id IS NULL OR EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = accounting_sync_status.deal_id));

CREATE POLICY "Deal staff can manage docusign envelopes" ON public.docusign_envelopes FOR ALL 
USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'legal_buyer') OR has_deal_role(auth.uid(), deal_id, 'legal_seller'));

CREATE POLICY "Users can view docusign envelopes" ON public.docusign_envelopes FOR SELECT 
USING (EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = docusign_envelopes.deal_id));
