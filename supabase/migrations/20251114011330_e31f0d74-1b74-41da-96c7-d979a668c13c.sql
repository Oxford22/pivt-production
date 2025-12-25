-- Newton conversations table
CREATE TABLE public.newton_conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  context_page TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Newton messages table
CREATE TABLE public.newton_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.newton_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  action JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Newton user preferences table
CREATE TABLE public.newton_preferences (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  frequently_used_queries TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.newton_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newton_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newton_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies for newton_conversations
CREATE POLICY "Users can manage their own conversations"
  ON public.newton_conversations
  FOR ALL
  USING (auth.uid() = user_id);

-- RLS Policies for newton_messages
CREATE POLICY "Users can view messages from their conversations"
  ON public.newton_messages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.newton_conversations
      WHERE newton_conversations.id = newton_messages.conversation_id
      AND newton_conversations.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert messages to their conversations"
  ON public.newton_messages
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.newton_conversations
      WHERE newton_conversations.id = newton_messages.conversation_id
      AND newton_conversations.user_id = auth.uid()
    )
  );

-- RLS Policies for newton_preferences
CREATE POLICY "Users can manage their own preferences"
  ON public.newton_preferences
  FOR ALL
  USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX idx_newton_conversations_user_id ON public.newton_conversations(user_id);
CREATE INDEX idx_newton_conversations_updated_at ON public.newton_conversations(updated_at DESC);
CREATE INDEX idx_newton_messages_conversation_id ON public.newton_messages(conversation_id);
CREATE INDEX idx_newton_messages_created_at ON public.newton_messages(created_at);

-- Trigger to update updated_at on conversations
CREATE TRIGGER update_newton_conversations_updated_at
  BEFORE UPDATE ON public.newton_conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_newton_preferences_updated_at
  BEFORE UPDATE ON public.newton_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

COMMENT ON TABLE public.newton_conversations IS 'Newton AI conversation history';
COMMENT ON TABLE public.newton_messages IS 'Messages within Newton conversations';
COMMENT ON TABLE public.newton_preferences IS 'User preferences and learning data for Newton';