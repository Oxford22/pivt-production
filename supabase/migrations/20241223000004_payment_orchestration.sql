-- ============================================================
-- PIVT Payment Orchestration Engine Migration
-- Multi-rail payment processing with status tracking
-- ============================================================

-- Payment rails configuration
CREATE TABLE IF NOT EXISTS payment_rails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL, -- 'wire', 'ach', 'check', 'international_wire', 'rtp'
  supported_currencies TEXT[] NOT NULL DEFAULT ARRAY['USD'],
  min_amount NUMERIC(20,2) DEFAULT 0,
  max_amount NUMERIC(20,2),
  estimated_settlement_min INTEGER NOT NULL, -- hours
  estimated_settlement_max INTEGER NOT NULL, -- hours
  cutoff_times JSONB NOT NULL DEFAULT '[]',
  fees JSONB NOT NULL DEFAULT '{}',
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Insert default payment rails
INSERT INTO payment_rails (name, type, supported_currencies, min_amount, max_amount, estimated_settlement_min, estimated_settlement_max, cutoff_times, fees) VALUES
  ('Domestic Wire', 'wire', ARRAY['USD'], 1, 100000000, 0, 24, '[{"timezone": "America/New_York", "time": "17:00"}]', '{"flat": 25, "percentage": 0}'),
  ('ACH Transfer', 'ach', ARRAY['USD'], 1, 1000000, 24, 72, '[{"timezone": "America/New_York", "time": "16:00"}]', '{"flat": 0, "percentage": 0}'),
  ('Same Day ACH', 'ach', ARRAY['USD'], 1, 100000, 0, 4, '[{"timezone": "America/New_York", "time": "14:00"}]', '{"flat": 5, "percentage": 0}'),
  ('International Wire', 'international_wire', ARRAY['USD', 'EUR', 'GBP', 'CAD'], 1, 50000000, 24, 120, '[{"timezone": "America/New_York", "time": "15:00"}]', '{"flat": 45, "percentage": 0.001}'),
  ('Real-Time Payment', 'rtp', ARRAY['USD'], 1, 1000000, 0, 1, '[]', '{"flat": 0.50, "percentage": 0}')
ON CONFLICT (name) DO NOTHING;

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  batch_id UUID,
  recipient_id UUID NOT NULL REFERENCES recipients(id) ON DELETE CASCADE,
  bank_account_id UUID NOT NULL REFERENCES recipient_bank_accounts(id),
  
  -- Amount details
  currency TEXT NOT NULL DEFAULT 'USD',
  gross_amount NUMERIC(20,2) NOT NULL,
  fees JSONB NOT NULL DEFAULT '[]',
  withholdings JSONB NOT NULL DEFAULT '[]',
  net_amount NUMERIC(20,2) NOT NULL,
  
  -- Routing
  selected_rail_id UUID REFERENCES payment_rails(id),
  wire_instructions JSONB NOT NULL,
  
  -- Scheduling
  scheduled_for TIMESTAMPTZ,
  priority TEXT NOT NULL DEFAULT 'standard', -- 'standard', 'expedited', 'same_day'
  
  -- Status tracking
  status TEXT NOT NULL DEFAULT 'pending_approval',
  status_message TEXT,
  status_updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- References
  internal_reference TEXT NOT NULL UNIQUE,
  external_reference TEXT,
  confirmation_number TEXT,
  
  -- Metadata
  memo TEXT,
  purpose TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  approved_at TIMESTAMPTZ,
  initiated_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ
);

-- Payment status history
CREATE TABLE IF NOT EXISTS payment_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  status_message TEXT,
  changed_by UUID REFERENCES auth.users(id),
  changed_at TIMESTAMPTZ DEFAULT now(),
  metadata JSONB
);

-- Payment approvals
CREATE TABLE IF NOT EXISTS payment_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  approver_id UUID NOT NULL REFERENCES auth.users(id),
  approval_type TEXT NOT NULL, -- 'approve', 'reject'
  approved_at TIMESTAMPTZ DEFAULT now(),
  comments TEXT,
  
  UNIQUE(payment_id, approver_id)
);

