-- Drop the existing unique constraint
ALTER TABLE public.deal_financials 
DROP CONSTRAINT IF EXISTS deal_financials_deal_id_metric_type_period_source_document_id_key;

-- Add canonical column for tracking official display value
ALTER TABLE public.deal_financials 
ADD COLUMN IF NOT EXISTS is_canonical BOOLEAN DEFAULT false;

-- Add audit columns for compliance tracking
ALTER TABLE public.deal_financials 
ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES public.profiles(id);

ALTER TABLE public.deal_financials 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Create new unique constraint including source_page
ALTER TABLE public.deal_financials 
ADD CONSTRAINT deal_financials_unique_per_page 
UNIQUE(deal_id, metric_type, period, source_document_id, source_page);

-- Create index for canonical lookups
CREATE INDEX IF NOT EXISTS idx_deal_financials_canonical 
ON public.deal_financials(deal_id, metric_type, period, is_canonical) 
WHERE is_canonical = true AND deleted_at IS NULL;

-- Create index for soft delete queries
CREATE INDEX IF NOT EXISTS idx_deal_financials_active 
ON public.deal_financials(deal_id) 
WHERE deleted_at IS NULL;

-- Add comment explaining canonical logic
COMMENT ON COLUMN public.deal_financials.is_canonical IS 'True if this is the authoritative value for display. Auto-set by trust priority, user can override.';
COMMENT ON COLUMN public.deal_financials.deleted_at IS 'Soft delete timestamp for audit compliance';
COMMENT ON COLUMN public.deal_financials.updated_by IS 'User who last modified this record';