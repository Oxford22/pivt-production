import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ═══════════════════════════════════════════════════════════════════════════════
// DOCUMENT CATEGORIES FOR AUTO-SORTING
// ═══════════════════════════════════════════════════════════════════════════════

type DocumentCategory = 'deal_documents' | 'kyc' | 'waterfall' | 'financial' | 'legal' | 'other';

interface DocumentRouting {
  category: DocumentCategory;
  subcategory: string;
  destination: string; // Page/section to route to
  priority: number; // 1 = highest
}

// Document type to category mapping
const DOCUMENT_ROUTING: Record<string, DocumentRouting> = {
  // Deal Documents
  'closing_statement': { category: 'waterfall', subcategory: 'settlement', destination: '/waterfall', priority: 1 },
  'spa': { category: 'legal', subcategory: 'definitive_agreement', destination: '/deal-management', priority: 2 },
  'qoe_report': { category: 'financial', subcategory: 'due_diligence', destination: '/document-verification', priority: 3 },
  'audited_financials': { category: 'financial', subcategory: 'audited', destination: '/document-verification', priority: 4 },
  'management_financials': { category: 'financial', subcategory: 'unaudited', destination: '/document-verification', priority: 5 },
  'cim': { category: 'deal_documents', subcategory: 'marketing', destination: '/deal-management', priority: 6 },
  'loi': { category: 'deal_documents', subcategory: 'preliminary', destination: '/deal-management', priority: 7 },
  'teaser': { category: 'deal_documents', subcategory: 'marketing', destination: '/deal-management', priority: 8 },
  'financial_model': { category: 'financial', subcategory: 'projections', destination: '/document-verification', priority: 5 },
  
  // KYC Documents
  'kyc_entity_docs': { category: 'kyc', subcategory: 'entity', destination: '/kyc-portal', priority: 1 },
  'kyc_id_verification': { category: 'kyc', subcategory: 'identity', destination: '/kyc-portal', priority: 1 },
  'kyc_beneficial_owner': { category: 'kyc', subcategory: 'beneficial_ownership', destination: '/kyc-portal', priority: 2 },
  'kyc_aml_check': { category: 'kyc', subcategory: 'aml', destination: '/kyc-portal', priority: 2 },
  'kyc_tax_forms': { category: 'kyc', subcategory: 'tax', destination: '/kyc-portal', priority: 3 },
  'kyc_bank_letter': { category: 'kyc', subcategory: 'banking', destination: '/kyc-portal', priority: 3 },
  
  // Waterfall Documents
  'waterfall_schedule': { category: 'waterfall', subcategory: 'distribution', destination: '/waterfall', priority: 1 },
  'waterfall_calculation': { category: 'waterfall', subcategory: 'calculation', destination: '/waterfall', priority: 1 },
  'cap_table': { category: 'waterfall', subcategory: 'ownership', destination: '/waterfall', priority: 2 },
  'wire_instructions': { category: 'waterfall', subcategory: 'payment', destination: '/disbursements', priority: 1 },
  'payment_schedule': { category: 'waterfall', subcategory: 'payment', destination: '/disbursements', priority: 2 },
  
  // Default
  'data_room_other': { category: 'other', subcategory: 'misc', destination: '/document-verification', priority: 9 },
};

// ═══════════════════════════════════════════════════════════════════════════════
// ENHANCED EXTRACTION PROMPT WITH PE METRICS
// ═══════════════════════════════════════════════════════════════════════════════

