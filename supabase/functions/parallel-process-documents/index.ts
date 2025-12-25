// =====================================================
// PIVT MUSK-SPEED: Parallel Document Processing
// Target: Process all documents simultaneously
// =====================================================

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DocumentInput {
  id: string;
  name: string;
  type: string;
  content: string; // Base64 or text
  contentType: string;
}

interface ProcessingResult {
  documentId: string;
  documentName: string;
  status: 'success' | 'error';
  classification?: {
    type: string;
    confidence: number;
  };
  extraction?: {
    metrics: any[];
    fieldsExtracted: number;
  };
  processingTimeMs: number;
  error?: string;
}

interface ParallelProcessingResult {
  dealId: string;
  totalDocuments: number;
  successCount: number;
  errorCount: number;
  totalProcessingTimeMs: number;
  averageTimePerDocMs: number;
  results: ProcessingResult[];
  mergedMetrics: any[];
  discrepancies: any[];
}

// Sub-second classification using nano model
async function classifyDocument(content: string, fileName: string): Promise<{ type: string; confidence: number }> {
  const startTime = performance.now();
  
  // Use first 3000 chars for classification (faster)
  const snippet = content.slice(0, 3000);
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4.1-nano', // Fastest model for classification
      messages: [
        {
          role: 'system',
          content: `You are a document classifier for M&A deals. Classify documents into exactly one category.
          
Categories:
- cim: Confidential Information Memorandum
- loi: Letter of Intent / Term Sheet
- spa: Stock/Asset Purchase Agreement
- closing_statement: Closing Statement / Settlement Statement
- waterfall: Waterfall Distribution / Payment Schedule
- kyc_aml: KYC/AML Documents (ID, formation docs, etc.)
- financial_model: Financial Model / Excel Projections
- qoe_report: Quality of Earnings Report
- audited_financials: Audited Financial Statements
- management_financials: Management Prepared Financials
- other: Other document type

Respond with JSON: {"type": "category", "confidence": 0.0-1.0}`
        },
        {
          role: 'user',
          content: `Classify this document (filename: ${fileName}):\n\n${snippet}`
        }
      ],
      max_tokens: 50,
      temperature: 0.1,
    }),
  });

  const data = await response.json();
  const classificationTime = performance.now() - startTime;
  console.log(`Classification took ${classificationTime.toFixed(0)}ms`);
  
  try {
    const result = JSON.parse(data.choices[0].message.content);
    return {
      type: result.type || 'other',
      confidence: result.confidence || 0.5,
    };
  } catch {
    return { type: 'other', confidence: 0.5 };
  }
}

// Full extraction using more capable model
async function extractMetrics(content: string, documentType: string): Promise<any[]> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4.1-mini',
      messages: [
        {
          role: 'system',
          content: `Extract financial metrics from this ${documentType} document. Return JSON array of metrics.
          
Each metric should have:
- metric_type: string (e.g., "revenue", "ebitda", "gross_margin")
- value: number
- unit: string ("USD", "percent", "ratio", "x")
- period_type: string ("annual", "quarterly", "ltm", "ntm")
- period_label: string (e.g., "FY2024", "Q3 2024")
- is_projection: boolean
- confidence: number (0-1)
- excerpt: string (source text snippet)

Focus on PE-critical metrics:
- Revenue, EBITDA, EBITDA Margin
- Revenue Growth, EBITDA Growth
- ARR, Recurring Revenue %
- Gross Margin
- Debt/EBITDA, Interest Coverage
- FCF, FCF Conversion
- Purchase Price, Enterprise Value`
        },
        {
          role: 'user',
          content: content.slice(0, 15000) // Limit content length
        }
      ],
      max_tokens: 4000,
      temperature: 0.1,
    }),
  });

  const data = await response.json();
  
  try {
    const metrics = JSON.parse(data.choices[0].message.content);
    return Array.isArray(metrics) ? metrics : [];
  } catch {
    return [];
  }
}

// Process single document
async function processDocument(doc: DocumentInput): Promise<ProcessingResult> {
  const startTime = performance.now();
  
  try {
    // Step 1: Classify (target: <1 second)
    const classification = await classifyDocument(doc.content, doc.name);
    
    // Step 2: Extract metrics (parallel with classification in future)
    const metrics = await extractMetrics(doc.content, classification.type);
    
    const processingTime = performance.now() - startTime;
    
    return {
      documentId: doc.id,
      documentName: doc.name,
      status: 'success',
      classification,
      extraction: {
        metrics,
        fieldsExtracted: metrics.length,
      },
      processingTimeMs: Math.round(processingTime),
    };
  } catch (error) {
    return {
      documentId: doc.id,
      documentName: doc.name,
      status: 'error',
      processingTimeMs: Math.round(performance.now() - startTime),
      error: error.message,
    };
  }
}

