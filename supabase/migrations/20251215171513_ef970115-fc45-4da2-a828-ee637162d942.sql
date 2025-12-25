
-- Closing predictions table
CREATE TABLE IF NOT EXISTS public.closing_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  predicted_close_date DATE,
  confidence_interval_days INTEGER,
  critical_path JSONB,
  bottleneck_conditions JSONB,
  risk_factors JSONB,
  ml_model_version TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Document comparisons table
CREATE TABLE IF NOT EXISTS public.document_comparisons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_a_id UUID REFERENCES deal_documents(id) ON DELETE CASCADE,
  document_b_id UUID REFERENCES deal_documents(id) ON DELETE CASCADE,
  comparison_type TEXT NOT NULL, -- 'version' | 'cross_document'
  material_changes JSONB,
  semantic_diff JSONB,
  risk_level TEXT, -- 'low' | 'medium' | 'high' | 'critical'
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Network intelligence - entity connections across deals
CREATE TABLE IF NOT EXISTS public.entity_network (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL, -- 'recipient' | 'party' | 'bank_account'
  entity_id UUID NOT NULL,
  connected_entity_type TEXT NOT NULL,
  connected_entity_id UUID NOT NULL,
  connection_type TEXT NOT NULL, -- 'same_person' | 'same_company' | 'shared_bank' | 'family' | 'corporate'
  connection_strength NUMERIC DEFAULT 0,
  evidence JSONB,
  deal_ids UUID[],
  discovered_at TIMESTAMPTZ DEFAULT now(),
  verified_by UUID REFERENCES profiles(id),
  verified_at TIMESTAMPTZ
);

-- Wire monitoring events
CREATE TABLE IF NOT EXISTS public.wire_monitoring_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID REFERENCES payments(id),
  deal_id UUID REFERENCES deals(id),
  event_type TEXT NOT NULL, -- 'initiated' | 'pending' | 'confirmed' | 'returned' | 'rejected' | 'anomaly'
  event_data JSONB,
  anomaly_score NUMERIC,
  anomaly_factors JSONB,
  requires_action BOOLEAN DEFAULT false,
  action_taken TEXT,
  action_taken_by UUID REFERENCES profiles(id),
  action_taken_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Regulatory alerts
CREATE TABLE IF NOT EXISTS public.regulatory_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL, -- 'recipient' | 'party'
  entity_id UUID NOT NULL,
  deal_id UUID REFERENCES deals(id),
  alert_type TEXT NOT NULL, -- 'ofac' | 'pep' | 'adverse_media' | 'sanctions'
  alert_source TEXT,
  alert_data JSONB,
  severity TEXT NOT NULL, -- 'low' | 'medium' | 'high' | 'critical'
  status TEXT DEFAULT 'pending', -- 'pending' | 'reviewed' | 'cleared' | 'escalated' | 'quarantined'
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  auto_quarantined BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Compliance remediation actions
CREATE TABLE IF NOT EXISTS public.compliance_remediations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  remediation_type TEXT NOT NULL, -- 'kyc_reverification' | 'document_request' | 'bank_verification' | 'tax_form_request'
  trigger_reason TEXT,
  auto_triggered BOOLEAN DEFAULT false,
  action_data JSONB,
  status TEXT DEFAULT 'pending', -- 'pending' | 'sent' | 'completed' | 'failed' | 'expired'
  sent_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- LP performance tracking
CREATE TABLE IF NOT EXISTS public.lp_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id),
  fund_id TEXT,
  vintage_year INTEGER,
  sector TEXT,
  geography TEXT,
  invested_capital NUMERIC,
  realized_value NUMERIC,
  unrealized_value NUMERIC,
  irr NUMERIC,
  moic NUMERIC,
  dpi NUMERIC,
  tvpi NUMERIC,
  origination_channel TEXT,
  performance_quartile INTEGER, -- 1-4
  calculated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Simulation scenarios
CREATE TABLE IF NOT EXISTS public.simulation_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id),
  scenario_name TEXT NOT NULL,
  scenario_type TEXT NOT NULL, -- 'price_change' | 'escrow_claim' | 'regulatory_flag' | 'timeline_delay'
  input_parameters JSONB NOT NULL,
  output_results JSONB,
  waterfall_impact JSONB,
  recipient_impacts JSONB,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Autonomous workflow runs
