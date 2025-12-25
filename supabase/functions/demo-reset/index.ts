/**
 * Demo Reset Edge Function
 * 
 * Completely resets demo state:
 * 1. Delete all records where is_demo = true
 * 2. Delete all files in demo/ storage folder
 * 3. Call demo-seed to recreate fresh state
 * 4. Return confirmation
 * 
 * This is idempotent - calling it twice should work fine.
 * Should complete in under 5 seconds.
 * 
 * POST /demo-reset
 * Returns: { success, deal_id, message }
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
} from '../_shared/utils.ts';

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const supabase = getSupabaseClient();
    const startTime = Date.now();

    // 1. Delete all demo audit events
    const { error: auditDeleteError } = await supabase
      .from('audit_log')
      .delete()
      .eq('is_demo', true);

    if (auditDeleteError) {
      console.error('Failed to delete demo audit events:', auditDeleteError);
    }

    // 2. Delete all demo discrepancies
    const { error: discrepancyDeleteError } = await supabase
      .from('discrepancies')
      .delete()
      .eq('is_demo', true);

    if (discrepancyDeleteError) {
      console.error('Failed to delete demo discrepancies:', discrepancyDeleteError);
    }

    // 3. Delete all demo recipients
    const { error: recipientDeleteError } = await supabase
      .from('recipients')
      .delete()
      .eq('is_demo', true);

    if (recipientDeleteError) {
      console.error('Failed to delete demo recipients:', recipientDeleteError);
    }

    // 4. Delete all demo documents
    const { error: documentDeleteError } = await supabase
      .from('documents')
      .delete()
      .eq('is_demo', true);

    if (documentDeleteError) {
      console.error('Failed to delete demo documents:', documentDeleteError);
    }

    // 5. Delete all demo pipeline states
    const { error: pipelineDeleteError } = await supabase
      .from('pipeline_state')
      .delete()
      .eq('is_demo', true);

    if (pipelineDeleteError) {
      console.error('Failed to delete demo pipeline states:', pipelineDeleteError);
    }

    // 6. Delete all demo notifications
    const { error: notificationDeleteError } = await supabase
      .from('notifications')
      .delete()
      .eq('is_demo', true);

    if (notificationDeleteError) {
      console.error('Failed to delete demo notifications:', notificationDeleteError);
    }

    // 7. Delete all demo deals (must be last due to foreign keys)
    const { error: dealDeleteError } = await supabase
      .from('deals')
      .delete()
      .eq('is_demo', true);

    if (dealDeleteError) {
      console.error('Failed to delete demo deals:', dealDeleteError);
    }

    // 8. Delete all files in demo/ storage folder
    try {
      const { data: files } = await supabase.storage
        .from('documents')
        .list('demo');

      if (files && files.length > 0) {
        const filePaths = files.map(f => `demo/${f.name}`);
        await supabase.storage
          .from('documents')
          .remove(filePaths);
      }
    } catch (storageError) {
      console.error('Failed to delete demo storage files:', storageError);
      // Continue anyway - storage might not have demo files
    }

    const deleteElapsed = Date.now() - startTime;

    // 9. Call demo-seed to recreate fresh state
    const seedStartTime = Date.now();
    
    // Get the Supabase URL from environment
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    const seedResponse = await fetch(`${supabaseUrl}/functions/v1/demo-seed`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`,
      },
    });

    if (!seedResponse.ok) {
      const errorText = await seedResponse.text();
      console.error('Demo seed failed:', errorText);
      return errorResponse('Failed to seed demo data', 500);
    }

    const seedResult = await seedResponse.json();
    const seedElapsed = Date.now() - seedStartTime;
    const totalElapsed = Date.now() - startTime;

    return successResponse({
      success: true,
      deal_id: seedResult.deal_id,
      message: `Demo reset completed in ${totalElapsed}ms`,
      timing: {
        delete_ms: deleteElapsed,
        seed_ms: seedElapsed,
        total_ms: totalElapsed,
      },
      summary: seedResult.summary,
    });

  } catch (error) {
    console.error('Demo reset error:', error);
    return errorResponse('Internal server error', 500);
  }
});
