-- Add unique constraint that includes deal_id for the ON CONFLICT clause
ALTER TABLE public.user_roles 
DROP CONSTRAINT IF EXISTS user_roles_user_id_role_key;

-- Create a new unique constraint that covers user_id, role, and deal_id
ALTER TABLE public.user_roles 
ADD CONSTRAINT user_roles_user_deal_role_unique UNIQUE (user_id, deal_id, role);

-- Update the trigger function to use the correct conflict target
CREATE OR REPLACE FUNCTION public.assign_deal_admin_on_create()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role, deal_id)
  VALUES (NEW.created_by, 'deal_admin', NEW.id)
  ON CONFLICT (user_id, deal_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;