CREATE TABLE IF NOT EXISTS public.autonomous_workflow_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id),
  workflow_type TEXT NOT NULL, -- 'closing_monitor' | 'compliance_check' | 'payment_execution' | 'document_processing'
  trigger_type TEXT NOT NULL, -- 'automatic' | 'manual' | 'scheduled'
  trigger_condition JSONB,
  actions_taken JSONB,
  status TEXT DEFAULT 'running', -- 'running' | 'completed' | 'failed' | 'awaiting_approval'
  requires_human_approval BOOLEAN DEFAULT false,
  approved_by UUID REFERENCES profiles(id),
  approved_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.closing_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entity_network ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wire_monitoring_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regulatory_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_remediations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lp_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.autonomous_workflow_runs ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Allow authenticated users to view their deal data
CREATE POLICY "Users can view closing predictions for their deals" ON public.closing_predictions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.deal_id = closing_predictions.deal_id)
  );

CREATE POLICY "Users can view document comparisons for their deals" ON public.document_comparisons
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM deal_documents dd 
      JOIN user_roles ur ON ur.deal_id = dd.deal_id 
      WHERE ur.user_id = auth.uid() AND (dd.id = document_comparisons.document_a_id OR dd.id = document_comparisons.document_b_id)
    )
  );

CREATE POLICY "Users can view entity network" ON public.entity_network
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can view wire monitoring events for their deals" ON public.wire_monitoring_events
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.deal_id = wire_monitoring_events.deal_id)
  );

CREATE POLICY "Users can view regulatory alerts for their deals" ON public.regulatory_alerts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.deal_id = regulatory_alerts.deal_id)
  );

CREATE POLICY "Users can view compliance remediations for their deals" ON public.compliance_remediations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.deal_id = compliance_remediations.deal_id)
  );

CREATE POLICY "Users can view LP performance for their deals" ON public.lp_performance
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.deal_id = lp_performance.deal_id)
  );

CREATE POLICY "Users can view simulation scenarios for their deals" ON public.simulation_scenarios
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.deal_id = simulation_scenarios.deal_id)
  );

CREATE POLICY "Users can view autonomous workflow runs for their deals" ON public.autonomous_workflow_runs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.deal_id = autonomous_workflow_runs.deal_id)
  );

-- Insert policies for service role operations
CREATE POLICY "Service can insert closing predictions" ON public.closing_predictions FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can insert document comparisons" ON public.document_comparisons FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can insert entity network" ON public.entity_network FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can insert wire monitoring events" ON public.wire_monitoring_events FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can insert regulatory alerts" ON public.regulatory_alerts FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can insert compliance remediations" ON public.compliance_remediations FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can insert LP performance" ON public.lp_performance FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can insert simulation scenarios" ON public.simulation_scenarios FOR INSERT WITH CHECK (true);
CREATE POLICY "Service can insert autonomous workflow runs" ON public.autonomous_workflow_runs FOR INSERT WITH CHECK (true);

-- Update policies
CREATE POLICY "Users can update regulatory alerts for their deals" ON public.regulatory_alerts
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.deal_id = regulatory_alerts.deal_id)
  );

CREATE POLICY "Users can update compliance remediations for their deals" ON public.compliance_remediations
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.deal_id = compliance_remediations.deal_id)
  );

CREATE POLICY "Users can update autonomous workflow runs for their deals" ON public.autonomous_workflow_runs
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.deal_id = autonomous_workflow_runs.deal_id)
  );

-- Indexes for performance
CREATE INDEX idx_closing_predictions_deal ON closing_predictions(deal_id);
CREATE INDEX idx_document_comparisons_docs ON document_comparisons(document_a_id, document_b_id);
CREATE INDEX idx_entity_network_entity ON entity_network(entity_type, entity_id);
CREATE INDEX idx_wire_monitoring_deal ON wire_monitoring_events(deal_id);
CREATE INDEX idx_regulatory_alerts_entity ON regulatory_alerts(entity_type, entity_id);
CREATE INDEX idx_compliance_remediations_deal ON compliance_remediations(deal_id);
CREATE INDEX idx_lp_performance_deal ON lp_performance(deal_id);
CREATE INDEX idx_simulation_scenarios_deal ON simulation_scenarios(deal_id);
CREATE INDEX idx_autonomous_workflow_runs_deal ON autonomous_workflow_runs(deal_id);
