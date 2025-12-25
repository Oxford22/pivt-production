import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Discrepancy rules per metric type from spec
interface DiscrepancyRule {
  metric_type: string;
  variance_thresholds: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  min_variance_to_flag: number;
  min_absolute_difference: number;
  period_must_match: boolean;
  special_rules?: string;
}

const DISCREPANCY_RULES: DiscrepancyRule[] = [
  {
    metric_type: 'adjusted_ebitda',
    variance_thresholds: { critical: 0.15, high: 0.10, medium: 0.05, low: 0.03 },
    min_variance_to_flag: 0.03,
    min_absolute_difference: 50000,
    period_must_match: true,
    special_rules: 'QoE adjusted_ebitda vs CIM ebitda is expected to differ - flag as info only'
  },
  {
    metric_type: 'ebitda',
    variance_thresholds: { critical: 0.15, high: 0.10, medium: 0.05, low: 0.03 },
    min_variance_to_flag: 0.03,
    min_absolute_difference: 50000,
    period_must_match: true
  },
  {
    metric_type: 'purchase_price',
    variance_thresholds: { critical: 0.01, high: 0.005, medium: 0.001, low: 0.0005 },
    min_variance_to_flag: 0.001,
    min_absolute_difference: 1000,
    period_must_match: false,
    special_rules: 'Purchase price should be identical across all docs - any variance is critical'
  },
  {
    metric_type: 'enterprise_value',
    variance_thresholds: { critical: 0.05, high: 0.03, medium: 0.02, low: 0.01 },
    min_variance_to_flag: 0.01,
    min_absolute_difference: 50000,
    period_must_match: false
  },
  {
    metric_type: 'net_working_capital',
    variance_thresholds: { critical: 0.20, high: 0.15, medium: 0.10, low: 0.05 },
    min_variance_to_flag: 0.05,
    min_absolute_difference: 25000,
    period_must_match: true,
    special_rules: 'NWC varies by calculation methodology - check if same components included'
  },
  {
    metric_type: 'revenue',
    variance_thresholds: { critical: 0.10, high: 0.07, medium: 0.05, low: 0.02 },
    min_variance_to_flag: 0.02,
    min_absolute_difference: 100000,
    period_must_match: true
  },
  {
    metric_type: 'escrow_amount',
    variance_thresholds: { critical: 0.01, high: 0.005, medium: 0.001, low: 0 },
    min_variance_to_flag: 0.001,
    min_absolute_difference: 100,
    period_must_match: false,
    special_rules: 'Escrow should match exactly - check for rounding'
  },
  {
    metric_type: 'target_nwc',
    variance_thresholds: { critical: 0.05, high: 0.03, medium: 0.02, low: 0.01 },
    min_variance_to_flag: 0.01,
    min_absolute_difference: 10000,
    period_must_match: false
  }
];

const DEFAULT_RULE: DiscrepancyRule = {
  metric_type: 'default',
  variance_thresholds: { critical: 0.15, high: 0.10, medium: 0.05, low: 0.03 },
  min_variance_to_flag: 0.03,
  min_absolute_difference: 10000,
  period_must_match: true
};

function getDiscrepancyRule(metricType: string): DiscrepancyRule {
  return DISCREPANCY_RULES.find(r => r.metric_type === metricType) || DEFAULT_RULE;
}

function determineSeverity(variancePercent: number, rule: DiscrepancyRule): 'critical' | 'high' | 'medium' | 'low' | 'info' {
  if (variancePercent >= rule.variance_thresholds.critical) return 'critical';
  if (variancePercent >= rule.variance_thresholds.high) return 'high';
  if (variancePercent >= rule.variance_thresholds.medium) return 'medium';
  if (variancePercent >= rule.variance_thresholds.low) return 'low';
  return 'info';
}

