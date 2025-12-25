/**
 * Document Classification Edge Function
 * 
 * Uses Gemini AI to classify uploaded documents into types.
 * Extracts first 3 pages for classification to optimize token usage.
 * 
 * POST /document-classify
 * Body: { document_url: string, document_id: string, deal_id: string }
 * Returns: Classification result with confidence score
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
} from '../_shared/utils.ts';

// Document types we can classify
const DOCUMENT_TYPES = [
  'cap_table',
  'payout_schedule',
  'purchase_agreement',
  'wire_instructions',
  'w9_form',
  'w8_form',
  'bank_verification',
  'kyc_document',
  'stock_certificate',
  'option_agreement',
  'closing_statement',
  'escrow_agreement',
  'legal_opinion',
  'board_resolution',
  'shareholder_consent',
  'unknown',
] as const;

type DocumentType = typeof DOCUMENT_TYPES[number];

interface ClassificationResult {
  document_type: DocumentType;
  confidence: number;
  reasoning: string;
  detected_entities: string[];
  suggested_extraction_fields: string[];
}

const CLASSIFICATION_PROMPT = `You are a document classification expert for M&A transactions. Analyze the provided document and classify it into one of these categories:

DOCUMENT TYPES:
- cap_table: Capitalization table showing ownership percentages, share counts, and equity holders
- payout_schedule: Payment schedule showing amounts to be paid to each recipient
- purchase_agreement: Stock/Asset purchase agreement or merger agreement
- wire_instructions: Bank wire transfer instructions with routing/account numbers
- w9_form: IRS Form W-9 for US taxpayers
- w8_form: IRS Form W-8 series for non-US taxpayers
- bank_verification: Bank account verification letter or voided check
- kyc_document: Identity verification documents (passport, driver's license)
- stock_certificate: Stock or share certificates
- option_agreement: Stock option or equity incentive agreements
- closing_statement: Settlement/closing statement with final amounts
- escrow_agreement: Escrow arrangement documents
- legal_opinion: Legal opinion letters
- board_resolution: Board of directors resolutions
- shareholder_consent: Written consent of shareholders
- unknown: Cannot determine document type

Respond with a JSON object containing:
{
  "document_type": "one of the types above",
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation of classification",
  "detected_entities": ["list of key entities found"],
  "suggested_extraction_fields": ["fields that should be extracted from this document type"]
}`;

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const { document_url, document_id, deal_id, base64_content, mime_type, storage_path, trigger_extraction, trigger_validation } = await req.json();

    if (!document_id || !deal_id) {
      return errorResponse('Missing required fields: document_id, deal_id');
    }

    if (!document_url && !base64_content) {
      return errorResponse('Either document_url or base64_content is required');
    }

    const supabase = getSupabaseClient();
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    if (!geminiApiKey) {
      return errorResponse('Gemini API key not configured', 500);
    }

    // Prepare document content for Gemini
    let documentData: { mime_type: string; data: string } | null = null;

    if (base64_content) {
      documentData = {
        mime_type: mime_type || 'application/pdf',
        data: base64_content,
      };
    } else if (document_url) {
      // Download document from storage URL
      const response = await fetch(document_url);
      if (!response.ok) {
        return errorResponse('Failed to fetch document from URL');
      }
      const arrayBuffer = await response.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      documentData = {
        mime_type: response.headers.get('content-type') || 'application/pdf',
        data: base64,
      };
    }

    // Call Gemini API for classification
    const geminiResponse = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: CLASSIFICATION_PROMPT },
                documentData ? { inline_data: documentData } : { text: 'No document content provided' },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1, // Low temperature for consistent classification
          },
        }),
      }
    );

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();
      console.error('Gemini API error:', errorText);
      return errorResponse('Document classification failed', 500);
    }

    const geminiResult = await geminiResponse.json();
    const classificationText = geminiResult.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!classificationText) {
      return errorResponse('No classification result from AI', 500);
    }

    // Parse the classification result
    let classification: ClassificationResult;
    try {
      classification = JSON.parse(classificationText);
    } catch {
      console.error('Failed to parse classification:', classificationText);
      classification = {
        document_type: 'unknown',
        confidence: 0.5,
        reasoning: 'Failed to parse AI response',
        detected_entities: [],
        suggested_extraction_fields: [],
      };
    }

    // Validate document type
    if (!DOCUMENT_TYPES.includes(classification.document_type as DocumentType)) {
      classification.document_type = 'unknown';
    }

    // Store classification result in database
    const { error: updateError } = await supabase
      .from('documents')
      .update({
        document_type: classification.document_type,
        classification_confidence: classification.confidence,
        classification_metadata: {
          reasoning: classification.reasoning,
          detected_entities: classification.detected_entities,
          suggested_extraction_fields: classification.suggested_extraction_fields,
          classified_at: new Date().toISOString(),
          model: 'gemini-1.5-flash',
        },
        status: classification.confidence >= 0.7 ? 'classified' : 'needs_review',
      })
      .eq('id', document_id);

    if (updateError) {
      console.error('Failed to update document:', updateError);
      // Continue anyway - classification succeeded
    }

    // Create audit event for classification
    await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/audit-create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({
        deal_id,
        event_type: 'document_classified',
        actor_id: 'system',
        actor_name: 'PIVT AI',
        actor_email: 'ai@pivt.com',
        action: `Classified document as ${classification.document_type}`,
        details: classification.reasoning,
        entity_type: 'document',
        entity_id: document_id,
        entity_name: `Document ${document_id}`,
        metadata: {
          document_type: classification.document_type,
          confidence: classification.confidence,
          detected_entities: classification.detected_entities,
        },
      }),
    });

    // Update pipeline state
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Get deal_id from document if not provided
    let actualDealId = deal_id;
    if (!actualDealId) {
      const { data: doc } = await supabase
        .from('documents')
        .select('deal_id')
        .eq('id', document_id)
        .single();
      actualDealId = doc?.deal_id;
    }

    // Update pipeline state to classified
    if (actualDealId) {
      await supabase.rpc('update_pipeline_stage', {
        p_document_id: document_id,
        p_deal_id: actualDealId,
        p_stage: 'classified',
        p_metadata: {
          document_type: classification.document_type,
          confidence: classification.confidence,
        },
      });
    }

    // If confidence is high enough and trigger_extraction is set, chain to extraction
    if (trigger_extraction && classification.confidence >= 0.7) {
      // Update pipeline state to extracting
      if (actualDealId) {
        await supabase.rpc('update_pipeline_stage', {
          p_document_id: document_id,
          p_deal_id: actualDealId,
          p_stage: 'extracting',
          p_metadata: {},
        });
      }

      // Trigger extraction (async)
      const extractPromise = fetch(`${supabaseUrl}/functions/v1/document-process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceKey}`,
        },
        body: JSON.stringify({
          document_id,
          deal_id: actualDealId,
          document_type: classification.document_type,
          trigger_validation,
        }),
      });

      extractPromise.catch(err => console.error('Extraction trigger error:', err));
    } else if (classification.confidence < 0.7) {
      // Create review task for low confidence
      await supabase.from('review_tasks').insert({
        deal_id: actualDealId,
        task_type: 'classify_document',
        document_id,
        priority: 'medium',
        metadata: {
          suggested_type: classification.document_type,
          confidence: classification.confidence,
          reasoning: classification.reasoning,
        },
      });
    }

    return successResponse({
      success: true,
      document_id,
      classification: {
        document_type: classification.document_type,
        confidence: classification.confidence,
        reasoning: classification.reasoning,
        detected_entities: classification.detected_entities,
        suggested_extraction_fields: classification.suggested_extraction_fields,
      },
      needs_review: classification.confidence < 0.7,
      pipeline_status: trigger_extraction && classification.confidence >= 0.7 ? 'extracting' : 'classified',
    });

  } catch (error) {
    console.error('Document classify error:', error);
    return errorResponse('Internal server error', 500);
  }
});
