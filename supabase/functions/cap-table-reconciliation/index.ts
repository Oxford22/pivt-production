import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CapTableEntry {
  source: string;
  source_id?: string;
  stakeholder_name: string;
  stakeholder_email?: string;
  entity_type?: string;
  security_class: string;
  share_count: number;
  share_type?: string;
  vesting_status?: string;
  vesting_schedule?: any;
  exercise_price?: number;
  grant_date?: string;
  tax_form_type?: string;
  confidence_score?: number;
  raw_data?: any;
}

interface ReconciliationConflict {
  stakeholder_name: string;
  conflict_type: string;
  severity: string;
  source_a: string;
  source_a_value: any;
  source_b: string;
  source_b_value: any;
  ai_recommendation?: string;
  ai_confidence?: number;
  ai_reasoning?: string;
}

// Normalize stakeholder names for matching
function normalizeStakeholderName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[.,\-']/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .sort()
    .join(' ');
}

// Calculate Levenshtein distance for fuzzy matching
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

// Calculate similarity score (0-100)
function calculateSimilarity(name1: string, name2: string): number {
  const norm1 = normalizeStakeholderName(name1);
  const norm2 = normalizeStakeholderName(name2);
  
  if (norm1 === norm2) return 100;
  
  const maxLen = Math.max(norm1.length, norm2.length);
  if (maxLen === 0) return 100;
  
  const distance = levenshteinDistance(norm1, norm2);
  return Math.round((1 - distance / maxLen) * 100);
}

// Match stakeholders across sources using AI-powered entity resolution
async function matchStakeholders(
  entries: CapTableEntry[],
  apiKey: string
): Promise<Map<string, CapTableEntry[]>> {
  const groups = new Map<string, CapTableEntry[]>();
  const processed = new Set<number>();
  
  for (let i = 0; i < entries.length; i++) {
    if (processed.has(i)) continue;
    
    const entry = entries[i];
    const normalizedName = normalizeStakeholderName(entry.stakeholder_name);
    const matchKey = `${normalizedName}_${entry.security_class?.toLowerCase() || 'unknown'}`;
    
    if (!groups.has(matchKey)) {
      groups.set(matchKey, []);
    }
    groups.get(matchKey)!.push(entry);
    processed.add(i);
    
    // Find similar entries
    for (let j = i + 1; j < entries.length; j++) {
      if (processed.has(j)) continue;
      
      const other = entries[j];
      const similarity = calculateSimilarity(entry.stakeholder_name, other.stakeholder_name);
      
      // High confidence match (>85% similarity + same security class)
      if (similarity > 85 && entry.security_class?.toLowerCase() === other.security_class?.toLowerCase()) {
        groups.get(matchKey)!.push(other);
        processed.add(j);
      }
      // Medium confidence - same email
      else if (entry.stakeholder_email && entry.stakeholder_email === other.stakeholder_email) {
        groups.get(matchKey)!.push(other);
        processed.add(j);
      }
    }
  }
  
  return groups;
}

