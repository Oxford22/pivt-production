-- Document requirements by deal type (seeded with M&A defaults)
CREATE TABLE IF NOT EXISTS document_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_type text NOT NULL,
  document_type text NOT NULL,
  is_required boolean DEFAULT true,
  default_responsible_role text,
  typical_days_to_obtain integer DEFAULT 5,
  priority integer DEFAULT 1,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Document requests tracking
CREATE TABLE IF NOT EXISTS document_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid REFERENCES deals(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  requested_from_email text NOT NULL,
  requested_from_name text,
  requested_by uuid REFERENCES profiles(id),
  status text DEFAULT 'pending',
  reminder_count integer DEFAULT 0,
  last_reminder_at timestamptz,
  next_reminder_at timestamptz,
  received_document_id uuid REFERENCES deal_documents(id),
  request_message text,
  escalation_level integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Semantic verification results
CREATE TABLE IF NOT EXISTS semantic_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid REFERENCES deals(id) ON DELETE CASCADE,
  verification_type text NOT NULL,
  source_document_id uuid REFERENCES deal_documents(id),
  target_document_id uuid REFERENCES deal_documents(id),
  source_entity text,
  target_entity text,
  match_confidence numeric,
  status text DEFAULT 'pending',
  resolution jsonb,
  evidence jsonb,
  auto_resolved boolean DEFAULT false,
  resolved_by uuid REFERENCES profiles(id),
  resolved_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Add intelligence metadata to deal_documents
ALTER TABLE deal_documents ADD COLUMN IF NOT EXISTS extraction_methods jsonb;
ALTER TABLE deal_documents ADD COLUMN IF NOT EXISTS field_confidence_map jsonb;
ALTER TABLE deal_documents ADD COLUMN IF NOT EXISTS alternative_extractions jsonb;
ALTER TABLE deal_documents ADD COLUMN IF NOT EXISTS intelligence_processed_at timestamptz;

-- Add classification to VDR events
ALTER TABLE vdr_document_events ADD COLUMN IF NOT EXISTS classification_result jsonb;
ALTER TABLE vdr_document_events ADD COLUMN IF NOT EXISTS is_new_version boolean DEFAULT false;
ALTER TABLE vdr_document_events ADD COLUMN IF NOT EXISTS previous_version_id uuid;
ALTER TABLE vdr_document_events ADD COLUMN IF NOT EXISTS completeness_impact numeric;

-- Enable RLS
ALTER TABLE document_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE semantic_verifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for document_requirements (read-only for all authenticated)
CREATE POLICY "Anyone can view document requirements"
ON document_requirements FOR SELECT
USING (true);

-- RLS Policies for document_requests
CREATE POLICY "Users can view document requests for their deals"
ON document_requests FOR SELECT
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid() AND ur.deal_id = document_requests.deal_id
));

CREATE POLICY "Users can create document requests for their deals"
ON document_requests FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid() AND ur.deal_id = document_requests.deal_id
));

CREATE POLICY "Users can update document requests for their deals"
ON document_requests FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid() AND ur.deal_id = document_requests.deal_id
));

-- RLS Policies for semantic_verifications
CREATE POLICY "Users can view semantic verifications for their deals"
ON semantic_verifications FOR SELECT
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid() AND ur.deal_id = semantic_verifications.deal_id
));

CREATE POLICY "Service can insert semantic verifications"
ON semantic_verifications FOR INSERT
WITH CHECK (true);

CREATE POLICY "Users can update semantic verifications for their deals"
ON semantic_verifications FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid() AND ur.deal_id = semantic_verifications.deal_id
));

-- Seed default document requirements for M&A deals
INSERT INTO document_requirements (deal_type, document_type, is_required, default_responsible_role, typical_days_to_obtain, priority, description) VALUES
('stock_purchase', 'spa', true, 'seller_counsel', 14, 1, 'Stock Purchase Agreement - the primary deal document'),
('stock_purchase', 'payout_schedule', true, 'seller_counsel', 7, 1, 'Payout Schedule / Funds Flow Memo with recipient details'),
('stock_purchase', 'wire_instructions', true, 'recipients', 5, 1, 'Wire instructions for all recipients'),
('stock_purchase', 'cap_table', true, 'seller', 3, 1, 'Current capitalization table'),
('stock_purchase', 'escrow_agreement', true, 'escrow_agent', 10, 2, 'Escrow Agreement for holdback'),
('stock_purchase', 'tax_schedule', true, 'seller_counsel', 7, 2, 'Tax withholding schedule'),
('stock_purchase', 'closing_statement', true, 'seller_counsel', 3, 1, 'Final closing statement'),
('stock_purchase', 'w9_forms', true, 'recipients', 10, 2, 'W-9 forms for US recipients'),
('stock_purchase', 'w8ben_forms', false, 'recipients', 14, 2, 'W-8BEN forms for international recipients'),
('stock_purchase', 'side_letter', false, 'legal', 7, 3, 'Side letters for special arrangements'),
('asset_purchase', 'apa', true, 'seller_counsel', 14, 1, 'Asset Purchase Agreement'),
('asset_purchase', 'bill_of_sale', true, 'seller_counsel', 5, 1, 'Bill of Sale for transferred assets'),
('asset_purchase', 'assignment_agreement', true, 'seller_counsel', 7, 2, 'Assignment and Assumption Agreement'),
('merger', 'merger_agreement', true, 'seller_counsel', 14, 1, 'Merger Agreement'),
('merger', 'letter_of_transmittal', true, 'exchange_agent', 7, 1, 'Letter of Transmittal for share exchange'),
('merger', 'appraisal_rights_notice', true, 'seller_counsel', 5, 2, 'Notice of Appraisal Rights')
ON CONFLICT DO NOTHING;