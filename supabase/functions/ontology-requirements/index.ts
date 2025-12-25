import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface DocumentRequirement {
  type: string;
  displayName: string;
  required: boolean;
  priority: number;
  status: 'received' | 'partial' | 'pending' | 'missing';
  statusDetail?: string;
  owner: string;
  ownerEmail?: string;
  daysToObtain: number;
  receivedAt?: string;
  documentId?: string;
}

interface RequirementsResult {
  dealId: string;
  dealType: string;
  dealName: string;
  requirements: DocumentRequirement[];
  completenessScore: number;
  criticalGaps: number;
  estimatedCompletionDate: string;
  summary: {
    total: number;
    received: number;
    partial: number;
    pending: number;
    missing: number;
  };
  nextActions: Array<{
    priority: number;
    action: string;
    target: string;
    documentType: string;
  }>;
}

const DOCUMENT_DISPLAY_NAMES: Record<string, string> = {
  spa: 'Stock Purchase Agreement',
  apa: 'Asset Purchase Agreement',
  merger_agreement: 'Merger Agreement',
  payout_schedule: 'Payout Schedule / Funds Flow',
  wire_instructions: 'Wire Instructions',
  cap_table: 'Cap Table',
  closing_statement: 'Closing Statement',
  escrow_agreement: 'Escrow Agreement',
  tax_schedule: 'Tax Schedule',
  w9_forms: 'W-9 Forms',
  w8ben_forms: 'W-8BEN Forms',
  side_letter: 'Side Letters',
  loi: 'Letter of Intent',
  term_sheet: 'Term Sheet',
  bill_of_sale: 'Bill of Sale',
  assignment_agreement: 'Assignment Agreement',
  letter_of_transmittal: 'Letter of Transmittal',
  appraisal_rights_notice: 'Appraisal Rights Notice'
};

