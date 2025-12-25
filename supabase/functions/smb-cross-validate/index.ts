import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

// Calculate name similarity (0-1)
function nameSimilarity(name1: string, name2: string): number {
  const n1 = name1.toLowerCase().trim();
  const n2 = name2.toLowerCase().trim();
  
  if (n1 === n2) return 1;
  
  const maxLen = Math.max(n1.length, n2.length);
  if (maxLen === 0) return 1;
  
  const distance = levenshteinDistance(n1, n2);
  return 1 - (distance / maxLen);
}

// Normalize name for matching
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(llc|inc|corp|corporation|ltd|limited|lp|llp|trust|estate|family|holdings|ventures|partners|capital|co|company)\b/gi, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Find best match for a recipient
function findBestMatch(
  recipient: any, 
  candidates: any[], 
  threshold: number = 0.7
): { match: any | null; confidence: number; matchType: string } {
  const normalizedName = normalizeName(recipient.name || '');
  
  let bestMatch = null;
  let bestScore = 0;
  let matchType = 'none';
  
  for (const candidate of candidates) {
    const candidateNormalized = normalizeName(candidate.name || '');
    
    // Exact match on normalized name
    if (normalizedName === candidateNormalized) {
      return { match: candidate, confidence: 1, matchType: 'exact' };
    }
    
    // Fuzzy match
    const similarity = nameSimilarity(normalizedName, candidateNormalized);
    if (similarity > bestScore && similarity >= threshold) {
      bestScore = similarity;
      bestMatch = candidate;
      matchType = 'fuzzy';
    }
  }
  
  return { match: bestMatch, confidence: bestScore, matchType };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { deal_id } = await req.json();
    
    if (!deal_id) {
      throw new Error('deal_id is required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get both documents
    const { data: docs, error: docsError } = await supabase
      .from('smb_documents')
      .select('*')
      .eq('deal_id', deal_id)
      .eq('processing_status', 'complete');

    if (docsError || !docs || docs.length < 2) {
      throw new Error('Both documents must be processed before cross-validation');
    }

    const capTableDoc = docs.find(d => d.document_type === 'cap_table');
    const payoutDoc = docs.find(d => d.document_type === 'payout_schedule');

    if (!capTableDoc || !payoutDoc) {
      throw new Error('Both cap table and payout schedule are required');
    }

    const capTableRecipients = capTableDoc.extracted_data || [];
    const payoutRecipients = payoutDoc.extracted_data || [];

    // Clear existing recipients and issues
    await supabase.from('smb_issues').delete().eq('deal_id', deal_id);
    await supabase.from('smb_recipients').delete().eq('deal_id', deal_id);

    const issues: any[] = [];
    const mergedRecipients: any[] = [];
    const matchedPayoutIndices = new Set<number>();

    // Match cap table recipients to payout recipients
    for (const capRecipient of capTableRecipients) {
      const { match, confidence, matchType } = findBestMatch(capRecipient, payoutRecipients);
      
      if (match) {
        const payoutIndex = payoutRecipients.indexOf(match);
        matchedPayoutIndices.add(payoutIndex);
        
        // Create merged recipient
        const merged: any = {
          deal_id,
          name: capRecipient.name,
          name_normalized: normalizeName(capRecipient.name),
          entity_type: capRecipient.entity_type || null,
          ownership_percentage: capRecipient.ownership_percentage,
          share_count: capRecipient.share_count,
          share_class: capRecipient.share_class,
          payout_amount: match.payout_amount,
          bank_name: match.bank_name,
          routing_number: match.routing_number,
          account_number: match.account_number,
          account_type: match.account_type,
          swift_code: match.swift_code,
          email: match.email || capRecipient.email,
          cap_table_data: capRecipient,
          payout_data: match,
          matched_by: matchType,
          match_confidence: confidence,
          has_bank_details: !!(match.bank_name && match.routing_number && match.account_number),
        };
        
        // Check for name mismatch
        if (matchType === 'fuzzy' && confidence < 0.95) {
          issues.push({
            deal_id,
            type: 'name_mismatch',
            severity: confidence < 0.8 ? 'critical' : 'warning',
            title: `Name mismatch: "${capRecipient.name}" vs "${match.name}"`,
            description: `The name in the cap table doesn't exactly match the payout schedule. Please verify this is the same person/entity.`,
            field_name: 'name',
            value_cap_table: capRecipient.name,
            value_payout: match.name,
            status: 'open',
          });
        }
        
        // Check for amount variance (if cap table has expected amount)
        if (capRecipient.payout_amount && match.payout_amount) {
          const variance = Math.abs(capRecipient.payout_amount - match.payout_amount);
          const variancePercent = (variance / capRecipient.payout_amount) * 100;
          
          if (variancePercent > 0.01) { // More than 0.01% difference
            issues.push({
              deal_id,
              type: 'amount_variance',
              severity: variancePercent > 1 ? 'critical' : 'warning',
              title: `Amount variance for ${capRecipient.name}`,
              description: `The payout amount differs between documents by ${variancePercent.toFixed(2)}%.`,
              field_name: 'amount',
              value_cap_table: String(capRecipient.payout_amount),
              value_payout: String(match.payout_amount),
              variance_amount: variance,
              variance_percentage: variancePercent,
              status: 'open',
            });
          }
        }
        
        // Check for missing bank details
        if (!merged.has_bank_details) {
          issues.push({
            deal_id,
            type: 'missing_bank_details',
            severity: 'critical',
            title: `Missing bank details for ${capRecipient.name}`,
            description: `This recipient doesn't have complete bank information. Wire instructions cannot be generated without bank details.`,
            field_name: 'bank_details',
            status: 'open',
          });
        }
        
        mergedRecipients.push(merged);
      } else {
        // Recipient in cap table but not in payout
        issues.push({
          deal_id,
          type: 'missing_in_payout',
          severity: 'warning',
          title: `"${capRecipient.name}" not found in payout schedule`,
          description: `This shareholder appears in the cap table but has no matching entry in the payout schedule. They may not be receiving proceeds.`,
          field_name: 'recipient',
          value_cap_table: capRecipient.name,
          status: 'open',
        });
        
        // Still create recipient record
        mergedRecipients.push({
          deal_id,
          name: capRecipient.name,
          name_normalized: normalizeName(capRecipient.name),
          ownership_percentage: capRecipient.ownership_percentage,
          share_count: capRecipient.share_count,
          share_class: capRecipient.share_class,
          cap_table_data: capRecipient,
          matched_by: 'unmatched',
          match_confidence: 0,
          has_bank_details: false,
        });
      }
    }

    // Find recipients in payout but not in cap table
    for (let i = 0; i < payoutRecipients.length; i++) {
      if (!matchedPayoutIndices.has(i)) {
        const payoutRecipient = payoutRecipients[i];
        
        issues.push({
          deal_id,
          type: 'missing_in_cap_table',
          severity: 'critical',
          title: `"${payoutRecipient.name}" not found in cap table`,
          description: `This recipient appears in the payout schedule but has no matching entry in the cap table. This could indicate an error or unauthorized payment.`,
          field_name: 'recipient',
          value_payout: payoutRecipient.name,
          status: 'open',
        });
        
        // Create recipient record
        mergedRecipients.push({
          deal_id,
          name: payoutRecipient.name,
          name_normalized: normalizeName(payoutRecipient.name),
          payout_amount: payoutRecipient.payout_amount,
          bank_name: payoutRecipient.bank_name,
          routing_number: payoutRecipient.routing_number,
          account_number: payoutRecipient.account_number,
          account_type: payoutRecipient.account_type,
          email: payoutRecipient.email,
          payout_data: payoutRecipient,
          matched_by: 'unmatched',
          match_confidence: 0,
          has_bank_details: !!(payoutRecipient.bank_name && payoutRecipient.routing_number && payoutRecipient.account_number),
        });
      }
    }

    // Insert recipients
    if (mergedRecipients.length > 0) {
      const { data: insertedRecipients, error: recipientsError } = await supabase
        .from('smb_recipients')
        .insert(mergedRecipients)
        .select();

      if (recipientsError) {
        console.error('Error inserting recipients:', recipientsError);
      }

      // Link issues to recipients
      if (insertedRecipients) {
        for (const issue of issues) {
          if (issue.type === 'missing_bank_details' || issue.type === 'name_mismatch' || issue.type === 'amount_variance') {
            const recipientName = issue.value_cap_table || issue.title.match(/"([^"]+)"/)?.[1];
            if (recipientName) {
              const recipient = insertedRecipients.find(r => 
                r.name === recipientName || normalizeName(r.name) === normalizeName(recipientName)
              );
              if (recipient) {
                issue.recipient_id = recipient.id;
              }
            }
          }
        }
      }
    }

    // Insert issues
    if (issues.length > 0) {
      const { error: issuesError } = await supabase
        .from('smb_issues')
        .insert(issues);

      if (issuesError) {
        console.error('Error inserting issues:', issuesError);
      }
    }

    // Calculate total deal amount
    const totalAmount = mergedRecipients.reduce((sum, r) => sum + (r.payout_amount || 0), 0);

    // Update deal status
    const criticalIssues = issues.filter(i => i.severity === 'critical').length;
    const newStatus = criticalIssues > 0 ? 'issues' : 'ready';

    await supabase
      .from('smb_deals')
      .update({
        status: newStatus,
        amount: totalAmount,
        issues_count: issues.length,
        resolved_count: 0,
        recipients_count: mergedRecipients.length,
        updated_at: new Date().toISOString()
      })
      .eq('id', deal_id);

    return new Response(
      JSON.stringify({
        success: true,
        recipients_count: mergedRecipients.length,
        issues_count: issues.length,
        critical_issues: criticalIssues,
        status: newStatus
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Cross-validation error:', error);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
