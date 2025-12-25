-- Drop existing restrictive INSERT policy
DROP POLICY IF EXISTS "Authenticated users can create deals" ON public.deals;

-- Create a PERMISSIVE INSERT policy
CREATE POLICY "Authenticated users can create deals"
ON public.deals
FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

-- Create the missing trigger for assigning deal_admin role
DROP TRIGGER IF EXISTS assign_deal_admin_trigger ON public.deals;

CREATE TRIGGER assign_deal_admin_trigger
AFTER INSERT ON public.deals
FOR EACH ROW
EXECUTE FUNCTION public.assign_deal_admin_on_create();