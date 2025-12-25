-- Drop the overly permissive policy that exposes emails across deals
DROP POLICY IF EXISTS "Users can view profiles in shared deals" ON public.profiles;

-- Create a security definer function to get limited profile info for deal participants
-- This allows checking if users are in the same deal without exposing sensitive data
CREATE OR REPLACE FUNCTION public.get_deal_participant_name(_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT full_name FROM public.profiles WHERE id = _user_id
$$;

-- Create a function to check if two users share a deal (for UI purposes only)
CREATE OR REPLACE FUNCTION public.shares_deal_with(_current_user_id uuid, _other_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur1
    JOIN public.user_roles ur2 ON ur1.deal_id = ur2.deal_id
    WHERE ur1.user_id = _current_user_id
      AND ur2.user_id = _other_user_id
      AND ur1.deal_id IS NOT NULL
  )
$$;