const FINANCIAL_EXTRACTION_PROMPT = `You are an elite M&A financial analyst with expertise in PE deal evaluation.
Your goal is to achieve 100% accuracy in extracting ALL financial metrics and deal information.

DOCUMENT TYPE: {{document_type}}
DOCUMENT NAME: {{document_name}}
TRUST PRIORITY: {{trust_priority}} (1=highest trust, 9=lowest)

═══════════════════════════════════════════════════════════════════════════════
CRITICAL EXTRACTION RULES - FOLLOW EXACTLY
═══════════════════════════════════════════════════════════════════════════════

1. EXTRACT EVERY SINGLE NUMBER that represents a financial metric
2. DO NOT skip any metrics - even if they seem redundant
3. ALWAYS include the exact text excerpt where you found each metric
4. If a metric appears multiple times (text + table), extract BOTH instances
5. Convert ALL values to raw numbers (e.g., "$5.2M" → 5200000, "8%" → 0.08)
6. NEVER guess or infer values - only extract what is explicitly stated
7. For percentages, store as decimals (e.g., 25% → 0.25)

═══════════════════════════════════════════════════════════════════════════════
PART 1: DEAL METADATA (REQUIRED - Extract ALL that apply)
═══════════════════════════════════════════════════════════════════════════════

Look for and extract:
• deal_name: Project code name (e.g., "Project GEMINI", "Project Atlas")
• target_company: Company being acquired/invested in
• buyer_name: Acquiring company, investor, or lender
• sponsor_name: PE sponsor, financial sponsor, or fund name
• closing_date: Expected or actual closing date (YYYY-MM-DD format)
• signing_date: Date agreement was signed
• deal_structure: "stock_purchase" | "asset_purchase" | "merger" | "credit_facility" | "mezzanine" | "unitranche"
• transaction_type: "M&A" | "Private Credit" | "LBO" | "Growth Equity" | "Recapitalization" | "Add-on"
• industry: Target company's industry/sector
• deal_description: 1-2 sentence summary of the transaction

═══════════════════════════════════════════════════════════════════════════════
PART 2: PE-CRITICAL FINANCIAL METRICS (PRIORITIZE THESE)
═══════════════════════════════════════════════════════════════════════════════

GROWTH METRICS (Critical for PE):
• revenue_growth_yoy: Year-over-year revenue growth rate
• ebitda_growth_yoy: Year-over-year EBITDA growth rate
• arr_growth: Annual recurring revenue growth rate

LEVERAGE METRICS (Critical for PE):
• total_debt_ebitda: Total Debt / EBITDA ratio
• net_debt_ebitda: Net Debt / EBITDA ratio
• interest_coverage: EBITDA / Interest Expense ratio
• cash_interest_ebitda: Cash Interest / EBITDA ratio

REVENUE QUALITY (Huge multiple driver):
• recurring_revenue_mix: ARR / Total Revenue percentage
• nrr: Net Revenue Retention rate
• gross_churn: Annual gross churn rate
• net_churn: Annual net churn rate

MARGIN METRICS:
• gross_margin: Gross Profit / Revenue
• ebitda_margin: EBITDA / Revenue
• net_margin: Net Income / Revenue

CASH FLOW METRICS:
• fcf_conversion: Free Cash Flow / EBITDA
• capex_revenue: CapEx / Revenue ratio

CONCENTRATION METRICS:
• top_customer_concentration: Top customer % of revenue
• top_5_customer_concentration: Top 5 customers % of revenue

UNIT ECONOMICS:
• ltv_cac: Customer Lifetime Value / Customer Acquisition Cost
• cac_payback_months: Months to recover CAC

WORKING CAPITAL:
• dso: Days Sales Outstanding
• dpo: Days Payable Outstanding
• dio: Days Inventory Outstanding

VALUATION:
• ev_ebitda: Enterprise Value / EBITDA multiple
• ev_revenue: Enterprise Value / Revenue multiple
• ev_arr: Enterprise Value / ARR multiple

═══════════════════════════════════════════════════════════════════════════════
PART 3: STANDARD FINANCIAL METRICS
═══════════════════════════════════════════════════════════════════════════════

INCOME STATEMENT:
  revenue, gross_revenue, net_revenue, recurring_revenue, arr, mrr,
  cogs, gross_profit,
  operating_expenses, sga, rd_expense,
  ebitda, adjusted_ebitda, pro_forma_ebitda, run_rate_ebitda,
  ebit, operating_income,
  depreciation, amortization, da,
  interest_expense, interest_income,
  net_income,
  owner_compensation, normalized_owner_comp

BALANCE SHEET:
  total_assets, current_assets, cash, cash_equivalents,
  accounts_receivable, inventory, prepaid_expenses,
  fixed_assets, pp_and_e, intangible_assets, goodwill,
  total_liabilities, current_liabilities,
  accounts_payable, accrued_expenses, deferred_revenue,
  total_debt, senior_debt, subordinated_debt, revolver_balance,
  shareholders_equity, retained_earnings

WORKING CAPITAL:
  net_working_capital, target_nwc, nwc_peg,
  nwc_collar_low, nwc_collar_high,
  closing_nwc, nwc_adjustment

TRANSACTION:
  purchase_price, enterprise_value, equity_value,
  cash_consideration, stock_consideration,
  earnout_potential, earnout_expected, earnout_threshold,
  escrow_amount, indemnity_escrow, adjustment_escrow,
  holdback_amount, seller_note,
  transaction_expenses, seller_transaction_expenses,
  debt_payoff, closing_cash,
  facility_size, commitment_amount, drawn_amount,
  interest_rate, spread, floor_rate,
  upfront_fee, commitment_fee, exit_fee

═══════════════════════════════════════════════════════════════════════════════
PART 4: PARTIES AND RECIPIENTS
═══════════════════════════════════════════════════════════════════════════════

PARTIES: Extract every party with:
• name: Full legal name
• role: "buyer" | "seller" | "target" | "sponsor" | "advisor" | "legal_counsel" | "lender" | "agent" | "escrow_agent"
• entity_type: "Corporation" | "LLC" | "LP" | "LLP" | "Individual" | "Trust"

RECIPIENTS (For closing statements/waterfalls):
• name: Recipient name
• net_payment: Amount to be paid
• ownership_percentage: If applicable
• payment_type: "equity_proceeds" | "debt_payoff" | "escrow" | "expense" | "earnout"

═══════════════════════════════════════════════════════════════════════════════
PART 5: KYC INFORMATION (If document contains KYC data)
═══════════════════════════════════════════════════════════════════════════════

Extract if present:
• entity_name: Legal entity name
• entity_type: Corporation, LLC, LP, Trust, etc.
• jurisdiction: State/country of formation
• formation_date: Date of formation
• tax_id: EIN, SSN, or foreign tax ID (masked)
• beneficial_owners: List of beneficial owners with ownership %
• authorized_signers: List of authorized signers
• bank_name: Bank name for wire instructions
• account_type: Checking, savings, etc.
• routing_number: Bank routing number (masked)
• account_number: Account number (masked)

═══════════════════════════════════════════════════════════════════════════════
CONFIDENCE SCORING - BE PRECISE
═══════════════════════════════════════════════════════════════════════════════

Set confidence = 0.95-1.0 if:
  ✓ Value is clearly stated with explicit label
  ✓ Time period is explicitly stated
  ✓ No ambiguity in the context
  ✓ Value format is standard (e.g., "$5,000,000" or "$5M")

Set confidence = 0.85-0.94 if:
  ✓ Value is clear but period must be inferred
  ✓ Minor ambiguity in label
  ✓ Value appears in a table without explicit header

Set confidence = 0.70-0.84 if:
  ✓ Value requires interpretation
  ✓ Period is unclear
  ✓ Context is somewhat ambiguous

Set confidence < 0.70 if:
  ✓ Value is partially obscured or unclear
  ✓ Significant interpretation required
  ✓ Multiple possible meanings

═══════════════════════════════════════════════════════════════════════════════
FINAL CHECKLIST - VERIFY BEFORE SUBMITTING
═══════════════════════════════════════════════════════════════════════════════

□ Did I extract the deal name and target company?
□ Did I extract ALL revenue figures (historical + projected)?
□ Did I extract ALL EBITDA figures (reported + adjusted)?
□ Did I extract purchase price / enterprise value / equity value?
□ Did I extract working capital targets and adjustments?
□ Did I extract all parties involved?
□ Did I extract growth rates and margins?
□ Did I extract leverage ratios?
□ Did I include exact excerpts for each metric?
□ Did I set appropriate confidence scores?
□ Did I identify KYC information if present?
□ Did I identify waterfall/payment information if present?

Call the extract_deal_data function with ALL findings.`;

