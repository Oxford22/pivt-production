import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EntityMatch {
  sourceEntity: string;
  targetEntity: string;
  matchType: 'exact' | 'fuzzy' | 'ai_resolved';
  confidence: number;
  evidence: string[];
  suggestedResolution?: 'merge' | 'keep_separate' | 'needs_review';
}

interface AmountVariance {
  field: string;
  sourceDocument: string;
  targetDocument: string;
  sourceValue: number;
  targetValue: number;
  variance: number;
  variancePercent: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  explanation?: string;
}

interface DateConflict {
  field: string;
  sourceDocument: string;
  targetDocument: string;
  sourceDate: string;
  targetDate: string;
  issue: string;
}

interface VerificationResult {
  dealId: string;
  verificationId: string;
  entityMatches: EntityMatch[];
  amountVariances: AmountVariance[];
  dateConflicts: DateConflict[];
  bankingValidation: Array<{
    recipient: string;
    routingValid: boolean;
    accountFormat: boolean;
    issues: string[];
  }>;
  autoResolved: number;
  needsReview: number;
  overallScore: number;
  recommendations: string[];
}

// Levenshtein distance for fuzzy matching
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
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

function normalizeString(s: string): string {
  return s.toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

function fuzzyMatch(a: string, b: string): number {
  const normA = normalizeString(a);
  const normB = normalizeString(b);
  if (normA === normB) return 100;
  const distance = levenshteinDistance(normA, normB);
  const maxLen = Math.max(normA.length, normB.length);
  return Math.round((1 - distance / maxLen) * 100);
}

// ABA routing validation
function validateABARouting(routing: string): boolean {
  if (!routing || routing.length !== 9 || !/^\d{9}$/.test(routing)) return false;
  const d = routing.split('').map(Number);
  return (3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8])) % 10 === 0;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { dealId, verificationDepth, autoResolveThreshold } = await req.json();
    
    if (!dealId) {
      return new Response(
        JSON.stringify({ error: "Deal ID required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);
    const threshold = autoResolveThreshold || 90;
    const depth = verificationDepth || 'standard';

    console.log(`[Semantic Verify] Processing deal: ${dealId}, depth: ${depth}`);

    // Fetch all documents with extracted data
    const { data: documents } = await supabase
      .from('deal_documents')
      .select('id, file_name, category, extracted_data')
      .eq('deal_id', dealId)
      .not('extracted_data', 'is', null);

    // Fetch recipients
    const { data: recipients } = await supabase
      .from('recipients')
      .select('*')
      .eq('deal_id', dealId);

    if (!documents || documents.length < 2) {
      return new Response(
        JSON.stringify({ 
          error: "Need at least 2 documents with extracted data for cross-verification",
          documentsFound: documents?.length || 0
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const entityMatches: EntityMatch[] = [];
    const amountVariances: AmountVariance[] = [];
    const dateConflicts: DateConflict[] = [];
    const bankingValidation: VerificationResult['bankingValidation'] = [];

    // Extract all entities from documents
    const allEntities: Array<{ name: string; source: string; data: any }> = [];
    
    for (const doc of documents) {
      const extracted = doc.extracted_data as any;
      if (extracted?.recipients) {
        for (const r of extracted.recipients) {
          allEntities.push({ name: r.name, source: doc.file_name, data: r });
        }
      }
      if (extracted?.parties) {
        for (const p of extracted.parties) {
          allEntities.push({ name: p.name, source: doc.file_name, data: p });
        }
      }
    }

    // Entity Resolution - find potential duplicates
    const processedPairs = new Set<string>();
    
    for (let i = 0; i < allEntities.length; i++) {
      for (let j = i + 1; j < allEntities.length; j++) {
        const e1 = allEntities[i];
        const e2 = allEntities[j];
        
        // Skip same source
        if (e1.source === e2.source) continue;
        
        const pairKey = [e1.name, e2.name].sort().join('|');
        if (processedPairs.has(pairKey)) continue;
        processedPairs.add(pairKey);
        
        const similarity = fuzzyMatch(e1.name, e2.name);
        
        if (similarity >= 70) {
          const match: EntityMatch = {
            sourceEntity: e1.name,
            targetEntity: e2.name,
            matchType: similarity === 100 ? 'exact' : 'fuzzy',
            confidence: similarity,
            evidence: [`Name similarity: ${similarity}%`],
            suggestedResolution: similarity >= threshold ? 'merge' : 'needs_review'
          };

          // Check additional evidence
          if (e1.data.email && e2.data.email) {
            if (e1.data.email.toLowerCase() === e2.data.email.toLowerCase()) {
              match.evidence.push('Email addresses match');
              match.confidence = Math.min(100, match.confidence + 20);
            }
          }
          
          if (e1.data.shares && e2.data.shares) {
            const shareDiff = Math.abs(e1.data.shares - e2.data.shares);
            if (shareDiff === 0) {
              match.evidence.push('Share counts match');
              match.confidence = Math.min(100, match.confidence + 10);
            } else if (shareDiff / Math.max(e1.data.shares, e2.data.shares) < 0.01) {
              match.evidence.push('Share counts very close (<1% variance)');
              match.confidence = Math.min(100, match.confidence + 5);
            }
          }

          if (match.confidence >= threshold) {
            match.matchType = 'ai_resolved';
            match.suggestedResolution = 'merge';
          }

          entityMatches.push(match);
        }
      }
    }

    // Amount Reconciliation
    const amounts: Record<string, Array<{ value: number; source: string }>> = {};
    
    for (const doc of documents) {
      const extracted = doc.extracted_data as any;
      
      if (extracted?.dealMetadata?.purchasePrice) {
        amounts['purchasePrice'] = amounts['purchasePrice'] || [];
        amounts['purchasePrice'].push({ value: extracted.dealMetadata.purchasePrice, source: doc.file_name });
      }
      
      if (extracted?.financials?.escrowAmount) {
        amounts['escrowAmount'] = amounts['escrowAmount'] || [];
        amounts['escrowAmount'].push({ value: extracted.financials.escrowAmount, source: doc.file_name });
      }

      if (extracted?.recipients) {
        let totalGross = 0;
        let totalNet = 0;
        for (const r of extracted.recipients) {
          totalGross += r.grossAmount || 0;
          totalNet += r.netPayment || 0;
        }
        if (totalGross > 0) {
          amounts['totalGross'] = amounts['totalGross'] || [];
          amounts['totalGross'].push({ value: totalGross, source: doc.file_name });
        }
        if (totalNet > 0) {
          amounts['totalNet'] = amounts['totalNet'] || [];
          amounts['totalNet'].push({ value: totalNet, source: doc.file_name });
        }
      }
    }

    // Check for variances
    for (const [field, values] of Object.entries(amounts)) {
      if (values.length < 2) continue;
      
      for (let i = 0; i < values.length; i++) {
        for (let j = i + 1; j < values.length; j++) {
          const variance = Math.abs(values[i].value - values[j].value);
          const variancePercent = (variance / Math.max(values[i].value, values[j].value)) * 100;
          
          if (variance > 0.01) { // More than 1 cent difference
            const severity = variancePercent > 5 ? 'critical' : 
                           variancePercent > 1 ? 'high' :
                           variancePercent > 0.1 ? 'medium' : 'low';
            
            amountVariances.push({
              field,
              sourceDocument: values[i].source,
              targetDocument: values[j].source,
              sourceValue: values[i].value,
              targetValue: values[j].value,
              variance,
              variancePercent,
              severity
            });
          }
        }
      }
    }

    // Date Consistency Checking
    const dates: Record<string, Array<{ value: string; source: string }>> = {};
    
    for (const doc of documents) {
      const extracted = doc.extracted_data as any;
      
      if (extracted?.timeline?.signingDate) {
        dates['signingDate'] = dates['signingDate'] || [];
        dates['signingDate'].push({ value: extracted.timeline.signingDate, source: doc.file_name });
      }
      if (extracted?.timeline?.closingDate || extracted?.dealMetadata?.closingDate) {
        dates['closingDate'] = dates['closingDate'] || [];
        dates['closingDate'].push({ 
          value: extracted.timeline?.closingDate || extracted.dealMetadata?.closingDate, 
          source: doc.file_name 
        });
      }
    }

    // Check date logic
    for (const [field, values] of Object.entries(dates)) {
      if (values.length < 2) continue;
      
      for (let i = 0; i < values.length; i++) {
        for (let j = i + 1; j < values.length; j++) {
          if (values[i].value !== values[j].value) {
            dateConflicts.push({
              field,
              sourceDocument: values[i].source,
              targetDocument: values[j].source,
              sourceDate: values[i].value,
              targetDate: values[j].value,
              issue: `Date mismatch for ${field}`
            });
          }
        }
      }
    }

    // Check signing before closing
    if (dates['signingDate']?.[0] && dates['closingDate']?.[0]) {
      const signing = new Date(dates['signingDate'][0].value);
      const closing = new Date(dates['closingDate'][0].value);
      if (signing > closing) {
        dateConflicts.push({
          field: 'timeline',
          sourceDocument: dates['signingDate'][0].source,
          targetDocument: dates['closingDate'][0].source,
          sourceDate: dates['signingDate'][0].value,
          targetDate: dates['closingDate'][0].value,
          issue: 'Signing date is after closing date - logical error'
        });
      }
    }

    // Banking Validation
    for (const recipient of (recipients || [])) {
      const issues: string[] = [];
      
      const routingValid = recipient.routing_number ? validateABARouting(recipient.routing_number) : false;
      if (recipient.routing_number && !routingValid) {
        issues.push('Invalid ABA routing number checksum');
      }
      
      const accountFormat = recipient.account_number ? 
        /^\d{8,17}$/.test(recipient.account_number) : false;
      if (recipient.account_number && !accountFormat) {
        issues.push('Account number format invalid (expected 8-17 digits)');
      }

      bankingValidation.push({
        recipient: recipient.name,
        routingValid,
        accountFormat,
        issues
      });
    }

    // Calculate auto-resolved count
    const autoResolved = entityMatches.filter(m => m.suggestedResolution === 'merge').length;
    const needsReview = entityMatches.filter(m => m.suggestedResolution === 'needs_review').length +
                       amountVariances.filter(v => v.severity === 'critical' || v.severity === 'high').length +
                       dateConflicts.length +
                       bankingValidation.filter(b => b.issues.length > 0).length;

    // Overall score
    const totalIssues = entityMatches.length + amountVariances.length + dateConflicts.length + 
                       bankingValidation.filter(b => b.issues.length > 0).length;
    const criticalIssues = amountVariances.filter(v => v.severity === 'critical').length +
                          dateConflicts.length;
    const overallScore = Math.max(0, 100 - (criticalIssues * 20) - (needsReview * 5));

    // Generate recommendations
    const recommendations: string[] = [];
    if (amountVariances.some(v => v.severity === 'critical')) {
      recommendations.push('CRITICAL: Resolve purchase price/amount discrepancies before closing');
    }
    if (dateConflicts.length > 0) {
      recommendations.push('Verify timeline consistency across documents');
    }
    if (entityMatches.filter(m => m.suggestedResolution === 'needs_review').length > 0) {
      recommendations.push('Review potential duplicate entities for merge');
    }
    if (bankingValidation.some(b => !b.routingValid)) {
      recommendations.push('Verify routing numbers with recipients - invalid checksums detected');
    }

    // Create verification record
    const { data: verification } = await supabase
      .from('semantic_verifications')
      .insert({
        deal_id: dealId,
        verification_type: 'cross_document',
        match_confidence: overallScore,
        status: needsReview > 0 ? 'pending' : 'confirmed',
        evidence: {
          entityMatches,
          amountVariances,
          dateConflicts,
          bankingValidation
        },
        auto_resolved: autoResolved > 0
      })
      .select()
      .single();

    // Auto-create discrepancies for critical variances
    for (const variance of amountVariances.filter(v => v.severity === 'critical' || v.severity === 'high')) {
      await supabase
        .from('deal_discrepancies')
        .insert({
          deal_id: dealId,
          type: 'amount_mismatch',
          severity: variance.severity,
          field: variance.field,
          description: `Amount variance of $${variance.variance.toLocaleString()} (${variance.variancePercent.toFixed(2)}%) between documents`,
          source_a_label: variance.sourceDocument,
          source_a_value: variance.sourceValue.toString(),
          source_b_label: variance.targetDocument,
          source_b_value: variance.targetValue.toString(),
          variance: variance.variance,
          status: 'open'
        });
    }

    const result: VerificationResult = {
      dealId,
      verificationId: verification?.id || 'inline',
      entityMatches,
      amountVariances,
      dateConflicts,
      bankingValidation,
      autoResolved,
      needsReview,
      overallScore,
      recommendations
    };

    console.log(`[Semantic Verify] Complete. Score: ${overallScore}, Auto-resolved: ${autoResolved}, Needs review: ${needsReview}`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("[Semantic Verify] Error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
