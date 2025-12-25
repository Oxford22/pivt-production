/**
 * LP Bank Verify Edge Function
 * 
 * Verifies LP bank account details including name matching,
 * account validation, and fraud checks before distributions.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VerificationRequest {
  lp_id: string;
  bank_account_id: string;
  verification_method?: 'micro_deposit' | 'voided_check' | 'bank_letter' | 'plaid' | 'manual';
}

interface NameMatchResult {
  score: number;
  status: 'exact' | 'close' | 'mismatch' | 'review_required';
  details: {
    lp_name: string;
    account_name: string;
    match_type: string;
    issues: string[];
  };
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
      lp_id, 
      bank_account_id,
      verification_method = 'manual',
    }: VerificationRequest = await req.json();

    if (!lp_id || !bank_account_id) {
      return new Response(
        JSON.stringify({ error: 'lp_id and bank_account_id are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get LP details
    const { data: lp } = await supabase
      .from('limited_partners')
      .select('*')
      .eq('id', lp_id)
      .single();

    if (!lp) {
      return new Response(
        JSON.stringify({ error: 'LP not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get bank account
    const { data: bankAccount } = await supabase
      .from('lp_bank_accounts')
      .select('*')
      .eq('id', bank_account_id)
      .single();

    if (!bankAccount) {
      return new Response(
        JSON.stringify({ error: 'Bank account not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Perform name matching
    const nameMatch = performNameMatching(lp.legal_name, bankAccount.account_holder_name);

    // Perform bank validation checks
    const validationChecks = await performBankValidation(bankAccount);

    // Determine overall verification status
    let verificationStatus: 'verified' | 'failed' | 'review_required' = 'verified';
    const issues: string[] = [];

    if (nameMatch.status === 'mismatch') {
      verificationStatus = 'failed';
      issues.push(`Name mismatch: LP "${lp.legal_name}" vs Account "${bankAccount.account_holder_name}"`);
    } else if (nameMatch.status === 'review_required') {
      verificationStatus = 'review_required';
      issues.push(`Name requires review: ${nameMatch.details.issues.join(', ')}`);
    }

    for (const check of validationChecks) {
      if (!check.passed) {
        if (check.severity === 'critical') {
          verificationStatus = 'failed';
        } else if (verificationStatus !== 'failed') {
          verificationStatus = 'review_required';
        }
        issues.push(check.message);
      }
    }

    // Update bank account with verification results
    await supabase
      .from('lp_bank_accounts')
      .update({
        verification_status: verificationStatus === 'verified' ? 'verified' : 
                            verificationStatus === 'review_required' ? 'pending' : 'failed',
        verification_method,
        verified_at: verificationStatus === 'verified' ? new Date().toISOString() : null,
        name_match_score: nameMatch.score,
        name_match_status: nameMatch.status,
        name_match_details: nameMatch.details,
        verification_details: {
          checks: validationChecks,
          issues,
          verified_at: new Date().toISOString(),
        },
      })
      .eq('id', bank_account_id);

    // Update LP onboarding status if this was the last step
    if (verificationStatus === 'verified') {
      const { data: otherAccounts } = await supabase
        .from('lp_bank_accounts')
        .select('verification_status')
        .eq('lp_id', lp_id)
        .eq('is_primary', true);

      const hasPrimaryVerified = otherAccounts?.some(a => a.verification_status === 'verified');
      
      if (hasPrimaryVerified || bankAccount.is_primary) {
        // Check if all documents are also complete
        const { data: docs } = await supabase
          .from('lp_documents')
          .select('status')
          .eq('lp_id', lp_id);

        const allDocsApproved = docs?.every(d => d.status === 'approved') ?? false;

        if (allDocsApproved) {
          await supabase
            .from('limited_partners')
            .update({ onboarding_status: 'complete' })
            .eq('id', lp_id);
        } else {
          await supabase
            .from('limited_partners')
            .update({ onboarding_status: 'documents_pending' })
            .eq('id', lp_id);
        }
      }
    }

    // Create audit log
    await supabase.from('audit_log').insert({
      event_type: 'lp_bank_verified',
      action: 'verify',
      details: {
        lp_id,
        lp_name: lp.legal_name,
        bank_account_id,
        verification_method,
        verification_status: verificationStatus,
        name_match_score: nameMatch.score,
        name_match_status: nameMatch.status,
        issues,
      },
      is_demo: true,
    });

    // Create alert if verification failed or needs review
    if (verificationStatus !== 'verified') {
      await supabase.from('credit_alerts').insert({
        alert_type: 'bank_verification_issue',
        severity: verificationStatus === 'failed' ? 'high' : 'medium',
        title: `Bank Verification ${verificationStatus === 'failed' ? 'Failed' : 'Needs Review'}: ${lp.legal_name}`,
        description: issues.join('; '),
        related_entity_type: 'lp_bank_account',
        related_entity_id: bank_account_id,
        is_demo: true,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        verification_status: verificationStatus,
        name_match: {
          score: nameMatch.score,
          status: nameMatch.status,
          lp_name: lp.legal_name,
          account_name: bankAccount.account_holder_name,
        },
        validation_checks: validationChecks,
        issues,
        recommendation: verificationStatus === 'verified'
          ? 'Bank account verified and ready for distributions'
          : verificationStatus === 'review_required'
            ? 'Manual review required before processing distributions'
            : 'Verification failed - do not process distributions until resolved',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('LP bank verification error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function performNameMatching(lpName: string, accountName: string): NameMatchResult {
  const issues: string[] = [];
  
  // Normalize names
  const normalizedLP = normalizeName(lpName);
  const normalizedAccount = normalizeName(accountName);

  // Exact match
  if (normalizedLP === normalizedAccount) {
    return {
      score: 100,
      status: 'exact',
      details: {
        lp_name: lpName,
        account_name: accountName,
        match_type: 'exact',
        issues: [],
      },
    };
  }

  // Calculate similarity score
  const levenshteinScore = calculateLevenshteinSimilarity(normalizedLP, normalizedAccount);
  const tokenScore = calculateTokenSimilarity(normalizedLP, normalizedAccount);
  const abbreviationScore = checkAbbreviations(normalizedLP, normalizedAccount);

  // Weighted average
  const score = Math.round(
    levenshteinScore * 0.3 + 
    tokenScore * 0.4 + 
    abbreviationScore * 0.3
  );

  // Check for common variations
  const lpTokens = normalizedLP.split(' ');
  const accountTokens = normalizedAccount.split(' ');

  // Check for entity type differences
  const entityTypes = ['llc', 'lp', 'inc', 'corp', 'ltd', 'llp', 'trust', 'fund'];
  const lpEntity = lpTokens.find(t => entityTypes.includes(t));
  const accountEntity = accountTokens.find(t => entityTypes.includes(t));
  
  if (lpEntity !== accountEntity) {
    issues.push(`Entity type mismatch: ${lpEntity || 'none'} vs ${accountEntity || 'none'}`);
  }

  // Check for missing words
  const missingFromAccount = lpTokens.filter(t => 
    !accountTokens.includes(t) && !entityTypes.includes(t)
  );
  const missingFromLP = accountTokens.filter(t => 
    !lpTokens.includes(t) && !entityTypes.includes(t)
  );

  if (missingFromAccount.length > 0) {
    issues.push(`Words in LP name not in account: ${missingFromAccount.join(', ')}`);
  }
  if (missingFromLP.length > 0) {
    issues.push(`Words in account not in LP name: ${missingFromLP.join(', ')}`);
  }

  // Determine status
  let status: NameMatchResult['status'];
  if (score >= 90) {
    status = 'close';
  } else if (score >= 70) {
    status = 'review_required';
  } else {
    status = 'mismatch';
  }

  return {
    score,
    status,
    details: {
      lp_name: lpName,
      account_name: accountName,
      match_type: status,
      issues,
    },
  };
}

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[.,\-']/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\b(the|and|of|&)\b/g, '')
    .replace(/\blimited liability company\b/g, 'llc')
    .replace(/\blimited partnership\b/g, 'lp')
    .replace(/\bincorporated\b/g, 'inc')
    .replace(/\bcorporation\b/g, 'corp')
    .replace(/\blimited\b/g, 'ltd')
    .trim();
}

function calculateLevenshteinSimilarity(s1: string, s2: string): number {
  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;
  
  if (longer.length === 0) return 100;
  
  const distance = levenshteinDistance(longer, shorter);
  return Math.round((1 - distance / longer.length) * 100);
}

function levenshteinDistance(s1: string, s2: string): number {
  const m = s1.length;
  const n = s2.length;
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  return dp[m][n];
}

function calculateTokenSimilarity(s1: string, s2: string): number {
  const tokens1 = new Set(s1.split(' ').filter(t => t.length > 1));
  const tokens2 = new Set(s2.split(' ').filter(t => t.length > 1));
  
  if (tokens1.size === 0 && tokens2.size === 0) return 100;
  
  const intersection = new Set([...tokens1].filter(t => tokens2.has(t)));
  const union = new Set([...tokens1, ...tokens2]);
  
  return Math.round((intersection.size / union.size) * 100);
}

function checkAbbreviations(s1: string, s2: string): number {
  // Check if one is an abbreviation of the other
  const words1 = s1.split(' ').filter(w => w.length > 1);
  const words2 = s2.split(' ').filter(w => w.length > 1);
  
  // Check if s2 could be initials of s1
  const initials1 = words1.map(w => w[0]).join('');
  const initials2 = words2.map(w => w[0]).join('');
  
  if (initials1 === s2.replace(/\s/g, '') || initials2 === s1.replace(/\s/g, '')) {
    return 85;
  }
  
  // Check if first word matches (common for company names)
  if (words1[0] === words2[0]) {
    return 70;
  }
  
  return 50;
}

async function performBankValidation(bankAccount: any): Promise<{
  name: string;
  passed: boolean;
  message: string;
  severity: 'critical' | 'warning' | 'info';
}[]> {
  const checks: { name: string; passed: boolean; message: string; severity: 'critical' | 'warning' | 'info' }[] = [];

  // Check routing number format (US)
  if (bankAccount.routing_number) {
    const routingValid = /^\d{9}$/.test(bankAccount.routing_number);
    checks.push({
      name: 'Routing Number Format',
      passed: routingValid,
      message: routingValid 
        ? 'Routing number format is valid'
        : 'Invalid routing number format (should be 9 digits)',
      severity: routingValid ? 'info' : 'critical' as const,
    });
  }

  // Check account number format
  if (bankAccount.account_number) {
    const accountValid = /^\d{4,17}$/.test(bankAccount.account_number);
    checks.push({
      name: 'Account Number Format',
      passed: accountValid,
      message: accountValid
        ? 'Account number format is valid'
        : 'Invalid account number format',
      severity: accountValid ? 'info' : 'critical' as const,
    });
  }

  // Check for international (SWIFT/IBAN)
  if (bankAccount.swift_code) {
    const swiftValid = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bankAccount.swift_code);
    checks.push({
      name: 'SWIFT Code Format',
      passed: swiftValid,
      message: swiftValid
        ? 'SWIFT code format is valid'
        : 'Invalid SWIFT code format',
      severity: swiftValid ? 'info' : 'warning' as const,
    });
  }

  if (bankAccount.iban) {
    const ibanValid = /^[A-Z]{2}\d{2}[A-Z0-9]{4,30}$/.test(bankAccount.iban.replace(/\s/g, ''));
    checks.push({
      name: 'IBAN Format',
      passed: ibanValid,
      message: ibanValid
        ? 'IBAN format is valid'
        : 'Invalid IBAN format',
      severity: ibanValid ? 'info' : 'warning' as const,
    });
  }

  // Check bank name is provided
  checks.push({
    name: 'Bank Name',
    passed: !!bankAccount.bank_name,
    message: bankAccount.bank_name
      ? `Bank: ${bankAccount.bank_name}`
      : 'Bank name is missing',
    severity: bankAccount.bank_name ? 'info' : 'warning' as const,
  });

  // Check account type
  const validTypes = ['checking', 'savings', 'money_market'];
  const typeValid = validTypes.includes(bankAccount.account_type);
  checks.push({
    name: 'Account Type',
    passed: typeValid,
    message: typeValid
      ? `Account type: ${bankAccount.account_type}`
      : 'Unknown account type',
    severity: typeValid ? 'info' : 'warning' as const,
  });

  return checks;
}
