import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Production-grade retry with exponential backoff
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000
): Promise<T> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (attempt < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError;
}

// Circuit breaker state
const circuitBreaker = {
  failures: 0,
  lastFailure: 0,
  isOpen: false,
  threshold: 5,
  resetTimeout: 30000,
};

function checkCircuitBreaker(): boolean {
  if (circuitBreaker.isOpen) {
    if (Date.now() - circuitBreaker.lastFailure > circuitBreaker.resetTimeout) {
      circuitBreaker.isOpen = false;
      circuitBreaker.failures = 0;
      return true;
    }
    return false;
  }
  return true;
}

function recordFailure() {
  circuitBreaker.failures++;
  circuitBreaker.lastFailure = Date.now();
  if (circuitBreaker.failures >= circuitBreaker.threshold) {
    circuitBreaker.isOpen = true;
  }
}

function recordSuccess() {
  circuitBreaker.failures = 0;
}

interface BlockerChain {
  recipientId: string;
  recipientName: string;
  blockers: Array<{
    id: string;
    type: string;
    reason: string;
    severity: string;
    blockingEntity?: {
      id: string;
      type: string;
      name: string;
    };
    resolutionSteps: string[];
    causalChain: string[];
  }>;
  totalBlockers: number;
  criticalBlockers: number;
}

interface SourceConflict {
  id: string;
  entityType: string;
  entityId: string;
  entityName: string;
  field: string;
  sources: Array<{
    source: string;
    value: string | number;
    authorityRank: number;
    timestamp: string;
  }>;
  severity: 'critical' | 'high' | 'medium' | 'low';
  recommendedValue: string | number;
  recommendedSource: string;
}

interface ImpactResult {
  changeType: string;
  changeValue: any;
  affectedRecipients: Array<{
    id: string;
    name: string;
    currentAmount: number;
    projectedAmount: number;
    delta: number;
    deltaPercent: number;
  }>;
  totalDelta: number;
  warnings: string[];
}