// ═══════════════════════════════════════════════════════════════════════════════
// ENHANCED DOCUMENT CLASSIFICATION WITH KYC/WATERFALL
// ═══════════════════════════════════════════════════════════════════════════════

const CLASSIFICATION_PROMPT = `You are an expert at classifying M&A deal documents.
Analyze this document and classify it accurately into one of the following categories.

═══════════════════════════════════════════════════════════════════════════════
DEAL DOCUMENTS
═══════════════════════════════════════════════════════════════════════════════
- 'closing_statement': Final settlement/closing statement with wire amounts
- 'spa': Stock Purchase Agreement, Asset Purchase Agreement, or Merger Agreement
- 'qoe_report': Quality of Earnings report (from accounting firm like Deloitte, EY, KPMG)
- 'audited_financials': CPA-audited financial statements
- 'management_financials': Internal/unaudited financial statements
- 'cim': Confidential Information Memorandum (marketing/teaser document)
- 'loi': Letter of Intent, Term Sheet, or Indication of Interest
- 'teaser': Executive summary or one-pager
- 'financial_model': Excel model with projections

═══════════════════════════════════════════════════════════════════════════════
KYC DOCUMENTS (Route to KYC Portal)
═══════════════════════════════════════════════════════════════════════════════
- 'kyc_entity_docs': Certificate of Formation, Articles of Incorporation, Operating Agreement
- 'kyc_id_verification': Passport, Driver's License, Government ID
- 'kyc_beneficial_owner': Beneficial Ownership Declaration, UBO forms
- 'kyc_aml_check': AML/KYC questionnaire, sanctions screening results
- 'kyc_tax_forms': W-9, W-8BEN, tax certificates
- 'kyc_bank_letter': Bank reference letter, account verification

═══════════════════════════════════════════════════════════════════════════════
WATERFALL DOCUMENTS (Route to Waterfall/Disbursements)
═══════════════════════════════════════════════════════════════════════════════
- 'waterfall_schedule': Distribution waterfall, payment priority schedule
- 'waterfall_calculation': Waterfall calculation spreadsheet
- 'cap_table': Capitalization table, ownership schedule
- 'wire_instructions': Wire transfer instructions, bank details
- 'payment_schedule': Payment schedule, disbursement timeline

═══════════════════════════════════════════════════════════════════════════════
OTHER
═══════════════════════════════════════════════════════════════════════════════
- 'data_room_other': Other supporting document

═══════════════════════════════════════════════════════════════════════════════
CLASSIFICATION SIGNALS
═══════════════════════════════════════════════════════════════════════════════

KYC SIGNALS:
• "Certificate of Formation", "Articles of Incorporation" → kyc_entity_docs
• Passport scan, driver's license, photo ID → kyc_id_verification
• "Beneficial Owner", "UBO", "25% or more" → kyc_beneficial_owner
• "W-9", "W-8BEN", "Tax Identification" → kyc_tax_forms
• "AML", "KYC Questionnaire", "Sanctions" → kyc_aml_check
• Bank letterhead, account verification → kyc_bank_letter

WATERFALL SIGNALS:
• "Distribution Waterfall", "Payment Priority" → waterfall_schedule
• "Cap Table", "Ownership Schedule", "Equity Holders" → cap_table
• "Wire Instructions", "Bank Details", "ABA Number" → wire_instructions
• "Payment Schedule", "Disbursement" → payment_schedule

DEAL DOCUMENT SIGNALS:
• QoE: "Quality of Earnings" in title, accounting firm letterhead, adjustment tables
• SPA: "STOCK PURCHASE AGREEMENT" or "ASSET PURCHASE AGREEMENT" in title
• CIM: "CONFIDENTIAL" watermarks, executive summary, investment highlights
• LOI/Term Sheet: "Letter of Intent", "Term Sheet", "Indicative Terms"
• Closing Statement: "Settlement Statement", "Closing Statement", wire instructions

Be confident in your classification. Set confidence >= 0.90 for clear document types.
Also indicate the routing destination for the document.`;

