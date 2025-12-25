-- Create table for storing integration credentials securely
CREATE TABLE public.integration_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  integration_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  credential_type TEXT NOT NULL CHECK (credential_type IN ('oauth', 'api_key', 'unified_platform')),
  access_token TEXT,
  refresh_token TEXT,
  api_key_encrypted TEXT,
  secret_key_encrypted TEXT,
  unified_platform TEXT CHECK (unified_platform IN ('merge', 'codat', 'finch', NULL)),
  environment TEXT DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
  expires_at TIMESTAMPTZ,
  scopes TEXT[],
  webhook_url TEXT,
  metadata JSONB DEFAULT '{}',
  status TEXT DEFAULT 'connected' CHECK (status IN ('connected', 'disconnected', 'syncing', 'error', 'expired')),
  last_sync_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.integration_credentials ENABLE ROW LEVEL SECURITY;

-- Users can only view their own credentials
CREATE POLICY "Users can view own credentials"
ON public.integration_credentials
FOR SELECT
USING (auth.uid() = user_id OR has_role(auth.uid(), 'deal_admin'::app_role));

-- Users can manage their own credentials
CREATE POLICY "Users can manage own credentials"
ON public.integration_credentials
FOR ALL
USING (auth.uid() = user_id OR has_role(auth.uid(), 'deal_admin'::app_role));

-- Create unified platforms config table
CREATE TABLE public.unified_platform_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  platform TEXT NOT NULL CHECK (platform IN ('merge', 'codat', 'finch')),
  api_key_encrypted TEXT NOT NULL,
  environment TEXT DEFAULT 'sandbox',
  enabled_integrations TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, platform)
);

-- Enable RLS
ALTER TABLE public.unified_platform_configs ENABLE ROW LEVEL SECURITY;

-- Users can only view their own configs
CREATE POLICY "Users can view own platform configs"
ON public.unified_platform_configs
FOR SELECT
USING (auth.uid() = user_id OR has_role(auth.uid(), 'deal_admin'::app_role));

-- Users can manage their own configs
CREATE POLICY "Users can manage own platform configs"
ON public.unified_platform_configs
FOR ALL
USING (auth.uid() = user_id OR has_role(auth.uid(), 'deal_admin'::app_role));

-- Create index for faster lookups
CREATE INDEX idx_integration_credentials_user ON public.integration_credentials(user_id);
CREATE INDEX idx_integration_credentials_provider ON public.integration_credentials(provider);
CREATE INDEX idx_unified_platform_configs_user ON public.unified_platform_configs(user_id);