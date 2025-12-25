import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Parse request body with error handling for large payloads
    let requestBody;
    try {
      const bodyText = await req.text();
      if (!bodyText || bodyText.trim() === '') {
        return new Response(
          JSON.stringify({ error: "Empty request body" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      requestBody = JSON.parse(bodyText);
    } catch (parseError) {
      console.error("JSON parse error:", parseError);
      return new Response(
        JSON.stringify({ 
          error: "Invalid JSON in request body. The file may be too large to process.",
          suggestion: "Try uploading a smaller file or a text-based document."
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { documentContent, documentType, fileName, dealId, fileType, isBase64 } = requestBody;
    
    if (!documentContent || !dealId) {
      return new Response(
        JSON.stringify({ error: "Document content and deal ID are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log(`Processing document: ${fileName} for deal: ${dealId}, type hint: ${documentType}, fileType: ${fileType}`);

    // Comprehensive M&A document extraction prompt
    const systemPrompt = `You are an expert M&A document analyst with deep expertise in parsing legal, financial, and transactional documents. Extract ALL structured data from the provided document with maximum accuracy.

DOCUMENT TYPES & EXTRACTION TARGETS:

1. **Letter of Intent (LOI) / Term Sheet**:
   - Deal name, buyer, seller/target company names
   - Purchase price / enterprise value / equity value
   - Deal structure (stock purchase, asset purchase, merger, carve-out)
   - Exclusivity period (days), due diligence period (days)
   - Breakup/termination fee, reverse breakup fee
   - Key conditions and contingencies (financing, regulatory, shareholder approval)
   - Employee retention terms, management rollover
   - Non-compete period (months), non-solicit period (months)
   - Expected signing date, expected closing date
   - Escrow terms (percentage, period, release conditions)
   - Indemnification caps and baskets
   - R&W insurance provisions
   - Earnout terms and milestones
   - All parties with roles (buyer, seller, counsel, advisors)

2. **Stock Purchase Agreement (SPA) / Merger Agreement / Asset Purchase Agreement**:
   - Deal name, buyer, seller, target company
   - Total consideration (cash, stock, mixed)
   - Per-share price, total shares
   - Escrow percentage, period, release conditions
   - Indemnification: cap (% of purchase price), basket/deductible, survival period
   - R&W insurance: coverage amount, retention, premium allocation
   - Earnout: milestones, measurement periods, maximum payout
   - Closing conditions, MAC clause language
   - Representations and warranties summary
   - Non-compete/non-solicit terms
   - All signing/closing dates
   - All parties with contact information

3. **Payout Schedule / Funds Flow Memo / Closing Statement**:
   - EVERY recipient with complete details:
     - Full legal name, type (individual/institution/entity)
     - Email address if shown
     - Share count, ownership percentage
     - Gross entitlement
     - Deductions breakdown: escrow holdback, expense fund contribution, taxes, fees
     - Net payment amount
   - Waterfall tiers with amounts:
     - Tier 1: Transaction expenses (legal, advisory, accounting)
     - Tier 2: Debt payoff (bank debt, notes, other)
     - Tier 3: Holdbacks (escrow, earnout reserve, adjustment reserves)
     - Tier 4: Equity distribution (preferred, common)
   - Total consideration, total deductions, total net disbursement

4. **Wire Instructions**:
   - Recipient legal name (match to payout schedule)
   - Bank name, bank address
   - ABA routing number (9 digits - validate checksum)
   - Account number
   - Wire amount
   - Reference/memo instructions
   - Beneficiary contact information

5. **Cap Table / Capitalization Table**:
   - All shareholders: name, type, share class
   - Share counts by class (common, preferred series, options, warrants)
   - Ownership percentages (fully diluted vs current)
   - Vesting status for options
   - Conversion ratios for preferred

6. **Tax Schedule / W-9 Summary / Withholding Schedule**:
   - Per-recipient tax withholdings:
     - Federal withholding amount/percentage
     - State withholding amount/percentage
     - FICA/Medicare if applicable
   - W-9/W-8BEN status per recipient
   - Tax ID status (SSN/EIN received, pending, missing)
   - Total withholdings summary

7. **Escrow Agreement**:
   - Escrow amount, escrow percentage
   - Escrow agent details (name, contact)
   - Release conditions and schedule
   - Claims process
   - Interest treatment
   - Termination conditions

8. **Side Letter / Management Carve-out**:
   - Special terms for specific parties
   - Management bonuses, retention payments
   - Modified non-compete terms
   - Consulting arrangements
   - Expense reimbursements

EXTRACTION RULES:
- Extract EVERY piece of information, even if partial
- Convert ALL currency to numbers (strip $, commas, convert "million" to zeros)
- Convert ALL percentages to decimals (15% = 0.15, 2.5% = 0.025)
- Validate routing numbers are exactly 9 digits
- Capture ALL parties with their specific roles
- Note any discrepancies or inconsistencies found
- Flag missing critical information
- Be extremely accurate - this data is used for real wire transfers

Respond with the structured extraction using the extract_document_data tool.`;

    // Build the message content based on file type
    let messageContent: any[];
    
    if (isBase64 && (fileType === 'application/pdf' || fileType?.startsWith('image/'))) {
      // For PDFs and images, use multimodal capabilities
      const mimeType = fileType || 'application/pdf';
      console.log(`Using multimodal extraction for ${mimeType}`);
      
      messageContent = [
        {
          type: "text",
          text: `Analyze this ${documentType || 'M&A closing'} document (${fileName}). Extract all structured data accurately. This is a critical financial document - every recipient, amount, and detail matters for verification.`
        },
        {
          type: "image_url",
          image_url: {
            url: `data:${mimeType};base64,${documentContent}`
          }
        }
      ];
    } else {
      // For text content
      messageContent = [
        {
          type: "text",
          text: `Analyze this ${documentType || 'M&A closing'} document (${fileName}):

${documentContent}

Extract all relevant structured data. Be thorough - every recipient, every payment amount, every detail matters for verification.`
        }
      ];
    }

    // Call Lovable AI with Gemini 3 for extraction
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
              name: "extract_document_data",
              description: "Extract comprehensive structured data from M&A document",
              parameters: {
                type: "object",
                properties: {
                  documentType: {
                    type: "string",
                    enum: ["spa", "payout_schedule", "wire_instructions", "loi", "term_sheet", "cap_table", "closing_statement", "tax_schedule", "escrow_agreement", "indemnification", "side_letter"],
                    description: "The type of document detected"
                  },
                  confidence: {
                    type: "number",
                    description: "Overall confidence score 0-100"
                  },
                  dealMetadata: {
                    type: "object",
                    properties: {
                      dealName: { type: "string" },
                      buyerName: { type: "string" },
                      sellerName: { type: "string" },
                      targetCompany: { type: "string" },
                      purchasePrice: { type: "number" },
                      perSharePrice: { type: "number" },
                      totalShares: { type: "number" },
                      escrowPercentage: { type: "number" },
                      escrowPeriodMonths: { type: "number" },
                      closingDate: { type: "string" },
                      signingDate: { type: "string" },
                      parties: { type: "array", items: { type: "string" } },
                      dealStructure: { type: "string", enum: ["stock_purchase", "asset_purchase", "merger", "carve_out"] },
                      exclusivityPeriod: { type: "number", description: "Exclusivity period in days" },
                      dueDiligencePeriod: { type: "number", description: "Due diligence period in days" },
                      breakupFee: { type: "number" },
                      keyConditions: { type: "array", items: { type: "string" } },
                      employeeRetention: { type: "string" },
                      nonCompetePeriod: { type: "number", description: "Non-compete period in months" },
                      indemnificationCap: { type: "number" },
                      indemnificationBasket: { type: "number" },
                      rwInsurance: { type: "boolean" },
                      earnoutAmount: { type: "number" },
                      earnoutTerms: { type: "string" },
                      legalFees: { type: "number" },
                      advisoryFees: { type: "number" },
                      transactionExpenses: { type: "number" }
                    }
                  },
                  parties: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        role: { type: "string", enum: ["buyer", "seller", "target", "buyer_counsel", "seller_counsel", "escrow_agent", "paying_agent", "accountant", "advisor"] },
                        contactName: { type: "string" },
                        contactEmail: { type: "string" },
                        contactPhone: { type: "string" },
                        address: { type: "string" }
                      },
                      required: ["name", "role"]
                    }
                  },
                  recipients: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        type: { type: "string", enum: ["individual", "institution", "entity"] },
                        email: { type: "string" },
                        shares: { type: "number" },
                        shareClass: { type: "string" },
                        ownershipPercentage: { type: "number" },
                        grossAmount: { type: "number" },
                        escrowHoldback: { type: "number" },
                        expenseFundContribution: { type: "number" },
                        taxWithholding: { type: "number" },
                        federalWithholding: { type: "number" },
                        stateWithholding: { type: "number" },
                        otherDeductions: { type: "number" },
                        deductions: { type: "number" },
                        netPayment: { type: "number" },
                        bankName: { type: "string" },
                        routingNumber: { type: "string" },
                        accountNumber: { type: "string" },
                        w9Status: { type: "string", enum: ["received", "pending", "missing"] }
                      },
                      required: ["name"]
                    }
                  },
                  waterfallTiers: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        tierNumber: { type: "number" },
                        category: { type: "string" },
                        items: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              recipient: { type: "string" },
                              description: { type: "string" },
                              amount: { type: "number" }
                            }
                          }
                        },
                        totalAmount: { type: "number" }
                      }
                    }
                  },
                  financials: {
                    type: "object",
                    properties: {
                      purchasePrice: { type: "number" },
                      escrowAmount: { type: "number" },
                      escrowPercentage: { type: "number" },
                      escrowPeriodMonths: { type: "number" },
                      escrowReleaseConditions: { type: "array", items: { type: "string" } },
                      legalFees: { type: "number" },
                      advisoryFees: { type: "number" },
                      accountingFees: { type: "number" },
                      transactionExpenses: { type: "number" },
                      managementBonuses: { type: "number" },
                      earnoutAmount: { type: "number" },
                      indemnificationCap: { type: "number" },
                      indemnificationBasket: { type: "number" },
                      indemnificationDeductible: { type: "number" },
                      rwInsurancePremium: { type: "number" },
                      breakupFee: { type: "number" },
                      totalTaxWithholdings: { type: "number" }
                    }
                  },
                  timeline: {
                    type: "object",
                    properties: {
                      signingDate: { type: "string" },
                      announcementDate: { type: "string" },
                      dueDiligenceStart: { type: "string" },
                      dueDiligenceEnd: { type: "string" },
                      exclusivityStart: { type: "string" },
                      exclusivityEnd: { type: "string" },
                      regulatoryFilingDate: { type: "string" },
                      shareholderApprovalDate: { type: "string" },
                      expectedClosingDate: { type: "string" },
                      actualClosingDate: { type: "string" },
                      escrowReleaseDate: { type: "string" },
                      firstClosingDate: { type: "string" },
                      secondClosingDate: { type: "string" }
                    }
                  },
                  conditions: {
                    type: "object",
                    properties: {
                      keyConditions: { type: "array", items: { type: "string" } },
                      closingConditions: { type: "array", items: { type: "string" } },
                      materialAdverseChangeClause: { type: "string" },
                      nonCompetePeriodMonths: { type: "number" },
                      nonSolicitPeriodMonths: { type: "number" },
                      employeeRetentionTerms: { type: "string" },
                      governingLaw: { type: "string" },
                      disputeResolution: { type: "string" }
                    }
                  },
                  earnoutMilestones: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        description: { type: "string" },
                        targetAmount: { type: "number" },
                        payoutAmount: { type: "number" },
                        measurementDate: { type: "string" }
                      }
                    }
                  }
                },
                required: ["documentType", "confidence"]
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "extract_document_data" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits required. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI extraction failed: ${response.status}`);
    }

    const aiResponse = await response.json();
    const toolCall = aiResponse.choices?.[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      // Try to parse from content if no tool call
      const content = aiResponse.choices?.[0]?.message?.content;
      console.log("No tool call, trying to parse from content");
      throw new Error("AI did not return structured extraction. The document may be unreadable or in an unsupported format.");
    }

    const extraction = JSON.parse(toolCall.function.arguments);
    
    // Count extracted fields comprehensively
    let fieldsExtracted = 0;
    const countFields = (obj: any): number => {
      if (!obj) return 0;
      if (Array.isArray(obj)) {
        return obj.reduce((sum, item) => sum + countFields(item), 0);
      }
      if (typeof obj === 'object') {
        return Object.keys(obj).filter(k => obj[k] != null).reduce((sum, k) => {
          const val = obj[k];
          if (typeof val === 'object') return sum + 1 + countFields(val);
          return sum + 1;
        }, 0);
      }
      return 1;
    };

    fieldsExtracted = countFields(extraction.dealMetadata) +
      countFields(extraction.recipients) +
      countFields(extraction.waterfallTiers) +
      countFields(extraction.parties) +
      countFields(extraction.financials) +
      countFields(extraction.timeline) +
      countFields(extraction.conditions) +
      countFields(extraction.earnoutMilestones);

    console.log(`Extraction complete. Type: ${extraction.documentType}, Confidence: ${extraction.confidence}%, Fields: ${fieldsExtracted}`);

    // Return the comprehensive extraction result - extractedData at top level for ProcessingStep
    return new Response(
      JSON.stringify({
        success: true,
        documentType: extraction.documentType,
        confidence: extraction.confidence,
        fieldsExtracted,
        recipientCount: extraction.recipients?.length || 0,
        partyCount: extraction.parties?.length || 0,
        extractedData: {
          dealMetadata: extraction.dealMetadata,
          recipients: extraction.recipients,
          waterfallTiers: extraction.waterfallTiers,
          parties: extraction.parties,
          financials: extraction.financials,
          timeline: extraction.timeline,
          conditions: extraction.conditions,
          earnoutMilestones: extraction.earnoutMilestones
        }
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Document processing error:", error);
    
    // Check for specific error types
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    const isParseError = errorMessage.includes("unreadable") || errorMessage.includes("unsupported");
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        isParseError,
        suggestion: isParseError 
          ? "Please ensure this is a text-based PDF, not a scanned image. You can also try uploading in a different format."
          : "Please try again or contact support if the issue persists."
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});