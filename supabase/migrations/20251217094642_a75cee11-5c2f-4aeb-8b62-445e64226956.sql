-- Phase 1: Cryptographic Foundation for Production-Grade KYC
-- Enable pgcrypto extension for encryption
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";

-- Create shareholder_pii table with encrypted columns and blind indexes
CREATE TABLE public.shareholder_pii (
    shareholder_id UUID PRIMARY KEY REFERENCES public.recipients(id) ON DELETE CASCADE,
    
    -- Encrypted Columns (pgp_sym_encrypt output - Base64 encoded ciphertext)
    enc_tax_id TEXT NOT NULL,
    enc_passport_number TEXT,
    enc_bank_account_full TEXT,
    enc_date_of_birth TEXT,
    enc_address_full TEXT,
    
    -- Blind Indexes (HMAC-SHA256 for searchability without decryption)
    idx_tax_id TEXT NOT NULL,
    idx_email_hash TEXT NOT NULL,
    idx_account_number TEXT,
    
    -- Key rotation support
    encryption_key_id TEXT DEFAULT 'v1',
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Critical: Unique constraint on blind index for duplicate detection
CREATE UNIQUE INDEX idx_shareholder_pii_unique_tax_id ON public.shareholder_pii(idx_tax_id);
CREATE INDEX idx_shareholder_pii_email_hash ON public.shareholder_pii(idx_email_hash);
CREATE INDEX idx_shareholder_pii_account ON public.shareholder_pii(idx_account_number) WHERE idx_account_number IS NOT NULL;

-- Enable RLS
ALTER TABLE public.shareholder_pii ENABLE ROW LEVEL SECURITY;

-- Write-Only Policy: Users can INSERT their PII via edge function, but CANNOT SELECT directly
-- This prevents session hijacking from leaking PII
CREATE POLICY "Insert PII for own recipient"
ON public.shareholder_pii FOR INSERT
WITH CHECK (
    shareholder_id IN (
        SELECT id FROM public.recipients WHERE user_id = auth.uid()
    )
);

-- No direct SELECT allowed - must use secure RPC function with audit logging
CREATE POLICY "No Direct PII Select"
ON public.shareholder_pii FOR SELECT
USING (false);

-- Service role can manage all (for edge functions)
CREATE POLICY "Service role full access"
ON public.shareholder_pii FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- Create audit table for PII access logging
CREATE TABLE public.pii_access_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    accessor_id UUID NOT NULL,
    shareholder_id UUID NOT NULL REFERENCES public.recipients(id),
    access_type TEXT NOT NULL, -- 'view_masked', 'view_full', 'update', 'delete'
    access_reason TEXT,
    ip_address INET,
    user_agent TEXT,
    fields_accessed TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.pii_access_log ENABLE ROW LEVEL SECURITY;

-- Only compliance and admins can view access logs
CREATE POLICY "Compliance view access logs"
ON public.pii_access_log FOR SELECT
USING (
    has_role(auth.uid(), 'compliance'::app_role) OR 
    has_role(auth.uid(), 'deal_admin'::app_role)
);

-- Service role can insert logs
CREATE POLICY "Service insert access logs"
ON public.pii_access_log FOR INSERT
WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- Create tax form signatures table for digital signature compliance
CREATE TABLE public.tax_form_signatures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id UUID NOT NULL REFERENCES public.recipients(id),
    form_type TEXT NOT NULL, -- 'W-9', 'W-8BEN', 'W-8BEN-E'
    form_data_hash TEXT NOT NULL, -- SHA-256 of form JSON
    signature_timestamp TIMESTAMPTZ NOT NULL,
    signer_ip_address INET NOT NULL,
    signer_user_agent TEXT NOT NULL,
    consent_checkbox_checked BOOLEAN NOT NULL DEFAULT true,
    form_pdf_path TEXT, -- Storage bucket path
    invalidated_at TIMESTAMPTZ, -- If form data changed
    invalidation_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.tax_form_signatures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own signatures"
ON public.tax_form_signatures FOR SELECT
USING (
    recipient_id IN (SELECT id FROM public.recipients WHERE user_id = auth.uid())
    OR has_role(auth.uid(), 'compliance'::app_role)
    OR has_role(auth.uid(), 'deal_admin'::app_role)
);

CREATE POLICY "Service manage signatures"
ON public.tax_form_signatures FOR ALL
USING (auth.jwt() ->> 'role' = 'service_role');

-- Trigger to update updated_at
CREATE TRIGGER update_shareholder_pii_updated_at
    BEFORE UPDATE ON public.shareholder_pii
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();