-- Disbursement batches
CREATE TABLE IF NOT EXISTS disbursement_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'partial', 'failed'
  
  -- Totals
  total_payments INTEGER NOT NULL DEFAULT 0,
  total_amount NUMERIC(20,2) NOT NULL DEFAULT 0,
  
  -- Progress
  pending_count INTEGER DEFAULT 0,
  processing_count INTEGER DEFAULT 0,
  completed_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  initiated_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- Reconciliation records
CREATE TABLE IF NOT EXISTS payment_reconciliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  batch_id UUID REFERENCES disbursement_batches(id),
  
  -- Period
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  
  -- Expected vs Actual
  expected_recipients INTEGER NOT NULL,
  expected_amount NUMERIC(20,2) NOT NULL,
  actual_payments INTEGER NOT NULL,
  actual_amount NUMERIC(20,2) NOT NULL,
  
  -- Discrepancies
  discrepancies JSONB NOT NULL DEFAULT '[]',
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'reconciled', 'partial', 'discrepant'
  
  -- Sign-offs
  prepared_by UUID REFERENCES auth.users(id),
  prepared_at TIMESTAMPTZ DEFAULT now(),
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMPTZ
);

-- Add batch_id foreign key to payments
ALTER TABLE payments ADD CONSTRAINT fk_payment_batch 
  FOREIGN KEY (batch_id) REFERENCES disbursement_batches(id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_payments_deal ON payments(deal_id);
CREATE INDEX IF NOT EXISTS idx_payments_recipient ON payments(recipient_id);
CREATE INDEX IF NOT EXISTS idx_payments_batch ON payments(batch_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_internal_ref ON payments(internal_reference);
CREATE INDEX IF NOT EXISTS idx_payments_external_ref ON payments(external_reference);
CREATE INDEX IF NOT EXISTS idx_payment_status_history_payment ON payment_status_history(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_approvals_payment ON payment_approvals(payment_id);
CREATE INDEX IF NOT EXISTS idx_disbursement_batches_deal ON disbursement_batches(deal_id);
CREATE INDEX IF NOT EXISTS idx_payment_reconciliations_deal ON payment_reconciliations(deal_id);

-- ============================================================
-- Payment Status Tracking Trigger
-- ============================================================

CREATE OR REPLACE FUNCTION track_payment_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO payment_status_history (payment_id, status, status_message, changed_by, metadata)
    VALUES (NEW.id, NEW.status, NEW.status_message, auth.uid(), jsonb_build_object(
      'previous_status', OLD.status,
      'external_reference', NEW.external_reference
    ));
    
    NEW.status_updated_at := now();
    
    -- Update timestamps based on status
    CASE NEW.status
      WHEN 'approved' THEN NEW.approved_at := now();
      WHEN 'initiated' THEN NEW.initiated_at := now();
      WHEN 'completed' THEN NEW.completed_at := now();
      WHEN 'failed' THEN NEW.failed_at := now();
      WHEN 'cancelled' THEN NEW.cancelled_at := now();
      ELSE NULL;
    END CASE;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER payment_status_tracking
  BEFORE UPDATE ON payments
  FOR EACH ROW
  EXECUTE FUNCTION track_payment_status_change();

-- ============================================================
-- Batch Summary Update Trigger
-- ============================================================

CREATE OR REPLACE FUNCTION update_batch_summary()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.batch_id IS NOT NULL THEN
    UPDATE disbursement_batches SET
      pending_count = (SELECT COUNT(*) FROM payments WHERE batch_id = NEW.batch_id AND status IN ('pending_approval', 'approved', 'scheduled')),
      processing_count = (SELECT COUNT(*) FROM payments WHERE batch_id = NEW.batch_id AND status IN ('initiated', 'processing', 'pending_verification')),
      completed_count = (SELECT COUNT(*) FROM payments WHERE batch_id = NEW.batch_id AND status = 'completed'),
      failed_count = (SELECT COUNT(*) FROM payments WHERE batch_id = NEW.batch_id AND status IN ('failed', 'cancelled', 'reversed'))
    WHERE id = NEW.batch_id;
    
    -- Update batch status
    UPDATE disbursement_batches SET
      status = CASE
        WHEN completed_count = total_payments THEN 'completed'
        WHEN failed_count = total_payments THEN 'failed'
        WHEN completed_count > 0 OR failed_count > 0 THEN 'partial'
        WHEN processing_count > 0 THEN 'in_progress'
        ELSE 'pending'
      END
    WHERE id = NEW.batch_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER payment_batch_summary_update
  AFTER INSERT OR UPDATE ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_batch_summary();

-- ============================================================
-- Generate Internal Reference Function
-- ============================================================

CREATE OR REPLACE FUNCTION generate_payment_reference(p_deal_id UUID, p_recipient_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_deal_code TEXT;
  v_seq INTEGER;
BEGIN
  -- Get deal code (first 8 chars of deal ID)
  v_deal_code := UPPER(SUBSTRING(p_deal_id::TEXT, 1, 8));
  
  -- Get sequence number for this deal
  SELECT COALESCE(MAX(CAST(SUBSTRING(internal_reference FROM '[0-9]+$') AS INTEGER)), 0) + 1
  INTO v_seq
  FROM payments
  WHERE deal_id = p_deal_id;
  
  RETURN 'PIVT-' || v_deal_code || '-' || LPAD(v_seq::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- Row-Level Security
-- ============================================================

ALTER TABLE payment_rails ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE disbursement_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_reconciliations ENABLE ROW LEVEL SECURITY;

-- Payment rails are readable by all authenticated users
CREATE POLICY "payment_rails_select" ON payment_rails
  FOR SELECT USING (true);

-- Payments policies
CREATE POLICY "payments_select" ON payments
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "payments_insert" ON payments
  FOR INSERT WITH CHECK (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members 
        WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager')
      )
    )
  );

CREATE POLICY "payments_update" ON payments
  FOR UPDATE USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members 
        WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager')
      )
    )
  );

