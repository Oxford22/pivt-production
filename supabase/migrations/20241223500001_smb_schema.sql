-- PIVT SMB Edition - Simplified Schema
-- Self-serve deal verification for M&A transactions under $25M

-- ============================================================================
-- PROFILES (extends Supabase Auth)
-- ============================================================================
CREATE TABLE IF NOT EXISTS smb_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  company_name TEXT,
  stripe_customer_id TEXT,
  subscription_status TEXT DEFAULT 'none', -- 'none', 'active', 'canceled'
  subscription_plan TEXT, -- 'pro'
  free_deal_used BOOLEAN DEFAULT false,
  deals_this_month INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- DEALS
-- ============================================================================
CREATE TABLE IF NOT EXISTS smb_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  name TEXT NOT NULL,
  amount NUMERIC(20,2),
  
  status TEXT DEFAULT 'draft', -- 'draft', 'processing', 'issues', 'ready', 'completed'
  
  issues_count INTEGER DEFAULT 0,
  resolved_count INTEGER DEFAULT 0,
  recipients_count INTEGER DEFAULT 0,
  
  wire_pdf_url TEXT,
  wire_pdf_generated_at TIMESTAMPTZ,
  
  paid BOOLEAN DEFAULT false,
  payment_amount NUMERIC(10,2),
  stripe_payment_id TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- ============================================================================
-- DOCUMENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS smb_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES smb_deals(id) ON DELETE CASCADE,
  
  document_type TEXT NOT NULL, -- 'cap_table', 'payout_schedule'
  filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  
  processing_status TEXT DEFAULT 'pending', -- 'pending', 'processing', 'complete', 'failed'
  processing_started_at TIMESTAMPTZ,
  processing_completed_at TIMESTAMPTZ,
  
  extracted_data JSONB, -- parsed recipients array
  extraction_confidence NUMERIC(5,4),
  recipients_found INTEGER DEFAULT 0,
  
  error_message TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- RECIPIENTS (merged from both documents)
-- ============================================================================
CREATE TABLE IF NOT EXISTS smb_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES smb_deals(id) ON DELETE CASCADE,
  
  -- Identity
  name TEXT NOT NULL,
  name_normalized TEXT NOT NULL, -- lowercase, no suffixes, for matching
  email TEXT,
  entity_type TEXT, -- 'individual', 'trust', 'llc', 'corporation', etc.
  
  -- Ownership
  ownership_percentage NUMERIC(8,6),
  share_count INTEGER,
  share_class TEXT,
  
  -- Payment
  payout_amount NUMERIC(20,2),
  
  -- Bank details
  bank_name TEXT,
  bank_address TEXT,
  routing_number TEXT,
  account_number TEXT,
  account_type TEXT, -- 'checking', 'savings'
  
  -- For international
  swift_code TEXT,
  iban TEXT,
  
  -- Source data (keep original for reference)
  cap_table_data JSONB, -- original row from cap table
  payout_data JSONB, -- original row from payout schedule
  matched_by TEXT, -- 'exact', 'fuzzy', 'manual'
  match_confidence NUMERIC(5,4),
  
  -- Status
  has_bank_details BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- ISSUES
