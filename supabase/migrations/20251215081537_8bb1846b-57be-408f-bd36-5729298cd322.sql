-- Phase 1: VDR Integration Tables
CREATE TABLE public.vdr_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id),
  provider TEXT NOT NULL CHECK (provider IN ('datasite', 'intralinks')),
  project_id TEXT NOT NULL,
  api_key_encrypted TEXT,
  webhook_secret TEXT,
  last_sync_at TIMESTAMPTZ,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'error')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.vdr_document_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id UUID REFERENCES vdr_connections(id),
  vdr_document_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  file_name TEXT,
  file_path TEXT,
  processed BOOLEAN DEFAULT false,
  pivt_document_id UUID REFERENCES deal_documents(id),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Phase 1: Carta Tax Routing Fields
ALTER TABLE public.recipients ADD COLUMN IF NOT EXISTS employment_type TEXT CHECK (employment_type IN ('employee', 'investor', 'advisor', 'entity'));
ALTER TABLE public.recipients ADD COLUMN IF NOT EXISTS tax_treatment TEXT CHECK (tax_treatment IN ('w2_payroll', '1099_paying_agent', 'entity_wire', 'foreign_withholding'));
ALTER TABLE public.recipients ADD COLUMN IF NOT EXISTS payroll_provider_id TEXT;

-- Phase 3: Ironclad Integration Fields
ALTER TABLE public.closing_conditions ADD COLUMN IF NOT EXISTS ironclad_field_id TEXT;
ALTER TABLE public.closing_conditions ADD COLUMN IF NOT EXISTS ironclad_contract_id TEXT;
ALTER TABLE public.closing_conditions ADD COLUMN IF NOT EXISTS auto_synced BOOLEAN DEFAULT false;

-- Phase 3: Quarantined Payments Table
CREATE TABLE public.quarantined_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES deals(id),
  recipient_id UUID REFERENCES recipients(id),
  amount NUMERIC NOT NULL,
  reason TEXT NOT NULL,
  screening_result_id UUID REFERENCES ofac_screening_results(id),
  status TEXT DEFAULT 'quarantined' CHECK (status IN ('quarantined', 'released', 'permanently_blocked')),
  released_at TIMESTAMPTZ,
  released_by UUID,
  release_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.vdr_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vdr_document_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quarantined_payments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for VDR
CREATE POLICY "Deal admins can manage VDR connections" ON public.vdr_connections
  FOR ALL USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR 
    has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role)
  );

CREATE POLICY "Users can view VDR connections for their deals" ON public.vdr_connections
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = vdr_connections.deal_id)
  );

CREATE POLICY "Deal admins can manage VDR events" ON public.vdr_document_events
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM vdr_connections vc 
      WHERE vc.id = vdr_document_events.connection_id 
      AND (has_deal_role(auth.uid(), vc.deal_id, 'deal_admin'::app_role) OR has_deal_role(auth.uid(), vc.deal_id, 'legal_buyer'::app_role))
    )
  );

CREATE POLICY "Users can view VDR events for their deals" ON public.vdr_document_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM vdr_connections vc 
      JOIN user_roles ur ON ur.deal_id = vc.deal_id
      WHERE vc.id = vdr_document_events.connection_id AND ur.user_id = auth.uid()
    )
  );

-- RLS Policies for Quarantined Payments
CREATE POLICY "Compliance can manage quarantined payments" ON public.quarantined_payments
  FOR ALL USING (
    has_role(auth.uid(), 'compliance'::app_role) OR 
    has_role(auth.uid(), 'deal_admin'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role)
  );

CREATE POLICY "Users can view quarantined payments for their deals" ON public.quarantined_payments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_roles.user_id = auth.uid() AND user_roles.deal_id = quarantined_payments.deal_id)
  );