interface PathResult {
  found: boolean;
  path: Array<{
    id: string;
    type: string;
    name: string;
    relationship: string;
  }>;
  pathLength: number;
  relationships: string[];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, dealId, ...params } = await req.json();

    console.log(`[deal-graph-engine] Action: ${action}, Deal: ${dealId}`);

    // Rate limiting check (simple in-memory)
    if (!checkCircuitBreaker()) {
      return new Response(
        JSON.stringify({ error: 'Service temporarily unavailable', code: 'CIRCUIT_OPEN' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let result: any;

    switch (action) {
      case 'trace_blockers':
        result = await withRetry(() => traceBlockers(supabase, dealId, params.recipientId, params.recipientName));
        break;

      case 'detect_source_conflicts':
        result = await withRetry(() => detectSourceConflicts(supabase, dealId, params.entityType));
        break;

      case 'analyze_impact':
        result = await withRetry(() => analyzeImpact(supabase, dealId, params.changeType, params.changeValue));
        break;

      case 'find_path':
        result = await withRetry(() => findPath(supabase, dealId, params.fromId, params.toId));
        break;

      case 'natural_language_query':
        result = await withRetry(() => processNaturalLanguageQuery(supabase, dealId, params.query));
        break;

      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    recordSuccess();

    // Audit log
    await supabase.from('audit_log').insert({
      action_type: 'graph_query',
      action_description: `Graph query: ${action}`,
      entity_type: 'deal',
      entity_id: dealId,
      user_id: params.userId || null,
      metadata: { action, params, resultCount: Array.isArray(result) ? result.length : 1 },
    });

    return new Response(
      JSON.stringify({ success: true, data: result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    recordFailure();
    console.error('[deal-graph-engine] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage, code: 'INTERNAL_ERROR' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// TRACE BLOCKERS: "Who/what blocks payment to Rachel?"
async function traceBlockers(
  supabase: any,
  dealId: string,
  recipientId?: string,
  recipientName?: string
): Promise<BlockerChain[]> {
  console.log(`[trace_blockers] Deal: ${dealId}, Recipient: ${recipientId || recipientName}`);

  // Get recipients
  let recipientQuery = supabase
    .from('recipients')
    .select('*')
    .eq('deal_id', dealId);

  if (recipientId) {
    recipientQuery = recipientQuery.eq('id', recipientId);
  } else if (recipientName) {
    recipientQuery = recipientQuery.ilike('name', `%${recipientName}%`);
  }

  const { data: recipients, error: recipientError } = await recipientQuery;
  if (recipientError) throw recipientError;

  if (!recipients || recipients.length === 0) {
    return [];
  }

  const results: BlockerChain[] = [];

  for (const recipient of recipients) {
    // Get blockers for this recipient
    const { data: blockers } = await supabase
      .from('payment_blockers')
      .select('*')
      .eq('recipient_id', recipient.id)
      .is('resolved_at', null);

    // Get discrepancies
    const { data: discrepancies } = await supabase
      .from('deal_discrepancies')
      .select('*')
      .eq('deal_id', dealId)
      .eq('recipient_id', recipient.id)
      .eq('status', 'pending');

    // Get KYC status
    const { data: kycData } = await supabase
      .from('kyc_data')
      .select('*')
      .eq('recipient_id', recipient.id)
      .single();

    // Get payments status
    const { data: payments } = await supabase
      .from('payments')
      .select('*')
      .eq('recipient_id', recipient.id)
      .eq('status', 'blocked');

    const allBlockers: BlockerChain['blockers'] = [];

    // Process direct blockers
    if (blockers) {
      for (const blocker of blockers) {
        allBlockers.push({
          id: blocker.id,
          type: blocker.blocker_type,
          reason: blocker.blocker_reason,
          severity: blocker.severity,
          blockingEntity: blocker.blocking_entity_id ? {
            id: blocker.blocking_entity_id,
            type: blocker.blocking_entity_type,
            name: 'Unknown',
          } : undefined,
          resolutionSteps: blocker.resolution_steps || [],
          causalChain: buildCausalChain(blocker),
        });
      }
    }

    // Process discrepancies as blockers
    if (discrepancies) {
      for (const disc of discrepancies) {
        if (disc.severity === 'critical' || disc.severity === 'high') {
          allBlockers.push({
            id: disc.id,
            type: 'discrepancy',
            reason: disc.description,
            severity: disc.severity,
            resolutionSteps: [
              `Compare ${disc.source_a_label} (${disc.source_a_value}) vs ${disc.source_b_label} (${disc.source_b_value})`,
              'Select authoritative source',
              'Update recipient record',
            ],
            causalChain: [
              `Document "${disc.source_a_label}" extracted value: ${disc.source_a_value}`,
              `Document "${disc.source_b_label}" extracted value: ${disc.source_b_value}`,
              `Variance: ${disc.variance_description || disc.variance}`,
              `Blocked until discrepancy resolved`,
            ],
          });
        }
      }
    }

    // Process KYC issues
    if (kycData) {
      if (kycData.verification_status !== 'verified') {
        allBlockers.push({
          id: `kyc-${recipient.id}`,
          type: 'kyc_incomplete',
          reason: `KYC verification ${kycData.verification_status || 'not started'}`,
          severity: 'critical',
          resolutionSteps: [
            'Send KYC verification request to recipient',
            'Collect required documents (W-9, ID, etc.)',
            'Complete verification review',
          ],
          causalChain: [
            `Recipient KYC status: ${kycData.verification_status || 'not_started'}`,
            'Payment requires verified KYC',
            'Blocked until KYC complete',
          ],
        });
      }
    }

    // Process blocked payments
    if (payments) {
      for (const payment of payments) {
        if (!allBlockers.find(b => b.type === payment.block_reason)) {
          allBlockers.push({
            id: payment.id,
            type: payment.block_reason || 'payment_blocked',
            reason: `Payment of $${payment.amount?.toLocaleString()} blocked`,
            severity: 'high',
            resolutionSteps: ['Review payment block reason', 'Resolve underlying issue', 'Re-initiate payment'],
            causalChain: ['Payment initiated', `Block triggered: ${payment.block_reason}`, 'Awaiting resolution'],
          });
        }
      }
    }

    results.push({
      recipientId: recipient.id,
      recipientName: recipient.name,
      blockers: allBlockers,
      totalBlockers: allBlockers.length,
      criticalBlockers: allBlockers.filter(b => b.severity === 'critical').length,
    });
  }

  return results;
}

function buildCausalChain(blocker: any): string[] {
  const chain: string[] = [];
  
  switch (blocker.blocker_type) {
    case 'kyc_incomplete':
      chain.push('Recipient added to deal');
      chain.push('KYC verification required');
      chain.push(blocker.blocker_reason);
      chain.push('Payment blocked until KYC complete');
      break;
    case 'bank_unverified':
      chain.push('Wire instructions provided');
      chain.push('Bank account verification required');
      chain.push(blocker.blocker_reason);
      chain.push('Payment blocked until bank verified');
      break;
    case 'document_missing':
      chain.push('Required document identified');
      chain.push(blocker.blocker_reason);
      chain.push('Payment blocked until document received');
      break;
    default:
      chain.push(blocker.blocker_reason);
      chain.push('Payment blocked');
  }
  
  return chain;
}

// DETECT SOURCE CONFLICTS: "Carta says 10,000 shares, Wire Instructions says 9,500"
async function detectSourceConflicts(
  supabase: any,
  dealId: string,
  entityType?: string
): Promise<SourceConflict[]> {
  console.log(`[detect_source_conflicts] Deal: ${dealId}, EntityType: ${entityType}`);

  const conflicts: SourceConflict[] = [];

  // Get all data points for this deal
  const { data: dataPoints } = await supabase
    .from('data_points')
    .select('*')
    .eq('deal_id', dealId);

  if (!dataPoints) return [];

  // Group by entity and field
  const groupedData: Map<string, any[]> = new Map();
  
  for (const dp of dataPoints) {
    const key = `${dp.refers_to_type}-${dp.refers_to_id}-${dp.field_name}`;
    if (!groupedData.has(key)) {
      groupedData.set(key, []);
    }
    groupedData.get(key)!.push(dp);
  }

  // Find conflicts (same field, different values)
  for (const [key, points] of groupedData) {
    if (points.length < 2) continue;

    const uniqueValues = new Set(points.map(p => p.field_value));
    if (uniqueValues.size > 1) {
      // Conflict detected
      const [entityTypeFromKey, entityId, fieldName] = key.split('-');
      
      if (entityType && entityTypeFromKey !== entityType) continue;

      // Get entity name
      let entityName = 'Unknown';
      if (entityTypeFromKey === 'recipient') {
        const { data: recipient } = await supabase
          .from('recipients')
          .select('name')
          .eq('id', entityId)
          .single();
        entityName = recipient?.name || 'Unknown Recipient';
      }

      // Sort by authority (lower rank = higher authority)
      const sources = points.map(p => ({
        source: getSourceFromDocument(p.document_id),
        value: p.field_value,
        authorityRank: getAuthorityRank(getSourceFromDocument(p.document_id)),
        timestamp: p.created_at,
      })).sort((a, b) => a.authorityRank - b.authorityRank);

      const severity = determineSeverity(fieldName, sources);

      conflicts.push({
        id: `conflict-${key}`,
        entityType: entityTypeFromKey,
        entityId,
        entityName,
        field: fieldName,
        sources,
        severity,
        recommendedValue: sources[0].value,
        recommendedSource: sources[0].source,
      });
    }
  }

  // Also check existing discrepancies
  const { data: discrepancies } = await supabase
    .from('deal_discrepancies')
    .select('*')
    .eq('deal_id', dealId)
    .eq('status', 'pending');

  if (discrepancies) {
    for (const disc of discrepancies) {
      if (!entityType || disc.field.includes(entityType)) {
        let entityName = 'Unknown';
        if (disc.recipient_id) {
          const { data: recipient } = await supabase
            .from('recipients')
            .select('name')
            .eq('id', disc.recipient_id)
            .single();
          entityName = recipient?.name || 'Unknown';
        }

        conflicts.push({
          id: disc.id,
          entityType: 'recipient',
          entityId: disc.recipient_id || disc.id,
          entityName,
          field: disc.field,
          sources: [
            { source: disc.source_a_label, value: disc.source_a_value, authorityRank: 1, timestamp: disc.created_at },
            { source: disc.source_b_label, value: disc.source_b_value, authorityRank: 2, timestamp: disc.created_at },
          ],
          severity: disc.severity as any,
          recommendedValue: disc.source_a_value,
          recommendedSource: disc.source_a_label,
        });
      }
    }
  }

  return conflicts;
}

function getSourceFromDocument(documentId: string | null): string {
  if (!documentId) return 'manual';
  // In production, would look up document category
  return 'extracted';
}

function getAuthorityRank(source: string): number {
  const ranks: Record<string, number> = {
    'carta': 1,
    'pulley': 1,
    'plaid': 2,
    'wire_instructions': 3,
    'manual': 4,
    'extracted': 5,
  };
  return ranks[source] || 5;
}

function determineSeverity(fieldName: string, sources: any[]): 'critical' | 'high' | 'medium' | 'low' {
  const criticalFields = ['shares', 'amount', 'gross_amount', 'net_amount', 'bank_account', 'routing_number'];
  const highFields = ['ownership_percentage', 'tax_withholding', 'escrow_amount'];
  
  if (criticalFields.some(f => fieldName.toLowerCase().includes(f))) {
    return 'critical';
  }
  if (highFields.some(f => fieldName.toLowerCase().includes(f))) {
    return 'high';
  }
  
  // Check variance
  const numericValues = sources.map(s => parseFloat(s.value)).filter(v => !isNaN(v));
  if (numericValues.length >= 2) {
    const max = Math.max(...numericValues);
    const min = Math.min(...numericValues);
    const variance = max > 0 ? (max - min) / max : 0;
    if (variance > 0.1) return 'high';
    if (variance > 0.05) return 'medium';
  }
  
  return 'low';
}

// ANALYZE IMPACT: "If escrow changes from 10% to 15%, who's affected?"
async function analyzeImpact(
  supabase: any,
  dealId: string,
  changeType: string,
  changeValue: any
): Promise<ImpactResult> {
  console.log(`[analyze_impact] Deal: ${dealId}, Change: ${changeType} = ${changeValue}`);

  // Get deal details
  const { data: deal } = await supabase
    .from('deals')
    .select('*')
    .eq('id', dealId)
    .single();

  if (!deal) throw new Error('Deal not found');

  // Get recipients with current amounts
  const { data: recipients } = await supabase
    .from('recipients')
    .select('*')
    .eq('deal_id', dealId);

  if (!recipients) return { changeType, changeValue, affectedRecipients: [], totalDelta: 0, warnings: [] };

  // Get waterfall tiers
  const { data: tiers } = await supabase
    .from('waterfall_tiers')
    .select('*')
    .eq('deal_id', dealId)
    .order('tier_number');

  const affectedRecipients: ImpactResult['affectedRecipients'] = [];
  const warnings: string[] = [];
  let totalDelta = 0;

  const totalConsideration = deal.total_consideration || 0;
  const currentEscrow = deal.escrow_percentage || 0;

  switch (changeType) {
    case 'escrow_percentage': {
      const newEscrow = parseFloat(changeValue);
      const escrowDelta = (newEscrow - currentEscrow) / 100;
      const totalEscrowChange = totalConsideration * escrowDelta;

      // Calculate impact on each recipient proportionally
      const totalShares = recipients.reduce((sum: number, r: any) => sum + (r.shares || 0), 0);
      
      for (const recipient of recipients) {
        const shareRatio = totalShares > 0 ? (recipient.shares || 0) / totalShares : 0;
        const currentAmount = recipient.gross_amount || 0;
        const delta = -totalEscrowChange * shareRatio; // Negative because more escrow = less payout
        const projectedAmount = currentAmount + delta;

        if (Math.abs(delta) > 0.01) {
          affectedRecipients.push({
            id: recipient.id,
            name: recipient.name,
            currentAmount,
            projectedAmount,
            delta,
            deltaPercent: currentAmount > 0 ? (delta / currentAmount) * 100 : 0,
          });
          totalDelta += delta;
        }
      }

      if (newEscrow > 20) {
        warnings.push(`Escrow percentage of ${newEscrow}% is unusually high (typical: 5-15%)`);
      }
      break;
    }

    case 'purchase_price': {
      const newPrice = parseFloat(changeValue);
      const priceDelta = newPrice - totalConsideration;
      const percentChange = totalConsideration > 0 ? priceDelta / totalConsideration : 0;

      for (const recipient of recipients) {
        const currentAmount = recipient.gross_amount || 0;
        const delta = currentAmount * percentChange;
        const projectedAmount = currentAmount + delta;

        affectedRecipients.push({
          id: recipient.id,
          name: recipient.name,
          currentAmount,
          projectedAmount,
          delta,
          deltaPercent: percentChange * 100,
        });
        totalDelta += delta;
      }

      if (Math.abs(percentChange) > 0.1) {
        warnings.push(`Price change of ${(percentChange * 100).toFixed(1)}% may require legal review`);
      }
      break;
    }

    case 'add_recipient': {
      const { name, shares, amount } = changeValue;
      const dilutionAmount = amount || 0;
      
      // Calculate dilution impact on existing recipients
      const totalShares = recipients.reduce((sum: number, r: any) => sum + (r.shares || 0), 0);
      const dilutionRatio = dilutionAmount / (totalConsideration - dilutionAmount);

      for (const recipient of recipients) {
        const currentAmount = recipient.gross_amount || 0;
        const delta = -currentAmount * dilutionRatio;
        const projectedAmount = currentAmount + delta;

        if (Math.abs(delta) > 0.01) {
          affectedRecipients.push({
            id: recipient.id,
            name: recipient.name,
            currentAmount,
            projectedAmount,
            delta,
            deltaPercent: currentAmount > 0 ? (delta / currentAmount) * 100 : 0,
          });
          totalDelta += delta;
        }
      }

      warnings.push(`Adding ${name} with $${amount?.toLocaleString()} will dilute existing recipients`);
      break;
    }

    case 'remove_recipient': {
      const recipientToRemove = recipients.find((r: any) => 
        r.id === changeValue || r.name.toLowerCase().includes(changeValue.toLowerCase())
      );

      if (recipientToRemove) {
        const removedAmount = recipientToRemove.gross_amount || 0;
        const remainingRecipients = recipients.filter((r: any) => r.id !== recipientToRemove.id);
        const totalRemainingShares = remainingRecipients.reduce((sum: number, r: any) => sum + (r.shares || 0), 0);

        for (const recipient of remainingRecipients) {
          const shareRatio = totalRemainingShares > 0 ? (recipient.shares || 0) / totalRemainingShares : 0;
          const currentAmount = recipient.gross_amount || 0;
          const delta = removedAmount * shareRatio;
          const projectedAmount = currentAmount + delta;

          affectedRecipients.push({
            id: recipient.id,
            name: recipient.name,
            currentAmount,
            projectedAmount,
            delta,
            deltaPercent: currentAmount > 0 ? (delta / currentAmount) * 100 : 0,
          });
          totalDelta += delta;
        }

        warnings.push(`Removing ${recipientToRemove.name} will redistribute $${removedAmount.toLocaleString()}`);
      }
      break;
    }
  }

  // Sort by impact magnitude
  affectedRecipients.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  return {
    changeType,
    changeValue,
    affectedRecipients,
    totalDelta,
    warnings,
  };
}

// FIND PATH: "Shortest path from document to payment"
async function findPath(
  supabase: any,
  dealId: string,
  fromId: string,
  toId: string
): Promise<PathResult> {
  console.log(`[find_path] Deal: ${dealId}, From: ${fromId}, To: ${toId}`);

  // Get all ontology relationships for this deal
  const { data: relationships } = await supabase
    .from('ontology_relationships')
    .select('*')
    .eq('deal_id', dealId);

  if (!relationships || relationships.length === 0) {
    return { found: false, path: [], pathLength: 0, relationships: [] };
  }

  // Build adjacency list
  const graph: Map<string, Array<{ target: string; relationship: string }>> = new Map();
  
  for (const rel of relationships) {
    if (!graph.has(rel.source_id)) {
      graph.set(rel.source_id, []);
    }
    graph.get(rel.source_id)!.push({ target: rel.target_id, relationship: rel.relationship_type });
    
    // Bidirectional
    if (!graph.has(rel.target_id)) {
      graph.set(rel.target_id, []);
    }
    graph.get(rel.target_id)!.push({ target: rel.source_id, relationship: `inverse_${rel.relationship_type}` });
  }

  // BFS to find shortest path
  const queue: Array<{ nodeId: string; path: string[]; relationships: string[] }> = [
    { nodeId: fromId, path: [fromId], relationships: [] }
  ];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const { nodeId, path, relationships: rels } = queue.shift()!;

    if (nodeId === toId) {
      // Found path - resolve node details
      const pathWithDetails = await Promise.all(
        path.map(async (id, idx) => {
          const details = await resolveEntityDetails(supabase, id, dealId);
          return {
            id,
            type: details.type,
            name: details.name,
            relationship: rels[idx] || 'start',
          };
        })
      );

      return {
        found: true,
        path: pathWithDetails,
        pathLength: path.length,
        relationships: rels,
      };
    }

    if (visited.has(nodeId)) continue;
    visited.add(nodeId);

    const neighbors = graph.get(nodeId) || [];
    for (const { target, relationship } of neighbors) {
      if (!visited.has(target)) {
        queue.push({
          nodeId: target,
          path: [...path, target],
          relationships: [...rels, relationship],
        });
      }
    }
  }

  return { found: false, path: [], pathLength: 0, relationships: [] };
}

async function resolveEntityDetails(supabase: any, id: string, dealId: string): Promise<{ type: string; name: string }> {
  // Check various tables
  const checks = [
    { table: 'recipients', nameField: 'name', type: 'recipient' },
    { table: 'deal_documents', nameField: 'file_name', type: 'document' },
    { table: 'parties', nameField: 'name', type: 'party' },
    { table: 'payments', nameField: 'id', type: 'payment' },
    { table: 'waterfall_tiers', nameField: 'tier_name', type: 'tier' },
    { table: 'bank_accounts', nameField: 'account_name', type: 'bank_account' },
  ];

  for (const { table, nameField, type } of checks) {
    const { data } = await supabase.from(table).select(nameField).eq('id', id).single();
    if (data) {
      return { type, name: data[nameField] || id };
    }
  }

  return { type: 'unknown', name: id };
}

// NATURAL LANGUAGE QUERY
async function processNaturalLanguageQuery(
  supabase: any,
  dealId: string,
  query: string
): Promise<any> {
  console.log(`[nl_query] Deal: ${dealId}, Query: "${query}"`);

  const queryLower = query.toLowerCase();

  // Pattern matching for common queries
  if (queryLower.includes('block') || queryLower.includes('why can\'t')) {
    // Extract name
    const nameMatch = query.match(/(?:to|for|payment to)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
    if (nameMatch) {
      return await traceBlockers(supabase, dealId, undefined, nameMatch[1]);
    }
    return await traceBlockers(supabase, dealId);
  }

  if (queryLower.includes('conflict') || queryLower.includes('mismatch') || queryLower.includes('discrepancy')) {
    return await detectSourceConflicts(supabase, dealId);
  }

  if (queryLower.includes('if') && (queryLower.includes('change') || queryLower.includes('increase') || queryLower.includes('decrease'))) {
    // Parse what-if scenarios
    if (queryLower.includes('escrow')) {
      const percentMatch = query.match(/(\d+)%/);
      if (percentMatch) {
        return await analyzeImpact(supabase, dealId, 'escrow_percentage', percentMatch[1]);
      }
    }
    if (queryLower.includes('price') || queryLower.includes('consideration')) {
      const amountMatch = query.match(/\$?([\d,]+)/);
      if (amountMatch) {
        return await analyzeImpact(supabase, dealId, 'purchase_price', amountMatch[1].replace(/,/g, ''));
      }
    }
  }

  if (queryLower.includes('connect') || queryLower.includes('path') || queryLower.includes('related to')) {
    // Try to find connected entities
    const nameMatch = query.match(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g);
    if (nameMatch && nameMatch.length >= 1) {
      // Search for entities matching the names
      const { data: recipients } = await supabase
        .from('recipients')
        .select('id, name')
        .eq('deal_id', dealId)
        .ilike('name', `%${nameMatch[0]}%`);

      if (recipients && recipients.length > 0) {
        // Get related entities
        const { data: relationships } = await supabase
          .from('ontology_relationships')
          .select('*')
          .or(`source_id.eq.${recipients[0].id},target_id.eq.${recipients[0].id}`);

        return {
          entity: recipients[0],
          connections: relationships || [],
          connectedEntities: relationships ? await Promise.all(
            relationships.map(async (r: any) => {
              const otherId = r.source_id === recipients[0].id ? r.target_id : r.source_id;
              return await resolveEntityDetails(supabase, otherId, dealId);
            })
          ) : [],
        };
      }
    }
  }

  // Default: return deal summary with key stats
  const { data: deal } = await supabase.from('deals').select('*').eq('id', dealId).single();
  const { data: recipients } = await supabase.from('recipients').select('id').eq('deal_id', dealId);
  const { data: discrepancies } = await supabase.from('deal_discrepancies').select('id, severity').eq('deal_id', dealId).eq('status', 'pending');

  return {
    queryUnderstood: false,
    suggestion: 'Try asking: "Why can\'t Rachel receive her payment?" or "Show me conflicts between sources" or "What if escrow changes to 15%?"',
    dealSummary: {
      name: deal?.name,
      consideration: deal?.total_consideration,
      recipientCount: recipients?.length || 0,
      pendingDiscrepancies: discrepancies?.length || 0,
      criticalIssues: discrepancies?.filter((d: any) => d.severity === 'critical').length || 0,
    },
  };
}
