-- ============================================
-- PIVT Row-Level Security Policies
-- Multi-tenant security for all tables
-- ============================================

-- ============================================
-- Enable RLS on all tables
-- ============================================

ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_extractions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE chain_attestations ENABLE ROW LEVEL SECURITY;

-- ============================================
-- Deal Parties Table (for access control)
-- ============================================

CREATE TABLE IF NOT EXISTS deal_parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'viewer', 'auditor')),
  permissions JSONB NOT NULL DEFAULT '{}',
  invited_by UUID REFERENCES auth.users(id),
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(deal_id, user_id)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_deal_parties_user ON deal_parties(user_id);
CREATE INDEX IF NOT EXISTS idx_deal_parties_deal ON deal_parties(deal_id);

-- Enable RLS on deal_parties
ALTER TABLE deal_parties ENABLE ROW LEVEL SECURITY;

-- ============================================
-- Helper Functions
-- ============================================

-- Function to check if user has access to a deal
CREATE OR REPLACE FUNCTION user_has_deal_access(deal_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM deal_parties
    WHERE deal_id = deal_uuid
    AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user has specific role on a deal
CREATE OR REPLACE FUNCTION user_has_deal_role(deal_uuid UUID, required_role TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  user_role TEXT;
  role_hierarchy TEXT[] := ARRAY['owner', 'admin', 'member', 'viewer', 'auditor'];
  required_index INT;
  user_index INT;
BEGIN
  SELECT role INTO user_role
  FROM deal_parties
  WHERE deal_id = deal_uuid AND user_id = auth.uid();
  
  IF user_role IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Owner and admin have all permissions
  IF user_role IN ('owner', 'admin') THEN
    RETURN TRUE;
  END IF;
  
  -- Check role hierarchy
  required_index := array_position(role_hierarchy, required_role);
  user_index := array_position(role_hierarchy, user_role);
  
  RETURN user_index <= required_index;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user's organization ID
CREATE OR REPLACE FUNCTION get_user_organization_id()
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT organization_id 
    FROM user_profiles 
    WHERE user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Deal Parties Policies
-- ============================================

-- Users can see deal parties for deals they're part of
CREATE POLICY "deal_parties_select" ON deal_parties
  FOR SELECT USING (
    user_id = auth.uid() OR
    user_has_deal_access(deal_id)
  );

-- Only deal owners/admins can add parties
CREATE POLICY "deal_parties_insert" ON deal_parties
  FOR INSERT WITH CHECK (
    user_has_deal_role(deal_id, 'admin')
  );

-- Only deal owners/admins can update parties
CREATE POLICY "deal_parties_update" ON deal_parties
  FOR UPDATE USING (
    user_has_deal_role(deal_id, 'admin')
  );

-- Only deal owners can remove parties
CREATE POLICY "deal_parties_delete" ON deal_parties
  FOR DELETE USING (
    user_has_deal_role(deal_id, 'owner')
  );

-- ============================================
-- Deals Policies
-- ============================================

-- Users can only see deals they're party to
CREATE POLICY "deals_select" ON deals
  FOR SELECT USING (
    user_has_deal_access(id)
  );

-- Users can create deals (they become owner)
CREATE POLICY "deals_insert" ON deals
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
  );

-- Only owners/admins can update deals
CREATE POLICY "deals_update" ON deals
  FOR UPDATE USING (
    user_has_deal_role(id, 'admin')
  );

-- Only owners can delete deals
CREATE POLICY "deals_delete" ON deals
  FOR DELETE USING (
    user_has_deal_role(id, 'owner')
  );

-- ============================================
-- Recipients Policies
-- ============================================

-- Users can see recipients for deals they have access to
CREATE POLICY "recipients_select" ON recipients
  FOR SELECT USING (
    user_has_deal_access(deal_id)
  );

-- Members and above can add recipients
CREATE POLICY "recipients_insert" ON recipients
  FOR INSERT WITH CHECK (
    user_has_deal_role(deal_id, 'member')
  );

-- Members and above can update recipients
CREATE POLICY "recipients_update" ON recipients
  FOR UPDATE USING (
    user_has_deal_role(deal_id, 'member')
  );

-- Admins can delete recipients
CREATE POLICY "recipients_delete" ON recipients
  FOR DELETE USING (
    user_has_deal_role(deal_id, 'admin')
  );

-- ============================================
-- Documents Policies
-- ============================================

-- Users can see documents for deals they have access to
CREATE POLICY "documents_select" ON documents
  FOR SELECT USING (
    user_has_deal_access(deal_id)
  );

-- Members and above can upload documents
CREATE POLICY "documents_insert" ON documents
  FOR INSERT WITH CHECK (
    user_has_deal_role(deal_id, 'member')
  );

-- Members and above can update documents
CREATE POLICY "documents_update" ON documents
  FOR UPDATE USING (
    user_has_deal_role(deal_id, 'member')
  );

-- Admins can delete documents
CREATE POLICY "documents_delete" ON documents
  FOR DELETE USING (
    user_has_deal_role(deal_id, 'admin')
  );

-- ============================================
-- Document Extractions Policies
-- ============================================

-- Users can see extractions for deals they have access to
CREATE POLICY "extractions_select" ON document_extractions
  FOR SELECT USING (
    user_has_deal_access(deal_id)
  );

-- System can insert extractions (via service role)
CREATE POLICY "extractions_insert" ON document_extractions
  FOR INSERT WITH CHECK (
    user_has_deal_role(deal_id, 'member') OR
    auth.jwt() ->> 'role' = 'service_role'
  );

-- Members can update extractions (for corrections)
CREATE POLICY "extractions_update" ON document_extractions
  FOR UPDATE USING (
    user_has_deal_role(deal_id, 'member')
  );

-- ============================================
-- Audit Events Policies
-- ============================================

-- Users can see audit events for deals they have access to
-- Auditors have read-only access
CREATE POLICY "audit_events_select" ON audit_events
  FOR SELECT USING (
    user_has_deal_access(deal_id)
  );

-- Only system can insert audit events (via service role)
-- This is enforced by the audit-create function
CREATE POLICY "audit_events_insert" ON audit_events
  FOR INSERT WITH CHECK (
    auth.jwt() ->> 'role' = 'service_role'
  );

-- No updates allowed (enforced by trigger, but also by RLS)
-- No policy needed as trigger prevents all updates

-- ============================================
-- Discrepancies Policies
-- ============================================

-- Users can see discrepancies for deals they have access to
CREATE POLICY "discrepancies_select" ON discrepancies
  FOR SELECT USING (
    user_has_deal_access(deal_id)
  );

-- System can insert discrepancies
CREATE POLICY "discrepancies_insert" ON discrepancies
  FOR INSERT WITH CHECK (
    user_has_deal_role(deal_id, 'member') OR
    auth.jwt() ->> 'role' = 'service_role'
  );

-- Members can update discrepancies (for resolution)
CREATE POLICY "discrepancies_update" ON discrepancies
  FOR UPDATE USING (
    user_has_deal_role(deal_id, 'member')
  );

-- ============================================
-- Payments Policies
-- ============================================

-- Users can see payments for deals they have access to
CREATE POLICY "payments_select" ON payments
  FOR SELECT USING (
    user_has_deal_access(deal_id)
  );

-- Admins can initiate payments
CREATE POLICY "payments_insert" ON payments
  FOR INSERT WITH CHECK (
    user_has_deal_role(deal_id, 'admin') OR
    auth.jwt() ->> 'role' = 'service_role'
  );

-- System can update payment status
CREATE POLICY "payments_update" ON payments
  FOR UPDATE USING (
    user_has_deal_role(deal_id, 'admin') OR
    auth.jwt() ->> 'role' = 'service_role'
  );

-- ============================================
-- Fraud Checks Policies
-- ============================================

-- Users can see fraud checks for deals they have access to
CREATE POLICY "fraud_checks_select" ON fraud_checks
  FOR SELECT USING (
    user_has_deal_access(deal_id)
  );

-- System can insert fraud checks
CREATE POLICY "fraud_checks_insert" ON fraud_checks
  FOR INSERT WITH CHECK (
    auth.jwt() ->> 'role' = 'service_role'
  );

-- ============================================
-- Chain Attestations Policies
-- ============================================

-- Users can see attestations for deals they have access to
CREATE POLICY "attestations_select" ON chain_attestations
  FOR SELECT USING (
    user_has_deal_access(deal_id)
  );

-- System can insert attestations
CREATE POLICY "attestations_insert" ON chain_attestations
  FOR INSERT WITH CHECK (
    auth.jwt() ->> 'role' = 'service_role'
  );

-- ============================================
-- Trigger to auto-add deal creator as owner
-- ============================================

CREATE OR REPLACE FUNCTION add_deal_creator_as_owner()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO deal_parties (deal_id, user_id, role, accepted_at)
  VALUES (NEW.id, auth.uid(), 'owner', NOW())
  ON CONFLICT (deal_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS deal_creator_owner ON deals;
CREATE TRIGGER deal_creator_owner
  AFTER INSERT ON deals
  FOR EACH ROW EXECUTE FUNCTION add_deal_creator_as_owner();

-- ============================================
-- Comments
-- ============================================

COMMENT ON TABLE deal_parties IS 'Maps users to deals with role-based access control';
COMMENT ON FUNCTION user_has_deal_access IS 'Check if current user has any access to a deal';
COMMENT ON FUNCTION user_has_deal_role IS 'Check if current user has at least the specified role on a deal';
