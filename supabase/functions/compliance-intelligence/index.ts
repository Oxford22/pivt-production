import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

interface RiskFactor {
  category: string;
  factor: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  score: number;
  description: string;
}

interface ComplianceRecommendation {
  priority: 'immediate' | 'high' | 'medium' | 'low';
  action: string;
  reason: string;
  automatable: boolean;
}

interface AnomalyDetection {
  type: string;
  description: string;
  severity: 'warning' | 'alert' | 'critical';
  affectedEntity: string;
  evidence: string[];
}

async function callLovableAI(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  tools?: any[]
): Promise<any> {
  const body: any = {
    model: "google/gemini-2.5-flash",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  };

  if (tools) {
    body.tools = tools;
    body.tool_choice = { type: "function", function: { name: tools[0].function.name } };
  }

  const response = await fetch(LOVABLE_AI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("Rate limit exceeded. Please try again later.");
    }
    if (response.status === 402) {
      throw new Error("Payment required. Please add funds to your Lovable AI workspace.");
    }
    const errorText = await response.text();
    throw new Error(`AI gateway error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  
  if (tools && data.choices?.[0]?.message?.tool_calls?.[0]) {
    const toolCall = data.choices[0].message.tool_calls[0];
    return JSON.parse(toolCall.function.arguments);
  }
  
  return data.choices?.[0]?.message?.content || "";
}

async function analyzeRecipientRisk(
  apiKey: string,
  recipientData: any
): Promise<{ riskScore: number; factors: RiskFactor[]; recommendations: ComplianceRecommendation[] }> {
  const systemPrompt = `You are a compliance risk analyst specializing in M&A transactions and wire disbursements. 
Analyze recipient data for potential compliance risks including:
- KYC/AML red flags
- Wire instruction anomalies
- Tax form compliance issues
- Entity structure concerns
- Geographic risk factors
- Transaction amount patterns

Be thorough but practical. Focus on actionable findings.`;

  const userPrompt = `Analyze the following recipient for compliance risks:

Recipient Data:
${JSON.stringify(recipientData, null, 2)}

Provide a comprehensive risk assessment.`;

  const tools = [{
    type: "function",
    function: {
      name: "analyze_risk",
      description: "Provide structured risk analysis for a recipient",
      parameters: {
        type: "object",
        properties: {
          riskScore: {
            type: "number",
            description: "Overall risk score from 0-100 (0=lowest risk, 100=highest risk)"
          },
          factors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                category: { type: "string", enum: ["kyc", "aml", "tax", "wire", "entity", "geographic", "transaction"] },
                factor: { type: "string" },
                severity: { type: "string", enum: ["low", "medium", "high", "critical"] },
                score: { type: "number" },
                description: { type: "string" }
              },
              required: ["category", "factor", "severity", "score", "description"]
            }
          },
          recommendations: {
            type: "array",
            items: {
              type: "object",
              properties: {
                priority: { type: "string", enum: ["immediate", "high", "medium", "low"] },
                action: { type: "string" },
                reason: { type: "string" },
                automatable: { type: "boolean" }
              },
              required: ["priority", "action", "reason", "automatable"]
            }
          }
        },
        required: ["riskScore", "factors", "recommendations"]
      }
    }
  }];

  return await callLovableAI(apiKey, systemPrompt, userPrompt, tools);
}

async function detectAnomalies(
  apiKey: string,
  dealData: any,
  historicalPatterns?: any
): Promise<AnomalyDetection[]> {
  const systemPrompt = `You are an AI fraud detection specialist analyzing M&A deal data for anomalies and suspicious patterns.
Look for:
- Wire instruction changes close to closing
- Unusual payment amounts or splits
- Entity name mismatches
- Bank account red flags (new accounts, mismatched ownership)
- Timing anomalies
- Cross-recipient patterns that suggest fraud schemes

Be specific and cite evidence for each anomaly found.`;

  const userPrompt = `Analyze the following deal for anomalies and potential fraud patterns:

Deal Data:
${JSON.stringify(dealData, null, 2)}

${historicalPatterns ? `Historical Patterns:\n${JSON.stringify(historicalPatterns, null, 2)}` : ''}

Identify any anomalies or suspicious patterns.`;

  const tools = [{
    type: "function",
    function: {
      name: "detect_anomalies",
      description: "Identify anomalies and suspicious patterns in deal data",
      parameters: {
        type: "object",
        properties: {
          anomalies: {
            type: "array",
            items: {
              type: "object",
              properties: {
                type: { type: "string" },
                description: { type: "string" },
                severity: { type: "string", enum: ["warning", "alert", "critical"] },
                affectedEntity: { type: "string" },
                evidence: { type: "array", items: { type: "string" } }
              },
              required: ["type", "description", "severity", "affectedEntity", "evidence"]
            }
          }
        },
        required: ["anomalies"]
      }
    }
  }];

  const result = await callLovableAI(apiKey, systemPrompt, userPrompt, tools);
  return result.anomalies || [];
}

async function generateComplianceInsights(
  apiKey: string,
  complianceStatus: any
): Promise<string> {
  const systemPrompt = `You are a senior compliance officer providing executive summaries of deal compliance status.
Write clear, actionable summaries that:
- Highlight key risks and blockers
- Prioritize what needs attention
- Suggest next steps
- Note any positive compliance indicators

Keep responses concise but comprehensive. Use professional language suitable for deal teams and executives.`;

  const userPrompt = `Generate an executive compliance summary for this deal:

${JSON.stringify(complianceStatus, null, 2)}

Provide a clear, actionable summary.`;

  return await callLovableAI(apiKey, systemPrompt, userPrompt);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { action, dealId, recipientId, recipientData, dealData, complianceStatus } = await req.json();

    console.log(`[ComplianceIntelligence] Action: ${action}, Deal: ${dealId}`);

    switch (action) {
      case 'analyze_recipient_risk': {
        if (!recipientId && !recipientData) {
          return new Response(JSON.stringify({ error: 'recipientId or recipientData required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        let data = recipientData;
        if (recipientId && !data) {
          const { data: recipient } = await supabase
            .from('recipients')
            .select('*')
            .eq('id', recipientId)
            .single();
          
          const { data: kyc } = await supabase
            .from('kyc_data')
            .select('*')
            .eq('recipient_id', recipientId)
            .single();

          data = { recipient, kyc };
        }

        const analysis = await analyzeRecipientRisk(lovableApiKey, data);

        // Log the analysis
        await supabase.from('audit_log').insert({
          user_id: user.id,
          action_type: 'ai_risk_analysis',
          action_description: `AI risk analysis for recipient: ${recipientId || 'custom data'}`,
          entity_type: 'recipient',
          entity_id: recipientId || 'custom',
          deal_id: dealId,
          metadata: {
            risk_score: analysis.riskScore,
            factors_count: analysis.factors.length,
            recommendations_count: analysis.recommendations.length,
          },
        });

        return new Response(JSON.stringify(analysis), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'detect_anomalies': {
        if (!dealId && !dealData) {
          return new Response(JSON.stringify({ error: 'dealId or dealData required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        let data = dealData;
        if (dealId && !data) {
          const { data: deal } = await supabase
            .from('deals')
            .select('*')
            .eq('id', dealId)
            .single();

          const { data: recipients } = await supabase
            .from('recipients')
            .select('*')
            .eq('deal_id', dealId);

          const { data: payments } = await supabase
            .from('payments')
            .select('*')
            .eq('deal_id', dealId);

          data = { deal, recipients, payments };
        }

        const anomalies = await detectAnomalies(lovableApiKey, data);

        // Log the analysis
        await supabase.from('audit_log').insert({
          user_id: user.id,
          action_type: 'ai_anomaly_detection',
          action_description: `AI anomaly detection for deal: ${dealId || 'custom data'}`,
          entity_type: 'deal',
          entity_id: dealId || 'custom',
          deal_id: dealId,
          metadata: {
            anomalies_found: anomalies.length,
            critical_count: anomalies.filter(a => a.severity === 'critical').length,
          },
        });

        return new Response(JSON.stringify({ anomalies }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'generate_insights': {
        if (!complianceStatus && !dealId) {
          return new Response(JSON.stringify({ error: 'complianceStatus or dealId required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        let status = complianceStatus;
        if (dealId && !status) {
          // Fetch compliance data
          const { data: deal } = await supabase
            .from('deals')
            .select('*')
            .eq('id', dealId)
            .single();

          const { data: recipients } = await supabase
            .from('recipients')
            .select('*')
            .eq('deal_id', dealId);

          status = {
            deal,
            recipients,
            summary: {
              total: recipients?.length || 0,
              compliant: recipients?.filter((r: any) => r.kyc_status === 'verified').length || 0,
            }
          };
        }

        const insights = await generateComplianceInsights(lovableApiKey, status);

        return new Response(JSON.stringify({ insights }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'full_analysis': {
        if (!dealId) {
          return new Response(JSON.stringify({ error: 'dealId required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Fetch all deal data
        const { data: deal } = await supabase
          .from('deals')
          .select('*')
          .eq('id', dealId)
          .single();

        const { data: recipients } = await supabase
          .from('recipients')
          .select('*')
          .eq('deal_id', dealId);

        const dealData = { deal, recipients };

        // Run anomaly detection
        const anomalies = await detectAnomalies(lovableApiKey, dealData);

        // Analyze each recipient
        const recipientAnalyses = [];
        for (const recipient of (recipients || []).slice(0, 10)) { // Limit to 10 for performance
          try {
            const analysis = await analyzeRecipientRisk(lovableApiKey, { recipient });
            recipientAnalyses.push({
              recipient_id: recipient.id,
              recipient_name: recipient.name,
              ...analysis,
            });
          } catch (e) {
            console.error(`Failed to analyze recipient ${recipient.id}:`, e);
          }
        }

        // Generate overall insights
        const complianceStatus = {
          deal,
          recipients,
          anomalies,
          recipientAnalyses,
        };
        const insights = await generateComplianceInsights(lovableApiKey, complianceStatus);

        // Calculate overall risk score
        const avgRiskScore = recipientAnalyses.length > 0
          ? Math.round(recipientAnalyses.reduce((sum, r) => sum + r.riskScore, 0) / recipientAnalyses.length)
          : 0;

        const result = {
          dealId,
          overallRiskScore: avgRiskScore,
          anomalies,
          recipientAnalyses,
          insights,
          analyzedAt: new Date().toISOString(),
        };

        // Log full analysis
        await supabase.from('audit_log').insert({
          user_id: user.id,
          action_type: 'ai_full_analysis',
          action_description: `Full AI compliance analysis for deal: ${(deal as any)?.name || dealId}`,
          entity_type: 'deal',
          entity_id: dealId,
          deal_id: dealId,
          metadata: {
            overall_risk_score: avgRiskScore,
            anomalies_found: anomalies.length,
            recipients_analyzed: recipientAnalyses.length,
          },
        });

        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        return new Response(JSON.stringify({ error: 'Invalid action' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
  } catch (error) {
    console.error('[ComplianceIntelligence] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    
    // Handle rate limit and payment errors
    if (message.includes('Rate limit')) {
      return new Response(JSON.stringify({ error: message }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (message.includes('Payment required')) {
      return new Response(JSON.stringify({ error: message }), {
        status: 402,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
