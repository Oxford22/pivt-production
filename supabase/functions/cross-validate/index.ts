/**
 * Cross-Document Validation Edge Function
 * 
 * Validates data consistency across multiple documents.
 * Compares cap table vs payout schedule, wire instructions vs KYC, etc.
 * Generates discrepancy records for resolution.
 * 
 * POST /cross-validate
 * Body: { deal_id: string, validation_type?: string }
 * Returns: Validation results with discrepancies
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
  nameMatchScore,
  normalizeName,
} from '../_shared/utils.ts';

interface Discrepancy {
  id?: string;
  deal_id: string;
  discrepancy_type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  source1_type: string;
  source1_value: string;
  source2_type: string;
  source2_value: string;
  entity_name: string;
  entity_id?: string;
  field_name: string;
  description: string;
  suggested_resolution?: string;
  auto_resolvable: boolean;
}

interface ValidationResult {
  deal_id: string;
  validation_type: string;
  status: 'pass' | 'fail' | 'warning';
  discrepancies: Discrepancy[];
  summary: {
    total_entities_checked: number;
    matched: number;
    mismatched: number;
    missing: number;
  };
}

// Name matching threshold
const NAME_MATCH_THRESHOLD = 0.85;
// Amount variance tolerance (0.01%)
const AMOUNT_TOLERANCE = 0.0001;

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const { deal_id, validation_type = 'all', trigger_document_id, trigger_impact } = await req.json();

    if (!deal_id) {
      return errorResponse('Missing required field: deal_id');
    }

    const supabase = getSupabaseClient();
    const discrepancies: Discrepancy[] = [];
    const results: ValidationResult[] = [];

    // Get all extractions for this deal
    const { data: extractions, error: extractError } = await supabase
      .from('document_extractions')
      .select('*')
      .eq('deal_id', deal_id)
      .eq('status', 'completed');

    if (extractError) {
      console.error('Failed to fetch extractions:', extractError);
      return errorResponse('Failed to fetch document extractions', 500);
    }

    // Group extractions by document type
    const extractionsByType: Record<string, any[]> = {};
    for (const extraction of extractions || []) {
      const type = extraction.document_type;
      if (!extractionsByType[type]) {
        extractionsByType[type] = [];
      }
      extractionsByType[type].push(extraction);
    }

    // Validation 1: Cap Table vs Payout Schedule
    if (validation_type === 'all' || validation_type === 'cap_vs_payout') {
      const capTableExtractions = extractionsByType['cap_table'] || [];
      const payoutExtractions = extractionsByType['payout_schedule'] || [];

      if (capTableExtractions.length > 0 && payoutExtractions.length > 0) {
        const capTable = capTableExtractions[0].extracted_data;
        const payout = payoutExtractions[0].extracted_data;

        const capShareholders = capTable.shareholders || [];
        const payoutRecipients = payout.recipients || [];

        let matched = 0;
        let mismatched = 0;
        let missing = 0;

        // Check each cap table shareholder against payout
        for (const shareholder of capShareholders) {
          const shareholderName = normalizeName(shareholder.name);
          
          // Find matching recipient
          let bestMatch: any = null;
          let bestScore = 0;

          for (const recipient of payoutRecipients) {
            const recipientName = normalizeName(recipient.name);
            const score = nameMatchScore(shareholderName, recipientName);
            if (score > bestScore) {
              bestScore = score;
              bestMatch = recipient;
            }
          }

          if (bestScore >= NAME_MATCH_THRESHOLD) {
            matched++;

            // Check for name variations
            if (bestScore < 1.0) {
              discrepancies.push({
                deal_id,
                discrepancy_type: 'name_mismatch',
                severity: bestScore >= 0.95 ? 'low' : 'medium',
                source1_type: 'cap_table',
                source1_value: shareholder.name,
                source2_type: 'payout_schedule',
                source2_value: bestMatch.name,
                entity_name: shareholder.name,
                field_name: 'name',
                description: `Name variation detected: "${shareholder.name}" vs "${bestMatch.name}" (${(bestScore * 100).toFixed(1)}% match)`,
                suggested_resolution: bestScore >= 0.95 ? 'Auto-resolve: Minor variation (middle initial, suffix)' : 'Manual review required',
                auto_resolvable: bestScore >= 0.95,
              });
            }

            // Check amounts if available
            if (shareholder.ownership_percentage && bestMatch.gross_amount && payout.total_consideration) {
              const expectedAmount = (shareholder.ownership_percentage / 100) * payout.total_consideration;
              const actualAmount = bestMatch.gross_amount;
              const variance = Math.abs(expectedAmount - actualAmount) / expectedAmount;

              if (variance > AMOUNT_TOLERANCE) {
                mismatched++;
                discrepancies.push({
                  deal_id,
                  discrepancy_type: 'amount_variance',
                  severity: variance > 0.01 ? 'critical' : variance > 0.001 ? 'high' : 'medium',
                  source1_type: 'cap_table_calculated',
                  source1_value: expectedAmount.toFixed(2),
                  source2_type: 'payout_schedule',
                  source2_value: actualAmount.toFixed(2),
                  entity_name: shareholder.name,
                  field_name: 'payment_amount',
                  description: `Amount variance: Expected $${expectedAmount.toLocaleString()} based on ${shareholder.ownership_percentage}% ownership, but payout shows $${actualAmount.toLocaleString()} (${(variance * 100).toFixed(3)}% variance)`,
                  suggested_resolution: 'Verify with legal team - may be due to adjustments, holdbacks, or escrow',
                  auto_resolvable: false,
                });
              }
            }
          } else {
            missing++;
            discrepancies.push({
              deal_id,
              discrepancy_type: 'missing_recipient',
              severity: 'critical',
              source1_type: 'cap_table',
              source1_value: shareholder.name,
              source2_type: 'payout_schedule',
              source2_value: 'NOT FOUND',
              entity_name: shareholder.name,
              field_name: 'recipient',
              description: `Shareholder "${shareholder.name}" from cap table not found in payout schedule`,
              suggested_resolution: 'Verify if shareholder should receive payment or was bought out separately',
              auto_resolvable: false,
            });
          }
        }

        // Check for recipients not in cap table
        for (const recipient of payoutRecipients) {
          const recipientName = normalizeName(recipient.name);
          let found = false;

          for (const shareholder of capShareholders) {
            const shareholderName = normalizeName(shareholder.name);
            if (nameMatchScore(shareholderName, recipientName) >= NAME_MATCH_THRESHOLD) {
              found = true;
              break;
            }
          }

          if (!found) {
            discrepancies.push({
              deal_id,
              discrepancy_type: 'extra_recipient',
              severity: 'high',
              source1_type: 'payout_schedule',
              source1_value: recipient.name,
              source2_type: 'cap_table',
              source2_value: 'NOT FOUND',
              entity_name: recipient.name,
              field_name: 'recipient',
              description: `Payout recipient "${recipient.name}" not found in cap table`,
              suggested_resolution: 'Verify if this is a valid payment (e.g., advisor, expense reimbursement)',
              auto_resolvable: false,
            });
          }
        }

        results.push({
          deal_id,
          validation_type: 'cap_vs_payout',
          status: discrepancies.filter(d => d.severity === 'critical').length > 0 ? 'fail' : 
                  discrepancies.length > 0 ? 'warning' : 'pass',
          discrepancies: discrepancies.filter(d => 
            d.discrepancy_type === 'name_mismatch' || 
            d.discrepancy_type === 'amount_variance' ||
            d.discrepancy_type === 'missing_recipient' ||
            d.discrepancy_type === 'extra_recipient'
          ),
          summary: {
            total_entities_checked: capShareholders.length + payoutRecipients.length,
            matched,
            mismatched,
            missing,
          },
        });
      }
    }

    // Validation 2: Wire Instructions vs KYC
    if (validation_type === 'all' || validation_type === 'wire_vs_kyc') {
      const wireExtractions = extractionsByType['wire_instructions'] || [];
      const w9Extractions = extractionsByType['w9_form'] || [];

      for (const wire of wireExtractions) {
        const wireData = wire.extracted_data;
        
        // Find matching W9
        for (const w9 of w9Extractions) {
          const w9Data = w9.extracted_data;
          const wireRecipient = normalizeName(wireData.recipient_name || '');
          const w9Name = normalizeName(w9Data.name || '');

          if (nameMatchScore(wireRecipient, w9Name) >= NAME_MATCH_THRESHOLD) {
            // Check if bank account holder matches
            if (wireData.account_holder && w9Data.name) {
              const accountHolder = normalizeName(wireData.account_holder);
              const score = nameMatchScore(accountHolder, w9Name);

              if (score < NAME_MATCH_THRESHOLD) {
                discrepancies.push({
                  deal_id,
                  discrepancy_type: 'bank_name_mismatch',
                  severity: 'critical',
                  source1_type: 'wire_instructions',
                  source1_value: wireData.account_holder,
                  source2_type: 'w9_form',
                  source2_value: w9Data.name,
                  entity_name: w9Data.name,
                  field_name: 'account_holder',
                  description: `Bank account holder "${wireData.account_holder}" does not match W-9 name "${w9Data.name}"`,
                  suggested_resolution: 'Verify bank account ownership - may indicate fraud risk',
                  auto_resolvable: false,
                });
              }
            }
          }
        }
      }
    }

    // Store discrepancies in database
    if (discrepancies.length > 0) {
      const { error: insertError } = await supabase
        .from('discrepancies')
        .insert(discrepancies.map(d => ({
          ...d,
          status: 'open',
          created_at: new Date().toISOString(),
        })));

      if (insertError) {
        console.error('Failed to store discrepancies:', insertError);
      }
    }

    // Create audit event
    await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/audit-create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({
        deal_id,
        event_type: 'cross_validation_completed',
        actor_id: 'system',
        actor_name: 'PIVT Validator',
        actor_email: 'validator@pivt.com',
        action: 'Completed cross-document validation',
        details: `Found ${discrepancies.length} discrepancies across ${results.length} validation checks`,
        entity_type: 'deal',
        entity_id: deal_id,
        entity_name: `Deal ${deal_id}`,
        metadata: {
          validation_type,
          discrepancy_count: discrepancies.length,
          critical_count: discrepancies.filter(d => d.severity === 'critical').length,
          auto_resolvable_count: discrepancies.filter(d => d.auto_resolvable).length,
        },
      }),
    });

    // Calculate overall status
    const criticalCount = discrepancies.filter(d => d.severity === 'critical').length;
    const highCount = discrepancies.filter(d => d.severity === 'high').length;

    // Update pipeline state to validated
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (trigger_document_id) {
      await supabase.rpc('update_pipeline_stage', {
        p_document_id: trigger_document_id,
        p_deal_id: deal_id,
        p_stage: 'validated',
        p_metadata: {
          discrepancy_count: discrepancies.length,
          critical_count: criticalCount,
        },
      });
    }

    // If trigger_impact is set, chain to impact calculation
    if (trigger_impact) {
      if (trigger_document_id) {
        await supabase.rpc('update_pipeline_stage', {
          p_document_id: trigger_document_id,
          p_deal_id: deal_id,
          p_stage: 'calculating_impact',
          p_metadata: {},
        });
      }

      // Trigger impact calculation (async)
      const impactPromise = fetch(`${supabaseUrl}/functions/v1/impact-calculate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceKey}`,
        },
        body: JSON.stringify({
          deal_id,
          trigger_document_id,
          trigger_notifications: true, // Chain to notifications
        }),
      });

      impactPromise.catch(err => console.error('Impact calculation trigger error:', err));
    }

    return successResponse({
      success: true,
      deal_id,
      overall_status: criticalCount > 0 ? 'fail' : highCount > 0 ? 'warning' : 'pass',
      validation_results: results,
      discrepancies,
      summary: {
        total_discrepancies: discrepancies.length,
        by_severity: {
          critical: criticalCount,
          high: highCount,
          medium: discrepancies.filter(d => d.severity === 'medium').length,
          low: discrepancies.filter(d => d.severity === 'low').length,
        },
        auto_resolvable: discrepancies.filter(d => d.auto_resolvable).length,
        requires_review: discrepancies.filter(d => !d.auto_resolvable).length,
      },
      pipeline_status: trigger_impact ? 'calculating_impact' : 'validated',
    });

  } catch (error) {
    console.error('Cross-validate error:', error);
    return errorResponse('Internal server error', 500);
  }
});