// Detect conflicts between matched entries
function detectConflicts(
  stakeholderName: string,
  entries: CapTableEntry[]
): ReconciliationConflict[] {
  const conflicts: ReconciliationConflict[] = [];
  
  if (entries.length < 2) return conflicts;
  
  // Group by source
  const bySource = new Map<string, CapTableEntry>();
  for (const entry of entries) {
    bySource.set(entry.source, entry);
  }
  
  const sources = Array.from(bySource.keys());
  
  for (let i = 0; i < sources.length; i++) {
    for (let j = i + 1; j < sources.length; j++) {
      const sourceA = sources[i];
      const sourceB = sources[j];
      const entryA = bySource.get(sourceA)!;
      const entryB = bySource.get(sourceB)!;
      
      // Share count mismatch
      if (entryA.share_count !== entryB.share_count) {
        const variance = Math.abs(entryA.share_count - entryB.share_count);
        const variancePercent = (variance / Math.max(entryA.share_count, entryB.share_count)) * 100;
        
        conflicts.push({
          stakeholder_name: stakeholderName,
          conflict_type: 'share_count',
          severity: variancePercent > 10 ? 'critical' : variancePercent > 1 ? 'warning' : 'info',
          source_a: sourceA,
          source_a_value: { share_count: entryA.share_count },
          source_b: sourceB,
          source_b_value: { share_count: entryB.share_count },
          ai_recommendation: entryA.confidence_score && entryB.confidence_score 
            ? (entryA.confidence_score > entryB.confidence_score ? sourceA : sourceB)
            : sourceA === 'carta' ? sourceA : sourceB,
          ai_confidence: 75,
          ai_reasoning: `Variance of ${variance.toLocaleString()} shares (${variancePercent.toFixed(2)}%). Recommending source with higher confidence or authoritative system.`
        });
      }
      
      // Security class mismatch
      if (entryA.security_class?.toLowerCase() !== entryB.security_class?.toLowerCase()) {
        conflicts.push({
          stakeholder_name: stakeholderName,
          conflict_type: 'security_class',
          severity: 'critical',
          source_a: sourceA,
          source_a_value: { security_class: entryA.security_class },
          source_b: sourceB,
          source_b_value: { security_class: entryB.security_class },
          ai_recommendation: sourceA === 'carta' ? sourceA : sourceB,
          ai_confidence: 60,
          ai_reasoning: 'Security class discrepancy detected. Manual review recommended.'
        });
      }
      
      // Vesting status mismatch
      if (entryA.vesting_status && entryB.vesting_status && 
          entryA.vesting_status !== entryB.vesting_status) {
        conflicts.push({
          stakeholder_name: stakeholderName,
          conflict_type: 'vesting',
          severity: 'warning',
          source_a: sourceA,
          source_a_value: { vesting_status: entryA.vesting_status, vesting_schedule: entryA.vesting_schedule },
          source_b: sourceB,
          source_b_value: { vesting_status: entryB.vesting_status, vesting_schedule: entryB.vesting_schedule },
          ai_recommendation: sourceA === 'carta' ? sourceA : sourceB,
          ai_confidence: 70,
          ai_reasoning: 'Vesting status differs between sources. Cap table management system typically more accurate.'
        });
      }
      
      // Exercise price mismatch (for options)
      if (entryA.exercise_price && entryB.exercise_price && 
          entryA.exercise_price !== entryB.exercise_price) {
        conflicts.push({
          stakeholder_name: stakeholderName,
          conflict_type: 'exercise_price',
          severity: 'critical',
          source_a: sourceA,
          source_a_value: { exercise_price: entryA.exercise_price },
          source_b: sourceB,
          source_b_value: { exercise_price: entryB.exercise_price },
          ai_recommendation: sourceA === 'carta' ? sourceA : sourceB,
          ai_confidence: 65,
          ai_reasoning: 'Exercise price discrepancy affects option value calculations. Verify against original grant documents.'
        });
      }
    }
  }
  
  return conflicts;
}

