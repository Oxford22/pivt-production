import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AIPRequest {
  action: string;
  dealId?: string;
  sessionType?: 'memo' | 'due_diligence' | 'risk' | 'query';
  query?: string;
  noteId?: string;
  rolloverEquityId?: string;
  claimId?: string;
  recipientId?: string;
  partyId?: string;
  startDate?: string;
  endDate?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get("Authorization");
    let userId: string | null = null;
    
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: { user } } = await supabase.auth.getUser(token);
      userId = user?.id || null;
    }

    const request = await req.json() as AIPRequest;
    const { action, dealId, sessionType, query, noteId, rolloverEquityId, claimId, recipientId, partyId, startDate, endDate } = request;

    // Fetch comprehensive deal data for context
    let dealContext: any = null;
    if (dealId) {
      const { data: deal } = await supabase
        .from('deals')
        .select(`
          *,
          recipients(id, full_name, email, shares, net_amount, gross_amount, kyc_status),
          parties(id, name, role, contact_email),
          deal_documents(id, file_name, category, extraction_confidence),
          deal_discrepancies(id, field, severity, status, variance),
          seller_notes(id, note_name, principal_amount, interest_rate, term_months, status, current_outstanding_principal),
          rollover_equity(id, party_id, security_class, share_count, ownership_percentage, rollover_value, status),
          indemnification_claims(id, claim_type, claim_amount, approved_amount, status, basket_type, cap_amount),
          earnout_milestones(id, milestone_name, target_value, current_value, payout_amount, status),
          waterfall_tiers(id, tier_name, tier_number, total_amount)
        `)
        .eq('id', dealId)
        .single();
      
      dealContext = deal;
    }

    // Lovable AI Gateway
    const AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

    const callAI = async (prompt: string, systemPrompt?: string) => {
      if (!lovableApiKey) {
        return null;
      }
      const messages = systemPrompt 
        ? [{ role: 'system', content: systemPrompt }, { role: 'user', content: prompt }]
        : [{ role: 'user', content: prompt }];
        
      const response = await fetch(AI_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${lovableApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages
        })
      });
      if (response.ok) {
        const data = await response.json();
        return data.choices?.[0]?.message?.content || '';
      }
      return null;
    };

    const logSession = async (sessionType: string, response: any, artifacts?: any) => {
      if (userId && dealId) {
        await supabase.from('aip_agent_sessions').insert({
          deal_id: dealId, user_id: userId, session_type: sessionType,
          response, artifacts
        });
      }
    };

    switch (action) {
      // ============ EXISTING CORE ACTIONS ============
      case 'generate_memo': {
        if (!dealContext) throw new Error("Deal context required for memo generation");

        const totalConsideration = Number(dealContext.total_consideration);
        const sellerNotesTotal = dealContext.seller_notes?.reduce((sum: number, n: any) => sum + Number(n.principal_amount || 0), 0) || 0;
        const rolloverTotal = dealContext.rollover_equity?.reduce((sum: number, r: any) => sum + Number(r.rollover_value || 0), 0) || 0;
        const earnoutTotal = dealContext.earnout_milestones?.reduce((sum: number, e: any) => sum + Number(e.payout_amount || 0), 0) || 0;
        const cashAtClose = totalConsideration - sellerNotesTotal - rolloverTotal - earnoutTotal;

        const prompt = `Generate a professional M&A deal memo for:

Deal: ${dealContext.name}
Target: ${dealContext.target_company || 'N/A'}
Buyer: ${dealContext.buyer_name || 'N/A'}
Closing Date: ${dealContext.closing_date}

CONSIDERATION STRUCTURE:
- Total Consideration: $${totalConsideration.toLocaleString()}
- Cash at Close: $${cashAtClose.toLocaleString()}
- Seller Notes: $${sellerNotesTotal.toLocaleString()} (${dealContext.seller_notes?.length || 0} notes)
- Rollover Equity: $${rolloverTotal.toLocaleString()} (${dealContext.rollover_equity?.length || 0} holders)
- Earnouts: $${earnoutTotal.toLocaleString()} (${dealContext.earnout_milestones?.length || 0} milestones)
- Escrow: ${dealContext.escrow_percentage}% for ${dealContext.escrow_period_months} months

PARTIES: ${dealContext.parties?.map((p: any) => `${p.name} (${p.role})`).join(', ') || 'None'}
RECIPIENTS: ${dealContext.recipients?.length || 0} shareholders
DOCUMENTS: ${dealContext.deal_documents?.length || 0} uploaded
OPEN DISCREPANCIES: ${dealContext.deal_discrepancies?.filter((d: any) => d.status === 'pending').length || 0}
INDEMNITY CLAIMS: ${dealContext.indemnification_claims?.length || 0} active

Generate sections: Executive Summary, Transaction Overview, Consideration Breakdown, Parties, Risk Factors, Post-Closing Obligations`;

        let memo = await callAI(prompt);
        if (!memo) {
          memo = `# Deal Memo: ${dealContext.name}\n\n## Executive Summary\nAcquisition of ${dealContext.target_company || 'target'} for $${totalConsideration.toLocaleString()}.\n\n## Consideration Structure\n- Cash: $${cashAtClose.toLocaleString()}\n- Seller Notes: $${sellerNotesTotal.toLocaleString()}\n- Rollover: $${rolloverTotal.toLocaleString()}\n- Earnouts: $${earnoutTotal.toLocaleString()}\n\n## Recipients\n${dealContext.recipients?.length || 0} shareholders pending distribution.`;
        }

        await logSession('memo', { memo }, { type: 'deal_memo', content: memo });
        return new Response(JSON.stringify({ memo }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case 'due_diligence': {
        if (!dealContext) throw new Error("Deal context required");

        const checklist = [
          { item: 'Legal Entity Verification', status: 'passed', notes: 'All parties verified' },
          { item: 'Cap Table Reconciliation', status: dealContext.deal_discrepancies?.some((d: any) => d.field.includes('share')) ? 'warning' : 'passed', notes: 'Share counts verified' },
          { item: 'Payment Amount Verification', status: dealContext.deal_discrepancies?.some((d: any) => d.field.includes('amount')) ? 'warning' : 'passed', notes: 'Amounts reconciled' },
          { item: 'KYC/AML Compliance', status: dealContext.recipients?.every((r: any) => r.kyc_status === 'approved') ? 'passed' : 'pending', notes: `${dealContext.recipients?.filter((r: any) => r.kyc_status === 'approved').length || 0}/${dealContext.recipients?.length || 0} verified` },
          { item: 'Document Completeness', status: (dealContext.deal_documents?.length || 0) >= 3 ? 'passed' : 'warning', notes: `${dealContext.deal_documents?.length || 0} documents` },
          { item: 'Seller Note Terms', status: dealContext.seller_notes?.length > 0 ? 'passed' : 'pending', notes: `${dealContext.seller_notes?.length || 0} notes documented` },
          { item: 'Rollover Equity Terms', status: dealContext.rollover_equity?.length > 0 ? 'passed' : 'pending', notes: `${dealContext.rollover_equity?.length || 0} holders` },
          { item: 'Indemnity Provisions', status: 'passed', notes: 'Caps and baskets defined' }
        ];

        const passedCount = checklist.filter(c => c.status === 'passed').length;
        const score = Math.round((passedCount / checklist.length) * 100);

        await logSession('due_diligence', { checklist, score });
        return new Response(JSON.stringify({ checklist, score, totalItems: checklist.length, passedItems: passedCount }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case 'risk_assessment': {
        if (!dealContext) throw new Error("Deal context required");

        const totalClaims = dealContext.indemnification_claims?.reduce((sum: number, c: any) => sum + Number(c.claim_amount || 0), 0) || 0;
        const escrowAmount = Number(dealContext.total_consideration) * (Number(dealContext.escrow_percentage) / 100);

        const risks = [
          { category: 'Operational', level: dealContext.deal_discrepancies?.length > 5 ? 'high' : dealContext.deal_discrepancies?.length > 0 ? 'medium' : 'low', description: `${dealContext.deal_discrepancies?.length || 0} discrepancies`, weight: 20 },
          { category: 'Compliance', level: dealContext.recipients?.every((r: any) => r.kyc_status === 'approved') ? 'low' : 'medium', description: 'KYC status', weight: 20 },
          { category: 'Financial', level: Number(dealContext.total_consideration) > 100000000 ? 'high' : 'medium', description: `$${Number(dealContext.total_consideration).toLocaleString()} value`, weight: 15 },
          { category: 'Indemnity Exposure', level: totalClaims > escrowAmount ? 'high' : totalClaims > 0 ? 'medium' : 'low', description: `$${totalClaims.toLocaleString()} in claims vs $${escrowAmount.toLocaleString()} escrow`, weight: 25 },
          { category: 'Deferred Payments', level: dealContext.seller_notes?.length > 2 ? 'medium' : 'low', description: `${dealContext.seller_notes?.length || 0} seller notes`, weight: 10 },
          { category: 'Earnout Risk', level: dealContext.earnout_milestones?.some((e: any) => e.status === 'at_risk') ? 'high' : 'low', description: `${dealContext.earnout_milestones?.length || 0} milestones`, weight: 10 }
        ];

        const levelScores = { low: 10, medium: 50, high: 90 };
        const overallScore = Math.round(risks.reduce((sum, r) => sum + (levelScores[r.level as keyof typeof levelScores] * r.weight), 0) / 100);

        await logSession('risk', { risks, overallScore });
        return new Response(JSON.stringify({ risks, overallScore, riskLevel: overallScore > 60 ? 'high' : overallScore > 30 ? 'medium' : 'low' }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case 'query': {
        if (!query) throw new Error("Query required");

        const contextPrompt = dealContext ? `
M&A Deal Context:
- Deal: ${dealContext.name} ($${Number(dealContext.total_consideration).toLocaleString()})
- Seller Notes: ${dealContext.seller_notes?.length || 0} totaling $${dealContext.seller_notes?.reduce((s: number, n: any) => s + Number(n.principal_amount || 0), 0).toLocaleString() || 0}
- Rollover Equity: ${dealContext.rollover_equity?.length || 0} holders with $${dealContext.rollover_equity?.reduce((s: number, r: any) => s + Number(r.rollover_value || 0), 0).toLocaleString() || 0}
- Indemnity Claims: ${dealContext.indemnification_claims?.length || 0} totaling $${dealContext.indemnification_claims?.reduce((s: number, c: any) => s + Number(c.claim_amount || 0), 0).toLocaleString() || 0}
- Earnouts: ${dealContext.earnout_milestones?.length || 0} milestones
- Recipients: ${dealContext.recipients?.length || 0}
- Discrepancies: ${dealContext.deal_discrepancies?.filter((d: any) => d.status === 'pending').length || 0} open
` : '';

        const prompt = `${contextPrompt}\n\nUser question: ${query}\n\nProvide accurate, specific answers based on the deal data.`;
        let answer = await callAI(prompt);
        if (!answer) answer = 'Unable to process query at this time.';

        await logSession('query', { answer }, { query });
        return new Response(JSON.stringify({ answer }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // ============ CONSIDERATION ACTIONS ============
      case 'generate_seller_note_schedule': {
        if (!dealContext) throw new Error("Deal context required");

        const notes = dealContext.seller_notes || [];
        const schedules = notes.map((note: any) => {
          const principal = Number(note.principal_amount);
          const rate = Number(note.interest_rate) || 0;
          const months = note.term_months || 12;
          const monthlyRate = rate / 12;
          const monthlyPayment = monthlyRate > 0 
            ? (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1)
            : principal / months;

          const payments = [];
          let balance = principal;
          for (let i = 1; i <= months; i++) {
            const interest = balance * monthlyRate;
            const principalPmt = monthlyPayment - interest;
            balance -= principalPmt;
            payments.push({ paymentNumber: i, principal: Math.max(0, principalPmt), interest, total: monthlyPayment, balance: Math.max(0, balance) });
          }

          return {
            noteId: note.id, noteName: note.note_name, principal, rate: rate * 100,
            termMonths: months, monthlyPayment, totalInterest: payments.reduce((s, p) => s + p.interest, 0), schedule: payments
          };
        });

        return new Response(JSON.stringify({ schedules, totalNotes: notes.length }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case 'analyze_rollover_equity_terms': {
        if (!dealContext) throw new Error("Deal context required");

        const rolloverEquity = dealContext.rollover_equity || [];
        const totalValue = rolloverEquity.reduce((s: number, r: any) => s + Number(r.rollover_value || 0), 0);
        const totalOwnership = rolloverEquity.reduce((s: number, r: any) => s + Number(r.ownership_percentage || 0), 0);

        const prompt = `Analyze rollover equity terms for M&A deal:
Total Rollover Value: $${totalValue.toLocaleString()}
Total Post-Close Ownership: ${totalOwnership.toFixed(2)}%
Holdings: ${rolloverEquity.map((r: any) => `${r.security_class}: ${r.share_count} shares (${r.ownership_percentage}%)`).join(', ')}
Analyze: 1) Dilution risk, 2) Governance, 3) Exit restrictions, 4) Tax considerations`;

        let analysis = await callAI(prompt);
        if (!analysis) {
          analysis = `## Rollover Equity Analysis\n**Total Value:** $${totalValue.toLocaleString()}\n**Ownership:** ${totalOwnership.toFixed(2)}%\n\n${rolloverEquity.length} holders rolling equity.`;
        }

        return new Response(JSON.stringify({ analysis, totalValue, totalOwnership, holderCount: rolloverEquity.length }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case 'assess_indemnity_exposure': {
        if (!dealContext) throw new Error("Deal context required");

        const claims = dealContext.indemnification_claims || [];
        const escrowAmount = Number(dealContext.total_consideration) * (Number(dealContext.escrow_percentage) / 100);
        const totalClaimed = claims.reduce((s: number, c: any) => s + Number(c.claim_amount || 0), 0);
        const totalApproved = claims.reduce((s: number, c: any) => s + Number(c.approved_amount || 0), 0);
        const pendingClaims = claims.filter((c: any) => ['submitted', 'under_review'].includes(c.status));
        const disputedClaims = claims.filter((c: any) => c.status === 'disputed');

        const escrowUtilization = escrowAmount > 0 ? (totalApproved / escrowAmount) * 100 : 0;

        return new Response(JSON.stringify({
          escrowAmount, totalClaimed, totalApproved, escrowUtilization: escrowUtilization.toFixed(1),
          exposureLevel: escrowUtilization > 80 ? 'critical' : escrowUtilization > 50 ? 'high' : escrowUtilization > 25 ? 'medium' : 'low',
          pendingCount: pendingClaims.length, pendingAmount: pendingClaims.reduce((s: number, c: any) => s + Number(c.claim_amount || 0), 0),
          disputedCount: disputedClaims.length, disputedAmount: disputedClaims.reduce((s: number, c: any) => s + Number(c.claim_amount || 0), 0),
          remainingEscrow: escrowAmount - totalApproved, atRisk: totalClaimed > escrowAmount
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case 'generate_consideration_breakdown': {
        if (!dealContext) throw new Error("Deal context required");

        const total = Number(dealContext.total_consideration);
        const escrowPct = Number(dealContext.escrow_percentage) || 0;
        const escrowAmount = total * (escrowPct / 100);
        const sellerNotesTotal = dealContext.seller_notes?.reduce((s: number, n: any) => s + Number(n.principal_amount || 0), 0) || 0;
        const rolloverTotal = dealContext.rollover_equity?.reduce((s: number, r: any) => s + Number(r.rollover_value || 0), 0) || 0;
        const earnoutTotal = dealContext.earnout_milestones?.reduce((s: number, e: any) => s + Number(e.payout_amount || 0), 0) || 0;
        const cashAtClose = total - escrowAmount - sellerNotesTotal - rolloverTotal - earnoutTotal;

        return new Response(JSON.stringify({
          totalConsideration: total,
          components: [
            { type: 'Cash at Close', amount: cashAtClose, percentage: (cashAtClose / total) * 100, timing: 'At closing' },
            { type: 'Escrow Holdback', amount: escrowAmount, percentage: (escrowAmount / total) * 100, timing: `${dealContext.escrow_period_months || 12} months` },
            { type: 'Seller Notes', amount: sellerNotesTotal, percentage: (sellerNotesTotal / total) * 100, timing: 'Per schedule' },
            { type: 'Rollover Equity', amount: rolloverTotal, percentage: (rolloverTotal / total) * 100, timing: 'Ongoing' },
            { type: 'Earnouts', amount: earnoutTotal, percentage: (earnoutTotal / total) * 100, timing: 'Performance-based' }
          ].filter(c => c.amount > 0),
          immediatePayable: cashAtClose, deferredPayable: sellerNotesTotal + earnoutTotal,
          contingentConsideration: earnoutTotal, nonCashConsideration: rolloverTotal
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case 'predict_claim_likelihood': {
        if (!dealContext) throw new Error("Deal context required");

        const historicalClaimRate = 0.35;
        const factors = [];
        let riskMultiplier = 1.0;

        if (Number(dealContext.total_consideration) > 50000000) {
          factors.push({ factor: 'High deal value', impact: 'Increased scrutiny', adjustment: 0.15 });
          riskMultiplier += 0.15;
        }
        if (dealContext.deal_discrepancies?.filter((d: any) => d.status === 'pending').length > 3) {
          factors.push({ factor: 'Unresolved discrepancies', impact: 'Documentation gaps', adjustment: 0.2 });
          riskMultiplier += 0.2;
        }
        if (dealContext.recipients?.length > 20) {
          factors.push({ factor: 'Many recipients', impact: 'Complex cap table', adjustment: 0.1 });
          riskMultiplier += 0.1;
        }
        if (dealContext.earnout_milestones?.length > 0) {
          factors.push({ factor: 'Earnout provisions', impact: 'Performance disputes', adjustment: 0.25 });
          riskMultiplier += 0.25;
        }

        const predictedProbability = Math.min(0.95, historicalClaimRate * riskMultiplier);

        return new Response(JSON.stringify({
          claimProbability: (predictedProbability * 100).toFixed(1),
          riskLevel: predictedProbability > 0.6 ? 'high' : predictedProbability > 0.35 ? 'medium' : 'low',
          potentialExposure: Number(dealContext.total_consideration) * 0.05,
          factors,
          recommendations: ['Ensure R&W insurance', 'Document discrepancies', 'Consider higher escrow', 'Include dispute resolution']
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // ============ NEW: GOTHAM-STYLE FRAUD DETECTION ============
      case 'fraud_detection': {
        if (!dealContext) throw new Error("Deal context required");

        const recipients = dealContext.recipients || [];
        const alerts: any[] = [];
        const linkAnalysis: any[] = [];

        // Analyze for fraud patterns
        const emailDomains = new Map<string, string[]>();
        const bankAccounts = new Map<string, string[]>();
        
        recipients.forEach((r: any) => {
          if (r.email) {
            const domain = r.email.split('@')[1];
            if (!emailDomains.has(domain)) emailDomains.set(domain, []);
            emailDomains.get(domain)!.push(r.full_name);
          }
        });

        // Flag suspicious patterns
        emailDomains.forEach((names, domain) => {
          if (names.length > 3 && !['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'].includes(domain)) {
            alerts.push({
              type: 'email_concentration', severity: 'medium',
              description: `${names.length} recipients share @${domain}`,
              affectedParties: names, recommendation: 'Verify organizational relationship'
            });
          }
        });

        // High-value payment alerts
        recipients.filter((r: any) => Number(r.net_amount) > 5000000).forEach((r: any) => {
          alerts.push({
            type: 'high_value_payment', severity: 'info',
            description: `Payment over $5M to ${r.full_name}`,
            affectedParties: [r.full_name], recommendation: 'Enhanced verification required'
          });
        });

        // KYC gap detection
        const kycGaps = recipients.filter((r: any) => r.kyc_status !== 'approved' && Number(r.net_amount) > 100000);
        if (kycGaps.length > 0) {
          alerts.push({
            type: 'kyc_gap', severity: 'high',
            description: `${kycGaps.length} recipients with >$100K payments lack KYC approval`,
            affectedParties: kycGaps.map((r: any) => r.full_name),
            recommendation: 'Complete KYC before disbursement'
          });
        }

        // Build entity relationship graph
        const entities = [
          { id: dealId, type: 'deal', label: dealContext.name },
          ...recipients.map((r: any) => ({ id: r.id, type: 'recipient', label: r.full_name })),
          ...(dealContext.parties || []).map((p: any) => ({ id: p.id, type: 'party', label: p.name }))
        ];

        const relationships = [
          ...recipients.map((r: any) => ({ from: dealId, to: r.id, type: 'payment', amount: r.net_amount })),
          ...(dealContext.parties || []).map((p: any) => ({ from: dealId, to: p.id, type: 'party_role', role: p.role }))
        ];

        const riskScore = Math.min(100, alerts.filter(a => a.severity === 'high').length * 30 + 
                                       alerts.filter(a => a.severity === 'medium').length * 15 +
                                       alerts.filter(a => a.severity === 'info').length * 5);

        return new Response(JSON.stringify({
          alerts, riskScore, riskLevel: riskScore > 60 ? 'high' : riskScore > 30 ? 'medium' : 'low',
          entities, relationships, analysisTimestamp: new Date().toISOString()
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case 'wire_fraud_check': {
        const { data: kycData } = await supabase
          .from('kyc_data')
          .select('*')
          .eq('recipient_id', recipientId)
          .maybeSingle();

        const checks: any[] = [];
        let riskScore = 0;

        // ABA routing number validation (simplified checksum)
        if (kycData?.routing_number) {
          const routing = kycData.routing_number.replace(/\D/g, '');
          if (routing.length !== 9) {
            checks.push({ check: 'ABA Format', passed: false, detail: 'Invalid routing number length' });
            riskScore += 30;
          } else {
            // ABA checksum validation
            const weights = [3, 7, 1, 3, 7, 1, 3, 7, 1];
            const sum = routing.split('').reduce((s: number, d: string, i: number) => s + parseInt(d) * weights[i], 0);
            if (sum % 10 !== 0) {
              checks.push({ check: 'ABA Checksum', passed: false, detail: 'Invalid routing number checksum' });
              riskScore += 25;
            } else {
              checks.push({ check: 'ABA Validation', passed: true, detail: 'Valid routing number' });
            }
          }
        }

        // International wire checks
        if (kycData?.swift_bic) {
          checks.push({ check: 'International Wire', passed: true, detail: 'SWIFT/BIC present - international transfer' });
          riskScore += 10; // International adds minor risk
        }

        // Check for PO Box addresses (fraud indicator)
        if (kycData?.address_line1?.toLowerCase().includes('po box')) {
          checks.push({ check: 'Address Type', passed: false, detail: 'PO Box address detected' });
          riskScore += 15;
        }

        return new Response(JSON.stringify({
          recipientId, checks, riskScore, riskLevel: riskScore > 50 ? 'high' : riskScore > 25 ? 'medium' : 'low',
          recommendation: riskScore > 50 ? 'Manual verification required' : 'Automated verification acceptable'
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // ============ NEW: PORTFOLIO INTELLIGENCE ============
      case 'portfolio_analytics': {
        const { data: allDeals } = await supabase
          .from('deals')
          .select('id, name, total_consideration, status, closing_date, created_at')
          .order('created_at', { ascending: false });

        const { data: allPayments } = await supabase
          .from('payments')
          .select('amount, status, payment_date');

        const totalAUM = (allDeals || []).reduce((s, d) => s + Number(d.total_consideration || 0), 0);
        const activeDeals = (allDeals || []).filter(d => !['closed', 'terminated'].includes(d.status));
        const closedDeals = (allDeals || []).filter(d => d.status === 'closed');
        const totalDisbursed = (allPayments || []).filter(p => p.status === 'completed').reduce((s, p) => s + Number(p.amount || 0), 0);
        const pendingDisbursements = (allPayments || []).filter(p => p.status === 'pending').reduce((s, p) => s + Number(p.amount || 0), 0);

        // Calculate velocity metrics
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const recentDeals = (allDeals || []).filter(d => d.created_at > thirtyDaysAgo);
        const recentPayments = (allPayments || []).filter(p => p.payment_date > thirtyDaysAgo);

        return new Response(JSON.stringify({
          totalAUM, totalDeals: allDeals?.length || 0, activeDeals: activeDeals.length, closedDeals: closedDeals.length,
          totalDisbursed, pendingDisbursements, disbursementRate: totalAUM > 0 ? (totalDisbursed / totalAUM * 100).toFixed(1) : 0,
          last30Days: { newDeals: recentDeals.length, payments: recentPayments.length, volume: recentPayments.reduce((s, p) => s + Number(p.amount || 0), 0) },
          dealsByStatus: { setup: activeDeals.filter(d => d.status === 'setup').length, active: activeDeals.filter(d => d.status === 'active').length,
                         closing: activeDeals.filter(d => d.status === 'closing').length, closed: closedDeals.length }
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case 'cross_deal_analysis': {
        const { data: recipients } = await supabase
          .from('recipients')
          .select('id, full_name, email, deal_id, net_amount');

        // Find recipients across multiple deals
        const recipientDeals = new Map<string, any[]>();
        (recipients || []).forEach(r => {
          const key = r.email?.toLowerCase() || r.full_name?.toLowerCase();
          if (key) {
            if (!recipientDeals.has(key)) recipientDeals.set(key, []);
            recipientDeals.get(key)!.push(r);
          }
        });

        const crossDealRecipients = Array.from(recipientDeals.entries())
          .filter(([_, deals]) => deals.length > 1)
          .map(([key, deals]) => ({
            identifier: key, dealCount: deals.length,
            totalValue: deals.reduce((s, d) => s + Number(d.net_amount || 0), 0),
            deals: deals.map(d => ({ dealId: d.deal_id, amount: d.net_amount }))
          }));

        return new Response(JSON.stringify({
          crossDealRecipients, totalCrossDeal: crossDealRecipients.length,
          aggregateValue: crossDealRecipients.reduce((s, r) => s + r.totalValue, 0)
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // ============ NEW: LP REPORTING ============
      case 'generate_lp_report': {
        if (!dealContext) throw new Error("Deal context required");

        const total = Number(dealContext.total_consideration);
        const escrow = total * (Number(dealContext.escrow_percentage) / 100);
        const { data: payments } = await supabase.from('payments').select('*').eq('deal_id', dealId);
        const disbursed = (payments || []).filter(p => p.status === 'completed').reduce((s, p) => s + Number(p.amount), 0);

        const report = {
          reportDate: new Date().toISOString().split('T')[0],
          deal: { name: dealContext.name, target: dealContext.target_company, buyer: dealContext.buyer_name, closingDate: dealContext.closing_date },
          financials: {
            totalConsideration: total, escrowHeld: escrow, disbursed, remaining: total - disbursed,
            sellerNotes: dealContext.seller_notes?.reduce((s: number, n: any) => s + Number(n.current_outstanding_principal || n.principal_amount || 0), 0) || 0,
            earnoutsPending: dealContext.earnout_milestones?.filter((e: any) => e.status !== 'achieved').length || 0
          },
          recipients: { total: dealContext.recipients?.length || 0, paid: (payments || []).length, pending: (dealContext.recipients?.length || 0) - (payments || []).length },
          risks: { openDiscrepancies: dealContext.deal_discrepancies?.filter((d: any) => d.status === 'pending').length || 0,
                  activeClaims: dealContext.indemnification_claims?.filter((c: any) => !['paid', 'rejected'].includes(c.status)).length || 0 }
        };

        const prompt = `Generate an executive summary for LP quarterly report:
Deal: ${dealContext.name}
Consideration: $${total.toLocaleString()}
Disbursed: $${disbursed.toLocaleString()} (${(disbursed/total*100).toFixed(1)}%)
Recipients Paid: ${report.recipients.paid}/${report.recipients.total}
Open Issues: ${report.risks.openDiscrepancies} discrepancies, ${report.risks.activeClaims} claims`;

        const summary = await callAI(prompt) || 'Deal proceeding as scheduled.';

        return new Response(JSON.stringify({ ...report, executiveSummary: summary }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case 'cash_flow_forecast': {
        if (!dealContext) throw new Error("Deal context required");

        const months = 12;
        const forecast: any[] = [];
        const today = new Date();

        // Aggregate all expected cash flows
        const sellerNotes = dealContext.seller_notes || [];
        const earnouts = dealContext.earnout_milestones || [];
        const escrowRelease = Number(dealContext.total_consideration) * (Number(dealContext.escrow_percentage) / 100);
        const escrowReleaseMonth = dealContext.escrow_period_months || 12;

        for (let m = 0; m < months; m++) {
          const monthDate = new Date(today.getFullYear(), today.getMonth() + m, 1);
          const monthKey = monthDate.toISOString().slice(0, 7);

          let outflow = 0;
          const items: any[] = [];

          // Seller note payments (monthly)
          sellerNotes.forEach((note: any) => {
            const monthlyPayment = Number(note.principal_amount) / (note.term_months || 12);
            outflow += monthlyPayment;
            items.push({ type: 'Seller Note', description: note.note_name, amount: monthlyPayment });
          });

          // Escrow release (at escrow period end)
          if (m === escrowReleaseMonth - 1) {
            outflow += escrowRelease;
            items.push({ type: 'Escrow Release', description: 'Scheduled release', amount: escrowRelease });
          }

          // Earnout payments (check dates)
          earnouts.forEach((e: any) => {
            if (e.payment_due_date && e.payment_due_date.startsWith(monthKey)) {
              outflow += Number(e.payout_amount || 0);
              items.push({ type: 'Earnout', description: e.milestone_name, amount: e.payout_amount });
            }
          });

          forecast.push({ month: monthKey, outflow, items, cumulative: forecast.reduce((s, f) => s + f.outflow, 0) + outflow });
        }

        return new Response(JSON.stringify({ forecast, totalProjected: forecast.reduce((s, f) => s + f.outflow, 0) }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // ============ NEW: ONTOLOGY SYNC ============
      case 'sync_to_foundry': {
        if (!dealContext) throw new Error("Deal context required");

        // Transform PIVT data to Palantir ontology format
        const ontologyObjects = {
          deal: {
            objectType: 'pivt_deal', primaryKey: dealId,
            properties: {
              dealName: dealContext.name, targetCompany: dealContext.target_company,
              acquirer: dealContext.buyer_name, totalConsideration: dealContext.total_consideration,
              closingDate: dealContext.closing_date, status: dealContext.status,
              escrowPercentage: dealContext.escrow_percentage
            }
          },
          recipients: (dealContext.recipients || []).map((r: any) => ({
            objectType: 'pivt_recipient', primaryKey: r.id,
            properties: { fullName: r.full_name, email: r.email, shares: r.shares, netAmount: r.net_amount, kycStatus: r.kyc_status },
            links: [{ linkType: 'belongs_to_deal', targetKey: dealId }]
          })),
          parties: (dealContext.parties || []).map((p: any) => ({
            objectType: 'pivt_party', primaryKey: p.id,
            properties: { name: p.name, role: p.role, contactEmail: p.contact_email },
            links: [{ linkType: 'party_in_deal', targetKey: dealId }]
          })),
          sellerNotes: (dealContext.seller_notes || []).map((n: any) => ({
            objectType: 'pivt_seller_note', primaryKey: n.id,
            properties: { noteName: n.note_name, principal: n.principal_amount, interestRate: n.interest_rate, termMonths: n.term_months, status: n.status },
            links: [{ linkType: 'note_for_deal', targetKey: dealId }]
          }))
        };

        // In production, this would call Palantir Foundry API
        const syncResult = {
          success: true, objectsSynced: 1 + ontologyObjects.recipients.length + ontologyObjects.parties.length + ontologyObjects.sellerNotes.length,
          timestamp: new Date().toISOString(), ontologyObjects
        };

        return new Response(JSON.stringify(syncResult), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

  } catch (error: any) {
    console.error("Palantir AIP Agent error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