-- Payment status history policies
CREATE POLICY "payment_status_history_select" ON payment_status_history
  FOR SELECT USING (
    payment_id IN (
      SELECT id FROM payments WHERE deal_id IN (
        SELECT id FROM deals WHERE organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
      )
    )
  );

-- Payment approvals policies
CREATE POLICY "payment_approvals_select" ON payment_approvals
  FOR SELECT USING (
    payment_id IN (
      SELECT id FROM payments WHERE deal_id IN (
        SELECT id FROM deals WHERE organization_id IN (
          SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "payment_approvals_insert" ON payment_approvals
  FOR INSERT WITH CHECK (
    payment_id IN (
      SELECT id FROM payments WHERE deal_id IN (
        SELECT id FROM deals WHERE organization_id IN (
          SELECT organization_id FROM organization_members 
          WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager', 'approver')
        )
      )
    )
  );

-- Disbursement batches policies
CREATE POLICY "disbursement_batches_select" ON disbursement_batches
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "disbursement_batches_insert" ON disbursement_batches
  FOR INSERT WITH CHECK (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members 
        WHERE user_id = auth.uid() AND role IN ('admin', 'deal_manager')
      )
    )
  );

-- Reconciliation policies
CREATE POLICY "payment_reconciliations_select" ON payment_reconciliations
  FOR SELECT USING (
    deal_id IN (
      SELECT id FROM deals WHERE organization_id IN (
        SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );

-- Grant permissions
GRANT SELECT ON payment_rails TO authenticated;
GRANT SELECT, INSERT, UPDATE ON payments TO authenticated;
GRANT SELECT ON payment_status_history TO authenticated;
GRANT SELECT, INSERT ON payment_approvals TO authenticated;
GRANT SELECT, INSERT, UPDATE ON disbursement_batches TO authenticated;
GRANT SELECT, INSERT, UPDATE ON payment_reconciliations TO authenticated;
