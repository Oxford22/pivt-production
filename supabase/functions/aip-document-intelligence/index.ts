import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ExtractionStrategy {
  name: string;
  description: string;
}

interface FieldExtraction {
  value: any;
  confidence: number;
  extraction_method: string;
  page_number?: number;
  bounding_box?: { x: number; y: number; w: number; h: number };
  alternative_values?: Array<{ value: any; confidence: number }>;
}

interface IntelligenceResult {
  document_id: string;
  document_type: string;
  overall_confidence: number;
  extraction_methods_used: string[];
  field_extractions: Record<string, FieldExtraction>;
  extracted_data: Record<string, any>;
  validation_results: {
    passed: string[];
    failed: string[];
    warnings: string[];
  };
  processing_time_ms: number;
}

const EXTRACTION_STRATEGIES: ExtractionStrategy[] = [
  { name: 'layout_analysis', description: 'Table and grid detection for structured data' },
  { name: 'semantic_nlp', description: 'Natural language understanding for legal terms' },
  { name: 'pattern_matching', description: 'Regex patterns for amounts, dates, routing numbers' },
  { name: 'ocr_enhanced', description: 'OCR for scanned documents with image preprocessing' }
];

// ABA routing number checksum validation
function validateABARoutingNumber(routing: string): boolean {
  if (!routing || routing.length !== 9 || !/^\d{9}$/.test(routing)) return false;
  const digits = routing.split('').map(Number);
  const checksum = (3 * (digits[0] + digits[3] + digits[6]) + 
                   7 * (digits[1] + digits[4] + digits[7]) + 
                   (digits[2] + digits[5] + digits[8])) % 10;
  return checksum === 0;
}

