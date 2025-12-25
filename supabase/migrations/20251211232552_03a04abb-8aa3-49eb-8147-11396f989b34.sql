-- Drop the overly permissive system policy
DROP POLICY IF EXISTS "System can manage ontology relationships" ON public.ontology_relationships;

-- Create specific policies for managing ontology relationships based on deal access
-- Users with deal_admin, legal_buyer, or legal_seller roles can manage relationships for their deals
CREATE POLICY "Deal staff can manage ontology relationships"
ON public.ontology_relationships
FOR ALL
USING (
  -- Check if user has appropriate role for the deal referenced in from_id or to_id
  (from_type = 'deal' AND (
    has_deal_role(auth.uid(), from_id, 'deal_admin') OR
    has_deal_role(auth.uid(), from_id, 'legal_buyer') OR
    has_deal_role(auth.uid(), from_id, 'legal_seller')
  )) OR
  (to_type = 'deal' AND (
    has_deal_role(auth.uid(), to_id, 'deal_admin') OR
    has_deal_role(auth.uid(), to_id, 'legal_buyer') OR
    has_deal_role(auth.uid(), to_id, 'legal_seller')
  ))
)
WITH CHECK (
  (from_type = 'deal' AND (
    has_deal_role(auth.uid(), from_id, 'deal_admin') OR
    has_deal_role(auth.uid(), from_id, 'legal_buyer') OR
    has_deal_role(auth.uid(), from_id, 'legal_seller')
  )) OR
  (to_type = 'deal' AND (
    has_deal_role(auth.uid(), to_id, 'deal_admin') OR
    has_deal_role(auth.uid(), to_id, 'legal_buyer') OR
    has_deal_role(auth.uid(), to_id, 'legal_seller')
  ))
);