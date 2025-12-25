import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CovenantTerm {
  covenant_type: string;
  covenant_name: string;
  threshold_type: 'maximum' | 'minimum';
  threshold_value: number;
  threshold_unit: string;
  formula: string;
  test_frequency: string;
  cure_period_days: number | null;
  source_page: number;
  source_section: string;
  source_text: string;
  confidence_score: number;
  confidence_factors: {
    text_clarity: number;
    formula_completeness: number;
    threshold_explicitness: number;
    context_consistency: number;
  };
}

interface ExtractionResult {
  extraction_id?: string;
  borrower_name: string;
  document_type: string;
  overall_confidence: number;
  covenants: CovenantTerm[];
  raw_extraction: any;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { documentContent, documentId, dealId, documentType } = await req.json();

    if (!documentContent) {
      return new Response(
        JSON.stringify({ error: 'Document content is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Extraction prompt for covenant terms with citations
    const extractionPrompt = `You are a credit agreement analyst specializing in covenant extraction. Analyze the following document and extract ALL financial covenants with precise citations.

For each covenant, extract:
1. Covenant Type: leverage, interest_coverage, fixed_charge, liquidity, debt_service, capex, etc.
2. Covenant Name: The formal name as stated in the document
3. Threshold Type: "maximum" or "minimum"
4. Threshold Value: The numeric threshold (e.g., 4.0 for "not to exceed 4.0x")
5. Threshold Unit: "ratio", "currency", "percentage"
6. Formula: The exact calculation formula (e.g., "Total Debt / Adjusted EBITDA")
7. Test Frequency: "quarterly", "monthly", "annually", "semi-annually"
8. Cure Period: Number of days if specified
9. Source Page: Page number where covenant appears
10. Source Section: Section reference (e.g., "Section 7.11(a)")
11. Source Text: EXACT quoted text from document (verbatim, include surrounding context)

Also identify:
- Borrower name
- Document type (Credit Agreement, Amendment, Compliance Certificate, etc.)

Rate confidence (0-100) for each extraction based on:
- text_clarity: How clear and unambiguous the text is
- formula_completeness: Whether full formula components are defined
- threshold_explicitness: How explicitly the threshold is stated
- context_consistency: Whether surrounding context supports interpretation

Document content:
${documentContent}

Respond in this exact JSON format:
{
  "borrower_name": "Company Name",
  "document_type": "Credit Agreement",
  "covenants": [
    {
      "covenant_type": "leverage",
      "covenant_name": "Maximum Total Leverage Ratio",
      "threshold_type": "maximum",
      "threshold_value": 4.0,
      "threshold_unit": "ratio",
      "formula": "Total Debt / Adjusted EBITDA",
      "test_frequency": "quarterly",
      "cure_period_days": 30,
      "source_page": 45,
      "source_section": "Section 7.11(a)",
      "source_text": "The Borrower shall not permit the Total Leverage Ratio, determined as of the last day of each fiscal quarter...",
      "confidence_score": 92,
      "confidence_factors": {
        "text_clarity": 95,
        "formula_completeness": 88,
        "threshold_explicitness": 98,
        "context_consistency": 87
      }
    }
  ]
}`;

    console.log('Calling Lovable AI for covenant extraction...');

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
            content: 'You are an expert credit analyst. Extract covenant terms with precise citations. Always respond with valid JSON only.'
          },
          { role: 'user', content: extractionPrompt }
        ],
        temperature: 0.1, // Low temperature for consistent extraction
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', errorText);
      throw new Error(`AI extraction failed: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in AI response');
    }

    // Parse the JSON response
    let extractionResult: ExtractionResult;
    try {
      // Clean up potential markdown formatting
      const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      extractionResult = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error('Failed to parse AI response:', content);
      throw new Error('Failed to parse extraction result');
    }

    // Calculate overall confidence
    const overallConfidence = extractionResult.covenants.length > 0
      ? extractionResult.covenants.reduce((sum, c) => sum + c.confidence_score, 0) / extractionResult.covenants.length
      : 0;

    // Store in database if dealId provided
    if (dealId) {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      // Create extraction record
      const { data: extraction, error: extractionError } = await supabase
        .from('covenant_extractions')
        .insert({
          deal_id: dealId,
          document_id: documentId || null,
          borrower_name: extractionResult.borrower_name,
          extraction_model: 'google/gemini-2.5-flash',
          overall_confidence: overallConfidence,
          raw_extraction: extractionResult,
          status: 'pending',
        })
        .select()
        .single();

      if (extractionError) {
        console.error('Failed to store extraction:', extractionError);
      } else if (extraction) {
        // Store individual covenant terms
        const termsToInsert = extractionResult.covenants.map(c => ({
          extraction_id: extraction.id,
          covenant_type: c.covenant_type,
          covenant_name: c.covenant_name,
          threshold_type: c.threshold_type,
          threshold_value: c.threshold_value,
          threshold_unit: c.threshold_unit,
          formula: c.formula,
          test_frequency: c.test_frequency,
          cure_period_days: c.cure_period_days,
          source_page: c.source_page,
          source_section: c.source_section,
          source_text: c.source_text,
          confidence_score: c.confidence_score,
          confidence_factors: c.confidence_factors,
        }));

        const { error: termsError } = await supabase
          .from('covenant_terms')
          .insert(termsToInsert);

        if (termsError) {
          console.error('Failed to store terms:', termsError);
        }

        // Create initial approval workflow
        const { error: approvalError } = await supabase
          .from('covenant_approvals')
          .insert({
            extraction_id: extraction.id,
            workflow_status: 'draft',
            current_step: 1,
            total_steps: 3,
          });

        if (approvalError) {
          console.error('Failed to create approval workflow:', approvalError);
        }

        extractionResult.extraction_id = extraction.id;
      }
    }

    console.log(`Extracted ${extractionResult.covenants.length} covenants with ${overallConfidence.toFixed(1)}% confidence`);

    return new Response(
      JSON.stringify({
        success: true,
        data: extractionResult,
        overall_confidence: overallConfidence,
        covenant_count: extractionResult.covenants.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Covenant extraction error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Extraction failed' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
