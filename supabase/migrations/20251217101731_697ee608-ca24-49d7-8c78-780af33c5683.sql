-- Add trial fields to deals table
ALTER TABLE public.deals 
ADD COLUMN IF NOT EXISTS trial_status text DEFAULT 'active' CHECK (trial_status IN ('trial', 'converted', 'expired', 'active')),
ADD COLUMN IF NOT EXISTS trial_started_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS trial_last_active_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS trial_expires_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS conversion_date timestamp with time zone;

-- Create deal_versions table for version history
CREATE TABLE IF NOT EXISTS public.deal_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id uuid REFERENCES public.deals(id) ON DELETE CASCADE,
  version_number integer NOT NULL DEFAULT 1,
  cap_table_snapshot jsonb DEFAULT '[]'::jsonb,
  terms_snapshot jsonb DEFAULT '{}'::jsonb,
  waterfall_snapshot jsonb DEFAULT '{}'::jsonb,
  change_summary text,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create deal_invites table for collaboration
CREATE TABLE IF NOT EXISTS public.deal_invites (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id uuid REFERENCES public.deals(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer', 'editor', 'admin')),
  invited_by uuid REFERENCES public.profiles(id),
  accepted boolean DEFAULT false,
  accepted_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create trial_events table for analytics
CREATE TABLE IF NOT EXISTS public.trial_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id),
  deal_id uuid REFERENCES public.deals(id) ON DELETE SET NULL,
  event_name text NOT NULL,
  meta jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.deal_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_events ENABLE ROW LEVEL SECURITY;

-- RLS policies for deal_versions
CREATE POLICY "Users can view versions for their deals" ON public.deal_versions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = deal_versions.deal_id)
    OR EXISTS (SELECT 1 FROM deals WHERE id = deal_versions.deal_id AND created_by = auth.uid())
  );

CREATE POLICY "Users can create versions for their deals" ON public.deal_versions
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM deals WHERE id = deal_id AND created_by = auth.uid())
    OR has_deal_role(auth.uid(), deal_id, 'deal_admin'::app_role)
  );

-- RLS policies for deal_invites
CREATE POLICY "Users can view invites for their deals" ON public.deal_invites
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM deals WHERE id = deal_id AND created_by = auth.uid())
    OR email = (SELECT email FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can create invites for their deals" ON public.deal_invites
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM deals WHERE id = deal_id AND created_by = auth.uid())
  );

CREATE POLICY "Users can update their own invites" ON public.deal_invites
  FOR UPDATE USING (
    email = (SELECT email FROM profiles WHERE id = auth.uid())
  );

-- RLS policies for trial_events
CREATE POLICY "Users can view their own events" ON public.trial_events
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create their own events" ON public.trial_events
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_deal_versions_deal_id ON public.deal_versions(deal_id);
CREATE INDEX IF NOT EXISTS idx_trial_events_user_id ON public.trial_events(user_id);
CREATE INDEX IF NOT EXISTS idx_trial_events_deal_id ON public.trial_events(deal_id);