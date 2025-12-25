-- Create enum for discrepancy types
CREATE TYPE public.discrepancy_type AS ENUM (
  'payment_amount_mismatch',
  'name_mismatch', 
  'missing_recipient',
  'share_count_mismatch',
  'purchase_price_mismatch',
  'per_share_price_error',
  'escrow_amount_mismatch',
  'duplicate_recipient',
  'invalid_bank_details'
);

-- Create enum for discrepancy severity
CREATE TYPE public.discrepancy_severity AS ENUM ('critical', 'warning', 'info');

-- Create enum for discrepancy status
CREATE TYPE public.discrepancy_status AS ENUM ('pending', 'resolved', 'ignored');

-- Create deal_discrepancies table
CREATE TABLE public.deal_discrepancies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  type discrepancy_type NOT NULL,
  severity discrepancy_severity NOT NULL,
  field TEXT NOT NULL,
  description TEXT NOT NULL,
  source_a_label TEXT NOT NULL,
  source_a_value TEXT NOT NULL,
  source_b_label TEXT NOT NULL,
  source_b_value TEXT NOT NULL,
  variance NUMERIC,
  variance_description TEXT,
  status discrepancy_status NOT NULL DEFAULT 'pending',
  resolved_by UUID REFERENCES public.profiles(id),
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolution_notes TEXT,
  recipient_id UUID REFERENCES public.recipients(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add extracted_data column to deal_documents for storing AI extraction results
ALTER TABLE public.deal_documents 
ADD COLUMN IF NOT EXISTS extracted_data JSONB,
ADD COLUMN IF NOT EXISTS extraction_confidence NUMERIC,
ADD COLUMN IF NOT EXISTS extraction_status TEXT DEFAULT 'pending';

-- Add bank details columns to recipients table
ALTER TABLE public.recipients
ADD COLUMN IF NOT EXISTS bank_name TEXT,
ADD COLUMN IF NOT EXISTS routing_number TEXT,
ADD COLUMN IF NOT EXISTS account_number TEXT,
ADD COLUMN IF NOT EXISTS shares INTEGER,
ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'pending';

-- Add deal metadata columns
ALTER TABLE public.deals
ADD COLUMN IF NOT EXISTS buyer_name TEXT,
ADD COLUMN IF NOT EXISTS target_company TEXT,
ADD COLUMN IF NOT EXISTS escrow_percentage NUMERIC,
ADD COLUMN IF NOT EXISTS escrow_period_months INTEGER,
ADD COLUMN IF NOT EXISTS per_share_price NUMERIC;

-- Enable RLS on deal_discrepancies
ALTER TABLE public.deal_discrepancies ENABLE ROW LEVEL SECURITY;

-- RLS policies for deal_discrepancies
CREATE POLICY "Users can view discrepancies for their deals"
ON public.deal_discrepancies
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM user_roles
  WHERE user_roles.user_id = auth.uid()
  AND user_roles.deal_id = deal_discrepancies.deal_id
));

CREATE POLICY "Deal admins can manage discrepancies"
ON public.deal_discrepancies
FOR ALL
USING (
  has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
  has_deal_role(auth.uid(), deal_id, 'legal_buyer') OR
  has_deal_role(auth.uid(), deal_id, 'legal_seller') OR
  has_deal_role(auth.uid(), deal_id, 'compliance')
);

-- Create trigger for updated_at
CREATE TRIGGER update_deal_discrepancies_updated_at
BEFORE UPDATE ON public.deal_discrepancies
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();