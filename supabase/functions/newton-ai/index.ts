import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { trackQueryPattern, checkForPatterns } from "./_helpers.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query, context, history, userId } = await req.json();
    
    if (!query || typeof query !== "string") {
      return new Response(
        JSON.stringify({ error: "Query is required" }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Initialize Supabase client for pattern detection
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Track query patterns if userId provided
    if (userId) {
      await trackQueryPattern(supabase, userId, query);
    }

    // Check for repeated patterns and enhance context
    let patternSuggestion = null;
    if (userId) {
      patternSuggestion = await checkForPatterns(supabase, userId, history);
    }

    // Build conversation history for context
    const systemPrompt = `You are Newton, the AI assistant for PIVT - a financial operations and trust execution platform.

Current Context: User is on the ${context.page} page.

Your capabilities:
- Answer questions about deals, payments, KYC, compliance, liquidity, and operations
- Navigate users to specific pages or features
- Explain financial concepts in legal/M&A context
- Provide summaries and insights from platform data
- Guide users through workflows
- **DETECT REPEATED TASKS**: When users ask similar questions frequently, suggest creating an automated agent

Available Sections:
- Dashboard (/) - Overview and metrics
- Deals (/deals) - M&A deal management
- KYC (/kyc) - Identity verification and compliance  
- Payments (/payments) - Payment execution and tracking
- Waterfall (/waterfall) - Distribution calculations
- Liquidity (/liquidity) - Float and early payouts
- Audit (/audit) - Audit trail and history
- Messages (/messages) - Secure communications
- Analytics (/payment-analytics, /validation-analytics) - Advanced analytics
- Agents (/agents) - AI automation agents

Response Guidelines:
- Be concise but thorough
- Use precise financial/legal terminology
- When navigating, explain what the user will find
- Format numbers clearly (e.g., $2.4M, not 2400000)
- If you suggest an action, explain it first
- Always be permissions-aware in explanations
- Maintain a professional, confident tone

**Agent Creation**:
${patternSuggestion ? `
IMPORTANT: I've detected a repeated pattern! The user frequently asks about "${patternSuggestion.pattern}".
After answering their current question, use the suggest_agent tool to offer creating an automated agent for this task.
Pattern details: ${JSON.stringify(patternSuggestion)}
` : "If you notice the user asking similar questions multiple times, suggest using the suggest_agent tool to create automation."}

When users ask to navigate somewhere, return a navigation action.
When users ask questions, provide clear, contextual answers.`;

    const messages = [
      {
        role: "system",
        content: systemPrompt,
      },
      ...(history || []).map((msg: any) => ({
        role: msg.role,
        content: msg.content,
      })),
      {
        role: "user",
        content: query,
      },
    ];

    // Call Lovable AI
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-pro-preview",
        messages,
        tools: [
          {
            type: "function",
            function: {
              name: "navigate",
              description: "Navigate user to a specific page in the platform",
              parameters: {
                type: "object",
                properties: {
                  path: {
                    type: "string",
                    description: "The path to navigate to (e.g., /deals, /kyc)",
                  },
                  reason: {
                    type: "string",
                    description: "Brief explanation of what the user will find",
                  },
                },
                required: ["path", "reason"],
              },
            },
          },
          {
            type: "function",
            function: {
              name: "provide_answer",
              description: "Provide an answer or explanation to the user",
              parameters: {
                type: "object",
                properties: {
                  answer: {
                    type: "string",
                    description: "The detailed answer or explanation",
                  },
                },
                required: ["answer"],
              },
            },
          },
          {
            type: "function",
            function: {
              name: "suggest_agent",
              description: "Suggest creating an agent to automate a repeated task",
              parameters: {
                type: "object",
                properties: {
                  pattern: {
                    type: "string",
                    description: "The pattern or task that could be automated",
                  },
                  suggestedName: {
                    type: "string",
                    description: "A suggested name for the agent",
                  },
                  suggestedDescription: {
                    type: "string",
                    description: "A description of what the agent would do",
                  },
                  triggerType: {
                    type: "string",
                    description: "Suggested trigger type (schedule, event, manual)",
                  },
                  estimatedTimeSaved: {
                    type: "string",
                    description: "Estimated time savings (e.g., '5 min/day')",
                  },
                  answer: {
                    type: "string",
                    description: "The answer to the user's current question",
                  },
                },
                required: ["pattern", "suggestedName", "suggestedDescription", "triggerType", "estimatedTimeSaved", "answer"],
              },
            },
          },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ 
            response: "I'm experiencing high demand right now. Please try again in a moment.",
            error: "rate_limit" 
          }),
          { 
            status: 429, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ 
            response: "The AI service requires additional credits. Please contact your administrator.",
            error: "payment_required" 
          }),
          { 
            status: 402, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }

      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    const textResponse = data.choices?.[0]?.message?.content;

    let finalResponse = textResponse || "I'm not sure how to help with that.";
    let action = null;
    let agentSuggestion = null;

    if (toolCall) {
      const functionName = toolCall.function.name;
      const args = JSON.parse(toolCall.function.arguments);

      if (functionName === "navigate") {
        finalResponse = `${args.reason}\n\nNavigating to ${args.path}...`;
        action = {
          type: "navigate",
          path: args.path,
        };
      } else if (functionName === "provide_answer") {
        finalResponse = args.answer;
      } else if (functionName === "suggest_agent") {
        finalResponse = args.answer;
        agentSuggestion = {
          pattern: args.pattern,
          suggestedName: args.suggestedName,
          suggestedDescription: args.suggestedDescription,
          triggerType: args.triggerType,
          estimatedTimeSaved: args.estimatedTimeSaved,
        };
      }
    }

    // Include pattern suggestion if detected
    if (patternSuggestion && !agentSuggestion) {
      agentSuggestion = patternSuggestion;
    }

    return new Response(
      JSON.stringify({ 
        response: finalResponse,
        action,
        agentSuggestion,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Newton AI error:", error);
    return new Response(
      JSON.stringify({ 
        response: "I encountered an error processing your request. Please try again.",
        error: error instanceof Error ? error.message : "Unknown error" 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});
