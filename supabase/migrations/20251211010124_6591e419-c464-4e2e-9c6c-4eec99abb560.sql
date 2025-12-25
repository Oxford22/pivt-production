-- Create a function to mask sensitive data (shows only last 4 characters)
CREATE OR REPLACE FUNCTION public.mask_sensitive_field(value text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF value IS NULL OR length(value) <= 4 THEN
    RETURN '****';
  END IF;
  RETURN repeat('*', length(value) - 4) || right(value, 4);
END;
$$;

-- Create a function to check if user can view unmasked KYC data
CREATE OR REPLACE FUNCTION public.can_view_unmasked_kyc(_user_id uuid, _recipient_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    -- User is the recipient themselves
    SELECT 1 FROM recipients r
    WHERE r.id = _recipient_id 
    AND r.user_id = _user_id
  ) OR EXISTS (
    -- User has compliance role for the recipient's deal
    SELECT 1 FROM recipients r
    JOIN user_roles ur ON ur.deal_id = r.deal_id
    WHERE r.id = _recipient_id
    AND ur.user_id = _user_id
    AND ur.role = 'compliance'
  )
$$;

-- Create a secure view for KYC data with automatic masking
CREATE OR REPLACE VIEW public.kyc_data_secure AS
SELECT 
  kd.id,
  kd.recipient_id,
  kd.full_name,
  kd.date_of_birth,
  -- Mask address fields for non-authorized users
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
  -- Always mask highly sensitive financial fields
  CASE WHEN public.can_view_unmasked_kyc(auth.uid(), kd.recipient_id) 
    THEN kd.tax_id 
    ELSE public.mask_sensitive_field(kd.tax_id) 
  END as tax_id,
  CASE WHEN public.can_view_unmasked_kyc(auth.uid(), kd.recipient_id) 
    THEN kd.bank_name 
    ELSE kd.bank_name -- Bank name is okay to show
  END as bank_name,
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

-- Grant access to the secure view
GRANT SELECT ON public.kyc_data_secure TO authenticated;

-- Create an audit log trigger for KYC data access
CREATE OR REPLACE FUNCTION public.log_kyc_access()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_log (
    user_id,
    action_type,
    action_description,
    entity_type,
    entity_id,
    metadata
  ) VALUES (
    auth.uid(),
    'kyc_data_access',
    'Accessed KYC data for recipient',
    'kyc_data',
    NEW.id,
    jsonb_build_object(
      'recipient_id', NEW.recipient_id,
      'access_type', CASE 
        WHEN public.can_view_unmasked_kyc(auth.uid(), NEW.recipient_id) 
        THEN 'full_access' 
        ELSE 'masked_access' 
      END
    )
  );
  RETURN NEW;
END;
$$;