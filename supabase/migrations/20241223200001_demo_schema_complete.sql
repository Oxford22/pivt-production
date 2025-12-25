-- PIVT Demo Schema Migration
-- Adds all missing tables and columns required for the demo MVP

-- 1. Add missing columns to deals table
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'description') THEN
    ALTER TABLE deals ADD COLUMN description TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'escrow_amount') THEN
    ALTER TABLE deals ADD COLUMN escrow_amount NUMERIC DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'phase') THEN
    ALTER TABLE deals ADD COLUMN phase TEXT DEFAULT 'setup';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'phase_progress') THEN
    ALTER TABLE deals ADD COLUMN phase_progress INTEGER DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'readiness_score') THEN
    ALTER TABLE deals ADD COLUMN readiness_score INTEGER DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'open_discrepancies_count') THEN
    ALTER TABLE deals ADD COLUMN open_discrepancies_count INTEGER DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'total_financial_risk') THEN
    ALTER TABLE deals ADD COLUMN total_financial_risk NUMERIC DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'is_demo') THEN
    ALTER TABLE deals ADD COLUMN is_demo BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'last_analysis_at') THEN
    ALTER TABLE deals ADD COLUMN last_analysis_at TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'net_disbursement') THEN
    ALTER TABLE deals ADD COLUMN net_disbursement NUMERIC DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'estimated_delay_days') THEN
    ALTER TABLE deals ADD COLUMN estimated_delay_days NUMERIC DEFAULT 0;
  END IF;
END $$;

-- 2. Add missing columns to recipients table
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'legal_name') THEN
    ALTER TABLE recipients ADD COLUMN legal_name TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'entity_type') THEN
    ALTER TABLE recipients ADD COLUMN entity_type TEXT DEFAULT 'individual';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'role') THEN
    ALTER TABLE recipients ADD COLUMN role TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'ownership_percentage') THEN
    ALTER TABLE recipients ADD COLUMN ownership_percentage NUMERIC;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'share_count') THEN
    ALTER TABLE recipients ADD COLUMN share_count INTEGER DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'gross_payment') THEN
    ALTER TABLE recipients ADD COLUMN gross_payment NUMERIC;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'escrow_holdback') THEN
    ALTER TABLE recipients ADD COLUMN escrow_holdback NUMERIC DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'tax_withholding') THEN
    ALTER TABLE recipients ADD COLUMN tax_withholding NUMERIC DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'net_payment') THEN
    ALTER TABLE recipients ADD COLUMN net_payment NUMERIC;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'verification_status') THEN
    ALTER TABLE recipients ADD COLUMN verification_status JSONB DEFAULT '{"identity": "pending", "bank": "pending", "sanctions": "pending", "documents": "pending"}'::jsonb;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'is_demo') THEN
    ALTER TABLE recipients ADD COLUMN is_demo BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'bank_status') THEN
    ALTER TABLE recipients ADD COLUMN bank_status TEXT DEFAULT 'pending';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'sanctions_status') THEN
    ALTER TABLE recipients ADD COLUMN sanctions_status TEXT DEFAULT 'pending';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'documents_status') THEN
    ALTER TABLE recipients ADD COLUMN documents_status TEXT DEFAULT 'pending';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'bank_name') THEN
    ALTER TABLE recipients ADD COLUMN bank_name TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'account_holder') THEN
    ALTER TABLE recipients ADD COLUMN account_holder TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'routing_number') THEN
    ALTER TABLE recipients ADD COLUMN routing_number TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'account_number') THEN
    ALTER TABLE recipients ADD COLUMN account_number TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipients' AND column_name = 'account_type') THEN
    ALTER TABLE recipients ADD COLUMN account_type TEXT DEFAULT 'checking';
  END IF;
END $$;

-- 3. Add missing columns to deal_documents table
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_documents' AND column_name = 'document_type_confidence') THEN
    ALTER TABLE deal_documents ADD COLUMN document_type_confidence NUMERIC DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_documents' AND column_name = 'processing_status') THEN
    ALTER TABLE deal_documents ADD COLUMN processing_status TEXT DEFAULT 'pending';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_documents' AND column_name = 'is_demo') THEN
    ALTER TABLE deal_documents ADD COLUMN is_demo BOOLEAN DEFAULT false;
  END IF;
END $$;

-- 4. Create document_extractions table
CREATE TABLE IF NOT EXISTS document_extractions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID,
  deal_id UUID,
  document_type TEXT NOT NULL,
  extracted_data JSONB NOT NULL DEFAULT '{}',
  extraction_model TEXT DEFAULT 'gemini-2.0-flash',
  overall_confidence NUMERIC DEFAULT 0,
  field_confidences JSONB DEFAULT '{}',
  status TEXT DEFAULT 'pending',
  error_message TEXT,
  is_demo BOOLEAN DEFAULT false,
  extracted_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_document_extractions_document_id ON document_extractions(document_id);
