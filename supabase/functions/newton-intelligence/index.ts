import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, params } = await req.json();
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get auth header for user context
    const authHeader = req.headers.get("Authorization");
    const userSupabase = authHeader 
      ? createClient(supabaseUrl, authHeader.replace("Bearer ", ""))
      : null;

    console.log(`Newton Intelligence: Executing action "${action}"`, params);

    let result: any;

    switch (action) {
      // === DATABASE QUERIES ===
      case "query_deals":
        result = await queryDeals(userSupabase || supabase, params);
        break;
      
      case "query_recipients":
        result = await queryRecipients(userSupabase || supabase, params);
        break;
      
      case "query_payments":
        result = await queryPayments(userSupabase || supabase, params);
        break;
      
      case "query_discrepancies":
        result = await queryDiscrepancies(userSupabase || supabase, params);
        break;
      
      case "get_deal_context":
        result = await getDealContext(userSupabase || supabase, params);
        break;
      
      case "get_platform_stats":
        result = await getPlatformStats(supabase);
        break;

      // === PALANTIR INTELLIGENCE ===
      case "run_fraud_detection":
        result = await runFraudDetection(supabase, params);
        break;
      
      case "generate_deal_memo":
        result = await generateDealMemo(supabase, params);
        break;
      
      case "run_risk_assessment":
        result = await runRiskAssessment(supabase, params);
        break;
      
      case "generate_lp_report":
        result = await generateLPReport(supabase, params);
        break;
      
      case "analyze_cash_flow":
        result = await analyzeCashFlow(supabase, params);
        break;
      
      case "cross_deal_analysis":
        result = await crossDealAnalysis(supabase, params);
        break;

      // === ONTOLOGY OPERATIONS ===
      case "find_connections":
        result = await findConnections(supabase, params);
        break;
      
      case "trace_data_lineage":
        result = await traceDataLineage(supabase, params);
        break;
      
      case "impact_analysis":
        result = await impactAnalysis(supabase, params);
        break;
      
      case "resolve_entity":
        result = await resolveEntity(supabase, params);
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(
      JSON.stringify({ success: true, data: result }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Newton Intelligence error:", error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// === DATABASE QUERY FUNCTIONS ===

async function queryDeals(supabase: any, params: any) {
  let query = supabase
    .from("deals")
    .select(`
      *,
      recipients:recipients(count),
      documents:deal_documents(count),
      discrepancies:deal_discrepancies(count)
    `)
    .order("created_at", { ascending: false });

  if (params?.status) {
    query = query.eq("status", params.status);
  }
  if (params?.limit) {
    query = query.limit(params.limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  
  return {
    deals: data,
    count: data?.length || 0,
    summary: {
      totalValue: data?.reduce((sum: number, d: any) => sum + (d.total_consideration || 0), 0) || 0,
      byStatus: groupBy(data || [], "status"),
    }
  };
}

async function queryRecipients(supabase: any, params: any) {
  let query = supabase
    .from("recipients")
    .select("*, deals(name, status)")
    .order("created_at", { ascending: false });

  if (params?.dealId) {
    query = query.eq("deal_id", params.dealId);
  }
  if (params?.status) {
    query = query.eq("payment_status", params.status);
  }
  if (params?.limit) {
    query = query.limit(params.limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  
  return {
    recipients: data,
    count: data?.length || 0,
    summary: {
      totalAmount: data?.reduce((sum: number, r: any) => sum + (r.net_amount || 0), 0) || 0,
      byPaymentStatus: groupBy(data || [], "payment_status"),
    }
  };
}

async function queryPayments(supabase: any, params: any) {
  let query = supabase
    .from("payments")
    .select("*, recipients(name, email), deals(name)")
    .order("created_at", { ascending: false });

  if (params?.status) {
    query = query.eq("status", params.status);
  }
  if (params?.dealId) {
    query = query.eq("deal_id", params.dealId);
  }
  if (params?.limit) {
    query = query.limit(params.limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  
  return {
    payments: data,
    count: data?.length || 0,
    summary: {
      totalAmount: data?.reduce((sum: number, p: any) => sum + (p.amount || 0), 0) || 0,
      byStatus: groupBy(data || [], "status"),
    }
  };
}

async function queryDiscrepancies(supabase: any, params: any) {
  let query = supabase
    .from("deal_discrepancies")
    .select("*, deals(name)")
    .order("created_at", { ascending: false });

  if (params?.dealId) {
    query = query.eq("deal_id", params.dealId);
  }
  if (params?.status) {
    query = query.eq("status", params.status);
  }
  if (params?.severity) {
    query = query.eq("severity", params.severity);
  }
  if (params?.limit) {
    query = query.limit(params.limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  
  return {
    discrepancies: data,
    count: data?.length || 0,
    summary: {
      bySeverity: groupBy(data || [], "severity"),
      byStatus: groupBy(data || [], "status"),
      totalVariance: data?.reduce((sum: number, d: any) => sum + Math.abs(d.variance || 0), 0) || 0,
    }
  };
}

async function getDealContext(supabase: any, params: any) {
  if (!params?.dealId) throw new Error("dealId required");

  const [dealRes, recipientsRes, docsRes, discrepanciesRes, paymentsRes] = await Promise.all([
    supabase.from("deals").select("*").eq("id", params.dealId).single(),
    supabase.from("recipients").select("*").eq("deal_id", params.dealId),
    supabase.from("deal_documents").select("*").eq("deal_id", params.dealId),
    supabase.from("deal_discrepancies").select("*").eq("deal_id", params.dealId),
    supabase.from("payments").select("*").eq("deal_id", params.dealId),
  ]);

  return {
    deal: dealRes.data,
    recipients: recipientsRes.data || [],
    documents: docsRes.data || [],
    discrepancies: discrepanciesRes.data || [],
    payments: paymentsRes.data || [],
    summary: {
      totalRecipients: recipientsRes.data?.length || 0,
      totalDocuments: docsRes.data?.length || 0,
      pendingDiscrepancies: discrepanciesRes.data?.filter((d: any) => d.status === "pending").length || 0,
      pendingPayments: paymentsRes.data?.filter((p: any) => p.status === "pending").length || 0,
    }
  };
}

async function getPlatformStats(supabase: any) {
  const [deals, recipients, payments, discrepancies] = await Promise.all([
    supabase.from("deals").select("id, total_consideration, status"),
    supabase.from("recipients").select("id, net_amount, payment_status"),
    supabase.from("payments").select("id, amount, status"),
    supabase.from("deal_discrepancies").select("id, severity, status"),
  ]);

  return {
    deals: {
      total: deals.data?.length || 0,
      totalValue: deals.data?.reduce((s: number, d: any) => s + (d.total_consideration || 0), 0) || 0,
      byStatus: groupBy(deals.data || [], "status"),
    },
    recipients: {
      total: recipients.data?.length || 0,
      totalPayout: recipients.data?.reduce((s: number, r: any) => s + (r.net_amount || 0), 0) || 0,
      byPaymentStatus: groupBy(recipients.data || [], "payment_status"),
    },
    payments: {
      total: payments.data?.length || 0,
      totalAmount: payments.data?.reduce((s: number, p: any) => s + (p.amount || 0), 0) || 0,
      byStatus: groupBy(payments.data || [], "status"),
    },
    discrepancies: {
      total: discrepancies.data?.length || 0,
      pending: discrepancies.data?.filter((d: any) => d.status === "pending").length || 0,
      bySeverity: groupBy(discrepancies.data || [], "severity"),
    },
  };
}

// === PALANTIR INTELLIGENCE FUNCTIONS ===

async function runFraudDetection(supabase: any, params: any) {
  const dealId = params?.dealId;
  
  // Get deal context
  const context = dealId ? await getDealContext(supabase, { dealId }) : null;
  
  // Analyze for fraud indicators
  const alerts: any[] = [];
  let riskScore = 0;

  if (context) {
    // Check for unusual patterns
    const recipients = context.recipients || [];
    
    // Check for duplicate bank accounts
    const bankAccounts = recipients.map((r: any) => r.account_number).filter(Boolean);
    const duplicateBanks = bankAccounts.filter((acc: string, i: number) => bankAccounts.indexOf(acc) !== i);
    if (duplicateBanks.length > 0) {
      alerts.push({
        type: "duplicate_bank_account",
        severity: "high",
        description: `${duplicateBanks.length} recipients share the same bank account`,
        affectedRecipients: recipients.filter((r: any) => duplicateBanks.includes(r.account_number)),
      });
      riskScore += 30;
    }

    // Check for high-value single recipient
    const totalAmount = recipients.reduce((s: number, r: any) => s + (r.net_amount || 0), 0);
    const highValueRecipients = recipients.filter((r: any) => (r.net_amount || 0) > totalAmount * 0.5);
    if (highValueRecipients.length > 0) {
      alerts.push({
        type: "concentrated_payout",
        severity: "medium",
        description: `${highValueRecipients.length} recipient(s) receiving more than 50% of total payout`,
        affectedRecipients: highValueRecipients,
      });
      riskScore += 15;
    }

    // Check for missing KYC
    const missingKyc = recipients.filter((r: any) => r.kyc_status !== "verified");
    if (missingKyc.length > 0) {
      alerts.push({
        type: "incomplete_kyc",
        severity: "medium",
        description: `${missingKyc.length} recipients have incomplete KYC verification`,
        affectedRecipients: missingKyc,
      });
      riskScore += 20;
    }
  }

  return {
    riskScore: Math.min(riskScore, 100),
    riskLevel: riskScore >= 50 ? "high" : riskScore >= 25 ? "medium" : "low",
    alerts,
    dealId,
    analyzedAt: new Date().toISOString(),
  };
}

async function generateDealMemo(supabase: any, params: any) {
  const context = params?.dealId ? await getDealContext(supabase, { dealId: params.dealId }) : null;
  
  if (!context?.deal) {
    return { error: "Deal not found" };
  }

  const deal = context.deal;
  const recipients = context.recipients;
  
  return {
    title: `Deal Memo: ${deal.name}`,
    generated: new Date().toISOString(),
    sections: {
      overview: {
        dealName: deal.name,
        targetCompany: deal.target_company,
        buyerName: deal.buyer_name,
        totalConsideration: deal.total_consideration,
        closingDate: deal.closing_date,
        status: deal.status,
      },
      distribution: {
        totalRecipients: recipients.length,
        totalPayout: recipients.reduce((s: number, r: any) => s + (r.net_amount || 0), 0),
        escrowHoldback: deal.escrow_percentage ? `${deal.escrow_percentage}%` : "N/A",
        escrowPeriod: deal.escrow_period_months ? `${deal.escrow_period_months} months` : "N/A",
      },
      compliance: {
        documentsUploaded: context.documents.length,
        discrepanciesFound: context.discrepancies.length,
        pendingDiscrepancies: context.discrepancies.filter((d: any) => d.status === "pending").length,
        paymentsInitiated: context.payments.length,
      },
      riskFactors: await runFraudDetection(supabase, params),
    },
  };
}

async function runRiskAssessment(supabase: any, params: any) {
  const fraudResult = await runFraudDetection(supabase, params);
  const context = params?.dealId ? await getDealContext(supabase, { dealId: params.dealId }) : null;

  const riskCategories = {
    fraud: fraudResult.riskScore,
    compliance: 0,
    operational: 0,
    financial: 0,
  };

  if (context) {
    // Compliance risk based on discrepancies
    const pendingDiscrepancies = context.discrepancies.filter((d: any) => d.status === "pending");
    const criticalDiscrepancies = pendingDiscrepancies.filter((d: any) => d.severity === "critical");
    riskCategories.compliance = Math.min(criticalDiscrepancies.length * 20 + pendingDiscrepancies.length * 5, 100);

    // Operational risk based on missing documents/data
    const missingDocs = 3 - Math.min(context.documents.length, 3); // Expect at least 3 docs
    riskCategories.operational = missingDocs * 15;

    // Financial risk based on amount
    if (context.deal.total_consideration > 100000000) {
      riskCategories.financial = 40;
    } else if (context.deal.total_consideration > 10000000) {
      riskCategories.financial = 20;
    }
  }

  const overallRisk = Math.round(
    (riskCategories.fraud + riskCategories.compliance + riskCategories.operational + riskCategories.financial) / 4
  );

  return {
    overallRisk,
    riskLevel: overallRisk >= 50 ? "high" : overallRisk >= 25 ? "medium" : "low",
    categories: riskCategories,
    alerts: fraudResult.alerts,
    recommendations: generateRecommendations(riskCategories),
    analyzedAt: new Date().toISOString(),
  };
}

function generateRecommendations(riskCategories: any): string[] {
  const recommendations: string[] = [];
  
  if (riskCategories.fraud >= 30) {
    recommendations.push("Review recipient bank account details for potential duplicates");
    recommendations.push("Verify high-value recipient identities with additional documentation");
  }
  if (riskCategories.compliance >= 30) {
    recommendations.push("Resolve critical discrepancies before proceeding with disbursement");
    recommendations.push("Obtain legal sign-off on data inconsistencies");
  }
  if (riskCategories.operational >= 30) {
    recommendations.push("Upload missing deal documents (SPA, Payout Schedule, Wire Instructions)");
  }
  if (riskCategories.financial >= 30) {
    recommendations.push("Implement dual-approval workflow for high-value transactions");
  }
  
  return recommendations;
}

async function generateLPReport(supabase: any, params: any) {
  const context = params?.dealId ? await getDealContext(supabase, { dealId: params.dealId }) : null;
  
  return {
    reportType: "LP Distribution Summary",
    generated: new Date().toISOString(),
    dealId: params?.dealId,
    deal: context?.deal || null,
    distribution: {
      totalRecipients: context?.recipients?.length || 0,
      totalAmount: context?.recipients?.reduce((s: number, r: any) => s + (r.net_amount || 0), 0) || 0,
      byTier: groupBy(context?.recipients || [], "tier"),
    },
    status: {
      completed: context?.payments?.filter((p: any) => p.status === "completed").length || 0,
      pending: context?.payments?.filter((p: any) => p.status === "pending").length || 0,
      failed: context?.payments?.filter((p: any) => p.status === "failed").length || 0,
    },
  };
}

async function analyzeCashFlow(supabase: any, params: any) {
  const context = params?.dealId ? await getDealContext(supabase, { dealId: params.dealId }) : null;
  
  const inflows = context?.deal?.total_consideration || 0;
  const outflows = context?.recipients?.reduce((s: number, r: any) => s + (r.net_amount || 0), 0) || 0;
  
  return {
    dealId: params?.dealId,
    analyzed: new Date().toISOString(),
    summary: {
      totalInflows: inflows,
      totalOutflows: outflows,
      netPosition: inflows - outflows,
      escrowHoldback: inflows * ((context?.deal?.escrow_percentage || 0) / 100),
    },
    projections: {
      immediate: outflows * 0.8, // 80% immediate disbursement
      escrowRelease: inflows * ((context?.deal?.escrow_percentage || 0) / 100),
      earnoutPotential: 0, // Would need earnout data
    },
  };
}

async function crossDealAnalysis(supabase: any, _params: any) {
  const { data: recipients } = await supabase
    .from("recipients")
    .select("*, deals(name, total_consideration)");

  // Group recipients by email to find cross-deal participants
  const byEmail = groupBy(recipients || [], "email");
  const crossDealRecipients = Object.entries(byEmail)
    .filter(([_, recs]: [string, any]) => recs.length > 1)
    .map(([email, recs]: [string, any]) => ({
      email,
      name: recs[0].name,
      dealCount: recs.length,
      totalAmount: recs.reduce((s: number, r: any) => s + (r.net_amount || 0), 0),
      deals: recs.map((r: any) => r.deals?.name).filter(Boolean),
    }));

  return {
    crossDealRecipients,
    totalCrossDeal: crossDealRecipients.length,
    aggregateValue: crossDealRecipients.reduce((s, r) => s + r.totalAmount, 0),
    analyzedAt: new Date().toISOString(),
  };
}

// === ONTOLOGY FUNCTIONS ===

async function findConnections(supabase: any, params: any) {
  const { entityType, entityId } = params;
  
  const { data: relationships } = await supabase
    .from("ontology_relationships")
    .select("*")
    .or(`source_id.eq.${entityId},target_id.eq.${entityId}`);

  return {
    entityType,
    entityId,
    connections: relationships || [],
    connectionCount: relationships?.length || 0,
  };
}

async function traceDataLineage(supabase: any, params: any) {
  const { fieldName, dealId } = params;
  
  const { data: dataPoints } = await supabase
    .from("data_points")
    .select("*, deal_documents(file_name)")
    .eq("deal_id", dealId)
    .eq("field_name", fieldName);

  return {
    field: fieldName,
    sources: dataPoints?.map((dp: any) => ({
      documentName: dp.deal_documents?.file_name,
      value: dp.field_value,
      confidence: dp.extraction_confidence,
      verified: dp.is_verified,
    })) || [],
  };
}

async function impactAnalysis(supabase: any, params: any) {
  const { dealId, field, changeAmount } = params;
  const context = await getDealContext(supabase, { dealId });
  
  if (!context?.deal) return { error: "Deal not found" };

  const currentTotal = context.deal.total_consideration || 0;
  const newTotal = currentTotal + (changeAmount || 0);
  
  const impactedRecipients = context.recipients.map((r: any) => {
    const currentAmount = r.net_amount || 0;
    const proportion = currentTotal > 0 ? currentAmount / currentTotal : 0;
    const newAmount = newTotal * proportion;
    
    return {
      id: r.id,
      name: r.name,
      currentAmount,
      newAmount,
      delta: newAmount - currentAmount,
    };
  });

  return {
    field: field || "total_consideration",
    currentValue: currentTotal,
    proposedValue: newTotal,
    changeAmount,
    impactedRecipients,
    totalDelta: impactedRecipients.reduce((s: number, r: any) => s + r.delta, 0),
  };
}

async function resolveEntity(supabase: any, params: any) {
  const { name1, name2 } = params;
  
  // Simple fuzzy matching
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const n1 = normalize(name1);
  const n2 = normalize(name2);
  
  const similarity = calculateSimilarity(n1, n2);
  
  return {
    name1,
    name2,
    similarity,
    likelyMatch: similarity > 0.85,
    confidence: similarity,
    reasoning: similarity > 0.85 
      ? "Names are highly similar, likely the same entity"
      : similarity > 0.6
        ? "Names have some similarity, manual review recommended"
        : "Names appear to be different entities",
  };
}

// === UTILITY FUNCTIONS ===

function groupBy(arr: any[], key: string): Record<string, any[]> {
  return arr.reduce((acc, item) => {
    const val = item[key] || "unknown";
    acc[val] = acc[val] || [];
    acc[val].push(item);
    return acc;
  }, {});
}

function calculateSimilarity(s1: string, s2: string): number {
  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;
  
  if (longer.length === 0) return 1.0;
  
  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

function levenshteinDistance(s1: string, s2: string): number {
  const costs: number[] = [];
  for (let i = 0; i <= s1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= s2.length; j++) {
      if (i === 0) {
        costs[j] = j;
      } else if (j > 0) {
        let newValue = costs[j - 1];
        if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
          newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
        }
        costs[j - 1] = lastValue;
        lastValue = newValue;
      }
    }
    if (i > 0) costs[s2.length] = lastValue;
  }
  return costs[s2.length];
}
