-- ============================================
-- PIVT Cryptographic Audit Trail
-- Immutability enforcement via triggers
-- ============================================

-- Add canonical_json column if not exists
ALTER TABLE audit_events 
ADD COLUMN IF NOT EXISTS canonical_json TEXT;

-- Create chain_attestations table for external witnessing
CREATE TABLE IF NOT EXISTS chain_attestations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id),
  attestation_type TEXT NOT NULL, -- 'internal_verification', 'rfc3161_timestamp', 'external_witness'
  chain_root_hash TEXT NOT NULL,
  chain_length INTEGER NOT NULL,
  attestation_data JSONB NOT NULL DEFAULT '{}',
  external_reference TEXT, -- URL or reference to external timestamp/witness
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for attestation lookups
CREATE INDEX IF NOT EXISTS idx_attestations_deal ON chain_attestations(deal_id);
CREATE INDEX IF NOT EXISTS idx_attestations_type ON chain_attestations(attestation_type);

-- ============================================
-- Immutability Triggers
-- ============================================

-- Function to prevent modification of audit events
CREATE OR REPLACE FUNCTION prevent_audit_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit events are immutable and cannot be modified. Event ID: %', OLD.id;
END;
$$ LANGUAGE plpgsql;

-- Function to prevent deletion of audit events (except by retention service)
CREATE OR REPLACE FUNCTION prevent_audit_deletion()
RETURNS TRIGGER AS $$
DECLARE
  retention_mode BOOLEAN;
BEGIN
  -- Check if called by retention service (via session variable)
  retention_mode := COALESCE(current_setting('pivt.retention_mode', true)::boolean, false);
  
  IF NOT retention_mode THEN
    RAISE EXCEPTION 'Audit events cannot be deleted. Event ID: %. Use retention service for compliance-approved deletion.', OLD.id;
  END IF;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS audit_no_update ON audit_events;
DROP TRIGGER IF EXISTS audit_no_delete ON audit_events;

-- Create immutability triggers
CREATE TRIGGER audit_no_update
  BEFORE UPDATE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();

CREATE TRIGGER audit_no_delete
  BEFORE DELETE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_deletion();

-- ============================================
-- Indexes for Performance
-- ============================================

-- Index for chain traversal
CREATE INDEX IF NOT EXISTS idx_audit_deal_sequence 
ON audit_events(deal_id, sequence_number);

-- Index for hash lookups
CREATE INDEX IF NOT EXISTS idx_audit_hash 
ON audit_events(hash);

-- Index for previous hash lookups (for chain verification)
CREATE INDEX IF NOT EXISTS idx_audit_previous_hash 
ON audit_events(previous_hash);

-- Index for event type filtering
CREATE INDEX IF NOT EXISTS idx_audit_event_type 
ON audit_events(event_type);

-- Index for entity lookups
CREATE INDEX IF NOT EXISTS idx_audit_entity 
ON audit_events(entity_type, entity_id);

-- ============================================
-- Sequence Enforcement
-- ============================================

-- Function to enforce sequential sequence numbers
CREATE OR REPLACE FUNCTION enforce_audit_sequence()
RETURNS TRIGGER AS $$
DECLARE
  max_sequence INTEGER;
BEGIN
  -- Get current max sequence for this deal
  SELECT COALESCE(MAX(sequence_number), 0) INTO max_sequence
  FROM audit_events
  WHERE deal_id = NEW.deal_id;
  
  -- Verify new sequence is exactly max + 1
  IF NEW.sequence_number != max_sequence + 1 THEN
    RAISE EXCEPTION 'Invalid sequence number. Expected %, got %', max_sequence + 1, NEW.sequence_number;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS audit_sequence_check ON audit_events;

-- Create sequence enforcement trigger
CREATE TRIGGER audit_sequence_check
  BEFORE INSERT ON audit_events
  FOR EACH ROW EXECUTE FUNCTION enforce_audit_sequence();

-- ============================================
-- Comments
-- ============================================

COMMENT ON TABLE audit_events IS 'Immutable, cryptographically-linked audit trail for compliance';
COMMENT ON TABLE chain_attestations IS 'External attestations and timestamps for audit chain verification';
COMMENT ON TRIGGER audit_no_update ON audit_events IS 'Prevents any modification to audit events';
COMMENT ON TRIGGER audit_no_delete ON audit_events IS 'Prevents deletion except via retention service';
COMMENT ON TRIGGER audit_sequence_check ON audit_events IS 'Enforces sequential sequence numbers per deal';
