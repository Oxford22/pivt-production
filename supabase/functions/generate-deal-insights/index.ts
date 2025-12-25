import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DealSummary {
  deal_id: string;
  enterprise_value: number | null;
  purchase_price: number | null;
  adjusted_ebitda: number | null;
  ebitda: number | null;
  revenue: number | null;
  net_working_capital: number | null;
  target_nwc: number | null;
  escrow_amount: number | null;
  customer_concentration: number | null;
  ev_ebitda_multiple: number | null;
}

interface Insight {
  deal_id: string;
  insight_type: string;
  title: string;
  description: string;
  category: string;
  severity?: string;
  confidence_score?: number;
  recommended_action?: string;
  related_discrepancy_ids?: string[];
  generated_by: string;
}

// Insight generator functions
async function checkValuationOutlier(dealId: string, metrics: DealSummary): Promise<Insight | null> {
  const evEbitda = metrics.ev_ebitda_multiple;
  if (!evEbitda) return null;

  // Industry benchmarks (would come from a benchmarks table in production)
  const industryMedian = 8.0;
  const industryStdDev = 2.0;

  const zScore = (evEbitda - industryMedian) / industryStdDev;

  if (Math.abs(zScore) > 2) {
    return {
      deal_id: dealId,
      insight_type: 'valuation_outlier',
      title: evEbitda > industryMedian 
        ? 'Premium Valuation Multiple' 
        : 'Below-Market Valuation Multiple',
      description: `EV/EBITDA of ${evEbitda.toFixed(1)}x is ${Math.abs(zScore).toFixed(1)} standard deviations ${evEbitda > industryMedian ? 'above' : 'below'} the industry median of ${industryMedian.toFixed(1)}x.`,
      category: evEbitda > industryMedian ? 'risk' : 'opportunity',
      severity: Math.abs(zScore) > 3 ? 'high' : 'medium',
      confidence_score: 0.85,
      recommended_action: evEbitda > industryMedian
        ? 'Verify growth assumptions and synergy expectations justify premium'
        : 'Investigate if discount reflects hidden risks or negotiation opportunity',
      generated_by: 'system',
    };
  }
  return null;
}

async function checkNwcVariance(dealId: string, metrics: DealSummary): Promise<Insight | null> {
  const nwc = metrics.net_working_capital;
  const targetNwc = metrics.target_nwc;
  
  if (!nwc || !targetNwc) return null;

  const variance = nwc - targetNwc;
  const variancePercent = variance / targetNwc;

  if (Math.abs(variancePercent) > 0.10) {
    return {
      deal_id: dealId,
      insight_type: 'nwc_variance',
      title: variance > 0 
        ? 'NWC Above Target - Potential Credit to Buyer' 
        : 'NWC Below Target - Potential Adjustment Risk',
      description: `Current NWC of $${(nwc/1000000).toFixed(1)}M is ${variance > 0 ? 'above' : 'below'} target of $${(targetNwc/1000000).toFixed(1)}M by $${(Math.abs(variance)/1000).toFixed(0)}K (${(Math.abs(variancePercent)*100).toFixed(1)}%).`,
      category: variance > 0 ? 'opportunity' : 'risk',
      severity: Math.abs(variancePercent) > 0.20 ? 'high' : 'medium',
      confidence_score: 0.9,
      recommended_action: variance > 0
        ? 'Confirm buyer owes credit for excess NWC at closing'
        : 'Model escrow release risk and confirm adjustment mechanics in SPA',
      generated_by: 'system',
    };
  }
  return null;
}

async function checkMissingData(dealId: string, metrics: DealSummary): Promise<Insight | null> {
  const criticalMetrics = [
    { key: 'purchase_price', label: 'purchase_price' },
    { key: 'enterprise_value', label: 'enterprise_value' },
    { key: 'adjusted_ebitda', label: 'adjusted_ebitda' },
    { key: 'net_working_capital', label: 'net_working_capital' },
    { key: 'target_nwc', label: 'target_nwc' },
  ];
  
  const missing = criticalMetrics.filter(m => !(metrics as any)[m.key]);
  
  if (missing.length > 0) {
    return {
      deal_id: dealId,
      insight_type: 'missing_data',
      title: `${missing.length} Critical Metric${missing.length > 1 ? 's' : ''} Missing`,
      description: `The following metrics have not been extracted: ${missing.map(m => m.label).join(', ')}. Upload additional documents to complete the deal profile.`,
      category: 'risk',
      severity: missing.some(m => m.key === 'purchase_price') ? 'critical' : 'high',
      confidence_score: 1.0,
      recommended_action: 'Upload QoE report or SPA to extract missing metrics',
      generated_by: 'system',
    };
  }
  return null;
}

