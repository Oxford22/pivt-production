-- Create enum for agent status
CREATE TYPE agent_status AS ENUM ('active', 'paused', 'draft');

-- Create enum for agent run status
CREATE TYPE agent_run_status AS ENUM ('running', 'success', 'failed', 'cancelled');

-- Create newton_agents table
CREATE TABLE public.newton_agents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  trigger_type TEXT NOT NULL, -- 'scheduled', 'event', 'manual', 'conversation'
  trigger_config JSONB DEFAULT '{}'::jsonb,
  flow_definition JSONB DEFAULT '[]'::jsonb, -- array of steps/actions
  status agent_status NOT NULL DEFAULT 'draft',
  last_run_at TIMESTAMP WITH TIME ZONE,
  run_count INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create newton_agent_runs table for execution history
CREATE TABLE public.newton_agent_runs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id UUID NOT NULL REFERENCES public.newton_agents(id) ON DELETE CASCADE,
  status agent_run_status NOT NULL DEFAULT 'running',
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  result_data JSONB,
  execution_time_ms INTEGER
);

-- Enable RLS
ALTER TABLE public.newton_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newton_agent_runs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for newton_agents
CREATE POLICY "Users can manage their own agents"
  ON public.newton_agents
  FOR ALL
  USING (auth.uid() = user_id);

-- RLS Policies for newton_agent_runs
CREATE POLICY "Users can view runs for their agents"
  ON public.newton_agent_runs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.newton_agents
      WHERE newton_agents.id = newton_agent_runs.agent_id
      AND newton_agents.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert agent runs"
  ON public.newton_agent_runs
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.newton_agents
      WHERE newton_agents.id = newton_agent_runs.agent_id
      AND newton_agents.user_id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX idx_newton_agents_user_id ON public.newton_agents(user_id);
CREATE INDEX idx_newton_agents_status ON public.newton_agents(status);
CREATE INDEX idx_newton_agent_runs_agent_id ON public.newton_agent_runs(agent_id);
CREATE INDEX idx_newton_agent_runs_started_at ON public.newton_agent_runs(started_at DESC);

-- Create trigger for updated_at
CREATE TRIGGER update_newton_agents_updated_at
  BEFORE UPDATE ON public.newton_agents
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add helpful comments
COMMENT ON TABLE public.newton_agents IS 'Newton AI agents with automation workflows';
COMMENT ON TABLE public.newton_agent_runs IS 'Execution history for Newton agents';