CREATE INDEX IF NOT EXISTS idx_document_extractions_deal_id ON document_extractions(deal_id);
CREATE INDEX IF NOT EXISTS idx_document_extractions_is_demo ON document_extractions(is_demo);

-- 5. Add missing columns to deal_discrepancies table
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_discrepancies' AND column_name = 'discrepancy_hash') THEN
    ALTER TABLE deal_discrepancies ADD COLUMN discrepancy_hash TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_discrepancies' AND column_name = 'source1') THEN
    ALTER TABLE deal_discrepancies ADD COLUMN source1 JSONB;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_discrepancies' AND column_name = 'source2') THEN
    ALTER TABLE deal_discrepancies ADD COLUMN source2 JSONB;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_discrepancies' AND column_name = 'impact') THEN
    ALTER TABLE deal_discrepancies ADD COLUMN impact TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_discrepancies' AND column_name = 'financial_impact') THEN
    ALTER TABLE deal_discrepancies ADD COLUMN financial_impact NUMERIC DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_discrepancies' AND column_name = 'resolution') THEN
    ALTER TABLE deal_discrepancies ADD COLUMN resolution JSONB;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_discrepancies' AND column_name = 'is_demo') THEN
    ALTER TABLE deal_discrepancies ADD COLUMN is_demo BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_discrepancies' AND column_name = 'entity_name') THEN
    ALTER TABLE deal_discrepancies ADD COLUMN entity_name TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_discrepancies' AND column_name = 'suggested_resolution') THEN
    ALTER TABLE deal_discrepancies ADD COLUMN suggested_resolution TEXT;
  END IF;
END $$;

-- 6. Add missing columns to audit_log table
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'sequence_number') THEN
    ALTER TABLE audit_log ADD COLUMN sequence_number BIGSERIAL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'event_category') THEN
    ALTER TABLE audit_log ADD COLUMN event_category TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'actor_type') THEN
    ALTER TABLE audit_log ADD COLUMN actor_type TEXT DEFAULT 'user';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'actor_name') THEN
    ALTER TABLE audit_log ADD COLUMN actor_name TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'actor_email') THEN
    ALTER TABLE audit_log ADD COLUMN actor_email TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'previous_state') THEN
    ALTER TABLE audit_log ADD COLUMN previous_state JSONB;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'new_state') THEN
    ALTER TABLE audit_log ADD COLUMN new_state JSONB;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'entry_hash') THEN
    ALTER TABLE audit_log ADD COLUMN entry_hash TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'previous_hash') THEN
    ALTER TABLE audit_log ADD COLUMN previous_hash TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'is_demo') THEN
    ALTER TABLE audit_log ADD COLUMN is_demo BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'entity_type') THEN
    ALTER TABLE audit_log ADD COLUMN entity_type TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'entity_id') THEN
    ALTER TABLE audit_log ADD COLUMN entity_id TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_log' AND column_name = 'entity_name') THEN
    ALTER TABLE audit_log ADD COLUMN entity_name TEXT;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_audit_log_deal_sequence ON audit_log(deal_id, sequence_number);
CREATE INDEX IF NOT EXISTS idx_audit_log_is_demo ON audit_log(is_demo);

-- 7. Create pipeline_state table
CREATE TABLE IF NOT EXISTS pipeline_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID,
  deal_id UUID,
  stage TEXT NOT NULL DEFAULT 'ingested',
  stage_started_at TIMESTAMPTZ DEFAULT NOW(),
  stage_completed_at TIMESTAMPTZ,
  stage_metadata JSONB DEFAULT '{}',
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  is_demo BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pipeline_state_document_id ON pipeline_state(document_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_state_deal_id ON pipeline_state(deal_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_state_is_demo ON pipeline_state(is_demo);

-- 8. Add missing columns to notifications table
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'priority') THEN
    ALTER TABLE notifications ADD COLUMN priority TEXT DEFAULT 'normal';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'is_demo') THEN
    ALTER TABLE notifications ADD COLUMN is_demo BOOLEAN DEFAULT false;
  END IF;
END $$;

-- 9. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_recipients_deal_id ON recipients(deal_id);
CREATE INDEX IF NOT EXISTS idx_recipients_is_demo ON recipients(is_demo);
CREATE INDEX IF NOT EXISTS idx_deal_documents_deal_id ON deal_documents(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_documents_is_demo ON deal_documents(is_demo);
CREATE INDEX IF NOT EXISTS idx_deal_discrepancies_deal_id ON deal_discrepancies(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_discrepancies_is_demo ON deal_discrepancies(is_demo);
CREATE INDEX IF NOT EXISTS idx_deals_is_demo ON deals(is_demo);