const ROLE_DISPLAY_NAMES: Record<string, string> = {
  seller_counsel: 'Seller Counsel',
  buyer_counsel: 'Buyer Counsel',
  seller: 'Seller',
  buyer: 'Buyer',
  recipients: 'Recipients',
  escrow_agent: 'Escrow Agent',
  exchange_agent: 'Exchange Agent',
  legal: 'Legal Team'
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { dealId } = await req.json();
    
    if (!dealId) {
      return new Response(
        JSON.stringify({ error: "Deal ID required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    console.log(`[Ontology Requirements] Processing deal: ${dealId}`);

    // Fetch deal with full context
    const { data: deal } = await supabase
      .from('deals')
      .select('*')
      .eq('id', dealId)
      .single();

    if (!deal) {
      throw new Error('Deal not found');
    }

    const dealType = deal.deal_type || 'stock_purchase';

    // Get requirements for deal type
    const { data: baseRequirements } = await supabase
      .from('document_requirements')
      .select('*')
      .eq('deal_type', dealType)
      .order('priority');

    // Get existing documents
    const { data: documents } = await supabase
      .from('deal_documents')
      .select('id, category, file_name, created_at, extraction_status')
      .eq('deal_id', dealId);

    // Get recipients to check wire instructions coverage
    const { data: recipients } = await supabase
      .from('recipients')
      .select('id, name, routing_number, account_number')
      .eq('deal_id', dealId);

    // Get parties for owner info
    const { data: parties } = await supabase
      .from('parties')
      .select('name, role, contact_email')
      .eq('deal_id', dealId);

    // Get pending document requests
    const { data: requests } = await supabase
      .from('document_requests')
      .select('document_type, status')
      .eq('deal_id', dealId)
      .in('status', ['pending', 'sent']);

    // Build requirements with status
    const documentsByCategory = new Map<string, any>();
    for (const doc of documents || []) {
      if (doc.category && !documentsByCategory.has(doc.category)) {
        documentsByCategory.set(doc.category, doc);
      }
    }

    const requestsByType = new Set((requests || []).map(r => r.document_type));

    const requirements: DocumentRequirement[] = (baseRequirements || []).map(req => {
      const existingDoc = documentsByCategory.get(req.document_type);
      const hasPendingRequest = requestsByType.has(req.document_type);
      
      // Find owner party
      const ownerParty = parties?.find(p => 
        p.role === req.default_responsible_role ||
        p.role?.includes(req.default_responsible_role?.split('_')[0] || '')
      );

      // Determine status
      let status: DocumentRequirement['status'] = 'missing';
      let statusDetail: string | undefined;

      if (existingDoc) {
        // Check if it's complete or partial
        if (req.document_type === 'wire_instructions') {
          // Special handling for wire instructions - check recipient coverage
          const totalRecipients = recipients?.length || 0;
          const recipientsWithWire = recipients?.filter(r => r.routing_number && r.account_number).length || 0;
          
          if (recipientsWithWire === totalRecipients && totalRecipients > 0) {
            status = 'received';
          } else if (recipientsWithWire > 0) {
            status = 'partial';
            statusDetail = `${recipientsWithWire} of ${totalRecipients} recipients have wire instructions`;
          } else {
            status = existingDoc.extraction_status === 'completed' ? 'received' : 'partial';
          }
        } else {
          status = 'received';
        }
      } else if (hasPendingRequest) {
        status = 'pending';
        statusDetail = 'Request sent, awaiting response';
      }

      return {
        type: req.document_type,
        displayName: DOCUMENT_DISPLAY_NAMES[req.document_type] || req.document_type.replace(/_/g, ' ').toUpperCase(),
        required: req.is_required,
        priority: req.priority,
        status,
        statusDetail: statusDetail || req.description,
        owner: ROLE_DISPLAY_NAMES[req.default_responsible_role] || req.default_responsible_role,
        ownerEmail: ownerParty?.contact_email,
        daysToObtain: req.typical_days_to_obtain,
        receivedAt: existingDoc?.created_at,
        documentId: existingDoc?.id
      };
    });

    // Dynamic requirements based on deal structure
    const hasEscrow = deal.escrow_percentage && deal.escrow_percentage > 0;
    const hasInternationalParties = recipients?.some(r => r.name?.includes('International') || r.name?.includes('Ltd'));

    // Add escrow agreement if needed but not in base requirements
    if (hasEscrow && !requirements.find(r => r.type === 'escrow_agreement')) {
      requirements.push({
        type: 'escrow_agreement',
        displayName: 'Escrow Agreement',
        required: true,
        priority: 2,
        status: documentsByCategory.has('escrow_agreement') ? 'received' : 'missing',
        owner: 'Escrow Agent',
        daysToObtain: 10
      });
    }

    // Add W-8BEN if international parties
    if (hasInternationalParties && !requirements.find(r => r.type === 'w8ben_forms')) {
      requirements.push({
        type: 'w8ben_forms',
        displayName: 'W-8BEN Forms (International)',
        required: true,
        priority: 2,
        status: documentsByCategory.has('w8ben_forms') ? 'received' : 'missing',
        statusDetail: 'Required for international recipients',
        owner: 'Recipients',
        daysToObtain: 14
      });
    }

    // Calculate summary
    const summary = {
      total: requirements.length,
      received: requirements.filter(r => r.status === 'received').length,
      partial: requirements.filter(r => r.status === 'partial').length,
      pending: requirements.filter(r => r.status === 'pending').length,
      missing: requirements.filter(r => r.status === 'missing').length
    };

    const requiredReqs = requirements.filter(r => r.required);
    const receivedRequired = requiredReqs.filter(r => r.status === 'received').length;
    const completenessScore = requiredReqs.length > 0 
      ? Math.round((receivedRequired / requiredReqs.length) * 100) 
      : 0;

    const criticalGaps = requirements.filter(r => 
      r.required && r.priority === 1 && (r.status === 'missing' || r.status === 'pending')
    ).length;

    // Estimate completion
    const maxDays = requirements
      .filter(r => r.status === 'missing' || r.status === 'pending')
      .reduce((max, r) => Math.max(max, r.daysToObtain), 0);
    const estimatedCompletion = new Date();
    estimatedCompletion.setDate(estimatedCompletion.getDate() + maxDays);

    // Generate next actions
    const nextActions = requirements
      .filter(r => r.status === 'missing' && r.required)
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 5)
      .map(r => ({
        priority: r.priority,
        action: r.ownerEmail ? 'Send document request' : 'Identify responsible party',
        target: r.owner,
        documentType: r.type
      }));

    const result: RequirementsResult = {
      dealId,
      dealType,
      dealName: deal.name,
      requirements,
      completenessScore,
      criticalGaps,
      estimatedCompletionDate: estimatedCompletion.toISOString().split('T')[0],
      summary,
      nextActions
    };

    console.log(`[Ontology Requirements] Complete. Score: ${completenessScore}%, Critical gaps: ${criticalGaps}`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("[Ontology Requirements] Error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
