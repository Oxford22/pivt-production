-- Add unique constraint for upsert operations
ALTER TABLE integration_credentials 
ADD CONSTRAINT integration_credentials_user_integration_unique 
UNIQUE (user_id, integration_id);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_integration_credentials_user_provider 
ON integration_credentials(user_id, provider);

CREATE INDEX IF NOT EXISTS idx_integration_credentials_status 
ON integration_credentials(status);

-- Create credential access audit table for enhanced security tracking
CREATE TABLE IF NOT EXISTS credential_access_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credential_id UUID REFERENCES integration_credentials(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  action TEXT NOT NULL, -- 'read', 'write', 'rotate', 'revoke'
  ip_address TEXT,
  user_agent TEXT,
  success BOOLEAN DEFAULT true,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on credential access log
ALTER TABLE credential_access_log ENABLE ROW LEVEL SECURITY;

-- Users can only view their own access logs
CREATE POLICY "Users can view own credential access logs"
ON credential_access_log FOR SELECT
USING (user_id = auth.uid());

-- Service can insert access logs
CREATE POLICY "Service can insert credential access logs"
ON credential_access_log FOR INSERT
WITH CHECK (true);

-- Create function to auto-expire credentials
CREATE OR REPLACE FUNCTION check_credential_expiry()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.expires_at IS NOT NULL AND NEW.expires_at < NOW() THEN
    NEW.status := 'expired';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for credential expiry
DROP TRIGGER IF EXISTS credential_expiry_check ON integration_credentials;
CREATE TRIGGER credential_expiry_check
  BEFORE INSERT OR UPDATE ON integration_credentials
  FOR EACH ROW
  EXECUTE FUNCTION check_credential_expiry();