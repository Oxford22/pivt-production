-- ============================================================
-- PIVT Event Store Migration
-- Event-sourced deal lifecycle with immutable event logging
-- ============================================================

-- Core event store table
CREATE TABLE IF NOT EXISTS deal_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_data JSONB NOT NULL DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  sequence_number BIGSERIAL NOT NULL,
  aggregate_version INTEGER NOT NULL DEFAULT 1,
  
  -- Ensure ordering within a deal
  UNIQUE(deal_id, sequence_number)
);

-- Event type enum for validation
CREATE TYPE deal_event_type AS ENUM (
  'DEAL_CREATED',
  'DEAL_UPDATED',
  'DOCUMENT_UPLOADED',
  'DOCUMENT_PARSED',
  'DOCUMENT_VALIDATED',
  'DOCUMENT_REJECTED',
  'RECIPIENT_ADDED',
  'RECIPIENT_UPDATED',
  'RECIPIENT_REMOVED',
  'KYC_INITIATED',
  'KYC_COMPLETED',
  'KYC_FAILED',
  'KYC_EXPIRED',
  'BANK_DETAILS_SUBMITTED',
  'BANK_DETAILS_VERIFIED',
  'BANK_DETAILS_FLAGGED',
  'BANK_DETAILS_REJECTED',
  'DISCREPANCY_DETECTED',
  'DISCREPANCY_RESOLVED',
  'DISCREPANCY_DISMISSED',
  'APPROVAL_REQUESTED',
  'APPROVAL_GRANTED',
  'APPROVAL_DENIED',
  'DISBURSEMENT_INITIATED',
  'DISBURSEMENT_PENDING',
  'DISBURSEMENT_COMPLETED',
  'DISBURSEMENT_FAILED',
  'DISBURSEMENT_REVERSED',
  'PHASE_ADVANCED',
  'PHASE_REVERTED',
  'DEAL_CLOSED',
  'DEAL_CANCELLED',
  'DEAL_TERMINATED'
);

-- Materialized current state (computed from events)
CREATE TABLE IF NOT EXISTS deal_current_state (
  deal_id UUID PRIMARY KEY REFERENCES deals(id) ON DELETE CASCADE,
  current_phase TEXT NOT NULL DEFAULT 'SETUP',
  phase_entered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  total_deal_value NUMERIC(20,2),
  recipients_count INTEGER DEFAULT 0,
  verified_recipients_count INTEGER DEFAULT 0,
  pending_verifications INTEGER DEFAULT 0,
  blocked_disbursements INTEGER DEFAULT 0,
  documents_uploaded INTEGER DEFAULT 0,
  documents_validated INTEGER DEFAULT 0,
  discrepancies_open INTEGER DEFAULT 0,
  discrepancies_resolved INTEGER DEFAULT 0,
  approvals_received INTEGER DEFAULT 0,
  approvals_required INTEGER DEFAULT 0,
  disbursements_completed INTEGER DEFAULT 0,
  disbursements_total INTEGER DEFAULT 0,
  last_event_id UUID REFERENCES deal_events(id),
  last_event_type TEXT,
  aggregate_version INTEGER DEFAULT 0,
  computed_at TIMESTAMPTZ DEFAULT now(),
  
  -- State flags
  parties_configured BOOLEAN DEFAULT false,
  deal_value_set BOOLEAN DEFAULT false,
  required_documents_uploaded BOOLEAN DEFAULT false,
  all_documents_parsed BOOLEAN DEFAULT false,
  discrepancies_resolved BOOLEAN DEFAULT true,
  recipient_list_finalized BOOLEAN DEFAULT false,
  all_recipients_verified BOOLEAN DEFAULT false,
  all_bank_details_validated BOOLEAN DEFAULT false,
  all_approvals_received BOOLEAN DEFAULT false,
  signer_threshold_met BOOLEAN DEFAULT false,
  all_disbursements_initiated BOOLEAN DEFAULT false,
  all_disbursements_confirmed BOOLEAN DEFAULT false,
  funds_reconciled BOOLEAN DEFAULT false
);

