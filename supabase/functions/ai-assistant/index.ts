import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Get auth token from request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user from token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log("User authenticated:", user.id);

    // Fetch user's deals and roles
    const { data: userRoles } = await supabase
      .from('user_roles')
      .select('role, deal_id')
      .eq('user_id', user.id);

    const { data: deals } = await supabase
      .from('deals')
      .select(`
        *,
        waterfall_tiers (*),
        recipients (*)
      `)
      .in('id', userRoles?.map(r => r.deal_id).filter(Boolean) || []);

    // Fetch recent audit logs
    const { data: auditLogs } = await supabase
      .from('audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    // Build context for AI
    const contextInfo = {
      user: {
        email: user.email,
        roles: userRoles?.map(r => r.role) || [],
      },
      deals: deals || [],
      recentActivity: auditLogs || [],
      stats: {
        totalDeals: deals?.length || 0,
        dealsReady: deals?.filter(d => d.status === 'ready').length || 0,
        totalValue: deals?.reduce((sum, d) => sum + Number(d.total_consideration || 0), 0) || 0,
      }
    };

    const systemPrompt = `You are PIVT AI Assistant, an expert advisor for M&A disbursement operations. You help users understand their deals, track progress, and navigate the platform.

Current User Context:
- Email: ${user.email}
- Roles: ${userRoles?.map(r => r.role).join(', ') || 'None'}
- Active Deals: ${deals?.length || 0}

Platform Data:
${JSON.stringify(contextInfo, null, 2)}

Guidelines:
- Provide clear, concise answers about deals and platform activity
- Reference specific deal names and amounts when relevant
- Explain M&A and disbursement concepts in simple terms
- Suggest next actions when appropriate
- If asked about data you don't have access to, clearly state that
- Be professional but friendly

When discussing deals:
- Always mention deal names and key details (amount, status, closing date)
- Explain waterfall structures clearly
- Highlight any issues or blockers
- Reference specific recipients when relevant`;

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
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required, please add funds to your Lovable AI workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Error in ai-assistant function:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
