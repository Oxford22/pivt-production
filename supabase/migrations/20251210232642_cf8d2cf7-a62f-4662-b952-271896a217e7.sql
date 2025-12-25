-- Drop the overly permissive policy that allows all authenticated users to read all corrections
DROP POLICY IF EXISTS "Users can view all corrections for learning" ON public.extraction_corrections;

-- Create a restricted policy that only allows users to view their own corrections
CREATE POLICY "Users can view own corrections"
ON public.extraction_corrections
FOR SELECT
USING (auth.uid() = user_id);