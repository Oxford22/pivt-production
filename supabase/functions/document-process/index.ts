/**
 * Document Processing Edge Function
 * 
 * Extracts structured data from documents using Lovable AI Gateway.
 * Uses document-type-specific extraction prompts.
 * Calculates per-field confidence scores.
 * 
 * POST /document-process
 * Body: { document_id: string, deal_id: string, document_type?: string }
 * Returns: Extracted data with confidence scores
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
} from '../_shared/utils.ts';

// Extraction schemas for different document types
const EXTRACTION_SCHEMAS: Record<string, object> = {
  cap_table: {
    type: 'object',
    properties: {
      company_name: { type: 'string' },
      as_of_date: { type: 'string' },
      total_shares_outstanding: { type: 'number' },
      shareholders: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            entity_type: { type: 'string', enum: ['individual', 'entity', 'trust'] },
            shares: { type: 'number' },
            share_class: { type: 'string' },
            ownership_percentage: { type: 'number' },
            vested_shares: { type: 'number' },
            unvested_shares: { type: 'number' },
          },
          required: ['name', 'shares'],
        },
      },
    },
    required: ['shareholders'],
  },
  payout_schedule: {
    type: 'object',
    properties: {
      deal_name: { type: 'string' },
      total_consideration: { type: 'number' },
      currency: { type: 'string' },
      recipients: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            gross_amount: { type: 'number' },
            tax_withholding: { type: 'number' },
            escrow_holdback: { type: 'number' },
            net_amount: { type: 'number' },
            payment_type: { type: 'string' },
          },
          required: ['name', 'gross_amount'],
        },
      },
    },
    required: ['recipients'],
  },
  wire_instructions: {
    type: 'object',
    properties: {
      recipient_name: { type: 'string' },
      bank_name: { type: 'string' },
      bank_address: { type: 'string' },
      routing_number: { type: 'string' },
      account_number: { type: 'string' },
      swift_code: { type: 'string' },
      account_type: { type: 'string', enum: ['checking', 'savings'] },
      for_further_credit: { type: 'string' },
      reference: { type: 'string' },
    },
    required: ['bank_name', 'routing_number', 'account_number'],
  },
  w9_form: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      business_name: { type: 'string' },
      tax_classification: { type: 'string' },
      address: { type: 'string' },
      city_state_zip: { type: 'string' },
      tin_type: { type: 'string', enum: ['ssn', 'ein'] },
      tin: { type: 'string' },
      signature_date: { type: 'string' },
    },
    required: ['name', 'tin'],
  },
  credit_agreement: {
    type: 'object',
    properties: {
      borrower_name: { type: 'string' },
      lender_name: { type: 'string' },
      facility_type: { type: 'string' },
      principal_amount: { type: 'number' },
      interest_rate: { type: 'string' },
      maturity_date: { type: 'string' },
      covenants: { type: 'array', items: { type: 'object' } },
    },
    required: ['borrower_name', 'principal_amount'],
  },
  ic_memo: {
    type: 'object',
    properties: {
      deal_name: { type: 'string' },
      borrower_name: { type: 'string' },
      sponsor_name: { type: 'string' },
      sector: { type: 'string' },
      deal_type: { type: 'string' },
      facility_size: { type: 'number' },
      target_close: { type: 'string' },
      key_metrics: { type: 'object' },
      risks: { type: 'array', items: { type: 'string' } },
      recommendation: { type: 'string' },
    },
    required: ['deal_name', 'facility_size'],
  },
  term_sheet: {
    type: 'object',
    properties: {
      deal_name: { type: 'string' },
      borrower: { type: 'string' },
      facility_type: { type: 'string' },
      commitment: { type: 'number' },
      pricing: { type: 'string' },
      maturity: { type: 'string' },
      covenants: { type: 'array', items: { type: 'object' } },
      conditions_precedent: { type: 'array', items: { type: 'string' } },
    },
    required: ['borrower', 'commitment'],
  },
};

const EXTRACTION_PROMPTS: Record<string, string> = {
  cap_table: `Extract all shareholder information from this capitalization table. For each shareholder, extract:
- Full legal name exactly as shown
- Entity type (individual, entity, or trust)
- Number of shares owned
- Share class (Common, Preferred A, etc.)
- Ownership percentage
- Vested and unvested shares if shown

Also extract the company name, as-of date, and total shares outstanding.`,

  payout_schedule: `Extract all payment recipient information from this payout schedule. For each recipient, extract:
- Full legal name exactly as shown
- Gross payment amount
- Tax withholding amount if shown
- Escrow holdback amount if shown
- Net payment amount
- Payment type (cash, stock, etc.)

Also extract the deal name, total consideration, and currency.`,

  wire_instructions: `Extract bank wire transfer instructions from this document:
- Recipient/beneficiary name
- Bank name
- Bank address
- ABA routing number (9 digits)
- Account number
- SWIFT/BIC code if shown
- Account type (checking/savings)
- For further credit instructions if any
- Reference/memo instructions`,

  w9_form: `Extract tax information from this W-9 form:
- Name as shown on tax return
- Business name if different
- Tax classification (individual, C corp, S corp, partnership, LLC, etc.)
- Address
- City, state, ZIP
- TIN type (SSN or EIN)
- Taxpayer Identification Number (mask middle digits)
- Signature date`,

  credit_agreement: `Extract key terms from this credit agreement:
- Borrower name and legal entity
- Lender(s) and agent
- Facility type (revolver, term loan, unitranche, etc.)
- Principal amount / commitment
- Interest rate structure (base rate, spread, floor)
- Maturity date
- Financial covenants (leverage ratio, FCCR, etc.)
- Reporting requirements`,

  ic_memo: `Extract key information from this Investment Committee memo:
- Deal/project name
- Borrower/target company name
- Sponsor name
- Sector/industry
- Deal type (LBO, refinancing, etc.)
- Facility size and structure
- Target close date
- Key financial metrics (revenue, EBITDA, leverage)
- Key risks identified
- Investment recommendation`,

  term_sheet: `Extract key terms from this term sheet:
- Deal name
- Borrower name
- Facility type and structure
- Commitment amount
- Pricing (spread, floor, OID)
- Maturity
- Key covenants
- Conditions precedent`,
};

// Tool definition for structured extraction
const extractionTool = {
  type: "function",
  function: {
    name: "extract_document_data",
    description: "Extract structured data from a document",
    parameters: {
      type: "object",
      properties: {
        documentType: {
          type: "string",
          enum: ["cap_table", "payout_schedule", "wire_instructions", "w9_form", "credit_agreement", "ic_memo", "term_sheet", "loi", "merger_agreement", "other"],
          description: "The type of document being processed"
        },
        extractedData: {
          type: "object",
          description: "The extracted structured data from the document"
        },
        confidence: {
          type: "number",
          description: "Confidence score between 0 and 1"
        },
        extractionNotes: {
          type: "string",
          description: "Notes about extraction quality or items needing review"
        }
      },
      required: ["documentType", "extractedData", "confidence"]
    }
  }
};

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const { document_id, deal_id, document_type, base64_content, mime_type, trigger_validation } = await req.json();

    if (!document_id || !deal_id) {
      return errorResponse('Missing required fields: document_id, deal_id');
    }

    const supabase = getSupabaseClient();
    
    // Use Lovable AI Gateway instead of direct Gemini API
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      return errorResponse('Lovable API key not configured', 500);
    }

    // Get document from database
    const { data: document, error: docError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', document_id)
      .single();

    if (docError || !document) {
      // Try deal_documents table as fallback
      const { data: dealDoc, error: dealDocError } = await supabase
        .from('deal_documents')
        .select('*')
        .eq('id', document_id)
        .single();
      
      if (dealDocError || !dealDoc) {
        return errorResponse('Document not found', 404);
      }
    }

    // Determine document type
    const docType = document_type || document?.document_type || 'other';

    // Get extraction prompt
    const extractionPrompt = EXTRACTION_PROMPTS[docType] || `Extract all relevant information from this document. Identify the document type and extract key data points.`;

    // Prepare document content
    let documentData: { mime_type: string; data: string } | null = null;

    if (base64_content) {
      documentData = {
        mime_type: mime_type || 'application/pdf',
        data: base64_content,
      };
    } else if (document?.storage_path) {
      // Download from Supabase storage
      const { data: fileData, error: downloadError } = await supabase.storage
        .from('documents')
        .download(document.storage_path);

      if (downloadError || !fileData) {
        return errorResponse('Failed to download document from storage');
      }

      const arrayBuffer = await fileData.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      documentData = {
        mime_type: document.mime_type || 'application/pdf',
        data: base64,
      };
    }

    if (!documentData) {
      return errorResponse('No document content available');
    }

    // Build message content with vision support
    const messageContent = [
      {
        type: "text",
        text: `${extractionPrompt}

Analyze this document thoroughly and extract all relevant information. Return structured data using the extract_document_data function.`
      },
      {
        type: "image_url",
        image_url: {
          url: `data:${documentData.mime_type};base64,${documentData.data}`
        }
      }
    ];

    // Call Lovable AI Gateway
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { 
            role: 'system', 
            content: `You are an expert document analyst specializing in M&A transactions, credit agreements, and financial documents. Extract all relevant information with high accuracy.` 
          },
          { role: 'user', content: messageContent }
        ],
        tools: [extractionTool],
        tool_choice: { type: "function", function: { name: "extract_document_data" } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI API error:', response.status, errorText);
      return errorResponse('Document extraction failed', 500);
    }

    const aiResponse = await response.json();
    
    // Extract from tool call
    let extractedData: Record<string, unknown> = {};
    let confidence = 0.5;
    let detectedDocType = docType;

    const toolCall = aiResponse.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      try {
        const parsed = JSON.parse(toolCall.function.arguments);
        extractedData = parsed.extractedData || {};
        confidence = parsed.confidence || 0.5;
        detectedDocType = parsed.documentType || docType;
      } catch (e) {
        console.error('Tool parse error:', e);
      }
    }

    // Calculate confidence scores for each field
    const confidenceScores: Record<string, number> = {};
    const calculateFieldConfidence = (value: unknown, fieldName: string): number => {
      if (value === null || value === undefined || value === '') return 0;
      if (typeof value === 'string' && value.includes('unclear')) return 0.5;
      if (typeof value === 'string' && value.includes('?')) return 0.6;
      if (typeof value === 'number') return 0.95;
      if (typeof value === 'string' && value.length > 0) return 0.85;
      if (Array.isArray(value) && value.length > 0) return 0.9;
      return 0.7;
    };

    for (const [key, value] of Object.entries(extractedData)) {
      confidenceScores[key] = calculateFieldConfidence(value, key);
    }

    // Calculate overall confidence
    const confidenceValues = Object.values(confidenceScores);
    const overallConfidence = confidenceValues.length > 0
      ? Math.min(confidence, confidenceValues.reduce((a, b) => a + b, 0) / confidenceValues.length)
      : confidence;

    // Store extraction result
    const { data: extraction, error: insertError } = await supabase
      .from('document_extractions')
      .insert({
        document_id,
        deal_id,
        document_type: detectedDocType,
        extracted_data: extractedData,
        confidence_scores: confidenceScores,
        overall_confidence: overallConfidence,
        extraction_model: 'lovable-gemini-2.5-flash',
        prompt_version: '2.0',
        status: overallConfidence >= 0.7 ? 'completed' : 'needs_review',
      })
      .select()
      .single();

    if (insertError) {
      console.error('Failed to store extraction:', insertError);
    }

    // Update document status
    await supabase
      .from('deal_documents')
      .update({
        extraction_status: overallConfidence >= 0.7 ? 'completed' : 'needs_review',
        extraction_confidence: overallConfidence,
        extracted_data: extractedData,
        document_type: detectedDocType,
      })
      .eq('id', document_id);

    // Create audit event
    await supabase.from('audit_log').insert({
      deal_id,
      event_type: 'document_processed',
      action: 'extract',
      details: {
        document_id,
        document_type: detectedDocType,
        confidence: overallConfidence,
        fields_extracted: Object.keys(extractedData).length,
      },
    });

    // Trigger cross-validation if requested
    if (trigger_validation) {
      try {
        await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/cross-validate`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ deal_id, trigger_document_id: document_id }),
        });
      } catch (e) {
        console.error('Failed to trigger cross-validation:', e);
      }
    }

    return successResponse({
      success: true,
      extraction_id: extraction?.id,
      document_type: detectedDocType,
      extracted_data: extractedData,
      confidence_scores: confidenceScores,
      overall_confidence: overallConfidence,
      status: overallConfidence >= 0.7 ? 'completed' : 'needs_review',
    });

  } catch (error) {
    console.error('Document processing error:', error);
    return errorResponse(error instanceof Error ? error.message : 'Unknown error', 500);
  }
});
