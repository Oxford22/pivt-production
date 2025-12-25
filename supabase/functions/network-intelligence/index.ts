import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EntityNode {
  id: string;
  type: 'recipient' | 'party' | 'bank_account';
  name: string;
  dealIds: string[];
  connections: number;
  riskScore: number;
  flags: string[];
}

interface EntityConnection {
  sourceId: string;
  targetId: string;
  connectionType: string;
  strength: number;
  evidence: any;
  deals: string[];
}

interface NetworkAnalysis {
  totalEntities: number;
  totalConnections: number;
  hubs: EntityNode[];
  suspiciousPatterns: { pattern: string; entities: string[]; severity: string }[];
  clusters: { id: string; entities: string[]; commonality: string }[];
}

// Levenshtein distance for fuzzy matching
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

function similarityScore(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshteinDistance(a.toLowerCase(), b.toLowerCase()) / maxLen;
}

async function buildEntityGraph(supabase: any): Promise<{ nodes: EntityNode[]; connections: EntityConnection[] }> {
  // Fetch all recipients across all deals
  const { data: recipients } = await supabase
    .from('recipients')
    .select('id, name, email, deal_id, kyc_status, fraud_score');
  
  // Fetch all parties
  const { data: parties } = await supabase
    .from('parties')
    .select('id, name, email, deal_id, role');
  
  // Fetch KYC data for bank account matching
  const { data: kycData } = await supabase
    .from('kyc_data')
    .select('id, recipient_id, account_number, routing_number');
  
  const nodes: EntityNode[] = [];
  const connections: EntityConnection[] = [];
  const processedPairs = new Set<string>();
  
  // Build recipient nodes
  for (const recipient of recipients || []) {
    nodes.push({
      id: recipient.id,
      type: 'recipient',
      name: recipient.name || 'Unknown',
      dealIds: [recipient.deal_id],
      connections: 0,
      riskScore: recipient.fraud_score || 0,
      flags: recipient.kyc_status === 'blocked' ? ['blocked'] : []
    });
  }
  
  // Build party nodes
  for (const party of parties || []) {
    nodes.push({
      id: party.id,
      type: 'party',
      name: party.name || 'Unknown',
      dealIds: [party.deal_id],
      connections: 0,
      riskScore: 0,
      flags: []
    });
  }
  
  // Find connections - same name across deals
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const nodeA = nodes[i];
      const nodeB = nodes[j];
      const pairKey = [nodeA.id, nodeB.id].sort().join(':');
      
      if (processedPairs.has(pairKey)) continue;
      processedPairs.add(pairKey);
      
      // Name similarity check
      const nameSimilarity = similarityScore(nodeA.name, nodeB.name);
      if (nameSimilarity > 0.85) {
        connections.push({
          sourceId: nodeA.id,
          targetId: nodeB.id,
          connectionType: nameSimilarity === 1 ? 'same_person' : 'similar_name',
          strength: nameSimilarity,
          evidence: { name_similarity: nameSimilarity },
          deals: [...new Set([...nodeA.dealIds, ...nodeB.dealIds])]
        });
        nodeA.connections++;
        nodeB.connections++;
      }
    }
  }
  
  // Find shared bank accounts
  const bankAccountMap = new Map<string, string[]>();
  for (const kyc of kycData || []) {
    if (kyc.account_number && kyc.routing_number) {
      const key = `${kyc.routing_number}:${kyc.account_number}`;
      if (!bankAccountMap.has(key)) {
        bankAccountMap.set(key, []);
      }
      bankAccountMap.get(key)!.push(kyc.recipient_id);
    }
  }
  
  // Create connections for shared bank accounts
  for (const [bankKey, recipientIds] of bankAccountMap.entries()) {
    if (recipientIds.length > 1) {
      for (let i = 0; i < recipientIds.length; i++) {
        for (let j = i + 1; j < recipientIds.length; j++) {
          const pairKey = [recipientIds[i], recipientIds[j]].sort().join(':');
          if (!processedPairs.has(pairKey)) {
            processedPairs.add(pairKey);
            
            const nodeA = nodes.find(n => n.id === recipientIds[i]);
            const nodeB = nodes.find(n => n.id === recipientIds[j]);
            
            if (nodeA && nodeB) {
              connections.push({
                sourceId: recipientIds[i],
                targetId: recipientIds[j],
                connectionType: 'shared_bank',
                strength: 1,
                evidence: { bank_account: bankKey },
                deals: [...new Set([...nodeA.dealIds, ...nodeB.dealIds])]
              });
              nodeA.connections++;
              nodeB.connections++;
              nodeA.flags.push('shared_bank');
              nodeB.flags.push('shared_bank');
            }
          }
        }
      }
    }
  }
  
  // Store connections in database
  for (const conn of connections) {
    const nodeA = nodes.find(n => n.id === conn.sourceId);
    const nodeB = nodes.find(n => n.id === conn.targetId);
    
    await supabase
      .from('entity_network')
      .upsert({
        entity_type: nodeA?.type || 'recipient',
        entity_id: conn.sourceId,
        connected_entity_type: nodeB?.type || 'recipient',
        connected_entity_id: conn.targetId,
        connection_type: conn.connectionType,
        connection_strength: conn.strength,
        evidence: conn.evidence,
        deal_ids: conn.deals
      }, { onConflict: 'entity_id,connected_entity_id' });
  }
  
  return { nodes, connections };
}

