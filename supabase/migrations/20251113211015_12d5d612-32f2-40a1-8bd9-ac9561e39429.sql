-- Create document_validations table for audit trail
CREATE TABLE IF NOT EXISTS public.document_validations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  document_id UUID REFERENCES public.deal_documents(id) ON DELETE SET NULL,
  document_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  uploaded_by UUID NOT NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Validation results
  validation_passed BOOLEAN NOT NULL,
  total_checks INTEGER NOT NULL DEFAULT 0,
  failed_checks INTEGER NOT NULL DEFAULT 0,
  validation_results JSONB NOT NULL,
  confidence_scores JSONB,
  
  -- Resolution tracking
  resolution_status TEXT NOT NULL DEFAULT 'pending',
  resolved_by UUID,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolution_notes TEXT,
  
  -- Outreach tracking
  outreach_sent BOOLEAN DEFAULT false,
  outreach_sent_at TIMESTAMP WITH TIME ZONE,
  outreach_sent_by UUID,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add check constraint for resolution_status
ALTER TABLE public.document_validations 
ADD CONSTRAINT valid_resolution_status 
CHECK (resolution_status IN ('pending', 'in_review', 'resolved', 'escalated', 'dismissed'));

-- Enable RLS
ALTER TABLE public.document_validations ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view validations for their deals"
  ON public.document_validations
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
        AND user_roles.deal_id = document_validations.deal_id
    )
  );

CREATE POLICY "Deal admins can insert validations"
  ON public.document_validations
  FOR INSERT
  WITH CHECK (
    (has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR 
     has_deal_role(auth.uid(), deal_id, 'compliance'::app_role) OR
     has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role) OR
     has_deal_role(auth.uid(), deal_id, 'legal_seller'::app_role))
    AND uploaded_by = auth.uid()
  );

CREATE POLICY "Deal admins can update validations"
  ON public.document_validations
  FOR UPDATE
  USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR 
    has_deal_role(auth.uid(), deal_id, 'compliance'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_seller'::app_role)
  );

-- Add trigger for updated_at
CREATE TRIGGER update_document_validations_updated_at
  BEFORE UPDATE ON public.document_validations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better query performance
CREATE INDEX idx_document_validations_deal_id ON public.document_validations(deal_id);
CREATE INDEX idx_document_validations_uploaded_by ON public.document_validations(uploaded_by);
CREATE INDEX idx_document_validations_resolution_status ON public.document_validations(resolution_status);
CREATE INDEX idx_document_validations_validation_passed ON public.document_validations(validation_passed);
CREATE INDEX idx_document_validations_uploaded_at ON public.document_validations(uploaded_at DESC);