// Map document types to trust priority
function getDocumentTrustPriority(docType: string): number {
  const priorityMap: Record<string, number> = {
    'closing_statement': 1,
    'spa': 2,
    'qoe_report': 3,
    'audited_financials': 4,
    'management_financials': 5,
    'financial_model': 5,
    'cim': 6,
    'loi': 7,
    'teaser': 8,
    'waterfall_schedule': 1,
    'waterfall_calculation': 1,
    'cap_table': 2,
    'wire_instructions': 1,
    'payment_schedule': 2,
    'kyc_entity_docs': 3,
    'kyc_id_verification': 3,
    'kyc_beneficial_owner': 3,
    'kyc_aml_check': 4,
    'kyc_tax_forms': 4,
    'kyc_bank_letter': 4,
    'data_room_other': 9,
  };
  return priorityMap[docType] || 9;
}

// Get document routing information
function getDocumentRouting(docType: string): DocumentRouting {
  return DOCUMENT_ROUTING[docType] || DOCUMENT_ROUTING['data_room_other'];
}

// ═══════════════════════════════════════════════════════════════════════════════
// ENHANCED EXTRACTION TOOL WITH KYC AND WATERFALL FIELDS
// ═══════════════════════════════════════════════════════════════════════════════

const dealExtractionTool = {
  type: "function",
  function: {
    name: "extract_deal_data",
    description: "Extract ALL deal metadata, financial metrics, parties, recipients, KYC info, and waterfall data from M&A deal documents. Be thorough - extract every metric found.",
    parameters: {
      type: "object",
      properties: {
        document_type: {
          type: "string",
          enum: [
            // Deal documents
            "closing_statement", "spa", "qoe_report", "audited_financials", 
            "management_financials", "cim", "loi", "teaser", "financial_model",
            // KYC documents
            "kyc_entity_docs", "kyc_id_verification", "kyc_beneficial_owner",
            "kyc_aml_check", "kyc_tax_forms", "kyc_bank_letter",
            // Waterfall documents
            "waterfall_schedule", "waterfall_calculation", "cap_table",
            "wire_instructions", "payment_schedule",
            // Other
            "data_room_other"
          ],
          description: "Type of document being analyzed"
        },
        classification_confidence: {
          type: "number",
          minimum: 0,
          maximum: 1,
          description: "Confidence in document classification (0-1). Set >= 0.90 for clear documents."
        },
        routing: {
          type: "object",
          properties: {
            category: { 
              type: "string", 
              enum: ["deal_documents", "kyc", "waterfall", "financial", "legal", "other"],
              description: "High-level category for routing"
            },
            destination: { 
              type: "string", 
              description: "Recommended page/section to route this document"
            },
            priority: {
              type: "number",
              minimum: 1,
              maximum: 10,
              description: "Processing priority (1=highest)"
            }
          }
        },
        deal_metadata: {
          type: "object",
          properties: {
            deal_name: { type: "string", description: "Project code name or deal name" },
            target_company: { type: "string", description: "Company being acquired/invested in" },
            buyer_name: { type: "string", description: "Acquiring company, investor, or lender" },
            sponsor_name: { type: "string", description: "PE sponsor or financial sponsor" },
            closing_date: { type: "string", description: "Expected/actual closing date (YYYY-MM-DD)" },
            signing_date: { type: "string", description: "Date agreement was signed (YYYY-MM-DD)" },
            deal_structure: { 
              type: "string", 
              enum: ["stock_purchase", "asset_purchase", "merger", "credit_facility", "mezzanine", "unitranche"],
              description: "Type of transaction structure" 
            },
            transaction_type: { 
              type: "string", 
              enum: ["M&A", "Private Credit", "LBO", "Growth Equity", "Recapitalization", "Add-on"],
              description: "Category of transaction" 
            },
            industry: { type: "string", description: "Target company industry/sector" },
            deal_description: { type: "string", description: "Brief description of the transaction" }
          },
          description: "Key deal information"
        },
        kyc_data: {
          type: "object",
          properties: {
            entity_name: { type: "string", description: "Legal entity name" },
            entity_type: { type: "string", description: "Corporation, LLC, LP, Trust, etc." },
            jurisdiction: { type: "string", description: "State/country of formation" },
            formation_date: { type: "string", description: "Date of formation (YYYY-MM-DD)" },
            tax_id_type: { type: "string", enum: ["EIN", "SSN", "ITIN", "Foreign"], description: "Type of tax ID" },
            tax_id_last4: { type: "string", description: "Last 4 digits of tax ID (for verification)" },
            beneficial_owners: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  ownership_percentage: { type: "number" },
                  title: { type: "string" },
                  is_control_person: { type: "boolean" }
                }
              },
              description: "List of beneficial owners (25%+ ownership)"
            },
            authorized_signers: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  title: { type: "string" }
                }
              },
              description: "Authorized signers for the entity"
            },
            bank_info: {
              type: "object",
              properties: {
                bank_name: { type: "string" },
                account_type: { type: "string" },
                routing_last4: { type: "string" },
                account_last4: { type: "string" }
              },
              description: "Banking information (masked)"
            },
            aml_status: { type: "string", enum: ["cleared", "pending", "flagged"], description: "AML check status" },
            kyc_complete: { type: "boolean", description: "Whether KYC is complete" }
          },
          description: "KYC/AML information extracted from document"
        },
        waterfall_data: {
          type: "object",
          properties: {
            total_proceeds: { type: "number", description: "Total proceeds to be distributed" },
            distribution_date: { type: "string", description: "Date of distribution (YYYY-MM-DD)" },
            tiers: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  tier_number: { type: "number" },
                  tier_name: { type: "string" },
                  amount: { type: "number" },
                  percentage: { type: "number" },
                  recipients: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        amount: { type: "number" },
                        percentage: { type: "number" }
                      }
                    }
                  }
                }
              },
              description: "Waterfall distribution tiers"
            },
            cap_table: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  holder_name: { type: "string" },
                  share_class: { type: "string" },
                  shares: { type: "number" },
                  ownership_percentage: { type: "number" },
                  proceeds: { type: "number" }
                }
              },
              description: "Capitalization table entries"
            }
          },
          description: "Waterfall and distribution information"
        },
        parties: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string", description: "Full legal name of party" },
              role: { 
                type: "string", 
                enum: ["buyer", "seller", "target", "sponsor", "advisor", "legal_counsel", "lender", "agent", "escrow_agent", "other"],
                description: "Role in transaction" 
              },
              entity_type: { type: "string", description: "Corporation, LLC, LP, etc." },
              confidence: { type: "number", minimum: 0, maximum: 1 }
            },
            required: ["name", "role"]
          },
          description: "All parties involved in the transaction"
        },
        recipients: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string", description: "Recipient name" },
              net_payment: { type: "number", description: "Amount to be paid" },
              ownership_percentage: { type: "number", description: "Ownership percentage if applicable" },
              payment_type: { 
                type: "string", 
                enum: ["equity_proceeds", "debt_payoff", "escrow", "expense", "earnout", "other"],
                description: "Type of payment" 
              },
              wire_instructions: {
                type: "object",
                properties: {
                  bank_name: { type: "string" },
                  routing_last4: { type: "string" },
                  account_last4: { type: "string" }
                }
              },
              confidence: { type: "number", minimum: 0, maximum: 1 }
            },
            required: ["name", "net_payment"]
          },
          description: "Payment recipients from closing statement or waterfall"
        },
        metrics: {
          type: "array",
          items: {
            type: "object",
            properties: {
              metric_type: { type: "string", description: "Type of metric (e.g., revenue, ebitda, arr)" },
              metric_subtype: { type: "string", description: "Subtype (e.g., adjusted, pro_forma)" },
              value: { type: "number", description: "Raw numeric value" },
              value_low: { type: "number", description: "Low end if range" },
              value_high: { type: "number", description: "High end if range" },
              currency: { type: "string", enum: ["USD", "EUR", "GBP", "CAD"], default: "USD" },
              period_type: { 
                type: "string", 
                enum: ["LTM", "TTM", "FY", "CY", "QTD", "YTD", "STUB", "PRO_FORMA", "PROJECTED"],
                description: "Time period type" 
              },
              period_end_date: { type: "string", description: "Period end date (YYYY-MM-DD)" },
              period_label: { type: "string", description: "Human readable period (e.g., 'FY 2024')" },
              page_number: { type: "integer", description: "Page where metric was found" },
              excerpt: { type: "string", description: "Exact text excerpt containing the metric" },
              table_name: { type: "string", description: "Name of table if from a table" },
              confidence: { type: "number", minimum: 0, maximum: 1 },
              is_adjusted: { type: "boolean", description: "Whether this is an adjusted figure" },
              adjustment_type: { type: "string", enum: ["pro_forma", "normalized", "run_rate", null] },
              notes: { type: "string", description: "Additional context" }
            },
            required: ["metric_type", "value", "confidence"]
          },
          description: "All financial metrics extracted from the document"
        },
        extraction_completeness: {
          type: "object",
          properties: {
            deal_metadata_complete: { type: "boolean" },
            financials_complete: { type: "boolean" },
            parties_complete: { type: "boolean" },
            kyc_complete: { type: "boolean" },
            waterfall_complete: { type: "boolean" },
            overall_confidence: { type: "number", minimum: 0, maximum: 1 },
            missing_fields: { type: "array", items: { type: "string" } },
            notes: { type: "string" }
          },
          description: "Self-assessment of extraction completeness"
        }
      },
      required: ["document_type", "classification_confidence", "metrics", "extraction_completeness"]
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════════════════════════

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { documentText, documentName, documentType: providedType } = await req.json();

    if (!documentText) {
      return new Response(
        JSON.stringify({ error: 'Document text is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get OpenAI API key from environment
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    // Use GPT-4.1-mini for better accuracy (upgrade from gemini-2.5-flash)
    const model = 'gpt-4.1-mini';
    const baseUrl = Deno.env.get('OPENAI_BASE_URL') || 'https://api.openai.com/v1';

    console.log(`Processing document: ${documentName} with model: ${model}`);

    // Truncate document text if too long (max ~100k chars for context)
    const maxChars = 100000;
    const truncatedText = documentText.length > maxChars 
      ? documentText.substring(0, maxChars) + '\n\n[Document truncated due to length...]'
      : documentText;

    // Prepare the extraction prompt
    const prompt = FINANCIAL_EXTRACTION_PROMPT
      .replace('{{document_type}}', providedType || 'unknown')
      .replace('{{document_name}}', documentName || 'unknown')
      .replace('{{trust_priority}}', String(getDocumentTrustPriority(providedType || 'data_room_other')));

    // Make API call with retry logic
    let response;
    let retries = 0;
    const maxRetries = 3;

    while (retries < maxRetries) {
      try {
        response = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: model,
            messages: [
              {
                role: 'system',
                content: prompt + '\n\n' + CLASSIFICATION_PROMPT
              },
              {
                role: 'user',
                content: `Please analyze this document and extract all relevant information:\n\n${truncatedText}`
              }
            ],
            tools: [dealExtractionTool],
            tool_choice: { type: "function", function: { name: "extract_deal_data" } },
            temperature: 0.1, // Low temperature for consistent extraction
            max_tokens: 8000
          })
        });

        if (response.ok) break;
        
        if (response.status === 429) {
          // Rate limited - wait and retry
          const waitTime = Math.pow(2, retries) * 1000;
          console.log(`Rate limited, waiting ${waitTime}ms before retry...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          retries++;
        } else {
          throw new Error(`API error: ${response.status}`);
        }
      } catch (error) {
        console.error(`Attempt ${retries + 1} failed:`, error);
        retries++;
        if (retries >= maxRetries) throw error;
        await new Promise(resolve => setTimeout(resolve, 1000 * retries));
      }
    }

    if (!response || !response.ok) {
      throw new Error('Failed to get response from AI model after retries');
    }

    const data = await response.json();
    
    // Extract the tool call result
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== 'extract_deal_data') {
      throw new Error('No extraction result from AI model');
    }

    const extractedData = JSON.parse(toolCall.function.arguments);

    // Get routing information
    const routing = getDocumentRouting(extractedData.document_type);

    // Build the response
    const result = {
      success: true,
      documentName,
      documentType: extractedData.document_type,
      classification_confidence: extractedData.classification_confidence,
      
      // Routing information for auto-sorting
      routing: {
        category: routing.category,
        subcategory: routing.subcategory,
        destination: routing.destination,
        priority: routing.priority
      },
      
      // Deal metadata
      dealMetadata: extractedData.deal_metadata || {},
      
      // KYC data (if extracted)
      kycData: extractedData.kyc_data || null,
      
      // Waterfall data (if extracted)
      waterfallData: extractedData.waterfall_data || null,
      
      // Parties and recipients
      parties: extractedData.parties || [],
      recipients: extractedData.recipients || [],
      
      // Financial metrics
      metrics: extractedData.metrics || [],
      
      // Summary financials (for quick access)
      financials: {
        revenue: extractedData.metrics?.find((m: any) => m.metric_type === 'revenue')?.value || null,
        ebitda: extractedData.metrics?.find((m: any) => m.metric_type === 'ebitda' || m.metric_type === 'adjusted_ebitda')?.value || null,
        arr: extractedData.metrics?.find((m: any) => m.metric_type === 'arr')?.value || null,
        gross_margin: extractedData.metrics?.find((m: any) => m.metric_type === 'gross_margin')?.value || null,
        ebitda_margin: extractedData.metrics?.find((m: any) => m.metric_type === 'ebitda_margin')?.value || null,
        purchase_price: extractedData.metrics?.find((m: any) => m.metric_type === 'purchase_price')?.value || null,
        enterprise_value: extractedData.metrics?.find((m: any) => m.metric_type === 'enterprise_value')?.value || null,
        equity_value: extractedData.metrics?.find((m: any) => m.metric_type === 'equity_value')?.value || null,
      },
      
      // Extraction quality
      extractionCompleteness: extractedData.extraction_completeness || {},
      fieldsExtracted: extractedData.metrics?.length || 0,
      
      // Aliases for frontend compatibility
      confidence: extractedData.classification_confidence,
      document_type: extractedData.document_type,
    };

    console.log(`Extraction complete: ${result.fieldsExtracted} metrics, ${result.parties?.length || 0} parties, confidence: ${result.classification_confidence}`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Extraction error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        documentType: 'data_room_other',
        classification_confidence: 0,
        routing: {
          category: 'other',
          destination: '/document-verification',
          priority: 9
        },
        metrics: [],
        parties: [],
        recipients: [],
        fieldsExtracted: 0
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
