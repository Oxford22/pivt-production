import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { issue_id, resolution_choice, resolution_value } = await req.json();
    
    if (!issue_id || !resolution_choice) {
      throw new Error('issue_id and resolution_choice are required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get the issue
    const { data: issue, error: issueError } = await supabase
      .from('smb_issues')
      .select('*')
      .eq('id', issue_id)
      .single();

    if (issueError || !issue) {
      throw new Error('Issue not found');
    }

    // Handle different issue types
    if (issue.type === 'name_mismatch' && issue.recipient_id) {
      // Update recipient name based on choice
      const newName = resolution_choice === 'cap_table' 
        ? issue.value_cap_table 
        : resolution_choice === 'payout'
          ? issue.value_payout
          : resolution_value;

      await supabase
        .from('smb_recipients')
        .update({ 
          name: newName,
          name_normalized: newName?.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim()
        })
        .eq('id', issue.recipient_id);
    }

    if (issue.type === 'amount_variance' && issue.recipient_id) {
      // Update recipient amount based on choice
      const newAmount = resolution_choice === 'cap_table'
        ? parseFloat(issue.value_cap_table || '0')
        : resolution_choice === 'payout'
          ? parseFloat(issue.value_payout || '0')
          : parseFloat(resolution_value || '0');

      await supabase
        .from('smb_recipients')
        .update({ payout_amount: newAmount })
        .eq('id', issue.recipient_id);
    }

    if (issue.type === 'missing_bank_details' && issue.recipient_id) {
      // Parse bank details from resolution_value (JSON string)
      try {
        const bankDetails = JSON.parse(resolution_value || '{}');
        
        await supabase
          .from('smb_recipients')
          .update({
            bank_name: bankDetails.bank_name,
            routing_number: bankDetails.routing_number,
            account_number: bankDetails.account_number,
            account_type: bankDetails.account_type || 'checking',
            has_bank_details: true
          })
          .eq('id', issue.recipient_id);
      } catch (e) {
        throw new Error('Invalid bank details format');
      }
    }

    // Mark issue as resolved
    await supabase
      .from('smb_issues')
      .update({
        status: 'resolved',
        resolution_choice,
        resolution_value: resolution_value || (resolution_choice === 'cap_table' ? issue.value_cap_table : issue.value_payout),
        resolved_at: new Date().toISOString()
      })
      .eq('id', issue_id);

    // Check if all critical issues are resolved and update deal status
    const { data: remainingIssues } = await supabase
      .from('smb_issues')
      .select('*')
      .eq('deal_id', issue.deal_id)
      .eq('status', 'open')
      .eq('severity', 'critical');

    const criticalCount = remainingIssues?.length || 0;
    const newStatus = criticalCount === 0 ? 'ready' : 'issues';

    await supabase
      .from('smb_deals')
      .update({ 
        status: newStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', issue.deal_id);

    return new Response(
      JSON.stringify({ 
        success: true,
        deal_status: newStatus,
        remaining_critical_issues: criticalCount
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Resolution error:', error);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
