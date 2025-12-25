-- Intelligence insights table
CREATE TABLE IF NOT EXISTS public.deal_intelligence_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('blocker', 'warning', 'info', 'success')),
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  source_system TEXT,
  causal_chain JSONB DEFAULT '[]'::jsonb,
  affected_entities TEXT[] DEFAULT '{}',
  recommended_actions JSONB DEFAULT '[]'::jsonb,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'acknowledged', 'resolved')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ
);

-- Critical path tracking
CREATE TABLE IF NOT EXISTS public.deal_critical_path (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  blocking_entity_id UUID,
  blocking_entity_type TEXT,
  blocked_entity_id UUID,
  blocked_entity_type TEXT,
  blocker_description TEXT,
  priority INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Timeline milestones
CREATE TABLE IF NOT EXISTS public.deal_timeline_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  milestone_type TEXT NOT NULL CHECK (milestone_type IN ('document', 'payment', 'compliance', 'signature', 'closing')),
  status TEXT NOT NULL CHECK (status IN ('completed', 'in_progress', 'pending', 'blocked')),
  label TEXT NOT NULL,
  target_date DATE,
  completed_date DATE,
  party_id UUID REFERENCES parties(id),
  document_id UUID REFERENCES deal_documents(id),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Data source connections
CREATE TABLE IF NOT EXISTS public.deal_data_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK (source_type IN ('api', 'file', 'manual')),
  provider TEXT,
  name TEXT NOT NULL,
  status TEXT DEFAULT 'connected' CHECK (status IN ('connected', 'syncing', 'error', 'disconnected')),
  last_sync TIMESTAMPTZ,
  record_count INTEGER DEFAULT 0,
  credentials_id UUID REFERENCES integration_credentials(id),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.deal_intelligence_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_critical_path ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_timeline_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_data_sources ENABLE ROW LEVEL SECURITY;

-- RLS policies for deal_intelligence_insights
CREATE POLICY "Users can view insights for their deals" ON public.deal_intelligence_insights
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = deal_intelligence_insights.deal_id
  ));

CREATE POLICY "Service can insert insights" ON public.deal_intelligence_insights
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update insights for their deals" ON public.deal_intelligence_insights
  FOR UPDATE USING (EXISTS (
    SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = deal_intelligence_insights.deal_id
  ));

-- RLS policies for deal_critical_path
CREATE POLICY "Users can view critical path for their deals" ON public.deal_critical_path
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = deal_critical_path.deal_id
  ));

CREATE POLICY "Service can manage critical path" ON public.deal_critical_path
  FOR ALL USING (true) WITH CHECK (true);

-- RLS policies for deal_timeline_milestones
CREATE POLICY "Users can view milestones for their deals" ON public.deal_timeline_milestones
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = deal_timeline_milestones.deal_id
  ));

CREATE POLICY "Deal admins can manage milestones" ON public.deal_timeline_milestones
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin') OR 
    has_deal_role(auth.uid(), deal_id, 'legal_buyer') OR 
    has_deal_role(auth.uid(), deal_id, 'legal_seller')
  );

-- RLS policies for deal_data_sources
CREATE POLICY "Users can view data sources for their deals" ON public.deal_data_sources
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = deal_data_sources.deal_id
  ));

CREATE POLICY "Deal admins can manage data sources" ON public.deal_data_sources
  FOR ALL USING (has_deal_role(auth.uid(), deal_id, 'deal_admin'));

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_deal_insights_deal_id ON public.deal_intelligence_insights(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_insights_status ON public.deal_intelligence_insights(status);
CREATE INDEX IF NOT EXISTS idx_deal_insights_severity ON public.deal_intelligence_insights(severity);
CREATE INDEX IF NOT EXISTS idx_deal_critical_path_deal_id ON public.deal_critical_path(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_milestones_deal_id ON public.deal_timeline_milestones(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_data_sources_deal_id ON public.deal_data_sources(deal_id);