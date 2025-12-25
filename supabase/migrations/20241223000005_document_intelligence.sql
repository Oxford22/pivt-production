-- ============================================================
-- PIVT Document Intelligence Pipeline Migration
-- AI-powered document processing and extraction
-- ============================================================

-- Document types enum
CREATE TYPE document_type AS ENUM (
  'stock_purchase_agreement',
  'merger_agreement',
  'cap_table',
  'payout_schedule',
  'wire_instructions',
  'w9_form',
  'w8_form',
  'government_id',
  'certificate_of_incorporation',
  'operating_agreement',
  'resolution',
  'bank_statement',
  'proof_of_address',
  'other'
);

-- Documents table
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  
  -- File metadata
  filename TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  uploaded_by UUID REFERENCES auth.users(id),
  uploaded_at TIMESTAMPTZ DEFAULT now(),
  
  -- Storage
  storage_provider TEXT NOT NULL DEFAULT 'supabase',
  storage_path TEXT NOT NULL,
  storage_url TEXT,
  
  -- Classification
  document_type document_type,
  document_type_confidence NUMERIC(5,2),
  classified_by TEXT NOT NULL DEFAULT 'user', -- 'user', 'ai'
  
  -- Processing status
  processing_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed', 'requires_review'
  processing_started_at TIMESTAMPTZ,
  processing_completed_at TIMESTAMPTZ,
  processing_error TEXT,
  processing_attempts INTEGER DEFAULT 0,
  
  -- Extraction results
  extracted_data JSONB,
  extraction_confidence NUMERIC(5,2),
  extraction_model TEXT,
  extraction_tokens_used INTEGER,
  
  -- Validation
  validation_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'valid', 'warnings', 'errors'
  validation_results JSONB DEFAULT '[]',
  
  -- Version control
  version INTEGER NOT NULL DEFAULT 1,
  previous_version_id UUID REFERENCES documents(id),
  is_current BOOLEAN DEFAULT true,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Extracted entities table
CREATE TABLE IF NOT EXISTS extracted_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  
  -- Entity details
  entity_type TEXT NOT NULL, -- 'party', 'recipient', 'amount', 'date', 'bank_account', 'address'
  entity_name TEXT,
  entity_data JSONB NOT NULL,
  
  -- Source location
  source_page INTEGER,
  source_bounding_box JSONB,
  source_text TEXT,
  
  -- Confidence
  confidence NUMERIC(5,2) NOT NULL,
  
  -- Normalization
  normalized_value JSONB,
  normalization_method TEXT,
  
  -- Linking
  linked_recipient_id UUID REFERENCES recipients(id),
  linked_bank_account_id UUID REFERENCES recipient_bank_accounts(id),
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Document discrepancies table
CREATE TABLE IF NOT EXISTS document_discrepancies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  
  -- Discrepancy type
  discrepancy_type TEXT NOT NULL, -- 'missing_recipient', 'extra_recipient', 'amount_mismatch', 'name_mismatch', 'date_mismatch'
  severity TEXT NOT NULL, -- 'info', 'warning', 'error', 'critical'
  
  -- Source documents
  source1_document_id UUID REFERENCES documents(id),
  source1_document_type document_type,
  source1_field TEXT,
  source1_value JSONB,
  source1_confidence NUMERIC(5,2),
  
  source2_document_id UUID REFERENCES documents(id),
  source2_document_type document_type,
  source2_field TEXT,
  source2_value JSONB,
  source2_confidence NUMERIC(5,2),
  
  -- Discrepancy details
  description TEXT NOT NULL,
  impact TEXT,
  suggested_resolution TEXT,
  
  -- Resolution
  status TEXT NOT NULL DEFAULT 'open', -- 'open', 'investigating', 'resolved', 'dismissed'
  resolution_type TEXT, -- 'source1_correct', 'source2_correct', 'manual_value', 'dismissed'
  resolved_value JSONB,
  resolution_justification TEXT,
  resolved_by UUID REFERENCES auth.users(id),
  resolved_at TIMESTAMPTZ,
  
  -- Audit
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Discrepancy comments
CREATE TABLE IF NOT EXISTS discrepancy_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  discrepancy_id UUID NOT NULL REFERENCES document_discrepancies(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Extraction prompts table (for AI configuration)
CREATE TABLE IF NOT EXISTS extraction_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_type document_type NOT NULL,
  prompt_name TEXT NOT NULL,
  prompt_text TEXT NOT NULL,
  output_schema JSONB NOT NULL,
  model TEXT NOT NULL DEFAULT 'gemini-1.5-pro',
  temperature NUMERIC(3,2) DEFAULT 0.1,
  is_active BOOLEAN DEFAULT true,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(document_type, prompt_name, version)
);