-- Snapshot system for performance
CREATE TABLE IF NOT EXISTS deal_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  snapshot_data JSONB NOT NULL,
  last_event_sequence BIGINT NOT NULL,
  aggregate_version INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_deal_events_deal_id ON deal_events(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_events_type ON deal_events(event_type);
CREATE INDEX IF NOT EXISTS idx_deal_events_created_at ON deal_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_deal_events_sequence ON deal_events(deal_id, sequence_number);
CREATE INDEX IF NOT EXISTS idx_deal_snapshots_deal ON deal_snapshots(deal_id, last_event_sequence DESC);

-- Function to apply an event and update current state
CREATE OR REPLACE FUNCTION apply_deal_event(
  p_deal_id UUID,
  p_event_type TEXT,
  p_event_data JSONB,
  p_expected_version INTEGER,
  p_user_id UUID
) RETURNS JSONB AS $$
DECLARE
  v_current_version INTEGER;
  v_new_event_id UUID;
  v_sequence BIGINT;
BEGIN
  -- Get current version with lock
  SELECT aggregate_version INTO v_current_version
  FROM deal_current_state
  WHERE deal_id = p_deal_id
  FOR UPDATE;
  
  -- Handle new deals
  IF v_current_version IS NULL THEN
    v_current_version := 0;
  END IF;
  
  -- Optimistic locking check
  IF v_current_version != p_expected_version THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'CONFLICT',
      'message', 'Version mismatch - concurrent modification detected',
      'expected_version', p_expected_version,
      'actual_version', v_current_version
    );
  END IF;
  
  -- Insert the event
  INSERT INTO deal_events (deal_id, event_type, event_data, created_by, aggregate_version)
  VALUES (p_deal_id, p_event_type, p_event_data, p_user_id, v_current_version + 1)
  RETURNING id, sequence_number INTO v_new_event_id, v_sequence;
  
  -- Update or insert current state
  INSERT INTO deal_current_state (deal_id, last_event_id, last_event_type, aggregate_version, computed_at)
  VALUES (p_deal_id, v_new_event_id, p_event_type, v_current_version + 1, now())
  ON CONFLICT (deal_id) DO UPDATE SET
    last_event_id = v_new_event_id,
    last_event_type = p_event_type,
    aggregate_version = v_current_version + 1,
    computed_at = now();
  
  -- Update state based on event type
  PERFORM update_deal_state_from_event(p_deal_id, p_event_type, p_event_data);
  
  RETURN jsonb_build_object(
    'success', true,
    'event_id', v_new_event_id,
    'sequence_number', v_sequence,
    'new_version', v_current_version + 1
  );
END;
$$ LANGUAGE plpgsql;

