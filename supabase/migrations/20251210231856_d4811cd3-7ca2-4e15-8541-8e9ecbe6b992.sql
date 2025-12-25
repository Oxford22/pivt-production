-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Create policy allowing users to view their own profile
CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- Create policy allowing users to view profiles of people in shared deals
CREATE POLICY "Users can view profiles in shared deals"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM user_roles ur1
    JOIN user_roles ur2 ON ur1.deal_id = ur2.deal_id
    WHERE ur1.user_id = auth.uid() 
    AND ur2.user_id = profiles.id
    AND ur1.deal_id IS NOT NULL
  )
);