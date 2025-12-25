import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Discrepancy {
  id: string;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  field: string;
  description: string;
  sourceALabel: string;
  sourceAValue: string;
  sourceBLabel: string;
  sourceBValue: string;
  variance?: number;
  variancePercent?: number;
  varianceDescription?: string;
  recipientName?: string;
  recommendation?: string;
  autoResolvable?: boolean;
}

// Generate unique ID
function generateId(): string {
  return `DISC-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Fuzzy string matching using Levenshtein distance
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

function similarityScore(a: string, b: string): number {
  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;
  if (longer.length === 0) return 100;
  return ((longer.length - levenshteinDistance(longer, shorter)) / longer.length) * 100;
}

function normalizeString(s: string): string {
  return s.toLowerCase()
    .replace(/[.,\s]+/g, ' ')
    .replace(/\b(llc|l\.l\.c\.|inc|incorporated|corp|corporation|lp|l\.p\.)\b/gi, '')
    .trim();
}

// Format currency for display
function formatCurrency(amount: number): string {
  if (amount >= 1000000000) {
    return `$${(amount / 1000000000).toFixed(2)}B`;
  } else if (amount >= 1000000) {
    return `$${(amount / 1000000).toFixed(2)}M`;
  } else if (amount >= 1000) {
    return `$${(amount / 1000).toFixed(1)}K`;
  }
  return `$${amount.toFixed(2)}`;
}

// Calculate variance percentage
function calcVariancePercent(a: number, b: number): number {
  if (a === 0 && b === 0) return 0;
  if (a === 0) return 100;
  return Math.abs((b - a) / a) * 100;
}

// Validate ABA routing number
function validateRoutingNumber(routing: string): boolean {
  if (!/^\d{9}$/.test(routing)) return false;
  const digits = routing.split('').map(Number);
  const sum = 3 * (digits[0] + digits[3] + digits[6]) +
              7 * (digits[1] + digits[4] + digits[7]) +
              1 * (digits[2] + digits[5] + digits[8]);
  return sum % 10 === 0;
}

// Detect discrepancies for M&A buy-side deals
function detectMABuysideDiscrepancies(extractions: any[]): Discrepancy[] {
  const discrepancies: Discrepancy[] = [];
  
  // Find deal memo and financial model
  const dealMemo = extractions.find(e => 
    e.documentType === 'deal_memo' || e.documentType === 'ic_memo'
  )?.extractedData;
  
  const financialModel = extractions.find(e => 
    e.documentType === 'financial_model'
  )?.extractedData;

  if (!dealMemo && !financialModel) {
    console.log('No M&A buy-side documents found');
    return discrepancies;
  }

  // 1. EBITDA Mismatch (Critical) - Most common issue
  if (dealMemo?.financials?.ebitdaLTM && financialModel?.financials?.ebitda) {
    const memoEbitda = dealMemo.financials.ebitdaLTM;
    const modelEbitda = financialModel.financials.ebitda;
    const variance = Math.abs(modelEbitda - memoEbitda);
    const variancePercent = calcVariancePercent(memoEbitda, modelEbitda);
    
    if (variancePercent > 5) {
      discrepancies.push({
        id: generateId(),
        type: 'amount_mismatch',
        severity: variancePercent > 20 ? 'critical' : 'high',
        field: 'EBITDA LTM',
        description: `EBITDA mismatch between Deal Memo and Financial Model. This ${variancePercent.toFixed(1)}% variance materially impacts valuation multiples.`,
        sourceALabel: 'Deal Memo',
        sourceAValue: formatCurrency(memoEbitda),
        sourceBLabel: 'Financial Model',
        sourceBValue: formatCurrency(modelEbitda),
        variance,
        variancePercent,
        varianceDescription: `${variancePercent.toFixed(1)}% variance (${formatCurrency(variance)})`,
        recommendation: 'Reconcile EBITDA definition. Check for adjustments, one-time items, or different time periods.'
      });
    }
  }

  // 2. Revenue Mismatch
  if (dealMemo?.financials?.revenueLTM && financialModel?.financials?.revenue) {
    const memoRevenue = dealMemo.financials.revenueLTM;
    const modelRevenue = financialModel.financials.revenue;
    const variancePercent = calcVariancePercent(memoRevenue, modelRevenue);
    
    if (variancePercent > 3) {
      discrepancies.push({
        id: generateId(),
        type: 'amount_mismatch',
        severity: variancePercent > 10 ? 'high' : 'medium',
        field: 'Revenue LTM',
        description: `Revenue figures differ between Deal Memo and Financial Model.`,
        sourceALabel: 'Deal Memo',
        sourceAValue: formatCurrency(memoRevenue),
        sourceBLabel: 'Financial Model',
        sourceBValue: formatCurrency(modelRevenue),
        variancePercent,
        varianceDescription: `${variancePercent.toFixed(1)}% variance`,
        recommendation: 'Verify revenue recognition period and any adjustments.'
      });
    }
  }

  // 3. Valuation Multiple Consistency
  if (dealMemo?.purchasePrice && dealMemo?.financials?.ebitdaLTM) {
    const statedEvEbitda = dealMemo.valuation?.evEbitda;
    const calculatedEvEbitda = dealMemo.purchasePrice / dealMemo.financials.ebitdaLTM;
    
    if (statedEvEbitda && Math.abs(statedEvEbitda - calculatedEvEbitda) > 0.5) {
      discrepancies.push({
        id: generateId(),
        type: 'calculation_error',
        severity: 'medium',
        field: 'EV/EBITDA Multiple',
        description: 'Stated EV/EBITDA multiple does not match calculated value.',
        sourceALabel: 'Stated Multiple',
        sourceAValue: `${statedEvEbitda.toFixed(1)}x`,
        sourceBLabel: 'Calculated (Price ÷ EBITDA)',
        sourceBValue: `${calculatedEvEbitda.toFixed(1)}x`,
        recommendation: 'Verify which EBITDA figure was used for the stated multiple.'
      });
    }
  }

  // 4. DCF vs Purchase Price
  if (dealMemo?.purchasePrice && financialModel?.valuation?.dcfValue) {
    const purchasePrice = dealMemo.purchasePrice;
    const dcfValue = financialModel.valuation.dcfValue;
    const premium = ((purchasePrice - dcfValue) / dcfValue) * 100;
    
    if (Math.abs(premium) > 10) {
      discrepancies.push({
        id: generateId(),
        type: 'valuation_variance',
        severity: premium > 25 ? 'high' : 'medium',
        field: 'Purchase Price vs DCF',
        description: `Purchase price represents a ${premium.toFixed(1)}% ${premium > 0 ? 'premium' : 'discount'} to DCF value.`,
        sourceALabel: 'Purchase Price',
        sourceAValue: formatCurrency(purchasePrice),
        sourceBLabel: 'DCF Implied Value',
        sourceBValue: formatCurrency(dcfValue),
        variancePercent: Math.abs(premium),
        varianceDescription: `${Math.abs(premium).toFixed(1)}% ${premium > 0 ? 'premium' : 'discount'}`,
        recommendation: premium > 0 ? 'Document strategic premium rationale (synergies, competitive dynamics).' : 'Review DCF assumptions or negotiate price.'
      });
    }
  }

  // 5. Synergy Validation
  if (financialModel?.synergies?.totalRunRate && dealMemo?.synergies?.totalRunRate) {
    const memoSynergies = dealMemo.synergies.totalRunRate;
    const modelSynergies = financialModel.synergies.totalRunRate;
    const variancePercent = calcVariancePercent(memoSynergies, modelSynergies);
    
    if (variancePercent > 15) {
      discrepancies.push({
        id: generateId(),
        type: 'amount_mismatch',
        severity: 'medium',
        field: 'Synergy Estimates',
        description: 'Synergy estimates differ between documents.',
        sourceALabel: 'Deal Memo',
        sourceAValue: formatCurrency(memoSynergies),
        sourceBLabel: 'Financial Model',
        sourceBValue: formatCurrency(modelSynergies),
        variancePercent,
        recommendation: 'Align synergy assumptions and timing.'
      });
    }
  }

  // 6. Target Close Date
  if (dealMemo?.targetClose && financialModel?.targetClose) {
    if (dealMemo.targetClose !== financialModel.targetClose) {
      discrepancies.push({
        id: generateId(),
        type: 'date_mismatch',
        severity: 'medium',
        field: 'Target Close Date',
        description: 'Target closing dates do not match across documents.',
        sourceALabel: 'Deal Memo',
        sourceAValue: dealMemo.targetClose,
        sourceBLabel: 'Financial Model',
        sourceBValue: financialModel.targetClose,
        recommendation: 'Align closing date assumptions.'
      });
    }
  }

  // 7. Party Name Consistency
  if (dealMemo?.target && financialModel?.target) {
    const similarity = similarityScore(
      normalizeString(dealMemo.target),
      normalizeString(financialModel.target)
    );
    
    if (similarity < 90 && similarity > 50) {
      discrepancies.push({
        id: generateId(),
        type: 'name_mismatch',
        severity: 'low',
        field: 'Target Company Name',
        description: `Target company name varies between documents (${Math.round(similarity)}% match).`,
        sourceALabel: 'Deal Memo',
        sourceAValue: dealMemo.target,
        sourceBLabel: 'Financial Model',
        sourceBValue: financialModel.target,
        recommendation: 'Verify legal entity name for transaction documents.',
        autoResolvable: true
      });
    }
  }

  return discrepancies;
}

// Detect discrepancies for Private Credit deals
function detectCreditDiscrepancies(extractions: any[]): Discrepancy[] {
  const discrepancies: Discrepancy[] = [];
  
  const termSheet = extractions.find(e => 
    e.documentType === 'term_sheet'
  )?.extractedData;
  
  const creditMemo = extractions.find(e => 
    e.documentType === 'ic_memo' || e.documentType === 'deal_memo'
  )?.extractedData;

  if (!termSheet && !creditMemo) {
    return discrepancies;
  }

  // 1. Facility Amount
  if (termSheet?.facility?.amount && creditMemo?.facility?.amount) {
    if (termSheet.facility.amount !== creditMemo.facility.amount) {
      discrepancies.push({
        id: generateId(),
        type: 'amount_mismatch',
        severity: 'critical',
        field: 'Facility Amount',
        description: 'Total facility amount differs between Term Sheet and IC Memo.',
        sourceALabel: 'Term Sheet',
        sourceAValue: formatCurrency(termSheet.facility.amount),
        sourceBLabel: 'IC Memo',
        sourceBValue: formatCurrency(creditMemo.facility.amount),
        recommendation: 'Reconcile facility structure and confirm final commitment.'
      });
    }
  }

  // 2. Interest Rate
  if (termSheet?.facility?.interestRate && creditMemo?.facility?.interestRate) {
    if (termSheet.facility.interestRate !== creditMemo.facility.interestRate) {
      discrepancies.push({
        id: generateId(),
        type: 'rate_mismatch',
        severity: 'high',
        field: 'Interest Rate',
        description: 'Interest rate terms differ between documents.',
        sourceALabel: 'Term Sheet',
        sourceAValue: termSheet.facility.interestRate,
        sourceBLabel: 'IC Memo',
        sourceBValue: creditMemo.facility.interestRate,
        recommendation: 'Confirm final pricing with credit committee.'
      });
    }
  }

  // 3. Borrower Name
  if (termSheet?.target && creditMemo?.target) {
    const similarity = similarityScore(
      normalizeString(termSheet.target),
      normalizeString(creditMemo.target)
    );
    
    if (similarity < 95 && similarity > 50) {
      discrepancies.push({
        id: generateId(),
        type: 'name_mismatch',
        severity: 'high',
        field: 'Borrower Name',
        description: 'Borrower entity name varies between documents. Wire instructions may fail.',
        sourceALabel: 'Term Sheet',
        sourceAValue: termSheet.target,
        sourceBLabel: 'IC Memo',
        sourceBValue: creditMemo.target,
        recommendation: 'Verify exact legal entity name for funding.'
      });
    }
  }

  return discrepancies;
}

// Detect discrepancies for M&A sell-side (original logic)
function detectSellsideDiscrepancies(extractions: any[]): Discrepancy[] {
  const discrepancies: Discrepancy[] = [];
  
  const spaData = extractions.find(e => e.documentType === 'spa')?.extractedData;
  const payoutData = extractions.find(e => e.documentType === 'payout_schedule')?.extractedData;
  const wireData = extractions.find(e => e.documentType === 'wire_instructions')?.extractedData;

  const payoutRecipients = payoutData?.recipients || [];
  const wireRecipients = wireData?.recipients || [];
  const spaMetadata = spaData?.dealMetadata || spaData || {};

  // 1. Payment Amount Mismatch
  for (const payoutRecip of payoutRecipients) {
    const normalizedPayoutName = normalizeString(payoutRecip.name);
    const matchingWire = wireRecipients.find((w: any) => 
      similarityScore(normalizeString(w.name), normalizedPayoutName) > 85
    );

    if (matchingWire && payoutRecip.netPayment && matchingWire.netPayment) {
      const variance = matchingWire.netPayment - payoutRecip.netPayment;
      if (Math.abs(variance) > 0.01) {
        discrepancies.push({
          id: generateId(),
          type: 'payment_amount_mismatch',
          severity: Math.abs(variance) > 100000 ? 'critical' : 'high',
          field: 'Net Payment',
          description: `Payment amount mismatch for ${payoutRecip.name}`,
          sourceALabel: 'Payout Schedule',
          sourceAValue: formatCurrency(payoutRecip.netPayment),
          sourceBLabel: 'Wire Instructions',
          sourceBValue: formatCurrency(matchingWire.netPayment),
          variance: Math.abs(variance),
          varianceDescription: variance > 0 ? 
            `${formatCurrency(Math.abs(variance))} overpayment` :
            `${formatCurrency(Math.abs(variance))} underpayment`,
          recipientName: payoutRecip.name
        });
      }
    }
  }

  // 2. Name Mismatch
  for (const payoutRecip of payoutRecipients) {
    const normalizedPayoutName = normalizeString(payoutRecip.name);
    for (const wireRecip of wireRecipients) {
      const similarity = similarityScore(normalizeString(wireRecip.name), normalizedPayoutName);
      if (similarity >= 70 && similarity < 95 && payoutRecip.name !== wireRecip.name) {
        discrepancies.push({
          id: generateId(),
          type: 'name_mismatch',
          severity: 'high',
          field: 'Recipient Name',
          description: `Possible name mismatch (${Math.round(similarity)}% similar). Wire may be rejected.`,
          sourceALabel: 'Payout Schedule',
          sourceAValue: payoutRecip.name,
          sourceBLabel: 'Wire Instructions',
          sourceBValue: wireRecip.name,
          recipientName: payoutRecip.name,
          recommendation: 'Verify exact legal name matches bank account name.'
        });
      }
    }
  }

  // 3. Missing Wire Instructions
  for (const payoutRecip of payoutRecipients) {
    const normalizedName = normalizeString(payoutRecip.name);
    const hasWire = wireRecipients.some((w: any) => 
      similarityScore(normalizeString(w.name), normalizedName) > 85
    );
    if (!hasWire && payoutRecip.netPayment && payoutRecip.netPayment > 0) {
      discrepancies.push({
        id: generateId(),
        type: 'missing_recipient',
        severity: 'critical',
        field: 'Wire Instructions',
        description: `${payoutRecip.name} has payment due but no wire instructions.`,
        sourceALabel: 'Payout Schedule',
        sourceAValue: formatCurrency(payoutRecip.netPayment),
        sourceBLabel: 'Wire Instructions',
        sourceBValue: 'NOT FOUND',
        recipientName: payoutRecip.name,
        recommendation: 'Obtain wire instructions before closing.'
      });
    }
  }

  // 4. Invalid Routing Numbers
  for (const wireRecip of wireRecipients) {
    if (wireRecip.routingNumber && !validateRoutingNumber(wireRecip.routingNumber)) {
      discrepancies.push({
        id: generateId(),
        type: 'invalid_bank_details',
        severity: 'critical',
        field: 'Routing Number',
        description: `Invalid ABA routing number for ${wireRecip.name}. Wire will fail.`,
        sourceALabel: 'Routing Number',
        sourceAValue: wireRecip.routingNumber,
        sourceBLabel: 'Checksum Validation',
        sourceBValue: 'FAILED',
        recipientName: wireRecip.name,
        recommendation: 'Verify routing number with recipient bank.'
      });
    }
  }

  // 5. Purchase Price vs Payout Total
  if (spaMetadata.purchasePrice || spaMetadata.totalConsideration) {
    const purchasePrice = spaMetadata.purchasePrice || spaMetadata.totalConsideration;
    const payoutTotal = payoutRecipients.reduce((sum: number, r: any) => sum + (r.grossAmount || r.amount || 0), 0);
    
    if (payoutTotal > 0 && Math.abs(payoutTotal - purchasePrice) > 1) {
      discrepancies.push({
        id: generateId(),
        type: 'purchase_price_mismatch',
        severity: 'critical',
        field: 'Total Consideration',
        description: 'Purchase price does not match payout schedule total.',
        sourceALabel: 'SPA Purchase Price',
        sourceAValue: formatCurrency(purchasePrice),
        sourceBLabel: 'Payout Schedule Total',
        sourceBValue: formatCurrency(payoutTotal),
        variance: Math.abs(purchasePrice - payoutTotal),
        recommendation: 'Reconcile waterfall with purchase price.'
      });
    }
  }

  return discrepancies;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { dealId, extractions } = await req.json();
    
    if (!dealId || !extractions) {
      return new Response(
        JSON.stringify({ error: "Deal ID and extractions are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Analyzing discrepancies for deal ${dealId}`);
    console.log(`Received ${extractions.length} extractions`);

    // Normalize extractions
    const normalizedExtractions = extractions.map((e: any) => ({
      documentType: e.documentType || e.extractedData?.documentType || 'other',
      extractedData: e.extractedData || e,
    }));

    // Log document types for debugging
    const docTypes = normalizedExtractions.map((e: any) => e.documentType);
    console.log('Document types:', docTypes);

    // Detect deal type based on documents
    const hasMABuyside = normalizedExtractions.some((e: any) => 
      ['deal_memo', 'ic_memo', 'financial_model', 'cim'].includes(e.documentType) &&
      (e.extractedData?.dealType === 'ma_buyside' || e.extractedData?.buyer)
    );
    
    const hasCredit = normalizedExtractions.some((e: any) => 
      ['term_sheet', 'credit_agreement'].includes(e.documentType) ||
      e.extractedData?.dealType === 'private_credit' ||
      e.extractedData?.facility
    );
    
    const hasSellside = normalizedExtractions.some((e: any) => 
      ['spa', 'payout_schedule', 'wire_instructions'].includes(e.documentType)
    );

    let discrepancies: Discrepancy[] = [];

    // Run appropriate detection based on deal type
    if (hasMABuyside) {
      console.log('Running M&A buy-side discrepancy detection');
      discrepancies = [...discrepancies, ...detectMABuysideDiscrepancies(normalizedExtractions)];
    }
    
    if (hasCredit) {
      console.log('Running credit discrepancy detection');
      discrepancies = [...discrepancies, ...detectCreditDiscrepancies(normalizedExtractions)];
    }
    
    if (hasSellside) {
      console.log('Running sell-side discrepancy detection');
      discrepancies = [...discrepancies, ...detectSellsideDiscrepancies(normalizedExtractions)];
    }

    // If no specific type detected, try all
    if (!hasMABuyside && !hasCredit && !hasSellside) {
      console.log('No specific deal type detected, running all checks');
      discrepancies = [
        ...detectMABuysideDiscrepancies(normalizedExtractions),
        ...detectCreditDiscrepancies(normalizedExtractions),
        ...detectSellsideDiscrepancies(normalizedExtractions),
      ];
    }

    // Remove duplicates
    const uniqueDiscrepancies = discrepancies.filter((d, index, self) =>
      index === self.findIndex(t => t.field === d.field && t.type === d.type)
    );

    // Calculate summary
    const criticalCount = uniqueDiscrepancies.filter(d => d.severity === 'critical').length;
    const highCount = uniqueDiscrepancies.filter(d => d.severity === 'high').length;
    const mediumCount = uniqueDiscrepancies.filter(d => d.severity === 'medium').length;
    const lowCount = uniqueDiscrepancies.filter(d => d.severity === 'low').length;

    const totalExposure = uniqueDiscrepancies
      .filter(d => d.variance)
      .reduce((sum, d) => sum + (d.variance || 0), 0);

    console.log(`Found ${uniqueDiscrepancies.length} discrepancies. Critical: ${criticalCount}, High: ${highCount}, Medium: ${mediumCount}, Low: ${lowCount}`);

    // Store discrepancies in database if available
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (supabaseUrl && supabaseKey && uniqueDiscrepancies.length > 0) {
      const supabase = createClient(supabaseUrl, supabaseKey);
      
      for (const disc of uniqueDiscrepancies) {
        const { error } = await supabase.from('deal_discrepancies').upsert({
          deal_id: dealId,
          discrepancy_id: disc.id,
          type: disc.type,
          severity: disc.severity,
          field: disc.field,
          description: disc.description,
          source_a_label: disc.sourceALabel,
          source_a_value: disc.sourceAValue,
          source_b_label: disc.sourceBLabel,
          source_b_value: disc.sourceBValue,
          variance: disc.variance,
          variance_percent: disc.variancePercent,
          recommendation: disc.recommendation,
          status: 'pending',
        }, { onConflict: 'discrepancy_id' });
        if (error) console.log('Could not store discrepancy:', error);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        discrepancies: uniqueDiscrepancies,
        summary: {
          total: uniqueDiscrepancies.length,
          critical: criticalCount,
          high: highCount,
          medium: mediumCount,
          low: lowCount,
          totalExposure,
          dealType: hasMABuyside ? 'ma_buyside' : (hasCredit ? 'private_credit' : (hasSellside ? 'ma_sellside' : 'unknown'))
        }
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Discrepancy detection error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
