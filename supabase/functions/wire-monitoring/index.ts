import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WireEvent {
  paymentId: string;
  dealId: string;
  eventType: string;
  eventData: any;
  anomalyScore?: number;
  anomalyFactors?: string[];
}

interface MonitoringAlert {
  id: string;
  paymentId: string;
  alertType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  requiresAction: boolean;
}

// Anomaly detection thresholds
const THRESHOLDS = {
  unusualAmount: 2, // Standard deviations from mean
  velocityLimit: 5, // Max transactions per hour
  internationalRisk: 1.5, // Risk multiplier for international
  timeOfDayRisk: 1.3, // Risk multiplier for after-hours
  newRecipientRisk: 1.4 // Risk multiplier for first-time recipients
};

async function calculateAnomalyScore(supabase: any, payment: any): Promise<{ score: number; factors: string[] }> {
  const factors: string[] = [];
  let score = 0;
  
  // Get historical payments for comparison
  const { data: historicalPayments } = await supabase
    .from('payments')
    .select('amount')
    .eq('recipient_id', payment.recipient_id)
    .eq('status', 'completed');
  
  const amounts = (historicalPayments || []).map((p: any) => p.amount);
  
  if (amounts.length > 0) {
    const mean = amounts.reduce((a: number, b: number) => a + b, 0) / amounts.length;
    const stdDev = Math.sqrt(amounts.reduce((sum: number, val: number) => sum + Math.pow(val - mean, 2), 0) / amounts.length);
    
    // Check if amount is unusual
    if (stdDev > 0 && Math.abs(payment.amount - mean) > THRESHOLDS.unusualAmount * stdDev) {
      score += 25;
      factors.push(`Amount ${payment.amount > mean ? 'significantly higher' : 'significantly lower'} than average`);
    }
  } else {
    // First payment to this recipient
    score += 15;
    factors.push('First payment to this recipient');
  }
  
  // Check payment velocity
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count: recentPayments } = await supabase
    .from('payments')
    .select('id', { count: 'exact' })
    .eq('deal_id', payment.deal_id)
    .gte('created_at', oneHourAgo);
  
  if ((recentPayments || 0) > THRESHOLDS.velocityLimit) {
    score += 20;
    factors.push(`High payment velocity: ${recentPayments} payments in last hour`);
  }
  
  // Check for international transfers
  const { data: recipient } = await supabase
    .from('recipients')
    .select('payment_method')
    .eq('id', payment.recipient_id)
    .single();
  
  if (recipient?.payment_method === 'international_wire') {
    score += 15;
    factors.push('International wire transfer');
  }
  
  // Check time of day (after business hours = higher risk)
  const hour = new Date().getUTCHours();
  if (hour < 6 || hour > 22) {
    score += 10;
    factors.push('Transaction outside normal business hours');
  }
  
  // High value transaction
  if (payment.amount > 1000000) {
    score += 20;
    factors.push('High-value transaction (>$1M)');
  } else if (payment.amount > 10000000) {
    score += 30;
    factors.push('Very high-value transaction (>$10M)');
  }
  
  return { score: Math.min(score, 100), factors };
}

async function processWireEvent(supabase: any, event: WireEvent): Promise<MonitoringAlert | null> {
  // Calculate anomaly score for the payment
  const { data: payment } = await supabase
    .from('payments')
    .select('*')
    .eq('id', event.paymentId)
    .single();
  
  if (!payment) {
    console.error('Payment not found:', event.paymentId);
    return null;
  }
  
  const { score, factors } = await calculateAnomalyScore(supabase, payment);
  
  // Store the monitoring event
  const { data: monitoringEvent } = await supabase
    .from('wire_monitoring_events')
    .insert({
      payment_id: event.paymentId,
      deal_id: event.dealId,
      event_type: event.eventType,
      event_data: event.eventData,
      anomaly_score: score,
      anomaly_factors: factors,
      requires_action: score >= 50
    })
    .select()
    .single();
  
  // Generate alert if score is high enough
  if (score >= 30) {
    const severity = score >= 70 ? 'critical' : score >= 50 ? 'high' : score >= 30 ? 'medium' : 'low';
    
    return {
      id: monitoringEvent.id,
      paymentId: event.paymentId,
      alertType: event.eventType,
      severity,
      message: factors.join('; '),
      requiresAction: score >= 50
    };
  }
  
  return null;
}

async function getWireStatus(supabase: any, dealId: string): Promise<any> {
  const { data: payments } = await supabase
    .from('payments')
    .select(`
      id, 
      amount, 
      status, 
      payment_method, 
      created_at,
      recipient:recipients(name)
    `)
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false });
  
  const { data: events } = await supabase
    .from('wire_monitoring_events')
    .select('*')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false })
    .limit(50);
  
  // Calculate summary stats
  const totalAmount = (payments || []).reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
  const confirmedAmount = (payments || [])
    .filter((p: any) => p.status === 'completed')
    .reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
  
  const pendingCount = (payments || []).filter((p: any) => p.status === 'pending').length;
  const alertCount = (events || []).filter((e: any) => e.requires_action && !e.action_taken).length;
  
  return {
    payments: payments || [],
    events: events || [],
    summary: {
      totalAmount,
      confirmedAmount,
      pendingCount,
      alertCount,
      confirmationRate: totalAmount > 0 ? (confirmedAmount / totalAmount * 100).toFixed(1) : 0
    }
  };
}

async function acknowledgeAlert(supabase: any, eventId: string, userId: string, action: string): Promise<any> {
  const { data, error } = await supabase
    .from('wire_monitoring_events')
    .update({
      action_taken: action,
      action_taken_by: userId,
      action_taken_at: new Date().toISOString()
    })
    .eq('id', eventId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

async function detectAnomaliesInDeal(supabase: any, dealId: string): Promise<any[]> {
  const { data: payments } = await supabase
    .from('payments')
    .select('*')
    .eq('deal_id', dealId);
  
  const anomalies = [];
  
  for (const payment of payments || []) {
    const { score, factors } = await calculateAnomalyScore(supabase, payment);
    if (score >= 30) {
      anomalies.push({
        payment_id: payment.id,
        recipient_id: payment.recipient_id,
        amount: payment.amount,
        anomaly_score: score,
        factors
      });
    }
  }
  
  return anomalies.sort((a, b) => b.anomaly_score - a.anomaly_score);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, payment_id, deal_id, event_type, event_data, event_id, user_id, action_taken } = await req.json();

    let result;
    switch (action) {
      case 'process_event':
        result = await processWireEvent(supabase, {
          paymentId: payment_id,
          dealId: deal_id,
          eventType: event_type,
          eventData: event_data
        });
        break;
      case 'get_status':
        result = await getWireStatus(supabase, deal_id);
        break;
      case 'acknowledge':
        result = await acknowledgeAlert(supabase, event_id, user_id, action_taken);
        break;
      case 'detect_anomalies':
        result = await detectAnomaliesInDeal(supabase, deal_id);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Wire monitoring error:', error);
    return new Response(JSON.stringify({ error: error?.message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
