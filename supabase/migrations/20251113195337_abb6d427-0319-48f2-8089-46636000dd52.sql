-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('kyc-documents', 'kyc-documents', false);
INSERT INTO storage.buckets (id, name, public) VALUES ('deal-documents', 'deal-documents', false);

-- Storage policies for KYC documents
CREATE POLICY "Recipients can upload their own KYC documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'kyc-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Recipients can view their own KYC documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'kyc-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Compliance can view all KYC documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'kyc-documents' AND
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
        AND role = 'compliance'
    )
  );

-- Storage policies for deal documents  
CREATE POLICY "Deal staff can upload deal documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'deal-documents' AND
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role IN ('deal_admin', 'legal_buyer', 'legal_seller')
    )
  );

CREATE POLICY "Deal participants can view deal documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'deal-documents'
  );