import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Agent {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  trigger_config: Record<string, any>;
  flow_definition: any[];
  status: "active" | "paused" | "draft";
  last_run_at: string | null;
  run_count: number;
  success_count: number;
  created_at: string;
  updated_at: string;
}

export interface AgentRun {
  id: string;
  agent_id: string;
  status: "running" | "success" | "failed" | "cancelled";
  started_at: string;
  completed_at: string | null;
  error_message: string | null;
  result_data: Record<string, any> | null;
  execution_time_ms: number | null;
}

export function useNewtonAgents() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(false);
  const [agentRuns, setAgentRuns] = useState<AgentRun[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);

  // Load all agents for the current user
  const loadAgents = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("newton_agents")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) throw error;
      setAgents((data || []) as Agent[]);
    } catch (error) {
      console.error("Failed to load agents:", error);
      toast.error("Failed to load agents");
    } finally {
      setLoading(false);
    }
  }, []);

  // Create a new agent
  const createAgent = useCallback(async (agentData: {
    name: string;
    description?: string;
    trigger_type: string;
    trigger_config?: Record<string, any>;
    flow_definition?: any[];
  }) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("You must be logged in to create agents");
        return null;
      }

      const { data, error } = await supabase
        .from("newton_agents")
        .insert({
          user_id: user.id,
          name: agentData.name,
          description: agentData.description || null,
          trigger_type: agentData.trigger_type,
          trigger_config: agentData.trigger_config || {},
          flow_definition: agentData.flow_definition || [],
          status: "draft",
        })
        .select()
        .single();

      if (error) throw error;

      await loadAgents();
      toast.success("Agent created successfully");
      return data;
    } catch (error) {
      console.error("Failed to create agent:", error);
      toast.error("Failed to create agent");
      return null;
    }
  }, [loadAgents]);

  // Update an existing agent
  const updateAgent = useCallback(async (
    agentId: string,
    updates: Partial<Agent>
  ) => {
    try {
      const { error } = await supabase
        .from("newton_agents")
        .update(updates)
        .eq("id", agentId);

      if (error) throw error;

      await loadAgents();
      toast.success("Agent updated successfully");
    } catch (error) {
      console.error("Failed to update agent:", error);
      toast.error("Failed to update agent");
    }
  }, [loadAgents]);

  // Delete an agent
  const deleteAgent = useCallback(async (agentId: string) => {
    try {
      const { error } = await supabase
        .from("newton_agents")
        .delete()
        .eq("id", agentId);

      if (error) throw error;

      await loadAgents();
      toast.success("Agent deleted successfully");
    } catch (error) {
      console.error("Failed to delete agent:", error);
      toast.error("Failed to delete agent");
    }
  }, [loadAgents]);

  // Toggle agent status (active/paused)
  const toggleAgentStatus = useCallback(async (agentId: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "paused" : "active";
    await updateAgent(agentId, { status: newStatus });
  }, [updateAgent]);

  // Load agent runs for a specific agent
  const loadAgentRuns = useCallback(async (agentId: string) => {
    try {
      setRunsLoading(true);
      const { data, error } = await supabase
        .from("newton_agent_runs")
        .select("*")
        .eq("agent_id", agentId)
        .order("started_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      setAgentRuns((data || []) as AgentRun[]);
    } catch (error) {
      console.error("Failed to load agent runs:", error);
      setAgentRuns([]);
    } finally {
      setRunsLoading(false);
    }
  }, []);

  // Initialize: load agents on mount
  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  return {
    agents,
    loading,
    agentRuns,
    runsLoading,
    loadAgents,
    createAgent,
    updateAgent,
    deleteAgent,
    toggleAgentStatus,
    loadAgentRuns,
  };
}
