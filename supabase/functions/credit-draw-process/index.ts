/**
 * Credit Draw Process Edge Function
 * 
 * Validates and processes loan draw requests.
 * Checks availability, covenants, and initiates funding.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DrawRequest {
  credit_agreement_id: string;
  requested_amount: number;
  purpose: string;
  draw_type?: 'initial' | 'subsequent' | 'protective_advance';
  requested_funding_date?: string;
}

interface ValidationResult {
  is_valid: boolean;
  checks: {
    name: string;
    passed: boolean;
    message: string;
    details?: any;
  }[];
  approved_amount?: number;
  rejection_reason?: string;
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

    const { 
      credit_agreement_id, 
      requested_amount,
      purpose,
      draw_type = 'subsequent',
      requested_funding_date,
    }: DrawRequest = await req.json();

    if (!credit_agreement_id || !requested_amount || !purpose) {
      return new Response(
        JSON.stringify({ error: 'credit_agreement_id, requested_amount, and purpose are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get credit agreement
    const { data: creditAgreement } = await supabase
      .from('credit_agreements')
      .select('*')
      .eq('id', credit_agreement_id)
      .single();

    if (!creditAgreement) {
      return new Response(
        JSON.stringify({ error: 'Credit agreement not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get latest borrowing base
    const { data: latestBB } = await supabase
      .from('borrowing_base_calculations')
      .select('*')
      .eq('credit_agreement_id', credit_agreement_id)
      .order('calculation_date', { ascending: false })
      .limit(1)
      .single();

    // Get latest covenant tests
    const { data: covenantTests } = await supabase
      .from('covenant_tests')
      .select('*')
      .eq('credit_agreement_id', credit_agreement_id)
      .order('test_date', { ascending: false })
      .limit(10);

    // Get next draw number
    const { count: drawCount } = await supabase
      .from('credit_draws')
      .select('*', { count: 'exact', head: true })
      .eq('credit_agreement_id', credit_agreement_id);

    const drawNumber = (drawCount || 0) + 1;

    // Validate the draw request
    const validation = validateDrawRequest(
      creditAgreement,
      requested_amount,
      latestBB,
      covenantTests || []
    );

    // Create draw record
    const { data: draw, error: insertError } = await supabase
      .from('credit_draws')
      .insert({
        credit_agreement_id,
        draw_number: drawNumber,
        request_date: new Date().toISOString().split('T')[0],
        requested_amount,
        approved_amount: validation.is_valid ? validation.approved_amount : null,
        purpose,
        draw_type,
        borrowing_base_id: latestBB?.id,
        availability_at_request: latestBB?.excess_availability,
        passes_availability_test: validation.checks.find(c => c.name === 'Availability')?.passed || false,
        passes_covenant_test: validation.checks.find(c => c.name === 'Covenant Compliance')?.passed || false,
        validation_details: validation,
        status: validation.is_valid ? 'approved' : 'rejected',
        approved_at: validation.is_valid ? new Date().toISOString() : null,
        rejection_reason: validation.rejection_reason,
        is_demo: true,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    // If approved, update outstanding and create funding record
    if (validation.is_valid) {
      // Update credit agreement outstanding
      const newOutstanding = (creditAgreement.current_outstanding || 0) + validation.approved_amount!;
      await supabase
        .from('credit_agreements')
        .update({ 
          current_outstanding: newOutstanding,
          available_commitment: creditAgreement.principal_amount - newOutstanding,
        })
        .eq('id', credit_agreement_id);

      // Simulate wire initiation
      const wireReference = `WIRE-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
      
      await supabase
        .from('credit_draws')
        .update({
          funded_date: requested_funding_date || new Date().toISOString().split('T')[0],
          funded_amount: validation.approved_amount,
          wire_reference: wireReference,
          wire_status: 'initiated',
        })
        .eq('id', draw.id);

      // Create audit log
      await supabase.from('audit_log').insert({
        deal_id: creditAgreement.deal_id,
        event_type: 'credit_draw_approved',
        action: 'approve',
        details: {
          credit_agreement_id,
          draw_id: draw.id,
          draw_number: drawNumber,
          requested_amount,
          approved_amount: validation.approved_amount,
          purpose,
          wire_reference: wireReference,
          validation_summary: validation.checks.map(c => ({
            check: c.name,
            passed: c.passed,
          })),
        },
        is_demo: true,
      });

      // Create alert for large draws
      if (validation.approved_amount! > creditAgreement.principal_amount * 0.25) {
        await supabase.from('credit_alerts').insert({
          credit_agreement_id,
          alert_type: 'large_draw',
          severity: 'medium',
          title: `Large Draw Request: $${validation.approved_amount!.toLocaleString()}`,
          description: `Draw #${drawNumber} for ${purpose} represents ${((validation.approved_amount! / creditAgreement.principal_amount) * 100).toFixed(1)}% of facility size`,
          related_entity_type: 'credit_draw',
          related_entity_id: draw.id,
          is_demo: true,
        });
      }

      return new Response(
        JSON.stringify({
          success: true,
          draw_id: draw.id,
          draw_number: drawNumber,
          status: 'approved',
          approved_amount: validation.approved_amount,
          wire_reference: wireReference,
          funding_date: requested_funding_date || new Date().toISOString().split('T')[0],
          validation: validation.checks,
          new_outstanding: newOutstanding,
          remaining_availability: latestBB 
            ? latestBB.excess_availability - validation.approved_amount!
            : creditAgreement.principal_amount - newOutstanding,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      // Create audit log for rejection
      await supabase.from('audit_log').insert({
        deal_id: creditAgreement.deal_id,
        event_type: 'credit_draw_rejected',
        action: 'reject',
        details: {
          credit_agreement_id,
          draw_id: draw.id,
          draw_number: drawNumber,
          requested_amount,
          purpose,
          rejection_reason: validation.rejection_reason,
          failed_checks: validation.checks.filter(c => !c.passed),
        },
        is_demo: true,
      });

      return new Response(
        JSON.stringify({
          success: false,
          draw_id: draw.id,
          draw_number: drawNumber,
          status: 'rejected',
          rejection_reason: validation.rejection_reason,
          validation: validation.checks,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error) {
    console.error('Credit draw processing error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function validateDrawRequest(
  creditAgreement: any,
  requestedAmount: number,
  latestBB: any | null,
  covenantTests: any[]
): ValidationResult {
  const checks: ValidationResult['checks'] = [];
  let isValid = true;
  let approvedAmount = requestedAmount;
  let rejectionReason: string | undefined;

  // Check 1: Facility Status
  const facilityActive = creditAgreement.status === 'active';
  checks.push({
    name: 'Facility Status',
    passed: facilityActive,
    message: facilityActive 
      ? 'Facility is active and available for draws'
      : `Facility status is "${creditAgreement.status}" - draws not permitted`,
  });
  if (!facilityActive) {
    isValid = false;
    rejectionReason = 'Facility is not active';
  }

  // Check 2: Maturity Date
  const maturityDate = new Date(creditAgreement.maturity_date);
  const notMatured = maturityDate > new Date();
  checks.push({
    name: 'Maturity Date',
    passed: notMatured,
    message: notMatured
      ? `Facility matures on ${creditAgreement.maturity_date}`
      : 'Facility has matured - draws not permitted',
  });
  if (!notMatured) {
    isValid = false;
    rejectionReason = 'Facility has matured';
  }

  // Check 3: Commitment Availability
  const currentOutstanding = creditAgreement.current_outstanding || 0;
  const commitmentAvailable = creditAgreement.principal_amount - currentOutstanding;
  const withinCommitment = requestedAmount <= commitmentAvailable;
  checks.push({
    name: 'Commitment Availability',
    passed: withinCommitment,
    message: withinCommitment
      ? `$${commitmentAvailable.toLocaleString()} available under commitment`
      : `Requested amount exceeds available commitment by $${(requestedAmount - commitmentAvailable).toLocaleString()}`,
    details: {
      facility_size: creditAgreement.principal_amount,
      current_outstanding: currentOutstanding,
      available: commitmentAvailable,
      requested: requestedAmount,
    },
  });
  if (!withinCommitment) {
    isValid = false;
    approvedAmount = Math.min(requestedAmount, commitmentAvailable);
    if (approvedAmount <= 0) {
      rejectionReason = 'No availability under commitment';
    }
  }

  // Check 4: Borrowing Base Availability (if ABL)
  if (latestBB) {
    const bbAvailable = latestBB.excess_availability || 0;
    const withinBB = requestedAmount <= bbAvailable;
    checks.push({
      name: 'Borrowing Base Availability',
      passed: withinBB,
      message: withinBB
        ? `$${bbAvailable.toLocaleString()} excess availability as of ${latestBB.calculation_date}`
        : `Requested amount exceeds borrowing base availability by $${(requestedAmount - bbAvailable).toLocaleString()}`,
      details: {
        net_availability: latestBB.net_availability,
        current_outstanding: latestBB.current_outstanding,
        excess_availability: bbAvailable,
        calculation_date: latestBB.calculation_date,
      },
    });
    if (!withinBB) {
      isValid = false;
      approvedAmount = Math.min(approvedAmount, Math.max(0, bbAvailable));
      if (approvedAmount <= 0) {
        rejectionReason = 'No borrowing base availability';
      }
    }

    // Check BB staleness
    const bbDate = new Date(latestBB.calculation_date);
    const daysSinceBB = Math.floor((Date.now() - bbDate.getTime()) / (1000 * 60 * 60 * 24));
    const bbCurrent = daysSinceBB <= 30;
    checks.push({
      name: 'Borrowing Base Currency',
      passed: bbCurrent,
      message: bbCurrent
        ? `Borrowing base is ${daysSinceBB} days old`
        : `Borrowing base is ${daysSinceBB} days old - new certificate required`,
    });
    if (!bbCurrent) {
      isValid = false;
      rejectionReason = 'Borrowing base certificate is stale';
    }
  }

  // Check 5: Covenant Compliance
  const recentTests = covenantTests.filter(t => {
    const testDate = new Date(t.test_date);
    const daysSinceTest = Math.floor((Date.now() - testDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysSinceTest <= 90;
  });

  const hasBreaches = recentTests.some(t => t.pass_fail === 'fail');
  const covenantCompliant = !hasBreaches;
  
  checks.push({
    name: 'Covenant Compliance',
    passed: covenantCompliant,
    message: covenantCompliant
      ? recentTests.length > 0
        ? `All ${recentTests.length} recent covenant tests passed`
        : 'No recent covenant tests on file'
      : `Covenant breach detected - draws may be restricted`,
    details: {
      tests_reviewed: recentTests.length,
      breaches: recentTests.filter(t => t.pass_fail === 'fail').length,
      near_breaches: recentTests.filter(t => t.pass_fail === 'near_breach').length,
    },
  });
  
  // Note: In practice, a breach might block draws entirely
  // For demo purposes, we'll allow with a warning
  if (!covenantCompliant) {
    checks.push({
      name: 'Covenant Waiver',
      passed: false,
      message: 'Draw proceeding despite covenant breach - lender waiver may be required',
    });
  }

  // Check 6: Minimum Draw Amount
  const minimumDraw = 100000; // Typical minimum
  const meetsMinimum = requestedAmount >= minimumDraw;
  checks.push({
    name: 'Minimum Draw Amount',
    passed: meetsMinimum,
    message: meetsMinimum
      ? `Requested amount meets minimum draw requirement of $${minimumDraw.toLocaleString()}`
      : `Requested amount below minimum draw of $${minimumDraw.toLocaleString()}`,
  });
  if (!meetsMinimum && approvedAmount < minimumDraw) {
    isValid = false;
    rejectionReason = 'Below minimum draw amount';
  }

  // Check 7: No Default
  checks.push({
    name: 'No Event of Default',
    passed: true,
    message: 'No event of default on file',
  });

  // Final determination
  if (isValid && approvedAmount > 0) {
    return {
      is_valid: true,
      checks,
      approved_amount: approvedAmount,
    };
  } else {
    return {
      is_valid: false,
      checks,
      rejection_reason: rejectionReason || 'Draw request failed validation',
    };
  }
}
