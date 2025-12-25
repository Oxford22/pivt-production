import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface VDRDocument {
  id: string;
  fileName: string;
  folderPath: string;
  uploadedAt: string;
  uploadedBy: string;
  size: number;
  checksum?: string;
}

interface ClassificationResult {
  detectedType: string;
  confidence: number;
  evidence: string[];
  suggestedCategory: string;
}

interface VersionDetectionResult {
  isNewVersion: boolean;
  previousVersionId?: string;
  materialChanges?: string[];
  riskLevel: 'low' | 'medium' | 'high';
}

interface CompletenessResult {
  score: number;
  requiredReceived: number;
  requiredTotal: number;
  missing: string[];
  estimatedCompletion: string;
}

interface IntelligenceResult {
  dealId: string;
  newDocuments: Array<{
    document: VDRDocument;
    classification: ClassificationResult;
    versionDetection: VersionDetectionResult;
  }>;
  completeness: CompletenessResult;
  recentActivity: Array<{
    timestamp: string;
    action: string;
    document: string;
    user: string;
  }>;
  alerts: string[];
}

// Document classification patterns
const CLASSIFICATION_PATTERNS: Record<string, { patterns: RegExp[]; category: string }> = {
  spa: {
    patterns: [/stock\s*purchase\s*agreement/i, /spa/i, /purchase\s*agreement/i, /acquisition\s*agreement/i],
    category: 'spa'
  },
  payout_schedule: {
    patterns: [/payout\s*schedule/i, /funds\s*flow/i, /disbursement/i, /payment\s*schedule/i, /waterfall/i],
    category: 'payout_schedule'
  },
  wire_instructions: {
    patterns: [/wire\s*instruction/i, /banking\s*detail/i, /payment\s*instruction/i, /bank\s*info/i],
    category: 'wire_instructions'
  },
  cap_table: {
    patterns: [/cap\s*table/i, /capitalization/i, /shareholder\s*list/i, /equity\s*summary/i],
    category: 'cap_table'
  },
  closing_statement: {
    patterns: [/closing\s*statement/i, /settlement\s*statement/i, /final\s*statement/i],
    category: 'closing_statement'
  },
  escrow_agreement: {
    patterns: [/escrow\s*agreement/i, /escrow\s*instruction/i, /holdback/i],
    category: 'escrow_agreement'
  },
  tax_schedule: {
    patterns: [/tax\s*schedule/i, /withholding/i, /w-9/i, /w9/i, /tax\s*form/i],
    category: 'tax_schedule'
  },
  loi: {
    patterns: [/letter\s*of\s*intent/i, /loi/i, /term\s*sheet/i],
    category: 'loi'
  },
  side_letter: {
    patterns: [/side\s*letter/i, /management\s*carve/i, /special\s*arrangement/i],
    category: 'side_letter'
  }
};

function classifyByFilename(fileName: string): ClassificationResult {
  const evidence: string[] = [];
  let bestMatch = { type: 'unknown', confidence: 0, category: 'other' };

  for (const [type, config] of Object.entries(CLASSIFICATION_PATTERNS)) {
    for (const pattern of config.patterns) {
      if (pattern.test(fileName)) {
        const confidence = 80 + Math.random() * 15; // 80-95%
        if (confidence > bestMatch.confidence) {
          bestMatch = { type, confidence, category: config.category };
          evidence.push(`Filename matches pattern: ${pattern.source}`);
        }
      }
    }
  }

  // Check for version indicators
  if (/v\d+|version\s*\d+|rev\s*\d+|draft|final|executed|signed/i.test(fileName)) {
    evidence.push('Contains version indicator');
  }

  return {
    detectedType: bestMatch.type,
    confidence: Math.round(bestMatch.confidence),
    evidence,
    suggestedCategory: bestMatch.category
  };
}

