/**
 * Impact Calculation Edge Function
 * 
 * Calculates financial and timeline impact of discrepancies.
 * Updates deal readiness score and triggers notifications.
 * 
 * POST /impact-calculate
 * Body: { deal_id: string, trigger_document_id?: string, trigger_notifications?: boolean }
 * Returns: Impact metrics and readiness score
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
} from '../_shared/utils.ts';

interface ImpactMetrics {
  readiness_score: number;
  total_financial_risk: number;
  estimated_delay_days: number;
  discrepancy_counts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  verification_progress: {
    total_recipients: number;
    verified: number;
    pending: number;
    failed: number;
  };
  previous_score?: number;
  score_change?: number;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const { deal_id, trigger_document_id, trigger_notifications } = await req.json();

    if (!deal_id) {
      return errorResponse('Missing required field: deal_id');
    }

    const supabase = getSupabaseClient();
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Get current deal data
    const { data: deal, error: dealError } = await supabase
      .from('deals')
      .select('*')
      .eq('id', deal_id)
      .single();

    if (dealError || !deal) {
      return errorResponse('Deal not found', 404);
    }

    const previousScore = deal.readiness_score || 0;

    // Get open discrepancies
    const { data: discrepancies } = await supabase
      .from('discrepancies')
      .select('*')
      .eq('deal_id', deal_id)
      .eq('status', 'open');

    const discrepancyList = discrepancies || [];

    // Calculate financial impact
    const totalFinancialRisk = discrepancyList.reduce(
      (sum, d) => sum + (parseFloat(d.financial_impact) || 0),
      0
    );

    // Count by severity
    const criticalCount = discrepancyList.filter(d => d.severity === 'critical').length;
    const highCount = discrepancyList.filter(d => d.severity === 'high').length;
    const mediumCount = discrepancyList.filter(d => d.severity === 'medium').length;
    const lowCount = discrepancyList.filter(d => d.severity === 'low').length;

    // Calculate timeline impact
    // Critical issues add ~2 days each, high issues add ~0.5 days each
    const estimatedDelayDays = criticalCount * 2 + highCount * 0.5 + mediumCount * 0.1;

    // Get recipient verification status
    const { data: recipients } = await supabase
      .from('recipients')
      .select('id, kyc_status, bank_verified, sanctions_status')
      .eq('deal_id', deal_id);

    const recipientList = recipients || [];
    const totalRecipients = recipientList.length;

    const verifiedCount = recipientList.filter(r =>
      r.kyc_status === 'verified' &&
      r.bank_verified === true &&
      r.sanctions_status === 'clear'
    ).length;

    const pendingCount = recipientList.filter(r =>
      r.kyc_status === 'pending' ||
      r.bank_verified === null ||
      r.sanctions_status === 'pending'
    ).length;

    const failedCount = recipientList.filter(r =>
      r.kyc_status === 'failed' ||
      r.bank_verified === false ||
      r.sanctions_status === 'flagged'
    ).length;

    // Calculate readiness score (0-100)
    // 50% from verification progress, 50% from discrepancy status
    const verificationScore = totalRecipients > 0
      ? (verifiedCount / totalRecipients) * 50
      : 25; // Default to 50% if no recipients yet

    const discrepancyScore = Math.max(0, 50 - (criticalCount * 15) - (highCount * 5) - (mediumCount * 2));

    const readinessScore = Math.round(verificationScore + discrepancyScore);
    const scoreChange = readinessScore - previousScore;

    // Update deal with calculated metrics
    const { error: updateError } = await supabase
      .from('deals')
      .update({
        readiness_score: readinessScore,
        open_discrepancies_count: discrepancyList.length,
        total_financial_risk: totalFinancialRisk,
        estimated_delay_days: estimatedDelayDays,
        last_analysis_at: new Date().toISOString(),
      })
      .eq('id', deal_id);

    if (updateError) {
      console.error('Failed to update deal:', updateError);
    }

    // Update pipeline state to complete
    if (trigger_document_id) {
      await supabase.rpc('update_pipeline_stage', {
        p_document_id: trigger_document_id,
        p_deal_id: deal_id,
        p_stage: 'complete',
        p_metadata: {
          readiness_score: readinessScore,
          discrepancy_count: discrepancyList.length,
          financial_risk: totalFinancialRisk,
        },
      });

      // Update document processing status
      await supabase
        .from('documents')
        .update({ processing_status: 'completed' })
        .eq('id', trigger_document_id);
    }

    // Create audit event
    await fetch(`${supabaseUrl}/functions/v1/audit-create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        deal_id,
        event_type: 'impact_analysis_completed',
        actor_id: 'system',
        actor_name: 'PIVT Impact Engine',
        actor_email: 'impact@pivt.com',
        action: 'Impact analysis completed',
        details: `Readiness score: ${readinessScore} (${scoreChange >= 0 ? '+' : ''}${scoreChange}). Financial risk: $${totalFinancialRisk.toLocaleString()}. ${discrepancyList.length} open discrepancies.`,
        entity_type: 'deal',
        entity_id: deal_id,
        entity_name: deal.name || `Deal ${deal_id}`,
        metadata: {
          readiness_score: readinessScore,
          previous_score: previousScore,
          score_change: scoreChange,
          total_financial_risk: totalFinancialRisk,
          discrepancy_count: discrepancyList.length,
        },
      }),
    });

    // Trigger notifications if enabled and there are critical issues
    if (trigger_notifications) {
      const notificationPromise = fetch(`${supabaseUrl}/functions/v1/notify-team`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceKey}`,
        },
        body: JSON.stringify({
          deal_id,
          notification_type: criticalCount > 0 ? 'critical_discrepancies' : 'document_processed',
          data: {
            readiness_score: readinessScore,
            score_change: scoreChange,
            critical_count: criticalCount,
            high_count: highCount,
            total_discrepancies: discrepancyList.length,
            financial_risk: totalFinancialRisk,
          },
        }),
      });

      notificationPromise.catch(err => console.error('Notification trigger error:', err));
    }

    const metrics: ImpactMetrics = {
      readiness_score: readinessScore,
      total_financial_risk: totalFinancialRisk,
      estimated_delay_days: estimatedDelayDays,
      discrepancy_counts: {
        critical: criticalCount,
        high: highCount,
        medium: mediumCount,
        low: lowCount,
      },
      verification_progress: {
        total_recipients: totalRecipients,
        verified: verifiedCount,
        pending: pendingCount,
        failed: failedCount,
      },
      previous_score: previousScore,
      score_change: scoreChange,
    };

    return successResponse({
      success: true,
      deal_id,
      metrics,
      pipeline_status: 'complete',
    });

  } catch (error) {
    console.error('Impact calculate error:', error);
    return errorResponse('Internal server error', 500);
  }
});
