-- ============================================
-- Pipeline State Tracking for Real-Time UI
-- Enables the "Magic Moment" demo experience
-- ============================================

-- Pipeline state table for tracking document processing stages
CREATE TABLE IF NOT EXISTS pipeline_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL,
  deal_id UUID NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN (
    'ingested',
    'classifying',
    'classified',
    'extracting',
    'extracted',
    'validating',
    'validated',
    'calculating_impact',
    'complete',
    'failed'
  )),
  stage_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  stage_completed_at TIMESTAMPTZ,
  stage_metadata JSONB DEFAULT '{}',
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for real-time subscriptions
CREATE INDEX IF NOT EXISTS idx_pipeline_state_document ON pipeline_state(document_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_state_deal ON pipeline_state(deal_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_state_stage ON pipeline_state(stage);

-- Enable RLS
ALTER TABLE pipeline_state ENABLE ROW LEVEL SECURITY;

-- RLS policy - users can see pipeline state for deals they have access to
CREATE POLICY "pipeline_state_select" ON pipeline_state
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM deal_parties
      WHERE deal_id = pipeline_state.deal_id
      AND user_id = auth.uid()
    )
  );

-- System can insert/update pipeline state
CREATE POLICY "pipeline_state_insert" ON pipeline_state
  FOR INSERT WITH CHECK (
    auth.jwt() ->> 'role' = 'service_role'
  );

CREATE POLICY "pipeline_state_update" ON pipeline_state
  FOR UPDATE USING (
    auth.jwt() ->> 'role' = 'service_role'
  );

-- Notifications table for real-time alerts
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  deal_id UUID,
  notification_type TEXT NOT NULL CHECK (notification_type IN (
    'document_processed',
    'discrepancy_detected',
    'critical_discrepancy',
    'verification_complete',
    'deal_ready',
    'payment_initiated',
    'payment_completed',
    'team_mention'
  )),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  metadata JSONB DEFAULT '{}',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for user notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id) WHERE read_at IS NULL;

-- Enable RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can only see their own notifications
CREATE POLICY "notifications_select" ON notifications
  FOR SELECT USING (user_id = auth.uid());

-- System can insert notifications
CREATE POLICY "notifications_insert" ON notifications
  FOR INSERT WITH CHECK (
    auth.jwt() ->> 'role' = 'service_role'
  );

-- Users can mark their notifications as read
CREATE POLICY "notifications_update" ON notifications
  FOR UPDATE USING (user_id = auth.uid());

-- Review tasks table for human-in-loop routing
CREATE TABLE IF NOT EXISTS review_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type IN (
    'classify_document',
    'verify_extraction',
    'resolve_discrepancy',
    'verify_recipient',
    'approve_payment'
  )),
  document_id UUID,
  discrepancy_id UUID,
  recipient_id UUID,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  assigned_to UUID REFERENCES auth.users(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Index for review tasks
CREATE INDEX IF NOT EXISTS idx_review_tasks_deal ON review_tasks(deal_id);
CREATE INDEX IF NOT EXISTS idx_review_tasks_assigned ON review_tasks(assigned_to) WHERE status = 'pending';

-- Enable RLS
ALTER TABLE review_tasks ENABLE ROW LEVEL SECURITY;

-- Users can see review tasks for deals they have access to
CREATE POLICY "review_tasks_select" ON review_tasks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM deal_parties
      WHERE deal_id = review_tasks.deal_id
      AND user_id = auth.uid()
    )
  );

-- Function to update pipeline state and broadcast to realtime
CREATE OR REPLACE FUNCTION update_pipeline_stage(
  p_document_id UUID,
  p_deal_id UUID,
  p_stage TEXT,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
  v_state_id UUID;
BEGIN
  -- Complete previous stage if exists
  UPDATE pipeline_state
  SET stage_completed_at = NOW(), updated_at = NOW()
  WHERE document_id = p_document_id
  AND stage_completed_at IS NULL;

  -- Insert new stage
  INSERT INTO pipeline_state (document_id, deal_id, stage, stage_metadata)
  VALUES (p_document_id, p_deal_id, p_stage, p_metadata)
  RETURNING id INTO v_state_id;

  RETURN v_state_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add columns to deals table for readiness metrics
ALTER TABLE deals ADD COLUMN IF NOT EXISTS readiness_score INTEGER DEFAULT 0;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS open_discrepancies_count INTEGER DEFAULT 0;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS total_financial_risk DECIMAL(15, 2) DEFAULT 0;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS estimated_delay_days DECIMAL(5, 2) DEFAULT 0;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS last_analysis_at TIMESTAMPTZ;

-- Add processing status to documents
ALTER TABLE documents ADD COLUMN IF NOT EXISTS processing_status TEXT DEFAULT 'pending' 
  CHECK (processing_status IN ('pending', 'queued', 'processing', 'completed', 'failed', 'needs_review'));
ALTER TABLE documents ADD COLUMN IF NOT EXISTS classification_confidence DECIMAL(3, 2);
ALTER TABLE documents ADD COLUMN IF NOT EXISTS extraction_confidence DECIMAL(3, 2);

-- Processed webhooks table for idempotency
CREATE TABLE IF NOT EXISTS processed_webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT UNIQUE NOT NULL,
  processor TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payment_id UUID,
  payload JSONB,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_processed_webhooks_key ON processed_webhooks(idempotency_key);

-- Comments
COMMENT ON TABLE pipeline_state IS 'Tracks document processing stages for real-time UI updates';
COMMENT ON TABLE notifications IS 'User notifications for deal events';
COMMENT ON TABLE review_tasks IS 'Human-in-loop review tasks when AI confidence is low';
COMMENT ON FUNCTION update_pipeline_stage IS 'Updates pipeline stage and broadcasts to Supabase Realtime';
