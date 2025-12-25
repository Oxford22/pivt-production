import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DocumentChange {
  field: string;
  previousValue: string | number;
  newValue: string | number;
  changeType: 'added' | 'removed' | 'modified';
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: string;
}

interface ComparisonResult {
  documentAId: string;
  documentBId: string;
  totalChanges: number;
  materialChanges: DocumentChange[];
  semanticDiff: {
    summary: string;
    keyChanges: string[];
    riskAssessment: string;
  };
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

// Fields that are considered material for M&A documents
const MATERIAL_FIELDS = {
  critical: [
    'purchase_price', 'total_consideration', 'per_share_price', 
    'escrow_percentage', 'escrow_amount', 'closing_date',
    'indemnification_cap', 'basket_threshold'
  ],
  high: [
    'escrow_period_months', 'earnout_amount', 'earnout_conditions',
    'working_capital_target', 'working_capital_collar',
    'survival_period', 'rep_warranty_period'
  ],
  medium: [
    'buyer_name', 'seller_name', 'target_company',
    'payment_terms', 'governing_law', 'dispute_resolution'
  ],
  low: [
    'effective_date', 'signing_date', 'exhibit_references',
    'notice_addresses', 'wire_instructions'
  ]
};

function determineSeverity(field: string): 'low' | 'medium' | 'high' | 'critical' {
  const fieldLower = field.toLowerCase();
  for (const [severity, fields] of Object.entries(MATERIAL_FIELDS)) {
    if (fields.some(f => fieldLower.includes(f.toLowerCase()))) {
      return severity as 'low' | 'medium' | 'high' | 'critical';
    }
  }
  return 'low';
}

function categorizeField(field: string): string {
  const fieldLower = field.toLowerCase();
  if (fieldLower.includes('price') || fieldLower.includes('amount') || fieldLower.includes('consideration')) {
    return 'Financial Terms';
  }
  if (fieldLower.includes('escrow') || fieldLower.includes('holdback')) {
    return 'Escrow & Holdbacks';
  }
  if (fieldLower.includes('earnout') || fieldLower.includes('milestone')) {
    return 'Earnout Terms';
  }
  if (fieldLower.includes('indemn') || fieldLower.includes('cap') || fieldLower.includes('basket')) {
    return 'Indemnification';
  }
  if (fieldLower.includes('date') || fieldLower.includes('period') || fieldLower.includes('term')) {
    return 'Timeline & Dates';
  }
  if (fieldLower.includes('party') || fieldLower.includes('buyer') || fieldLower.includes('seller')) {
    return 'Parties';
  }
  return 'Other Terms';
}

async function compareDocuments(
  supabase: any,
  documentAId: string,
  documentBId: string
): Promise<ComparisonResult> {
  // Fetch both documents with extracted data
  const [docAResult, docBResult] = await Promise.all([
    supabase.from('deal_documents').select('*').eq('id', documentAId).single(),
    supabase.from('deal_documents').select('*').eq('id', documentBId).single()
  ]);
  
  const docA = docAResult.data;
  const docB = docBResult.data;
  
  if (!docA || !docB) {
    throw new Error('One or both documents not found');
  }
  
  const extractedA = docA.extracted_data || {};
  const extractedB = docB.extracted_data || {};
  
  const changes: DocumentChange[] = [];
  
  // Compare all fields
  const allFields = new Set([...Object.keys(extractedA), ...Object.keys(extractedB)]);
  
  for (const field of allFields) {
    const valueA = extractedA[field];
    const valueB = extractedB[field];
    
    if (valueA === undefined && valueB !== undefined) {
      changes.push({
        field,
        previousValue: 'N/A',
        newValue: valueB,
        changeType: 'added',
        severity: determineSeverity(field),
        category: categorizeField(field)
      });
    } else if (valueA !== undefined && valueB === undefined) {
      changes.push({
        field,
        previousValue: valueA,
        newValue: 'N/A',
        changeType: 'removed',
        severity: determineSeverity(field),
        category: categorizeField(field)
      });
    } else if (JSON.stringify(valueA) !== JSON.stringify(valueB)) {
      changes.push({
        field,
        previousValue: valueA,
        newValue: valueB,
        changeType: 'modified',
        severity: determineSeverity(field),
        category: categorizeField(field)
      });
    }
  }
  
  // Filter to material changes only
  const materialChanges = changes.filter(c => c.severity !== 'low');
  
  // Determine overall risk level
  const criticalCount = materialChanges.filter(c => c.severity === 'critical').length;
  const highCount = materialChanges.filter(c => c.severity === 'high').length;
  
  let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
  if (criticalCount > 0) riskLevel = 'critical';
  else if (highCount > 0) riskLevel = 'high';
  else if (materialChanges.length > 0) riskLevel = 'medium';
  
  // Generate semantic summary
  const keyChanges = materialChanges
    .filter(c => c.severity === 'critical' || c.severity === 'high')
    .map(c => {
      if (c.changeType === 'modified') {
        return `${c.field}: Changed from "${c.previousValue}" to "${c.newValue}"`;
      } else if (c.changeType === 'added') {
        return `${c.field}: Added with value "${c.newValue}"`;
      } else {
        return `${c.field}: Removed (was "${c.previousValue}")`;
      }
    });
  
  const semanticDiff = {
    summary: `Document comparison found ${changes.length} total changes, ${materialChanges.length} material.`,
    keyChanges,
    riskAssessment: riskLevel === 'critical' 
      ? 'Critical changes detected that affect core deal economics. Immediate review required.'
      : riskLevel === 'high'
      ? 'Significant changes detected. Legal review recommended before proceeding.'
      : riskLevel === 'medium'
      ? 'Moderate changes detected. Review recommended.'
      : 'Minor changes only. Low risk.'
  };
  
  // Store comparison result
  await supabase
    .from('document_comparisons')
    .insert({
      document_a_id: documentAId,
      document_b_id: documentBId,
      comparison_type: docA.deal_id === docB.deal_id ? 'version' : 'cross_document',
      material_changes: materialChanges,
      semantic_diff: semanticDiff,
      risk_level: riskLevel
    });
  
  return {
    documentAId,
    documentBId,
    totalChanges: changes.length,
    materialChanges,
    semanticDiff,
    riskLevel
  };
}

async function getComparisonHistory(supabase: any, documentId: string): Promise<any[]> {
  const { data } = await supabase
    .from('document_comparisons')
    .select('*')
    .or(`document_a_id.eq.${documentId},document_b_id.eq.${documentId}`)
    .order('created_at', { ascending: false });
  
  return data || [];
}

async function compareDocumentVersions(supabase: any, documentId: string): Promise<ComparisonResult | null> {
  // Find the previous version of this document
  const { data: currentDoc } = await supabase
    .from('deal_documents')
    .select('*')
    .eq('id', documentId)
    .single();
  
  if (!currentDoc || !currentDoc.parent_document_id) {
    return null; // No previous version
  }
  
  return compareDocuments(supabase, currentDoc.parent_document_id, documentId);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, document_a_id, document_b_id, document_id } = await req.json();

    let result;
    switch (action) {
      case 'compare':
        result = await compareDocuments(supabase, document_a_id, document_b_id);
        break;
      case 'compare_versions':
        result = await compareDocumentVersions(supabase, document_id);
        break;
      case 'history':
        result = await getComparisonHistory(supabase, document_id);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Document compare error:', error);
    return new Response(JSON.stringify({ error: error?.message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
