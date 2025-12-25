-- Create deal_documents table to track uploaded files
CREATE TABLE IF NOT EXISTS public.deal_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  file_type TEXT NOT NULL,
  uploaded_by UUID NOT NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  description TEXT,
  category TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.deal_documents ENABLE ROW LEVEL SECURITY;

-- RLS Policies for deal_documents
CREATE POLICY "Users can view documents for their deals"
  ON public.deal_documents
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
        AND user_roles.deal_id = deal_documents.deal_id
    )
  );

CREATE POLICY "Deal admins can upload documents"
  ON public.deal_documents
  FOR INSERT
  WITH CHECK (
    (has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR 
     has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role) OR
     has_deal_role(auth.uid(), deal_id, 'legal_seller'::app_role))
    AND uploaded_by = auth.uid()
  );

CREATE POLICY "Deal admins can update documents"
  ON public.deal_documents
  FOR UPDATE
  USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR 
    has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_seller'::app_role)
  );

CREATE POLICY "Deal admins can delete documents"
  ON public.deal_documents
  FOR DELETE
  USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role) OR 
    has_deal_role(auth.uid(), deal_id, 'legal_buyer'::app_role) OR
    has_deal_role(auth.uid(), deal_id, 'legal_seller'::app_role)
  );

-- Storage policies for deal-documents bucket
CREATE POLICY "Users can view deal documents they have access to"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'deal-documents' AND
    EXISTS (
      SELECT 1 FROM public.deal_documents dd
      JOIN public.user_roles ur ON ur.deal_id = dd.deal_id
      WHERE dd.file_path = storage.objects.name
        AND ur.user_id = auth.uid()
    )
  );

CREATE POLICY "Deal admins can upload documents"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'deal-documents' AND
    (storage.foldername(name))[1] IN (
      SELECT deal_id::text FROM user_roles
      WHERE user_id = auth.uid()
        AND (role = 'deal_admin'::app_role OR 
             role = 'legal_buyer'::app_role OR 
             role = 'legal_seller'::app_role)
    )
  );

CREATE POLICY "Deal admins can delete documents"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'deal-documents' AND
    (storage.foldername(name))[1] IN (
      SELECT deal_id::text FROM user_roles
      WHERE user_id = auth.uid()
        AND (role = 'deal_admin'::app_role OR 
             role = 'legal_buyer'::app_role OR 
             role = 'legal_seller'::app_role)
    )
  );

-- Add trigger for updated_at
CREATE TRIGGER update_deal_documents_updated_at
  BEFORE UPDATE ON public.deal_documents
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for faster queries
CREATE INDEX idx_deal_documents_deal_id ON public.deal_documents(deal_id);
CREATE INDEX idx_deal_documents_uploaded_by ON public.deal_documents(uploaded_by);