// Merge metrics from multiple documents
function mergeMetrics(results: ProcessingResult[]): any[] {
  const metricMap = new Map<string, any[]>();
  
  for (const result of results) {
    if (result.status === 'success' && result.extraction?.metrics) {
      for (const metric of result.extraction.metrics) {
        const key = `${metric.metric_type}_${metric.period_label || 'current'}`;
        if (!metricMap.has(key)) {
          metricMap.set(key, []);
        }
        metricMap.get(key)!.push({
          ...metric,
          sourceDocument: result.documentName,
          sourceDocumentType: result.classification?.type,
        });
      }
    }
  }
  
  // For each metric, pick the highest confidence value
  const mergedMetrics: any[] = [];
  for (const [key, values] of metricMap) {
    const sorted = values.sort((a, b) => (b.confidence || 0) - (a.confidence || 0));
    mergedMetrics.push({
      ...sorted[0],
      alternateValues: sorted.slice(1),
      hasDiscrepancy: sorted.length > 1 && 
        Math.abs(sorted[0].value - sorted[1].value) / sorted[0].value > 0.05,
    });
  }
  
  return mergedMetrics;
}

// Detect discrepancies
function detectDiscrepancies(mergedMetrics: any[]): any[] {
  return mergedMetrics
    .filter(m => m.hasDiscrepancy)
    .map(m => ({
      metricType: m.metric_type,
      periodLabel: m.period_label,
      primaryValue: m.value,
      primarySource: m.sourceDocument,
      conflictingValue: m.alternateValues[0].value,
      conflictingSource: m.alternateValues[0].sourceDocument,
      variancePercent: Math.abs(m.value - m.alternateValues[0].value) / m.value,
      severity: Math.abs(m.value - m.alternateValues[0].value) / m.value > 0.1 ? 'high' : 'medium',
    }));
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { dealId, documents } = await req.json() as {
      dealId: string;
      documents: DocumentInput[];
    };

    if (!dealId || !documents || documents.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Missing dealId or documents' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing ${documents.length} documents in parallel for deal ${dealId}`);
    const overallStartTime = performance.now();

    // PARALLEL PROCESSING - All documents at once
    const results = await Promise.all(
      documents.map(doc => processDocument(doc))
    );

    const totalTime = performance.now() - overallStartTime;
    const successCount = results.filter(r => r.status === 'success').length;
    const errorCount = results.filter(r => r.status === 'error').length;

    // Merge and analyze
    const mergedMetrics = mergeMetrics(results);
    const discrepancies = detectDiscrepancies(mergedMetrics);

    const response: ParallelProcessingResult = {
      dealId,
      totalDocuments: documents.length,
      successCount,
      errorCount,
      totalProcessingTimeMs: Math.round(totalTime),
      averageTimePerDocMs: Math.round(totalTime / documents.length),
      results,
      mergedMetrics,
      discrepancies,
    };

    console.log(`Completed: ${successCount}/${documents.length} docs in ${totalTime.toFixed(0)}ms (avg ${(totalTime/documents.length).toFixed(0)}ms/doc)`);

    // Save to database (async, non-blocking response)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Fire and forget - don't wait for DB save
    (async () => {
      try {
        // Save metrics
        for (const metric of mergedMetrics) {
          await supabase.from('deal_financials').upsert({
            deal_id: dealId,
            metric_type: metric.metric_type,
            value: metric.value,
            unit: metric.unit || 'USD',
            period_type: metric.period_type || 'annual',
            period_label: metric.period_label,
            is_projection: metric.is_projection || false,
            source_document_name: metric.sourceDocument,
            source_document_type: metric.sourceDocumentType,
            confidence_score: metric.confidence || 0.8,
            extraction_method: 'parallel_ai',
          }, {
            onConflict: 'deal_id,metric_type,period_type,period_label',
          });
        }

        // Save discrepancies
        for (const disc of discrepancies) {
          await supabase.from('metric_discrepancies').insert({
            deal_id: dealId,
            metric_type: disc.metricType,
            primary_value: disc.primaryValue,
            primary_source_name: disc.primarySource,
            conflicting_value: disc.conflictingValue,
            conflicting_source_name: disc.conflictingSource,
            variance_percent: disc.variancePercent,
            severity: disc.severity,
            status: 'open',
          });
        }
      } catch (dbError) {
        console.error('Database save error:', dbError);
      }
    })();

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
