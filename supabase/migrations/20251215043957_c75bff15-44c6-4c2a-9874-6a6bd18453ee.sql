-- Create sync history table for Palantir/Foundry sync tracking
CREATE TABLE public.sync_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  sync_type TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'pending',
  records_created INTEGER DEFAULT 0,
  records_updated INTEGER DEFAULT 0,
  records_failed INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE public.sync_history ENABLE ROW LEVEL SECURITY;

-- Users can view their own sync history
CREATE POLICY "Users can view their own sync history"
ON public.sync_history
FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own sync history
CREATE POLICY "Users can insert their own sync history"
ON public.sync_history
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own sync history
CREATE POLICY "Users can update their own sync history"
ON public.sync_history
FOR UPDATE
USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX idx_sync_history_user_id ON public.sync_history(user_id);
CREATE INDEX idx_sync_history_deal_id ON public.sync_history(deal_id);
CREATE INDEX idx_sync_history_started_at ON public.sync_history(started_at DESC);