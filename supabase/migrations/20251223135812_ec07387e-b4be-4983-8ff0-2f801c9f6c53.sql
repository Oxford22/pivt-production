-- Fix security definer views by setting security_invoker = true
-- This ensures RLS policies of the querying user are applied

ALTER VIEW public.v_deal_canonical_metrics SET (security_invoker = true);
ALTER VIEW public.v_deal_extraction_coverage SET (security_invoker = true);