async function analyzeNetwork(supabase: any): Promise<NetworkAnalysis> {
  const { nodes, connections } = await buildEntityGraph(supabase);
  
  // Find hubs (entities with many connections)
  const hubs = nodes
    .filter(n => n.connections >= 3)
    .sort((a, b) => b.connections - a.connections)
    .slice(0, 10);
  
  // Identify suspicious patterns
  const suspiciousPatterns = [];
  
  // Pattern 1: Entities appearing in many deals
  const multiDealEntities = nodes.filter(n => n.dealIds.length > 3);
  if (multiDealEntities.length > 0) {
    suspiciousPatterns.push({
      pattern: 'Multi-deal presence',
      entities: multiDealEntities.map(e => e.id),
      severity: 'medium'
    });
  }
  
  // Pattern 2: Shared bank accounts
  const sharedBankConnections = connections.filter(c => c.connectionType === 'shared_bank');
  if (sharedBankConnections.length > 0) {
    suspiciousPatterns.push({
      pattern: 'Shared bank accounts',
      entities: [...new Set(sharedBankConnections.flatMap(c => [c.sourceId, c.targetId]))],
      severity: 'high'
    });
  }
  
  // Pattern 3: High-risk entities with many connections
  const highRiskHubs = nodes.filter(n => n.riskScore > 50 && n.connections >= 2);
  if (highRiskHubs.length > 0) {
    suspiciousPatterns.push({
      pattern: 'High-risk connected entities',
      entities: highRiskHubs.map(e => e.id),
      severity: 'critical'
    });
  }
  
  // Simple clustering by connection
  const clusters = [];
  const visited = new Set<string>();
  
  for (const node of nodes) {
    if (visited.has(node.id) || node.connections === 0) continue;
    
    const cluster = [node.id];
    visited.add(node.id);
    
    const connectedIds = connections
      .filter(c => c.sourceId === node.id || c.targetId === node.id)
      .map(c => c.sourceId === node.id ? c.targetId : c.sourceId);
    
    for (const connId of connectedIds) {
      if (!visited.has(connId)) {
        cluster.push(connId);
        visited.add(connId);
      }
    }
    
    if (cluster.length > 1) {
      clusters.push({
        id: `cluster_${clusters.length + 1}`,
        entities: cluster,
        commonality: 'Connected entities'
      });
    }
  }
  
  return {
    totalEntities: nodes.length,
    totalConnections: connections.length,
    hubs,
    suspiciousPatterns,
    clusters
  };
}

async function getEntityConnections(supabase: any, entityId: string): Promise<any> {
  const { data } = await supabase
    .from('entity_network')
    .select('*')
    .or(`entity_id.eq.${entityId},connected_entity_id.eq.${entityId}`);
  
  return data || [];
}

async function findShellCompanyPatterns(supabase: any): Promise<any[]> {
  // Look for patterns that might indicate shell companies
  const patterns = [];
  
  // Pattern: Same address across multiple entities
  const { data: kycData } = await supabase
    .from('kyc_data')
    .select('recipient_id, address, postal_code');
  
  const addressMap = new Map<string, string[]>();
  for (const kyc of kycData || []) {
    if (kyc.address) {
      const key = `${kyc.address}:${kyc.postal_code || ''}`.toLowerCase();
      if (!addressMap.has(key)) {
        addressMap.set(key, []);
      }
      addressMap.get(key)!.push(kyc.recipient_id);
    }
  }
  
  for (const [address, recipientIds] of addressMap.entries()) {
    if (recipientIds.length >= 3) {
      patterns.push({
        type: 'shared_address',
        address,
        entities: recipientIds,
        risk: 'high',
        description: `${recipientIds.length} entities share the same address`
      });
    }
  }
  
  return patterns;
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

    const { action, entity_id } = await req.json();

    let result;
    switch (action) {
      case 'analyze':
        result = await analyzeNetwork(supabase);
        break;
      case 'connections':
        result = await getEntityConnections(supabase, entity_id);
        break;
      case 'shell_patterns':
        result = await findShellCompanyPatterns(supabase);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Network intelligence error:', error);
    return new Response(JSON.stringify({ error: error?.message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