-- Function to update deal state based on event
CREATE OR REPLACE FUNCTION update_deal_state_from_event(
  p_deal_id UUID,
  p_event_type TEXT,
  p_event_data JSONB
) RETURNS VOID AS $$
BEGIN
  CASE p_event_type
    WHEN 'DEAL_CREATED' THEN
      UPDATE deal_current_state SET
        current_phase = 'SETUP',
        phase_entered_at = now(),
        total_deal_value = (p_event_data->>'total_value')::NUMERIC
      WHERE deal_id = p_deal_id;
      
    WHEN 'RECIPIENT_ADDED' THEN
      UPDATE deal_current_state SET
        recipients_count = recipients_count + 1,
        pending_verifications = pending_verifications + 1
      WHERE deal_id = p_deal_id;
      
    WHEN 'RECIPIENT_REMOVED' THEN
      UPDATE deal_current_state SET
        recipients_count = GREATEST(0, recipients_count - 1)
      WHERE deal_id = p_deal_id;
      
    WHEN 'KYC_COMPLETED' THEN
      UPDATE deal_current_state SET
        verified_recipients_count = verified_recipients_count + 1,
        pending_verifications = GREATEST(0, pending_verifications - 1),
        all_recipients_verified = (verified_recipients_count + 1 >= recipients_count)
      WHERE deal_id = p_deal_id;
      
    WHEN 'KYC_FAILED' THEN
      UPDATE deal_current_state SET
        pending_verifications = GREATEST(0, pending_verifications - 1)
      WHERE deal_id = p_deal_id;
      
    WHEN 'BANK_DETAILS_VERIFIED' THEN
      UPDATE deal_current_state SET
        all_bank_details_validated = (
          SELECT COUNT(*) = 0 FROM recipients r
          WHERE r.deal_id = p_deal_id 
          AND r.bank_verification_status != 'verified'
        )
      WHERE deal_id = p_deal_id;
      
    WHEN 'DOCUMENT_UPLOADED' THEN
      UPDATE deal_current_state SET
        documents_uploaded = documents_uploaded + 1
      WHERE deal_id = p_deal_id;
      
    WHEN 'DOCUMENT_VALIDATED' THEN
      UPDATE deal_current_state SET
        documents_validated = documents_validated + 1,
        all_documents_parsed = (documents_validated + 1 >= documents_uploaded)
      WHERE deal_id = p_deal_id;
      
    WHEN 'DISCREPANCY_DETECTED' THEN
      UPDATE deal_current_state SET
        discrepancies_open = discrepancies_open + 1,
        discrepancies_resolved = false
      WHERE deal_id = p_deal_id;
      
    WHEN 'DISCREPANCY_RESOLVED', 'DISCREPANCY_DISMISSED' THEN
      UPDATE deal_current_state SET
        discrepancies_open = GREATEST(0, discrepancies_open - 1),
        discrepancies_resolved = (discrepancies_open - 1 <= 0)
      WHERE deal_id = p_deal_id;
      
    WHEN 'APPROVAL_GRANTED' THEN
      UPDATE deal_current_state SET
        approvals_received = approvals_received + 1,
        all_approvals_received = (approvals_received + 1 >= approvals_required),
        signer_threshold_met = (approvals_received + 1 >= COALESCE((p_event_data->>'threshold')::INTEGER, 1))
      WHERE deal_id = p_deal_id;
      
    WHEN 'DISBURSEMENT_INITIATED' THEN
      UPDATE deal_current_state SET
        disbursements_total = disbursements_total + 1,
        all_disbursements_initiated = (disbursements_total + 1 >= recipients_count)
      WHERE deal_id = p_deal_id;
      
    WHEN 'DISBURSEMENT_COMPLETED' THEN
      UPDATE deal_current_state SET
        disbursements_completed = disbursements_completed + 1,
        all_disbursements_confirmed = (disbursements_completed + 1 >= disbursements_total)
      WHERE deal_id = p_deal_id;
      
    WHEN 'DISBURSEMENT_FAILED' THEN
      UPDATE deal_current_state SET
        blocked_disbursements = blocked_disbursements + 1
      WHERE deal_id = p_deal_id;
      
    WHEN 'PHASE_ADVANCED' THEN
      UPDATE deal_current_state SET
        current_phase = p_event_data->>'new_phase',
        phase_entered_at = now()
      WHERE deal_id = p_deal_id;
      
    WHEN 'DEAL_CLOSED' THEN
      UPDATE deal_current_state SET
        current_phase = 'COMPLETE',
        phase_entered_at = now(),
        funds_reconciled = true
      WHERE deal_id = p_deal_id;
      
    WHEN 'DEAL_CANCELLED', 'DEAL_TERMINATED' THEN
      UPDATE deal_current_state SET
        current_phase = 'CANCELLED',
        phase_entered_at = now()
      WHERE deal_id = p_deal_id;
      
    ELSE
      -- No specific state update needed
      NULL;
  END CASE;
END;
$$ LANGUAGE plpgsql;

-- Function to rebuild state from events (for recovery)
CREATE OR REPLACE FUNCTION rebuild_deal_state(p_deal_id UUID) RETURNS VOID AS $$
DECLARE
  v_event RECORD;
  v_snapshot RECORD;