function getLikelyExplanation(
  metricType: string,
  primaryDocType: string | null,
  conflictingDocType: string | null,
  variancePercent: number
): { explanation: string; type: string } {
  // Common explanations
  if (metricType === 'adjusted_ebitda' || metricType === 'ebitda') {
    if (primaryDocType === 'qoe_report' && conflictingDocType === 'cim') {
      return {
        explanation: 'QoE report uses audited adjustments while CIM may use marketing numbers. QoE is more reliable.',
        type: 'definition_mismatch'
      };
    }
    if (variancePercent < 0.05) {
      return {
        explanation: 'Minor difference likely due to rounding or timing of adjustments.',
        type: 'rounding'
      };
    }
    return {
      explanation: 'Different adjustment methodologies between sources. Review add-backs applied.',
      type: 'definition_mismatch'
    };
  }

  if (metricType === 'purchase_price' || metricType === 'enterprise_value') {
    if (primaryDocType === 'spa' && conflictingDocType === 'loi') {
      return {
        explanation: 'LOI contains preliminary terms; SPA reflects final negotiated price.',
        type: 'value_mismatch'
      };
    }
    return {
      explanation: 'Critical variance in transaction value. Verify which document is most recent.',
      type: 'value_mismatch'
    };
  }

  if (metricType === 'net_working_capital') {
    return {
      explanation: 'NWC calculations may include different components. Compare line-item definitions.',
      type: 'definition_mismatch'
    };
  }

  if (metricType === 'revenue') {
    if (variancePercent < 0.03) {
      return {
        explanation: 'Minor variance likely due to revenue recognition timing or adjustments.',
        type: 'rounding'
      };
    }
    return {
      explanation: 'Revenue discrepancy may indicate different reporting periods or methodologies.',
      type: 'period_mismatch'
    };
  }

  return {
    explanation: 'Values differ between sources. Review source documents to determine correct value.',
    type: 'value_mismatch'
  };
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

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase configuration');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Detecting metric discrepancies for deal: ${dealId}`);

    // Fetch all financial metrics with document info
    const { data: metrics, error: metricsError } = await supabase
      .from('deal_financials')
      .select(`
        id,
        deal_id,
        metric_type,
        value,
        period_type,
        period_end_date,
        source_document_id,
        source_excerpt,
        confidence_score,
        deal_documents!inner(id, file_name, document_type, trust_priority)
      `)
      .eq('deal_id', dealId)
      .is('deleted_at', null);

    if (metricsError) {
      throw new Error(`Failed to fetch metrics: ${metricsError.message}`);
    }

    if (!metrics || metrics.length === 0) {
      return new Response(
        JSON.stringify({ success: true, discrepanciesFound: 0, message: 'No metrics to compare' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Add document info to metrics
    const metricsWithDocs = metrics.map(m => ({
      ...m,
      doc_name: (m.deal_documents as any)?.file_name || 'Unknown',
      doc_type: (m.deal_documents as any)?.document_type || 'data_room_other',
      trust_priority: (m.deal_documents as any)?.trust_priority || 9,
    }));

    // Group by metric_type and period_type
    const grouped: Record<string, typeof metricsWithDocs> = {};
    for (const metric of metricsWithDocs) {
      const key = `${metric.metric_type}|${metric.period_type || 'none'}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(metric);
    }

    const discrepancies: Array<{
      deal_id: string;
      metric_type: string;
      period_type: string | null;
      period_end_date: string | null;
      primary_metric_id: string;
      primary_value: number;
      primary_source_document_id: string;
      primary_source_name: string;
      conflicting_metric_id: string;
      conflicting_value: number;
      conflicting_source_document_id: string;
      conflicting_source_name: string;
      variance_amount: number;
      variance_percent: number;
      variance_direction: string;
      severity: string;
      discrepancy_type: string;
      likely_explanation: string;
      status: string;
    }> = [];

    // Compare metrics within each group
    for (const [key, group] of Object.entries(grouped)) {
      if (group.length < 2) continue;

      const [metricType, periodType] = key.split('|');
      const rule = getDiscrepancyRule(metricType);

      // Sort by trust priority (lower = more trusted)
      const sorted = [...group].sort((a, b) => a.trust_priority - b.trust_priority);
      const primary = sorted[0];

      // Compare primary against all others
      for (let i = 1; i < sorted.length; i++) {
        const conflicting = sorted[i];
        
        const varianceAmount = Math.abs(primary.value - conflicting.value);
        const maxValue = Math.max(Math.abs(primary.value), Math.abs(conflicting.value));
        const variancePercent = maxValue > 0 ? varianceAmount / maxValue : 0;

        // Check if variance exceeds threshold
        if (variancePercent < rule.min_variance_to_flag) continue;
        if (varianceAmount < rule.min_absolute_difference) continue;

        const severity = determineSeverity(variancePercent, rule);
        const { explanation, type } = getLikelyExplanation(
          metricType,
          primary.doc_type,
          conflicting.doc_type,
          variancePercent
        );

        discrepancies.push({
          deal_id: dealId,
          metric_type: metricType,
          period_type: periodType === 'none' ? null : periodType,
          period_end_date: primary.period_end_date || null,
          primary_metric_id: primary.id,
          primary_value: primary.value,
          primary_source_document_id: primary.source_document_id,
          primary_source_name: primary.doc_name,
          conflicting_metric_id: conflicting.id,
          conflicting_value: conflicting.value,
          conflicting_source_document_id: conflicting.source_document_id,
          conflicting_source_name: conflicting.doc_name,
          variance_amount: varianceAmount,
          variance_percent: variancePercent,
          variance_direction: primary.value > conflicting.value ? 'primary_higher' : 'primary_lower',
          severity,
          discrepancy_type: type,
          likely_explanation: explanation,
          status: 'open',
        });

        console.log(`Discrepancy: ${metricType} - ${primary.value} vs ${conflicting.value} (${(variancePercent * 100).toFixed(1)}%, ${severity})`);
      }
    }

    // Upsert discrepancies
    let insertedCount = 0;
    for (const disc of discrepancies) {
      // Check if already exists
      const { data: existing } = await supabase
        .from('metric_discrepancies')
        .select('id, status')
        .eq('deal_id', disc.deal_id)
        .eq('primary_metric_id', disc.primary_metric_id)
        .eq('conflicting_metric_id', disc.conflicting_metric_id)
        .maybeSingle();

      if (existing) {
        // Update if open
        if (existing.status === 'open') {
          await supabase
            .from('metric_discrepancies')
            .update({
              primary_value: disc.primary_value,
              conflicting_value: disc.conflicting_value,
              variance_amount: disc.variance_amount,
              variance_percent: disc.variance_percent,
              severity: disc.severity,
              updated_at: new Date().toISOString(),
            })
            .eq('id', existing.id);
        }
      } else {
        const { error: insertError } = await supabase
          .from('metric_discrepancies')
          .insert(disc);
        
        if (!insertError) insertedCount++;
        else console.log('Insert error:', insertError);
      }
    }

    console.log(`Detected ${discrepancies.length} discrepancies, inserted ${insertedCount} new`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        discrepanciesFound: discrepancies.length,
        newDiscrepancies: insertedCount,
        discrepancies: discrepancies.map(d => ({
          metricType: d.metric_type,
          primaryValue: d.primary_value,
          conflictingValue: d.conflicting_value,
          variancePercent: (d.variance_percent * 100).toFixed(1),
          severity: d.severity,
          explanation: d.likely_explanation,
        })),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Discrepancy detection error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Failed to detect discrepancies' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