-- ============================================================================
CREATE TABLE IF NOT EXISTS smb_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES smb_deals(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES smb_recipients(id) ON DELETE CASCADE,
  
  type TEXT NOT NULL, 
  -- 'name_mismatch': names don't match between docs
  -- 'amount_variance': amounts differ between docs
  -- 'missing_in_cap_table': in payout but not cap table
  -- 'missing_in_payout': in cap table but not payout
  -- 'missing_bank_details': no bank info
  -- 'duplicate_recipient': appears multiple times
  
  severity TEXT NOT NULL, -- 'critical', 'warning', 'info'
  
  title TEXT NOT NULL, -- short description for UI
  description TEXT NOT NULL, -- full explanation
  
  -- The conflicting values
  field_name TEXT, -- 'name', 'amount', 'bank_account', etc.
  value_cap_table TEXT,
  value_payout TEXT,
  
  -- Variance for amount issues
  variance_amount NUMERIC(20,2),
  variance_percentage NUMERIC(8,4),
  
  -- Resolution
  status TEXT DEFAULT 'open', -- 'open', 'resolved', 'ignored'
  resolution_choice TEXT, -- 'cap_table', 'payout', 'manual'
  resolution_value TEXT, -- the chosen value
  resolved_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_smb_deals_user_id ON smb_deals(user_id);
CREATE INDEX IF NOT EXISTS idx_smb_deals_status ON smb_deals(status);
CREATE INDEX IF NOT EXISTS idx_smb_documents_deal_id ON smb_documents(deal_id);
CREATE INDEX IF NOT EXISTS idx_smb_documents_status ON smb_documents(processing_status);
CREATE INDEX IF NOT EXISTS idx_smb_recipients_deal_id ON smb_recipients(deal_id);
CREATE INDEX IF NOT EXISTS idx_smb_issues_deal_id ON smb_issues(deal_id);
CREATE INDEX IF NOT EXISTS idx_smb_issues_status ON smb_issues(status);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
ALTER TABLE smb_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE smb_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE smb_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE smb_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE smb_issues ENABLE ROW LEVEL SECURITY;

-- Policies: Users only see their own data
DROP POLICY IF EXISTS "Users see own profile" ON smb_profiles;
CREATE POLICY "Users see own profile" ON smb_profiles
  FOR ALL USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users see own deals" ON smb_deals;
CREATE POLICY "Users see own deals" ON smb_deals
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users see own documents" ON smb_documents;
CREATE POLICY "Users see own documents" ON smb_documents
  FOR ALL USING (deal_id IN (SELECT id FROM smb_deals WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Users see own recipients" ON smb_recipients;
CREATE POLICY "Users see own recipients" ON smb_recipients
  FOR ALL USING (deal_id IN (SELECT id FROM smb_deals WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Users see own issues" ON smb_issues;
CREATE POLICY "Users see own issues" ON smb_issues
  FOR ALL USING (deal_id IN (SELECT id FROM smb_deals WHERE user_id = auth.uid()));

-- ============================================================================
-- STORAGE BUCKET
-- ============================================================================
INSERT INTO storage.buckets (id, name, public) 
VALUES ('smb-deal-documents', 'smb-deal-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Policy: Users can upload to their own deals
DROP POLICY IF EXISTS "Users upload own docs" ON storage.objects;
CREATE POLICY "Users upload own docs"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'smb-deal-documents' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM smb_deals WHERE user_id = auth.uid()
  )
);

-- Policy: Users can read their own docs
DROP POLICY IF EXISTS "Users read own docs" ON storage.objects;
CREATE POLICY "Users read own docs"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'smb-deal-documents' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM smb_deals WHERE user_id = auth.uid()
  )
);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION handle_smb_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO smb_profiles (id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_smb_auth_user_created ON auth.users;
CREATE TRIGGER on_smb_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_smb_new_user();

-- Trigger to update deal counts when issues change
CREATE OR REPLACE FUNCTION update_smb_deal_counts()
RETURNS TRIGGER AS $$
DECLARE
  target_deal_id UUID;
BEGIN
  -- Get the deal_id from either NEW or OLD
  IF TG_OP = 'DELETE' THEN
    target_deal_id := OLD.deal_id;
  ELSE
    target_deal_id := NEW.deal_id;
  END IF;
  
  UPDATE smb_deals SET
    issues_count = (SELECT COUNT(*) FROM smb_issues WHERE deal_id = target_deal_id AND status = 'open'),
    resolved_count = (SELECT COUNT(*) FROM smb_issues WHERE deal_id = target_deal_id AND status = 'resolved'),
    recipients_count = (SELECT COUNT(*) FROM smb_recipients WHERE deal_id = target_deal_id),
    status = CASE
      WHEN (SELECT COUNT(*) FROM smb_issues WHERE deal_id = target_deal_id AND status = 'open' AND severity = 'critical') > 0 THEN 'issues'
      WHEN (SELECT COUNT(*) FROM smb_documents WHERE deal_id = target_deal_id AND processing_status = 'processing') > 0 THEN 'processing'
      WHEN (SELECT COUNT(*) FROM smb_documents WHERE deal_id = target_deal_id AND processing_status = 'complete') = 2 
           AND (SELECT COUNT(*) FROM smb_issues WHERE deal_id = target_deal_id AND status = 'open' AND severity = 'critical') = 0 THEN 'ready'
      ELSE 'draft'
    END,
    updated_at = now()
  WHERE id = target_deal_id;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_smb_issue_change ON smb_issues;
CREATE TRIGGER on_smb_issue_change
  AFTER INSERT OR UPDATE OR DELETE ON smb_issues
  FOR EACH ROW EXECUTE FUNCTION update_smb_deal_counts();

DROP TRIGGER IF EXISTS on_smb_recipient_change ON smb_recipients;
CREATE TRIGGER on_smb_recipient_change
  AFTER INSERT OR UPDATE OR DELETE ON smb_recipients
  FOR EACH ROW EXECUTE FUNCTION update_smb_deal_counts();
