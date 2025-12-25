import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Conversation {
  id: string;
  title: string | null;
  context_page: string | null;
  created_at: string;
  updated_at: string;
}

interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  action?: Record<string, any>;
  created_at: string;
}

interface UserPreferences {
  preferences: Record<string, any>;
  frequently_used_queries: string[];
}

export function useNewtonMemory() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversation, setCurrentConversation] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>({
    preferences: {},
    frequently_used_queries: [],
  });
  const [loading, setLoading] = useState(false);

  // Load user's conversations
  const loadConversations = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("newton_conversations")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(10);

      if (error) throw error;
      setConversations(data || []);
    } catch (error) {
      console.error("Failed to load conversations:", error);
    }
  }, []);

  // Load user preferences
  const loadPreferences = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("newton_preferences")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") throw error; // Ignore "not found" error
      
      if (data) {
        setPreferences({
          preferences: (data.preferences as Record<string, any>) || {},
          frequently_used_queries: data.frequently_used_queries || [],
        });
      }
    } catch (error) {
      console.error("Failed to load preferences:", error);
    }
  }, []);

  // Create a new conversation
  const createConversation = useCallback(async (contextPage?: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from("newton_conversations")
        .insert({
          user_id: user.id,
          title: null,
          context_page: contextPage,
        })
        .select()
        .single();

      if (error) throw error;

      setCurrentConversation(data.id);
      await loadConversations();
      return data.id;
    } catch (error) {
      console.error("Failed to create conversation:", error);
      toast.error("Failed to create conversation");
      return null;
    }
  }, [loadConversations]);

  // Load messages for a conversation
  const loadMessages = useCallback(async (conversationId: string): Promise<Message[]> => {
    try {
      const { data, error } = await supabase
        .from("newton_messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      return (data || []).map((msg) => ({
        ...msg,
        role: msg.role as "user" | "assistant" | "system",
        action: msg.action as Record<string, any> | undefined,
      }));
    } catch (error) {
      console.error("Failed to load messages:", error);
      return [];
    }
  }, []);

  // Save a message to the current conversation
  const saveMessage = useCallback(async (
    conversationId: string,
    role: "user" | "assistant" | "system",
    content: string,
    action?: any
  ) => {
    try {
      const { error } = await supabase
        .from("newton_messages")
        .insert({
          conversation_id: conversationId,
          role,
          content,
          action,
        });

      if (error) throw error;

      // Update conversation's updated_at
      await supabase
        .from("newton_conversations")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", conversationId);

      // Generate title if this is the first user message
      if (role === "user") {
        const { data: messages } = await supabase
          .from("newton_messages")
          .select("id")
          .eq("conversation_id", conversationId)
          .eq("role", "user");

        if (messages && messages.length === 1) {
          // First user message - generate title
          const title = content.length > 50 
            ? content.substring(0, 47) + "..." 
            : content;
          
          await supabase
            .from("newton_conversations")
            .update({ title })
            .eq("id", conversationId);
        }
      }
    } catch (error) {
      console.error("Failed to save message:", error);
    }
  }, []);

  // Track frequently used query
  const trackQuery = useCallback(async (query: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get current preferences
      const { data: current } = await supabase
        .from("newton_preferences")
        .select("frequently_used_queries")
        .eq("user_id", user.id)
        .single();

      const queries = current?.frequently_used_queries || [];
      
      // Add query if not already in list
      if (!queries.includes(query)) {
        const updated = [...queries, query].slice(-20); // Keep last 20

        await supabase
          .from("newton_preferences")
          .upsert({
            user_id: user.id,
            frequently_used_queries: updated,
          });
      }
    } catch (error) {
      console.error("Failed to track query:", error);
    }
  }, []);

  // Update preferences
  const updatePreferences = useCallback(async (newPreferences: Record<string, any>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase
        .from("newton_preferences")
        .upsert({
          user_id: user.id,
          preferences: newPreferences,
        });

      setPreferences((prev) => ({
        ...prev,
        preferences: newPreferences,
      }));
    } catch (error) {
      console.error("Failed to update preferences:", error);
      toast.error("Failed to save preferences");
    }
  }, []);

  // Delete a conversation
  const deleteConversation = useCallback(async (conversationId: string) => {
    try {
      const { error } = await supabase
        .from("newton_conversations")
        .delete()
        .eq("id", conversationId);

      if (error) throw error;

      await loadConversations();
      if (currentConversation === conversationId) {
        setCurrentConversation(null);
      }
      toast.success("Conversation deleted");
    } catch (error) {
      console.error("Failed to delete conversation:", error);
      toast.error("Failed to delete conversation");
    }
  }, [currentConversation, loadConversations]);

  // Load on mount
  useEffect(() => {
    loadConversations();
    loadPreferences();
  }, [loadConversations, loadPreferences]);

  return {
    conversations,
    currentConversation,
    setCurrentConversation,
    preferences,
    loading,
    createConversation,
    loadMessages,
    saveMessage,
    trackQuery,
    updatePreferences,
    deleteConversation,
    loadConversations,
  };
}