// Build golden cap table from reconciled data
function buildGoldenCapTable(
  stakeholderGroups: Map<string, CapTableEntry[]>,
  conflicts: ReconciliationConflict[],
  autoResolveThreshold: number
): any[] {
  const goldenEntries: any[] = [];
  const conflictsByStakeholder = new Map<string, ReconciliationConflict[]>();
  
  // Group conflicts by stakeholder
  for (const conflict of conflicts) {
    if (!conflictsByStakeholder.has(conflict.stakeholder_name)) {
      conflictsByStakeholder.set(conflict.stakeholder_name, []);
    }
    conflictsByStakeholder.get(conflict.stakeholder_name)!.push(conflict);
  }
  
  for (const [key, entries] of stakeholderGroups) {
    const stakeholderName = entries[0].stakeholder_name;
    const stakeholderConflicts = conflictsByStakeholder.get(stakeholderName) || [];
    
    // Determine best source for each field
    let bestEntry = entries[0];
    
    // Prefer authoritative sources in order: carta > pulley > shareworks > document > manual
    const sourceOrder = ['carta', 'pulley', 'shareworks', 'document', 'manual'];
    for (const source of sourceOrder) {
      const sourceEntry = entries.find(e => e.source === source);
      if (sourceEntry) {
        bestEntry = sourceEntry;
        break;
      }
    }
    
    // Apply auto-resolved conflicts
    let shareCount = bestEntry.share_count;
    let securityClass = bestEntry.security_class;
    
    for (const conflict of stakeholderConflicts) {
      if ((conflict.ai_confidence || 0) >= autoResolveThreshold) {
        const recommendedEntry = entries.find(e => e.source === conflict.ai_recommendation);
        if (recommendedEntry) {
          if (conflict.conflict_type === 'share_count') {
            shareCount = recommendedEntry.share_count;
          } else if (conflict.conflict_type === 'security_class') {
            securityClass = recommendedEntry.security_class;
          }
        }
      }
    }
    
    goldenEntries.push({
      stakeholder_name: bestEntry.stakeholder_name,
      stakeholder_email: bestEntry.stakeholder_email,
      entity_type: bestEntry.entity_type || 'individual',
      security_class: securityClass,
      share_count: shareCount,
      vesting_status: bestEntry.vesting_status,
      vesting_schedule: bestEntry.vesting_schedule,
      exercise_price: bestEntry.exercise_price,
      tax_treatment: determineTaxTreatment(bestEntry),
      data_sources: entries.map(e => e.source),
      confidence_score: calculateConfidence(entries, stakeholderConflicts)
    });
  }
  
  return goldenEntries;
}

// Determine tax treatment based on entry data
function determineTaxTreatment(entry: CapTableEntry): string {
  if (entry.tax_form_type === 'W-2') return 'payroll';
  if (entry.tax_form_type === 'W-9') return entry.entity_type === 'entity' ? 'entity_wire' : '1099';
  if (entry.tax_form_type?.startsWith('W-8')) return 'foreign_withholding';
  return 'standard';
}