function detectVersion(
  newDoc: VDRDocument, 
  existingDocs: Array<{ id: string; file_name: string; source_hash?: string; version?: number }>
): VersionDetectionResult {
  // Find potential previous versions
  const baseName = newDoc.fileName
    .replace(/v\d+/i, '')
    .replace(/version\s*\d+/i, '')
    .replace(/rev\s*\d+/i, '')
    .replace(/draft|final|executed|signed/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  for (const existing of existingDocs) {
    const existingBase = existing.file_name
      .replace(/v\d+/i, '')
      .replace(/version\s*\d+/i, '')
      .replace(/rev\s*\d+/i, '')
      .replace(/draft|final|executed|signed/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

    if (baseName === existingBase || baseName.includes(existingBase) || existingBase.includes(baseName)) {
      // Check if this is draft -> final
      const wasDraft = /draft/i.test(existing.file_name);
      const isFinal = /final|executed|signed/i.test(newDoc.fileName);
      
      return {
        isNewVersion: true,
        previousVersionId: existing.id,
        materialChanges: isFinal && wasDraft ? 
          ['Document has been executed/signed'] : 
          ['New version uploaded'],
        riskLevel: isFinal ? 'high' : 'medium' // Final versions need review
      };
    }
  }

  return {
    isNewVersion: false,
    riskLevel: 'low'
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { dealId, action, documents, provider } = await req.json();
    
    if (!dealId) {
      return new Response(
        JSON.stringify({ error: "Deal ID required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    console.log(`[VDR Intelligence] Processing deal: ${dealId}, action: ${action}`);

    // Get deal type for requirements
    const { data: deal } = await supabase
      .from('deals')
      .select('deal_type, name')
      .eq('id', dealId)
      .single();

    const dealType = deal?.deal_type || 'stock_purchase';

    // Get existing documents
    const { data: existingDocs } = await supabase
      .from('deal_documents')
      .select('id, file_name, category, source_hash, version, created_at')
      .eq('deal_id', dealId);

    // Get requirements
    const { data: requirements } = await supabase
      .from('document_requirements')
      .select('*')
      .eq('deal_type', dealType);

    // Get recent VDR events
    const { data: recentEvents } = await supabase
      .from('vdr_document_events')
      .select('*')
      .eq('project_id', dealId)
      .order('created_at', { ascending: false })
      .limit(20);

    // Process incoming documents
    const processedDocs: IntelligenceResult['newDocuments'] = [];
    const alerts: string[] = [];

    if (documents && Array.isArray(documents)) {
      for (const doc of documents as VDRDocument[]) {
        const classification = classifyByFilename(doc.fileName);
        const versionDetection = detectVersion(doc, existingDocs || []);

        processedDocs.push({
          document: doc,
          classification,
          versionDetection
        });

        // Generate alerts for high-risk items
        if (versionDetection.isNewVersion && versionDetection.riskLevel === 'high') {
          alerts.push(`New version of ${classification.detectedType}: ${doc.fileName} requires review`);
        }

        // Store classification result
        await supabase
          .from('vdr_document_events')
          .upsert({
            id: doc.id,
            project_id: dealId,
            provider: provider || 'manual',
            event_type: 'document_uploaded',
            file_name: doc.fileName,
            folder_path: doc.folderPath,
            classification_result: classification,
            is_new_version: versionDetection.isNewVersion,
            previous_version_id: versionDetection.previousVersionId,
            processed: true,
            created_at: doc.uploadedAt || new Date().toISOString()
          }, {
            onConflict: 'id'
          });
      }
    }

    // Calculate completeness
    const existingCategories = new Set((existingDocs || []).map(d => d.category));
    const requiredDocs = (requirements || []).filter(r => r.is_required);
    const receivedRequired = requiredDocs.filter(r => existingCategories.has(r.document_type)).length;
    const missingDocs = requiredDocs
      .filter(r => !existingCategories.has(r.document_type))
      .map(r => r.document_type.replace(/_/g, ' ').toUpperCase());

    // Estimate completion based on typical days
    const maxDays = requiredDocs
      .filter(r => !existingCategories.has(r.document_type))
      .reduce((max, r) => Math.max(max, r.typical_days_to_obtain), 0);
    const estimatedCompletion = new Date();
    estimatedCompletion.setDate(estimatedCompletion.getDate() + maxDays);

    const completeness: CompletenessResult = {
      score: requiredDocs.length > 0 ? Math.round((receivedRequired / requiredDocs.length) * 100) : 0,
      requiredReceived: receivedRequired,
      requiredTotal: requiredDocs.length,
      missing: missingDocs,
      estimatedCompletion: estimatedCompletion.toISOString().split('T')[0]
    };

    // Add completeness alerts
    if (completeness.score < 50) {
      alerts.push(`Document collection only ${completeness.score}% complete - ${missingDocs.length} critical documents missing`);
    }

    // Format recent activity
    const recentActivity = (recentEvents || []).map(event => ({
      timestamp: event.created_at,
      action: event.event_type,
      document: event.file_name,
      user: event.uploaded_by || 'System'
    }));

    const result: IntelligenceResult = {
      dealId,
      newDocuments: processedDocs,
      completeness,
      recentActivity,
      alerts
    };

    console.log(`[VDR Intelligence] Complete. Docs processed: ${processedDocs.length}, Completeness: ${completeness.score}%`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("[VDR Intelligence] Error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