-- Insert default extraction prompts
INSERT INTO extraction_prompts (document_type, prompt_name, prompt_text, output_schema) VALUES
(
  'cap_table',
  'extract_cap_table',
  'Extract all equity holders from this cap table document.
For each holder, extract:
- Name (exactly as written)
- Entity type (individual, corporation, trust, etc.)
- Security type (common stock, preferred stock, options, warrants)
- Number of shares
- Ownership percentage (if shown)
- Vesting status (if applicable)
- Any notes or special conditions

Also extract:
- Total shares outstanding
- Fully diluted share count
- Option pool size
- As-of date

Return structured JSON matching the schema.',
  '{"type": "object", "properties": {"holders": {"type": "array", "items": {"type": "object", "properties": {"name": {"type": "string"}, "entity_type": {"type": "string"}, "security_type": {"type": "string"}, "shares": {"type": "number"}, "ownership_percentage": {"type": "number"}, "vesting_status": {"type": "string"}, "notes": {"type": "string"}}}}, "total_shares": {"type": "number"}, "fully_diluted_shares": {"type": "number"}, "option_pool_size": {"type": "number"}, "as_of_date": {"type": "string"}}}'
),
(
  'payout_schedule',
  'extract_payout_schedule',
  'Extract the complete payout schedule from this document.
For each recipient, extract:
- Recipient name (exactly as written)
- Gross amount
- Any holdbacks or escrow amounts
- Tax withholding amounts
- Net payment amount
- Payment method (if specified)

Also extract:
- Total deal value
- Escrow amount
- Working capital adjustment
- Indemnification holdback
- Rep & warranty insurance allocation

Return structured JSON matching the schema.',
  '{"type": "object", "properties": {"recipients": {"type": "array", "items": {"type": "object", "properties": {"name": {"type": "string"}, "gross_amount": {"type": "number"}, "holdback": {"type": "number"}, "escrow": {"type": "number"}, "tax_withholding": {"type": "number"}, "net_amount": {"type": "number"}, "payment_method": {"type": "string"}}}}, "total_deal_value": {"type": "number"}, "total_escrow": {"type": "number"}, "working_capital_adjustment": {"type": "number"}, "indemnification_holdback": {"type": "number"}}}'
),
(
  'wire_instructions',
  'extract_wire_instructions',
  'Extract wire transfer instructions:
- Account holder name
- Bank name
- Bank address
- ABA/Routing number
- Account number
- Account type
- SWIFT code (if present)
- IBAN (if present)
- Intermediary bank details (if present)
- Reference/memo instructions

Return structured JSON matching the schema.',
  '{"type": "object", "properties": {"account_holder_name": {"type": "string"}, "bank_name": {"type": "string"}, "bank_address": {"type": "object", "properties": {"line1": {"type": "string"}, "city": {"type": "string"}, "state": {"type": "string"}, "postal_code": {"type": "string"}, "country": {"type": "string"}}}, "routing_number": {"type": "string"}, "account_number": {"type": "string"}, "account_type": {"type": "string"}, "swift_code": {"type": "string"}, "iban": {"type": "string"}, "intermediary_bank": {"type": "object"}, "reference": {"type": "string"}}}'
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_documents_deal ON documents(deal_id);
CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(document_type);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(processing_status);
CREATE INDEX IF NOT EXISTS idx_documents_validation ON documents(validation_status);
CREATE INDEX IF NOT EXISTS idx_extracted_entities_document ON extracted_entities(document_id);
CREATE INDEX IF NOT EXISTS idx_extracted_entities_type ON extracted_entities(entity_type);
CREATE INDEX IF NOT EXISTS idx_document_discrepancies_deal ON document_discrepancies(deal_id);
CREATE INDEX IF NOT EXISTS idx_document_discrepancies_status ON document_discrepancies(status);
CREATE INDEX IF NOT EXISTS idx_discrepancy_comments_discrepancy ON discrepancy_comments(discrepancy_id);

-- ============================================================
-- Document Processing Triggers
-- ============================================================

-- Update timestamp on document update
CREATE OR REPLACE FUNCTION update_document_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER document_update_timestamp
  BEFORE UPDATE ON documents
  FOR EACH ROW
  EXECUTE FUNCTION update_document_timestamp();

CREATE TRIGGER discrepancy_update_timestamp
  BEFORE UPDATE ON document_discrepancies
  FOR EACH ROW
  EXECUTE FUNCTION update_document_timestamp();

-- ============================================================
-- Row-Level Security
-- ============================================================

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE extracted_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE discrepancy_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE extraction_prompts ENABLE ROW LEVEL SECURITY;

-- Documents policies
CREATE POLICY "documents_select" ON documents
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "documents_insert" ON documents
  FOR INSERT WITH CHECK (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members 
        WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager', 'member')
      )
    )
  );

CREATE POLICY "documents_update" ON documents
  FOR UPDATE USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members 
        WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager')
      )
    )
  );

-- Extracted entities policies
CREATE POLICY "extracted_entities_select" ON extracted_entities
  FOR SELECT USING (
    document_id IN (
      SELECT id FROM documents WHERE deal_id IN (
        SELECT id FROM deals WHERE organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
      )
    )
  );

-- Discrepancies policies
CREATE POLICY "discrepancies_select" ON document_discrepancies
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "discrepancies_insert" ON document_discrepancies
  FOR INSERT WITH CHECK (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members 
        WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager')
      )
    )
  );

CREATE POLICY "discrepancies_update" ON document_discrepancies
  FOR UPDATE USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members 
        WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager')
      )
    )
  );

-- Comments policies
CREATE POLICY "discrepancy_comments_select" ON discrepancy_comments
  FOR SELECT USING (
    discrepancy_id IN (
      SELECT id FROM document_discrepancies WHERE deal_id IN (
        SELECT id FROM deals WHERE organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "discrepancy_comments_insert" ON discrepancy_comments
  FOR INSERT WITH CHECK (
    discrepancy_id IN (
      SELECT id FROM document_discrepancies WHERE deal_id IN (
        SELECT id FROM deals WHERE organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
      )
    )
  );

-- Extraction prompts are readable by all authenticated users
CREATE POLICY "extraction_prompts_select" ON extraction_prompts
  FOR SELECT USING (true);

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON documents TO authenticated;
GRANT SELECT, INSERT ON extracted_entities TO authenticated;
GRANT SELECT, INSERT, UPDATE ON document_discrepancies TO authenticated;
GRANT SELECT, INSERT ON discrepancy_comments TO authenticated;
GRANT SELECT ON extraction_prompts TO authenticated;