// Validate amounts are consistent
function validateAmountConsistency(data: Record<string, any>): string[] {
  const warnings: string[] = [];
  
  if (data.recipients && Array.isArray(data.recipients)) {
    const totalNet = data.recipients.reduce((sum: number, r: any) => sum + (r.netPayment || 0), 0);
    const totalGross = data.recipients.reduce((sum: number, r: any) => sum + (r.grossAmount || 0), 0);
    
    if (data.purchasePrice && Math.abs(totalGross - data.purchasePrice) > 100) {
      warnings.push(`Total gross (${totalGross}) differs from purchase price (${data.purchasePrice})`);
    }
  }
  
  return warnings;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const { documentId, documentContent, documentType, fileName, dealId, fileType, isBase64, strategies } = await req.json();
    
    if (!documentContent && !documentId) {
      return new Response(
        JSON.stringify({ error: "Document content or document ID required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    console.log(`[AIP Intelligence] Processing document: ${fileName || documentId}`);
    console.log(`[AIP Intelligence] Strategies: ${strategies?.join(', ') || 'all'}`);

    // Multi-strategy extraction prompt
    const systemPrompt = `You are an advanced document intelligence system using multiple extraction strategies.

EXTRACTION STRATEGIES TO APPLY:
1. LAYOUT ANALYSIS: Detect tables, grids, columns. Extract structured data from visual layout.
2. SEMANTIC NLP: Understand legal/financial terminology. Extract meaning from prose.
3. PATTERN MATCHING: Apply regex for: routing numbers (9-digit ABA), amounts ($X,XXX.XX), dates (MM/DD/YYYY), percentages.
4. OCR ENHANCEMENT: For scanned content, apply text recognition with confidence scoring.

FOR EACH EXTRACTED FIELD, PROVIDE:
- The extracted value
- Confidence score (0-100)
- Which extraction strategy was used
- Alternative values if ambiguous (with their confidence scores)
- Page number if applicable

VALIDATION RULES TO CHECK:
- ABA routing numbers: Must be 9 digits with valid checksum
- Account numbers: Typically 8-17 digits
- Amounts: Cross-validate totals vs line items
- Names: Flag potential duplicates or variations
- Dates: Validate logical sequence (signing before closing)

Extract ALL data with maximum accuracy. This data drives real financial transactions.`;

    // Build message content
    let messageContent: any[];
    
    if (isBase64 && (fileType === 'application/pdf' || fileType?.startsWith('image/'))) {
      messageContent = [
        {
          type: "text",
          text: `Apply all extraction strategies to this ${documentType || 'M&A'} document (${fileName}). Provide per-field confidence and method attribution.`
        },
        {
          type: "image_url",
          image_url: {
            url: `data:${fileType};base64,${documentContent}`
          }
        }
      ];
    } else {
      messageContent = [
        {
          type: "text",
          text: `Apply all extraction strategies to this ${documentType || 'M&A'} document (${fileName}):\n\n${documentContent}\n\nProvide per-field confidence and method attribution.`
        }
      ];
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-pro-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: messageContent }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "extract_with_intelligence",
              description: "Multi-strategy intelligent extraction with per-field confidence",
              parameters: {
                type: "object",
                properties: {
                  documentType: {
                    type: "string",
                    enum: ["spa", "payout_schedule", "wire_instructions", "loi", "term_sheet", "cap_table", "closing_statement", "tax_schedule", "escrow_agreement"]
                  },
                  overallConfidence: {
                    type: "number",
                    description: "Overall extraction confidence 0-100"
                  },
                  extractionMethodsUsed: {
                    type: "array",
                    items: { type: "string" }
                  },
                  fieldExtractions: {
                    type: "object",
                    description: "Per-field extractions with confidence and method",
                    additionalProperties: {
                      type: "object",
                      properties: {
                        value: {},
                        confidence: { type: "number" },
                        extraction_method: { type: "string" },
                        page_number: { type: "number" },
                        alternative_values: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              value: {},
                              confidence: { type: "number" }
                            }
                          }
                        }
                      }
                    }
                  },
                  dealMetadata: {
                    type: "object",
                    properties: {
                      dealName: { type: "string" },
                      buyerName: { type: "string" },
                      sellerName: { type: "string" },
                      purchasePrice: { type: "number" },
                      perSharePrice: { type: "number" },
                      closingDate: { type: "string" },
                      escrowPercentage: { type: "number" }
                    }
                  },
                  recipients: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        type: { type: "string" },
                        email: { type: "string" },
                        shares: { type: "number" },
                        grossAmount: { type: "number" },
                        netPayment: { type: "number" },
                        bankName: { type: "string" },
                        routingNumber: { type: "string" },
                        accountNumber: { type: "string" },
                        confidence: { type: "number" }
                      }
                    }
                  },
                  waterfallTiers: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        tierNumber: { type: "number" },
                        category: { type: "string" },
                        totalAmount: { type: "number" },
                        items: { type: "array" }
                      }
                    }
                  },
                  validationIssues: {
                    type: "array",
                    items: { type: "string" }
                  }
                },
                required: ["documentType", "overallConfidence", "extractionMethodsUsed"]
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "extract_with_intelligence" } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[AIP Intelligence] AI error:", response.status, errorText);
      throw new Error(`AI extraction failed: ${response.status}`);
    }

    const aiResponse = await response.json();
    const toolCall = aiResponse.choices?.[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      throw new Error("No structured extraction returned");
    }

    const extraction = JSON.parse(toolCall.function.arguments);
    
    // Post-process validations
    const validationResults = {
      passed: [] as string[],
      failed: [] as string[],
      warnings: [] as string[]
    };

    // Validate routing numbers
    if (extraction.recipients) {
      extraction.recipients.forEach((r: any, idx: number) => {
        if (r.routingNumber) {
          if (validateABARoutingNumber(r.routingNumber)) {
            validationResults.passed.push(`Recipient ${idx + 1} routing number valid`);
          } else {
            validationResults.failed.push(`Recipient ${idx + 1} routing number invalid: ${r.routingNumber}`);
          }
        }
      });
    }

    // Amount consistency checks
    const amountWarnings = validateAmountConsistency(extraction);
    validationResults.warnings.push(...amountWarnings);

    // Build result
    const result: IntelligenceResult = {
      document_id: documentId || 'inline',
      document_type: extraction.documentType,
      overall_confidence: extraction.overallConfidence,
      extraction_methods_used: extraction.extractionMethodsUsed || ['semantic_nlp'],
      field_extractions: extraction.fieldExtractions || {},
      extracted_data: {
        dealMetadata: extraction.dealMetadata,
        recipients: extraction.recipients,
        waterfallTiers: extraction.waterfallTiers
      },
      validation_results: validationResults,
      processing_time_ms: Date.now() - startTime
    };

    // Store intelligence metadata in database if we have a document ID
    if (documentId) {
      await supabase
        .from('deal_documents')
        .update({
          extraction_methods: extraction.extractionMethodsUsed,
          field_confidence_map: extraction.fieldExtractions,
          alternative_extractions: extraction.recipients?.map((r: any) => ({
            name: r.name,
            alternatives: r.alternative_values
          })),
          intelligence_processed_at: new Date().toISOString(),
          extraction_confidence: extraction.overallConfidence,
          extracted_data: result.extracted_data
        })
        .eq('id', documentId);
    }

    console.log(`[AIP Intelligence] Completed in ${result.processing_time_ms}ms with ${result.overall_confidence}% confidence`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("[AIP Intelligence] Error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
