import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query } = await req.json();
    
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

    // Call Lovable AI to process the natural language command
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a command processor for PIVT, a financial operations platform. 
Analyze user queries and return relevant navigation or action results.

Available sections:
- Dashboard (/) - Overview and metrics
- Deals (/deals) - M&A deal management
- KYC (/kyc) - Identity verification and compliance
- Payments (/payments) - Payment execution and tracking
- Waterfall (/waterfall) - Distribution calculations
- Liquidity (/liquidity) - Float and early payouts
- Audit (/audit) - Audit trail and history
- Messages (/messages) - Secure communications
- Analytics (/analytics) - Payment analytics
- Validation Analytics (/validation-analytics) - Validation metrics

Return 1-5 relevant results as JSON array:
{
  "results": [
    {
      "type": "navigation",
      "title": "Clear title of the action",
      "description": "Brief description",
      "path": "/relevant-path"
    }
  ]
}

Match user intent intelligently. Examples:
- "pending KYC" → Navigate to KYC page with pending filter
- "audit trail" → Navigate to audit page
- "liquidity" → Navigate to liquidity page
- "create waterfall" → Navigate to waterfall page

Be helpful and understand natural language variations.`,
          },
          {
            role: "user",
            content: query,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "return_results",
              description: "Return command processing results",
              parameters: {
                type: "object",
                properties: {
                  results: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: {
                          type: "string",
                          enum: ["navigation", "action", "info"],
                        },
                        title: { type: "string" },
                        description: { type: "string" },
                        path: { type: "string" },
                      },
                      required: ["type", "title"],
                    },
                  },
                },
                required: ["results"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "return_results" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { 
            status: 429, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required. Please add credits to your workspace." }),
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
    
    if (!toolCall) {
      return new Response(
        JSON.stringify({ results: [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const results = JSON.parse(toolCall.function.arguments);

    return new Response(
      JSON.stringify(results),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Command processor error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Unknown error" 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});
