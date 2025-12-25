import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RegulatoryAlert {
  id?: string;
  entityType: 'recipient' | 'party';
  entityId: string;
  dealId?: string;
  alertType: 'ofac' | 'pep' | 'adverse_media' | 'sanctions';
  alertSource: string;
  alertData: Record<string, unknown>;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

// Simulated screening results (in production, would call real APIs)
async function screenEntity(name: string, entityType: string): Promise<any[]> {
  const results = [];
  
  // Simulate OFAC check
  const ofacHit = Math.random() < 0.02; // 2% hit rate for demo
  if (ofacHit) {
    results.push({
      source: 'OFAC SDN',
      matchScore: 0.85 + Math.random() * 0.15,
      matchedName: name,
      listType: 'SDN',
      program: 'SDGT',
      reason: 'Potential match on OFAC Specially Designated Nationals list'
    });
  }
  
  // Simulate PEP check
  const pepHit = Math.random() < 0.05; // 5% hit rate for demo
  if (pepHit) {
    results.push({
      source: 'PEP Database',
      matchScore: 0.75 + Math.random() * 0.25,
      matchedName: name,
      position: 'Former Government Official',
      country: 'Various',
      reason: 'Politically Exposed Person match'
    });
  }
  
  // Simulate adverse media check
  const mediaHit = Math.random() < 0.08; // 8% hit rate for demo
  if (mediaHit) {
    results.push({
      source: 'Adverse Media',
      matchScore: 0.6 + Math.random() * 0.3,
      matchedName: name,
      category: ['Financial Crime', 'Regulatory Action'][Math.floor(Math.random() * 2)],
      date: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
      reason: 'Adverse media mention detected'
    });
  }
  
  return results;
}

async function runScreening(supabase: any, entityType: 'recipient' | 'party', entityId: string, dealId?: string): Promise<RegulatoryAlert[]> {
  // Get entity details
  let entity;
  if (entityType === 'recipient') {
    const { data } = await supabase
      .from('recipients')
      .select('name, email, deal_id')
      .eq('id', entityId)
      .single();
    entity = data;
  } else {
    const { data } = await supabase
      .from('parties')
      .select('name, email, deal_id')
      .eq('id', entityId)
      .single();
    entity = data;
  }
  
  if (!entity) {
    throw new Error(`${entityType} not found`);
  }
  
  const screeningResults = await screenEntity(entity.name, entityType);
  const alerts: RegulatoryAlert[] = [];
  
  for (const result of screeningResults) {
    const severity = result.matchScore > 0.9 ? 'critical' 
      : result.matchScore > 0.8 ? 'high' 
      : result.matchScore > 0.7 ? 'medium' 
      : 'low';
    
    const alertType = result.source.includes('OFAC') ? 'ofac'
      : result.source.includes('PEP') ? 'pep'
      : result.source.includes('Media') ? 'adverse_media'
      : 'sanctions';
    
    const alert: RegulatoryAlert = {
      entityType,
      entityId,
      dealId: dealId || entity.deal_id,
      alertType,
      alertSource: result.source,
      alertData: result,
      severity
    };
    
    // Store alert in database
    const { data: storedAlert } = await supabase
      .from('regulatory_alerts')
      .insert({
        entity_type: alert.entityType,
        entity_id: alert.entityId,
        deal_id: alert.dealId,
        alert_type: alert.alertType,
        alert_source: alert.alertSource,
        alert_data: alert.alertData,
        severity: alert.severity,
        auto_quarantined: severity === 'critical'
      })
      .select()
      .single();

    alerts.push({ ...alert, id: storedAlert?.id });
    
    // Auto-quarantine critical hits
    if (severity === 'critical' && entityType === 'recipient') {
      await supabase
        .from('recipients')
        .update({ kyc_status: 'blocked' })
        .eq('id', entityId);
    }
  }
  
  return alerts;
}

async function screenDeal(supabase: any, dealId: string): Promise<any> {
  // Get all recipients and parties for the deal
  const [recipientsResult, partiesResult] = await Promise.all([
    supabase.from('recipients').select('id, name').eq('deal_id', dealId),
    supabase.from('parties').select('id, name').eq('deal_id', dealId)
  ]);
  
  const allAlerts: RegulatoryAlert[] = [];
  
  // Screen all recipients
  for (const recipient of recipientsResult.data || []) {
    const alerts = await runScreening(supabase, 'recipient', recipient.id, dealId);
    allAlerts.push(...alerts);
  }
  
  // Screen all parties
  for (const party of partiesResult.data || []) {
    const alerts = await runScreening(supabase, 'party', party.id, dealId);
    allAlerts.push(...alerts);
  }
  
  return {
    dealId,
    entitiesScreened: (recipientsResult.data?.length || 0) + (partiesResult.data?.length || 0),
    alertsGenerated: allAlerts.length,
    criticalAlerts: allAlerts.filter(a => a.severity === 'critical').length,
    alerts: allAlerts
  };
}

async function getAlerts(supabase: any, dealId?: string, status?: string): Promise<any[]> {
  let query = supabase.from('regulatory_alerts').select('*').order('created_at', { ascending: false });
  
  if (dealId) {
    query = query.eq('deal_id', dealId);
  }
  if (status) {
    query = query.eq('status', status);
  }
  
  const { data } = await query.limit(100);
  return data || [];
}

async function updateAlertStatus(
  supabase: any, 
  alertId: string, 
  status: string, 
  userId: string
): Promise<any> {
  const { data, error } = await supabase
    .from('regulatory_alerts')
    .update({
      status,
      reviewed_by: userId,
      reviewed_at: new Date().toISOString()
    })
    .eq('id', alertId)
    .select()
    .single();
  
  if (error) throw error;
  
  // If clearing a critical alert, unblock the recipient
  if (status === 'cleared' && data.severity === 'critical' && data.entity_type === 'recipient') {
    await supabase
      .from('recipients')
      .update({ kyc_status: 'verified' })
      .eq('id', data.entity_id);
  }
  
  return data;
}

async function getRegulatoryStats(supabase: any): Promise<any> {
  const { data: alerts } = await supabase
    .from('regulatory_alerts')
    .select('severity, status, alert_type');
  
  const stats = {
    total: alerts?.length || 0,
    bySeverity: {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0
    },
    byType: {
      ofac: 0,
      pep: 0,
      adverse_media: 0,
      sanctions: 0
    },
    byStatus: {
      pending: 0,
      reviewed: 0,
      cleared: 0,
      escalated: 0,
      quarantined: 0
    }
  };
  
  for (const alert of alerts || []) {
    if (alert.severity && stats.bySeverity[alert.severity as keyof typeof stats.bySeverity] !== undefined) {
      stats.bySeverity[alert.severity as keyof typeof stats.bySeverity]++;
    }
    if (alert.alert_type && stats.byType[alert.alert_type as keyof typeof stats.byType] !== undefined) {
      stats.byType[alert.alert_type as keyof typeof stats.byType]++;
    }
    if (alert.status && stats.byStatus[alert.status as keyof typeof stats.byStatus] !== undefined) {
      stats.byStatus[alert.status as keyof typeof stats.byStatus]++;
    }
  }
  
  return stats;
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

    const { action, entity_type, entity_id, deal_id, alert_id, status, user_id } = await req.json();

    let result;
    switch (action) {
      case 'screen_entity':
        result = await runScreening(supabase, entity_type, entity_id, deal_id);
        break;
      case 'screen_deal':
        result = await screenDeal(supabase, deal_id);
        break;
      case 'get_alerts':
        result = await getAlerts(supabase, deal_id, status);
        break;
      case 'update_status':
        result = await updateAlertStatus(supabase, alert_id, status, user_id);
        break;
      case 'stats':
        result = await getRegulatoryStats(supabase);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Regulatory feed error:', error);
    return new Response(JSON.stringify({ error: error?.message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
