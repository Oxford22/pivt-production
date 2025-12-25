-- Drop the security definer view and recreate with security invoker
DROP VIEW IF EXISTS public.kyc_data_secure;

-- Fix mask_sensitive_field function to include search_path
CREATE OR REPLACE FUNCTION public.mask_sensitive_field(value text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
BEGIN
  IF value IS NULL OR length(value) <= 4 THEN
    RETURN '****';
  END IF;
  RETURN repeat('*', length(value) - 4) || right(value, 4);
END;
$$;

-- Recreate the view with SECURITY INVOKER (default, explicit for clarity)
CREATE VIEW public.kyc_data_secure 
WITH (security_invoker = true)
AS
SELECT 
  kd.id,
  kd.recipient_id,
  kd.full_name,
  kd.date_of_birth,
  CASE WHEN public.can_view_unmasked_kyc(auth.uid(), kd.recipient_id) 
    THEN kd.address_line1 
    ELSE public.mask_sensitive_field(kd.address_line1) 
  END as address_line1,
  CASE WHEN public.can_view_unmasked_kyc(auth.uid(), kd.recipient_id) 
    THEN kd.address_line2 
    ELSE public.mask_sensitive_field(kd.address_line2) 
  END as address_line2,
  kd.city,
  kd.state,
  CASE WHEN public.can_view_unmasked_kyc(auth.uid(), kd.recipient_id) 
    THEN kd.postal_code 
    ELSE public.mask_sensitive_field(kd.postal_code) 
  END as postal_code,
  kd.country,
  kd.phone,
  CASE WHEN public.can_view_unmasked_kyc(auth.uid(), kd.recipient_id) 
    THEN kd.tax_id 
    ELSE public.mask_sensitive_field(kd.tax_id) 
  END as tax_id,
  kd.bank_name,
  CASE WHEN public.can_view_unmasked_kyc(auth.uid(), kd.recipient_id) 
    THEN kd.account_number 
    ELSE public.mask_sensitive_field(kd.account_number) 
  END as account_number,
  CASE WHEN public.can_view_unmasked_kyc(auth.uid(), kd.recipient_id) 
    THEN kd.routing_number 
    ELSE public.mask_sensitive_field(kd.routing_number) 
  END as routing_number,
  CASE WHEN public.can_view_unmasked_kyc(auth.uid(), kd.recipient_id) 
    THEN kd.swift_bic 
    ELSE public.mask_sensitive_field(kd.swift_bic) 
  END as swift_bic,
  CASE WHEN public.can_view_unmasked_kyc(auth.uid(), kd.recipient_id) 
    THEN kd.iban 
    ELSE public.mask_sensitive_field(kd.iban) 
  END as iban,
  kd.submitted_at,
  kd.reviewed_at,
  kd.reviewed_by,
  kd.created_at,
  kd.updated_at
FROM public.kyc_data kd;

-- Grant access to authenticated users
GRANT SELECT ON public.kyc_data_secure TO authenticated;