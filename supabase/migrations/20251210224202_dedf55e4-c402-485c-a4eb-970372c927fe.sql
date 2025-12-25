-- Drop the existing restrictive INSERT policy
DROP POLICY IF EXISTS "Deal admins can create deals" ON public.deals;

-- Create a new policy allowing authenticated users to create deals where they are the creator
CREATE POLICY "Authenticated users can create deals"
ON public.deals
FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

-- Create a trigger function to automatically assign deal_admin role to deal creator
CREATE OR REPLACE FUNCTION public.assign_deal_admin_on_create()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role, deal_id)
  VALUES (NEW.created_by, 'deal_admin', NEW.id)
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Create trigger to run after deal creation
DROP TRIGGER IF EXISTS assign_deal_admin_trigger ON public.deals;
CREATE TRIGGER assign_deal_admin_trigger
AFTER INSERT ON public.deals
FOR EACH ROW
EXECUTE FUNCTION public.assign_deal_admin_on_create();