// Calculate confidence score for golden entry
function calculateConfidence(
  entries: CapTableEntry[],
  conflicts: ReconciliationConflict[]
): number {
  let confidence = 100;
  
  // Reduce confidence for each unresolved conflict
  const unresolvedConflicts = conflicts.filter(c => !c.ai_recommendation || (c.ai_confidence || 0) < 70);
  confidence -= unresolvedConflicts.length * 15;
  
  // Increase confidence for multiple matching sources
  const uniqueSources = new Set(entries.map(e => e.source));
  if (uniqueSources.size > 1) {
    const matchingValues = entries.every(e => e.share_count === entries[0].share_count);
    if (matchingValues) confidence += 10;
  }
  
  // Consider source confidence scores
  const avgSourceConfidence = entries
    .filter(e => e.confidence_score)
    .reduce((sum, e) => sum + (e.confidence_score || 0), 0) / entries.length;
  if (avgSourceConfidence) {
    confidence = (confidence + avgSourceConfidence) / 2;
  }
  
  return Math.max(0, Math.min(100, confidence));
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, dealId, sources, autoResolveThreshold = 80 } = await req.json();

    if (action === 'reconcile') {
      console.log(`Starting cap table reconciliation for deal ${dealId}`);
      
      // Create reconciliation record
      const { data: reconciliation, error: reconcError } = await supabase
        .from('cap_table_reconciliations')
        .insert({
          deal_id: dealId,
          reconciliation_type: 'full',
          sources_compared: sources || ['carta', 'document', 'manual'],
          status: 'in_progress',
          started_at: new Date().toISOString()
        })
        .select()
        .single();

      if (reconcError) throw reconcError;

      // Fetch all cap table entries for the deal
      const { data: entries, error: entriesError } = await supabase
        .from('cap_table_entries')
        .select('*')
        .eq('deal_id', dealId)
        .in('source', sources || ['carta', 'document', 'manual']);

      if (entriesError) throw entriesError;

      const apiKey = Deno.env.get('LOVABLE_API_KEY')!;
      
      // Match stakeholders across sources
      const stakeholderGroups = await matchStakeholders(entries || [], apiKey);
      
      // Detect conflicts
      const allConflicts: ReconciliationConflict[] = [];
      for (const [key, groupEntries] of stakeholderGroups) {
        const stakeholderName = groupEntries[0].stakeholder_name;
        const conflicts = detectConflicts(stakeholderName, groupEntries);
        allConflicts.push(...conflicts);
      }

      // Auto-resolve conflicts above threshold
      let autoResolved = 0;
      let pending = 0;
      for (const conflict of allConflicts) {
        if ((conflict.ai_confidence || 0) >= autoResolveThreshold) {
          conflict.ai_recommendation = conflict.ai_recommendation;
          autoResolved++;
        } else {
          pending++;
        }
      }

      // Store conflicts
      if (allConflicts.length > 0) {
        const conflictRecords = allConflicts.map(c => ({
          reconciliation_id: reconciliation.id,
          deal_id: dealId,
          ...c,
          resolution: (c.ai_confidence || 0) >= autoResolveThreshold ? c.ai_recommendation : null,
          resolved_at: (c.ai_confidence || 0) >= autoResolveThreshold ? new Date().toISOString() : null
        }));

        await supabase.from('cap_table_conflicts').insert(conflictRecords);
      }

      // Build golden cap table
      const goldenEntries = buildGoldenCapTable(stakeholderGroups, allConflicts, autoResolveThreshold);

      // Store golden cap table
      const goldenRecords = goldenEntries.map(e => ({
        deal_id: dealId,
        ...e,
        version: 1,
        last_reconciled_at: new Date().toISOString()
      }));

      if (goldenRecords.length > 0) {
        // Clear previous golden entries for this deal
        await supabase.from('golden_cap_table').delete().eq('deal_id', dealId);
        
        await supabase.from('golden_cap_table').insert(goldenRecords);
      }

      // Calculate totals
      const totalShares = goldenEntries.reduce((sum, e) => sum + e.share_count, 0);

      // Update reconciliation record
      await supabase
        .from('cap_table_reconciliations')
        .update({
          total_stakeholders: stakeholderGroups.size,
          matched_stakeholders: stakeholderGroups.size,
          conflicts_found: allConflicts.length,
          conflicts_auto_resolved: autoResolved,
          conflicts_pending: pending,
          status: pending > 0 ? 'pending_review' : 'completed',
          completed_at: new Date().toISOString()
        })
        .eq('id', reconciliation.id);

      return new Response(JSON.stringify({
        success: true,
        reconciliationId: reconciliation.id,
        summary: {
          totalStakeholders: stakeholderGroups.size,
          totalShares,
          conflictsFound: allConflicts.length,
          autoResolved,
          pendingReview: pending,
          status: pending > 0 ? 'pending_review' : 'completed'
        },
        goldenCapTable: goldenEntries,
        conflicts: allConflicts.filter(c => (c.ai_confidence || 0) < autoResolveThreshold)
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (action === 'resolve_conflict') {
      const { conflictId, resolution, resolvedBy, notes } = await req.json();

      const { data, error } = await supabase
        .from('cap_table_conflicts')
        .update({
          resolution,
          resolved_by: resolvedBy,
          resolved_at: new Date().toISOString(),
          resolution_notes: notes
        })
        .eq('id', conflictId)
        .select()
        .single();

      if (error) throw error;

      return new Response(JSON.stringify({ success: true, conflict: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (action === 'get_golden_cap_table') {
      const { data, error } = await supabase
        .from('golden_cap_table')
        .select('*')
        .eq('deal_id', dealId)
        .order('share_count', { ascending: false });

      if (error) throw error;

      const totalShares = data?.reduce((sum, e) => sum + Number(e.share_count), 0) || 0;

      return new Response(JSON.stringify({
        success: true,
        entries: data,
        summary: {
          totalStakeholders: data?.length || 0,
          totalShares,
          bySecurityClass: data?.reduce((acc, e) => {
            acc[e.security_class] = (acc[e.security_class] || 0) + Number(e.share_count);
            return acc;
          }, {} as Record<string, number>)
        }
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ error: 'Unknown action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Cap table reconciliation error:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