async function checkDocumentInconsistency(dealId: string, supabase: any): Promise<Insight | null> {
  const { data: discrepancies } = await supabase
    .from('metric_discrepancies')
    .select('id, severity, metric_type')
    .eq('deal_id', dealId)
    .eq('status', 'open');

  if (!discrepancies || discrepancies.length === 0) return null;

  const critical = discrepancies.filter((d: any) => d.severity === 'critical');
  const high = discrepancies.filter((d: any) => d.severity === 'high');

  if (critical.length > 0 || high.length > 2) {
    return {
      deal_id: dealId,
      insight_type: 'document_inconsistency',
      title: `${critical.length + high.length} Significant Data Conflicts Detected`,
      description: `${critical.length} critical and ${high.length} high-priority discrepancies found across documents. Key conflicts: ${discrepancies.slice(0, 3).map((d: any) => d.metric_type).join(', ')}.`,
      category: 'risk',
      severity: critical.length > 0 ? 'critical' : 'high',
      confidence_score: 1.0,
      recommended_action: 'Review discrepancies and confirm correct values before proceeding',
      related_discrepancy_ids: discrepancies.map((d: any) => d.id),
      generated_by: 'system',
    };
  }
  return null;
}

async function checkConcentrationRisk(dealId: string, metrics: DealSummary): Promise<Insight | null> {
  const concentration = metrics.customer_concentration;
  
  if (concentration && concentration > 0.30) {
    return {
      deal_id: dealId,
      insight_type: 'concentration_risk',
      title: 'High Customer Concentration',
      description: `Top 10 customers represent ${(concentration * 100).toFixed(0)}% of revenue. Consider escrow holdback or earnout protection.`,
      category: 'risk',
      severity: concentration > 0.50 ? 'critical' : concentration > 0.40 ? 'high' : 'medium',
      confidence_score: 0.9,
      recommended_action: 'Request customer contracts and renewal history; consider customer-specific escrow',
      generated_by: 'system',
    };
  }
  return null;
}

async function checkEscrowRecommendation(dealId: string, metrics: DealSummary): Promise<Insight | null> {
  const ev = metrics.enterprise_value || metrics.purchase_price;
  const escrow = metrics.escrow_amount;
  
  if (ev && escrow) {
    const escrowPercent = escrow / ev;
    
    if (escrowPercent < 0.05) {
      return {
        deal_id: dealId,
        insight_type: 'escrow_recommendation',
        title: 'Below-Market Escrow Coverage',
        description: `Escrow of $${(escrow/1000000).toFixed(1)}M represents ${(escrowPercent * 100).toFixed(1)}% of EV, below typical range of 5-15%.`,
        category: 'risk',
        severity: 'medium',
        confidence_score: 0.8,
        recommended_action: 'Consider negotiating higher escrow or RWI coverage',
        generated_by: 'system',
      };
    }
  }
  return null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { dealId } = await req.json();
    
    if (!dealId) {
      return new Response(
        JSON.stringify({ error: 'dealId is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Generating insights for deal: ${dealId}`);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get deal financial summary from the view
    const { data: summaryData, error: summaryError } = await supabase
      .from('v_deal_financial_summary')
      .select('*')
      .eq('deal_id', dealId)
      .single();

    if (summaryError) {
      console.error('Error fetching summary:', summaryError);
      // Continue with empty metrics if view doesn't exist
    }

    const summary: DealSummary = summaryData || {
      deal_id: dealId,
      enterprise_value: null,
      purchase_price: null,
      adjusted_ebitda: null,
      ebitda: null,
      revenue: null,
      net_working_capital: null,
      target_nwc: null,
      escrow_amount: null,
      customer_concentration: null,
      ev_ebitda_multiple: null,
    };

    // Run all insight generators
    const insightChecks = await Promise.all([
      checkValuationOutlier(dealId, summary),
      checkNwcVariance(dealId, summary),
      checkMissingData(dealId, summary),
      checkDocumentInconsistency(dealId, supabase),
      checkConcentrationRisk(dealId, summary),
      checkEscrowRecommendation(dealId, summary),
    ]);

    const insights = insightChecks.filter((i): i is Insight => i !== null);

    console.log(`Generated ${insights.length} insights`);

    // Upsert insights (update existing of same type, add new)
    for (const insight of insights) {
      const { error } = await supabase
        .from('deal_insights')
        .upsert(insight, {
          onConflict: 'deal_id,insight_type',
        });

      if (error) {
        console.error('Error upserting insight:', error);
      }
    }

    // Get all active insights for response
    const { data: allInsights } = await supabase
      .from('deal_insights')
      .select('*')
      .eq('deal_id', dealId)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    return new Response(
      JSON.stringify({ 
        success: true, 
        generated: insights.length,
        insights: allInsights || []
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error generating insights:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
