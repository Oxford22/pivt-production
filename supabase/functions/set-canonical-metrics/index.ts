import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Authoritative sources for specific metrics
const AUTHORITATIVE_SOURCES: Record<string, string[]> = {
  'closing_nwc': ['closing_statement'],
  'nwc_adjustment': ['closing_statement'],
  'closing_cash': ['closing_statement'],
  'purchase_price': ['spa', 'closing_statement'],
  'target_nwc': ['spa'],
  'escrow_amount': ['spa'],
  'earnout_potential': ['spa'],
  'adjusted_ebitda': ['qoe_report'],
  'net_working_capital': ['qoe_report', 'spa'],
  'qoe_adjustment_total': ['qoe_report'],
  'revenue': ['audited_financials', 'qoe_report'],
  'net_income': ['audited_financials'],
};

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

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase configuration');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Setting canonical metrics for deal: ${dealId}`);

    // Fetch all metrics with document info
    const { data: metrics, error: metricsError } = await supabase
      .from('deal_financials')
      .select(`
        id,
        deal_id,
        metric_type,
        period_type,
        value,
        confidence_score,
        is_verified,
        extraction_timestamp,
        source_document_id,
        deal_documents!inner(id, document_type, trust_priority)
      `)
      .eq('deal_id', dealId)
      .is('deleted_at', null);

    if (metricsError) {
      throw new Error(`Failed to fetch metrics: ${metricsError.message}`);
    }

    if (!metrics || metrics.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'No metrics to process' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Group by metric_type and period_type
    const grouped: Record<string, typeof metrics> = {};
    for (const metric of metrics) {
      const key = `${metric.metric_type}|${metric.period_type || 'none'}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(metric);
    }

    let updatedCount = 0;

    for (const [key, groupMetrics] of Object.entries(grouped)) {
      const [metricType] = key.split('|');
      
      // Reset all canonical flags in group
      const ids = groupMetrics.map(m => m.id);
      await supabase
        .from('deal_financials')
        .update({ is_canonical: false, canonical_reason: null })
        .in('id', ids);

      let canonical = null;
      let reason = '';

      // Priority 1: User-verified metric
      const verified = groupMetrics.find(m => m.is_verified);
      if (verified) {
        canonical = verified;
        reason = 'user_verified';
      }

      // Priority 2: Authoritative source for this metric type
      if (!canonical) {
        const authSources = AUTHORITATIVE_SOURCES[metricType];
        if (authSources) {
          for (const authSource of authSources) {
            const fromAuth = groupMetrics.find(
              m => (m.deal_documents as any)?.document_type === authSource
            );
            if (fromAuth) {
              canonical = fromAuth;
              reason = 'authoritative_source';
              break;
            }
          }
        }
      }

      // Priority 3: Highest trust priority (lowest number)
      if (!canonical) {
        const sorted = [...groupMetrics].sort((a, b) => {
          const trustA = (a.deal_documents as any)?.trust_priority || 9;
          const trustB = (b.deal_documents as any)?.trust_priority || 9;
          if (trustA !== trustB) return trustA - trustB;
          
          const confA = a.confidence_score || 0;
          const confB = b.confidence_score || 0;
          if (confA !== confB) return confB - confA;
          
          const timeA = new Date(a.extraction_timestamp || 0).getTime();
          const timeB = new Date(b.extraction_timestamp || 0).getTime();
          return timeB - timeA;
        });

        canonical = sorted[0];
        reason = 'highest_trust_source';
      }

      // Set canonical flag
      if (canonical) {
        const { error } = await supabase
          .from('deal_financials')
          .update({ 
            is_canonical: true, 
            canonical_reason: reason,
            updated_at: new Date().toISOString(),
          })
          .eq('id', canonical.id);
        
        if (!error) updatedCount++;
      }
    }

    // Compute multiples
    await computeMultiples(supabase, dealId);

    console.log(`Set canonical for ${updatedCount} metric groups`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        canonicalMetricsSet: updatedCount,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Set canonical error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Failed to set canonical metrics' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function computeMultiples(supabase: any, dealId: string) {
  // Get canonical metrics for multiples
  const { data: metrics } = await supabase
    .from('deal_financials')
    .select('id, metric_type, value')
    .eq('deal_id', dealId)
    .eq('is_canonical', true)
    .is('deleted_at', null)
    .in('metric_type', ['enterprise_value', 'adjusted_ebitda', 'ebitda', 'revenue', 'gross_profit', 'arr']);

  if (!metrics || metrics.length === 0) return;

  const byType: Record<string, any> = {};
  for (const m of metrics) {
    byType[m.metric_type] = m;
  }

  const multiples: Array<{
    deal_id: string;
    multiple_type: string;
    value: number;
    numerator_metric_id: string;
    numerator_value: number;
    numerator_metric_type: string;
    denominator_metric_id: string;
    denominator_value: number;
    denominator_metric_type: string;
    is_implied: boolean;
    is_canonical: boolean;
  }> = [];

  const ev = byType['enterprise_value'];
  const ebitda = byType['adjusted_ebitda'] || byType['ebitda'];
  const revenue = byType['revenue'];
  const grossProfit = byType['gross_profit'];
  const arr = byType['arr'];

  if (ev && ebitda && ebitda.value > 0) {
    multiples.push({
      deal_id: dealId,
      multiple_type: byType['adjusted_ebitda'] ? 'ev_adjusted_ebitda' : 'ev_ebitda',
      value: ev.value / ebitda.value,
      numerator_metric_id: ev.id,
      numerator_value: ev.value,
      numerator_metric_type: 'enterprise_value',
      denominator_metric_id: ebitda.id,
      denominator_value: ebitda.value,
      denominator_metric_type: ebitda.metric_type,
      is_implied: true,
      is_canonical: true,
    });
  }

  if (ev && revenue && revenue.value > 0) {
    multiples.push({
      deal_id: dealId,
      multiple_type: 'ev_revenue',
      value: ev.value / revenue.value,
      numerator_metric_id: ev.id,
      numerator_value: ev.value,
      numerator_metric_type: 'enterprise_value',
      denominator_metric_id: revenue.id,
      denominator_value: revenue.value,
      denominator_metric_type: 'revenue',
      is_implied: true,
      is_canonical: true,
    });
  }

  if (ev && grossProfit && grossProfit.value > 0) {
    multiples.push({
      deal_id: dealId,
      multiple_type: 'ev_gross_profit',
      value: ev.value / grossProfit.value,
      numerator_metric_id: ev.id,
      numerator_value: ev.value,
      numerator_metric_type: 'enterprise_value',
      denominator_metric_id: grossProfit.id,
      denominator_value: grossProfit.value,
      denominator_metric_type: 'gross_profit',
      is_implied: true,
      is_canonical: true,
    });
  }

  if (ev && arr && arr.value > 0) {
    multiples.push({
      deal_id: dealId,
      multiple_type: 'ev_arr',
      value: ev.value / arr.value,
      numerator_metric_id: ev.id,
      numerator_value: ev.value,
      numerator_metric_type: 'enterprise_value',
      denominator_metric_id: arr.id,
      denominator_value: arr.value,
      denominator_metric_type: 'arr',
      is_implied: true,
      is_canonical: true,
    });
  }

  // Upsert multiples
  for (const multiple of multiples) {
    await supabase
      .from('deal_multiples')
      .upsert(multiple, {
        onConflict: 'deal_id,multiple_type',
      });
  }

  console.log(`Computed ${multiples.length} multiples for deal ${dealId}`);
}
