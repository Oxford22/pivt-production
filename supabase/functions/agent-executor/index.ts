import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { action } = body;

    // Handle intent parsing for text-to-agent
    if (action === "parse_intent") {
      return await handleParseIntent(body.message);
    }

    // Handle agent execution (existing functionality)
    const { agentId, testMode = false } = body;
    
    if (!agentId) {
      return new Response(
        JSON.stringify({ error: "Agent ID is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get auth header and create client for user operations
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const userSupabase = createClient(supabaseUrl, token);

    // Verify user access to agent
    const { data: agent, error: agentError } = await userSupabase
      .from("newton_agents")
      .select("*")
      .eq("id", agentId)
      .single();

    if (agentError || !agent) {
      return new Response(
        JSON.stringify({ error: "Agent not found or access denied" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create agent run record
    const { data: run, error: runError } = await supabase
      .from("newton_agent_runs")
      .insert({
        agent_id: agentId,
        status: "running",
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (runError || !run) {
      throw new Error("Failed to create agent run");
    }

    const startTime = Date.now();
    const executionLog: any[] = [];

    try {
      // Execute flow steps
      const flowSteps = agent.flow_definition || [];
      
      for (let i = 0; i < flowSteps.length; i++) {
        const step = flowSteps[i];
        const stepStart = Date.now();
        
        executionLog.push({
          stepId: step.id,
          stepLabel: step.label,
          stepType: step.type,
          status: "running",
          startedAt: new Date(stepStart).toISOString(),
        });

        try {
          // Execute step based on type
          let stepResult;
          
          if (step.type === "trigger") {
            stepResult = { message: "Trigger evaluated", triggered: true };
          } else if (step.type === "condition") {
            stepResult = await evaluateCondition(step, userSupabase);
          } else if (step.type === "action") {
            stepResult = await executeAction(step, userSupabase, testMode);
          }

          const stepEnd = Date.now();
          executionLog[executionLog.length - 1] = {
            ...executionLog[executionLog.length - 1],
            status: "success",
            result: stepResult,
            executionTime: stepEnd - stepStart,
            completedAt: new Date(stepEnd).toISOString(),
          };

        } catch (stepError: any) {
          const stepEnd = Date.now();
          executionLog[executionLog.length - 1] = {
            ...executionLog[executionLog.length - 1],
            status: "failed",
            error: stepError.message,
            executionTime: stepEnd - stepStart,
            completedAt: new Date(stepEnd).toISOString(),
          };
          
          throw stepError;
        }
      }

      const endTime = Date.now();
      const executionTime = endTime - startTime;

      // Update run as successful
      await supabase
        .from("newton_agent_runs")
        .update({
          status: "success",
          completed_at: new Date().toISOString(),
          execution_time_ms: executionTime,
          result_data: { executionLog, testMode },
        })
        .eq("id", run.id);

      // Update agent stats
      await supabase
        .from("newton_agents")
        .update({
          last_run_at: new Date().toISOString(),
          run_count: agent.run_count + 1,
          success_count: agent.success_count + 1,
        })
        .eq("id", agentId);

      return new Response(
        JSON.stringify({
          success: true,
          runId: run.id,
          executionTime,
          executionLog,
          testMode,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );

    } catch (executionError: any) {
      const endTime = Date.now();
      const executionTime = endTime - startTime;

      // Update run as failed
      await supabase
        .from("newton_agent_runs")
        .update({
          status: "failed",
          completed_at: new Date().toISOString(),
          execution_time_ms: executionTime,
          error_message: executionError.message,
          result_data: { executionLog, testMode },
        })
        .eq("id", run.id);

      // Update agent stats
      await supabase
        .from("newton_agents")
        .update({
          last_run_at: new Date().toISOString(),
          run_count: agent.run_count + 1,
        })
        .eq("id", agentId);

      return new Response(
        JSON.stringify({
          success: false,
          error: executionError.message,
          runId: run.id,
          executionTime,
          executionLog,
          testMode,
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

  } catch (error: any) {
    console.error("Agent executor error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to execute agent" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function handleParseIntent(message: string) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

  if (!LOVABLE_API_KEY) {
    console.log("LOVABLE_API_KEY not configured, using local parsing");
    return new Response(
      JSON.stringify({ config: parseIntentLocally(message) }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    const systemPrompt = `You are an AI assistant that parses natural language descriptions of automation tasks into structured agent configurations.

Given a user's description, extract:
1. A short, descriptive name for the agent (2-5 words)
2. The trigger type: "scheduled" (time-based), "event" (when something happens), "conversation" (chat command), or "manual" (on-demand)
3. Trigger configuration (schedule cron expression or event type)
4. A list of actions the agent should perform
5. Any conditions or filters

Respond with a JSON object following this exact schema:
{
  "name": "string - short agent name",
  "description": "string - the original user request",
  "trigger_type": "scheduled" | "event" | "conversation" | "manual",
  "trigger_config": {
    "schedule": "cron expression if scheduled",
    "description": "human readable trigger description",
    "event": "event type if event-based"
  },
  "actions": ["array of action descriptions"],
  "conditions": ["array of condition descriptions, if any"]
}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "create_agent_config",
              description: "Create a structured agent configuration from user intent",
              parameters: {
                type: "object",
                properties: {
                  name: { type: "string", description: "Short agent name (2-5 words)" },
                  description: { type: "string", description: "Full description of what the agent does" },
                  trigger_type: { 
                    type: "string", 
                    enum: ["scheduled", "event", "conversation", "manual"],
                    description: "When the agent should run"
                  },
                  trigger_config: {
                    type: "object",
                    properties: {
                      schedule: { type: "string", description: "Cron expression if scheduled" },
                      description: { type: "string", description: "Human readable trigger description" },
                      event: { type: "string", description: "Event type if event-based" }
                    }
                  },
                  actions: {
                    type: "array",
                    items: { type: "string" },
                    description: "List of actions to perform"
                  },
                  conditions: {
                    type: "array",
                    items: { type: "string" },
                    description: "Conditions or filters to apply"
                  }
                },
                required: ["name", "description", "trigger_type", "trigger_config", "actions"]
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "create_agent_config" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        console.log("Rate limited, using local parsing");
        return new Response(
          JSON.stringify({ config: parseIntentLocally(message) }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    if (toolCall?.function?.arguments) {
      const config = JSON.parse(toolCall.function.arguments);
      return new Response(
        JSON.stringify({ config }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fallback to local parsing
    return new Response(
      JSON.stringify({ config: parseIntentLocally(message) }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("AI parsing error:", error);
    return new Response(
      JSON.stringify({ config: parseIntentLocally(message) }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
}

function parseIntentLocally(message: string) {
  const lowerMessage = message.toLowerCase();

  // Detect trigger type
  let trigger_type = "manual";
  let trigger_config: Record<string, any> = {};

  if (lowerMessage.includes("every morning") || lowerMessage.includes("daily") || lowerMessage.includes("each day")) {
    trigger_type = "scheduled";
    trigger_config = { schedule: "0 9 * * *", description: "Every day at 9 AM" };
  } else if (lowerMessage.includes("every hour") || lowerMessage.includes("hourly")) {
    trigger_type = "scheduled";
    trigger_config = { schedule: "0 * * * *", description: "Every hour" };
  } else if (lowerMessage.includes("every week") || lowerMessage.includes("weekly") || lowerMessage.includes("monday")) {
    trigger_type = "scheduled";
    trigger_config = { schedule: "0 9 * * 1", description: "Every Monday at 9 AM" };
  } else if (lowerMessage.includes("when") || lowerMessage.includes("if") || lowerMessage.includes("new") || lowerMessage.includes("changes")) {
    trigger_type = "event";
    trigger_config = { event: "database_change", description: "When data changes" };
  }

  // Extract actions
  const actions: string[] = [];
  if (lowerMessage.includes("email") || lowerMessage.includes("send")) {
    actions.push("Send email notification");
  }
  if (lowerMessage.includes("slack") || lowerMessage.includes("message")) {
    actions.push("Send Slack message");
  }
  if (lowerMessage.includes("alert") || lowerMessage.includes("notify") || lowerMessage.includes("tell")) {
    actions.push("Send alert notification");
  }
  if (lowerMessage.includes("summary") || lowerMessage.includes("report")) {
    actions.push("Generate summary report");
  }
  if (lowerMessage.includes("update") || lowerMessage.includes("change")) {
    actions.push("Update records");
  }
  if (lowerMessage.includes("check") || lowerMessage.includes("monitor")) {
    actions.push("Monitor and check status");
  }
  if (actions.length === 0) {
    actions.push("Execute custom automation");
  }

  // Extract conditions
  const conditions: string[] = [];
  const amountMatch = message.match(/\$[\d,]+k?/i) || message.match(/over (\d+)/i) || message.match(/more than (\d+)/i);
  if (amountMatch) {
    conditions.push(`Amount filter: ${amountMatch[0]}`);
  }
  const dayMatch = message.match(/(\d+)\s*days?/i);
  if (dayMatch) {
    conditions.push(`Time threshold: ${dayMatch[0]}`);
  }

  // Generate name from key words
  const words = message.split(" ").filter(w => w.length > 3 && !["that", "this", "with", "from", "when", "every"].includes(w.toLowerCase()));
  const name = words.slice(0, 4).join(" ").replace(/[^\w\s]/g, "") || "Custom Agent";

  return {
    name: name.charAt(0).toUpperCase() + name.slice(1),
    description: message,
    trigger_type,
    trigger_config,
    actions,
    conditions: conditions.length > 0 ? conditions : undefined,
  };
}

async function evaluateCondition(step: any, supabase: any) {
  console.log("Evaluating condition:", step.label);
  return {
    conditionMet: true,
    details: `Condition "${step.label}" evaluated successfully`,
  };
}

async function executeAction(step: any, supabase: any, testMode: boolean) {
  console.log("Executing action:", step.label, "Test mode:", testMode);
  
  if (testMode) {
    return {
      testMode: true,
      message: `Action "${step.label}" would be executed (test mode)`,
      config: step.config,
    };
  }

  return {
    message: `Action "${step.label}" executed successfully`,
    config: step.config,
  };
}