BEGIN
  -- Reset current state
  DELETE FROM deal_current_state WHERE deal_id = p_deal_id;
  INSERT INTO deal_current_state (deal_id) VALUES (p_deal_id);
  
  -- Get most recent snapshot
  SELECT * INTO v_snapshot
  FROM deal_snapshots
  WHERE deal_id = p_deal_id
  ORDER BY last_event_sequence DESC
  LIMIT 1;
  
  IF v_snapshot IS NOT NULL THEN
    -- Apply snapshot
    UPDATE deal_current_state SET
      current_phase = v_snapshot.snapshot_data->>'current_phase',
      total_deal_value = (v_snapshot.snapshot_data->>'total_deal_value')::NUMERIC,
      recipients_count = (v_snapshot.snapshot_data->>'recipients_count')::INTEGER,
      verified_recipients_count = (v_snapshot.snapshot_data->>'verified_recipients_count')::INTEGER,
      aggregate_version = v_snapshot.aggregate_version
    WHERE deal_id = p_deal_id;
    
    -- Replay events after snapshot
    FOR v_event IN
      SELECT * FROM deal_events
      WHERE deal_id = p_deal_id
      AND sequence_number > v_snapshot.last_event_sequence
      ORDER BY sequence_number
    LOOP
      PERFORM update_deal_state_from_event(p_deal_id, v_event.event_type, v_event.event_data);
    END LOOP;
  ELSE
    -- Replay all events
    FOR v_event IN
      SELECT * FROM deal_events
      WHERE deal_id = p_deal_id
      ORDER BY sequence_number
    LOOP
      PERFORM update_deal_state_from_event(p_deal_id, v_event.event_type, v_event.event_data);
    END LOOP;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to create a snapshot
CREATE OR REPLACE FUNCTION create_deal_snapshot(p_deal_id UUID) RETURNS UUID AS $$
DECLARE
  v_state RECORD;
  v_last_event RECORD;
  v_snapshot_id UUID;
BEGIN
  SELECT * INTO v_state FROM deal_current_state WHERE deal_id = p_deal_id;
  SELECT * INTO v_last_event FROM deal_events WHERE deal_id = p_deal_id ORDER BY sequence_number DESC LIMIT 1;
  
  IF v_state IS NULL OR v_last_event IS NULL THEN
    RETURN NULL;
  END IF;
  
  INSERT INTO deal_snapshots (deal_id, snapshot_data, last_event_sequence, aggregate_version)
  VALUES (
    p_deal_id,
    row_to_json(v_state)::JSONB,
    v_last_event.sequence_number,
    v_state.aggregate_version
  )
  RETURNING id INTO v_snapshot_id;
  
  RETURN v_snapshot_id;
END;
$$ LANGUAGE plpgsql;

-- Row-Level Security Policies

-- Enable RLS
ALTER TABLE deal_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_current_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_snapshots ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see events for deals they have access to
CREATE POLICY "deal_events_select_policy" ON deal_events
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE 
        organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
    )
  );

-- Policy: Only authorized users can insert events
CREATE POLICY "deal_events_insert_policy" ON deal_events
  FOR INSERT WITH CHECK (
    deal_id IN (
      SELECT id FROM deals WHERE 
        organization_id IN (
          SELECT organization_id FROM organization_members 
          WHERE user_id = auth.uid() 
          AND role IN ('admin', 'deal_manager', 'member')
        )
    )
  );

-- Policy: Events cannot be updated (immutable)
CREATE POLICY "deal_events_no_update" ON deal_events
  FOR UPDATE USING (false);

-- Policy: Events cannot be deleted
CREATE POLICY "deal_events_no_delete" ON deal_events
  FOR DELETE USING (false);

-- Similar policies for current_state and snapshots
CREATE POLICY "deal_current_state_select_policy" ON deal_current_state
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE 
        organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
    )
  );

CREATE POLICY "deal_snapshots_select_policy" ON deal_snapshots
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE 
        organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
    )
  );

-- Grant permissions
GRANT SELECT, INSERT ON deal_events TO authenticated;
GRANT SELECT ON deal_current_state TO authenticated;
GRANT SELECT ON deal_snapshots TO authenticated;
GRANT USAGE ON SEQUENCE deal_events_sequence_number_seq TO authenticated;
