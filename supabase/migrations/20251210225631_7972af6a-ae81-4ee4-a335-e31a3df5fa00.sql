-- Drop all existing policies on deals table
DROP POLICY IF EXISTS "Authenticated users can create deals" ON public.deals;
DROP POLICY IF EXISTS "Deal admins can update deals" ON public.deals;
DROP POLICY IF EXISTS "Users can view deals they're involved in" ON public.deals;

-- Recreate policies as explicitly PERMISSIVE

-- INSERT: Any authenticated user can create a deal if they set themselves as created_by
CREATE POLICY "Authenticated users can create deals"
ON public.deals
AS PERMISSIVE
FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

-- SELECT: Users can view deals they have a role for OR deals they created
CREATE POLICY "Users can view deals they're involved in"
ON public.deals
AS PERMISSIVE
FOR SELECT
TO authenticated
USING (
  created_by = auth.uid() 
  OR EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.deal_id = deals.id
  )
);

-- UPDATE: Deal admins can update deals
CREATE POLICY "Deal admins can update deals"
ON public.deals
AS PERMISSIVE
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'deal_admin'::app_role) 
  OR has_deal_role(auth.uid(), id, 'deal_admin'::app_role)
);