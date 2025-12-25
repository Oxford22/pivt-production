import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface DocumentGap {
  documentType: string;
  isRequired: boolean;
  priority: number;
  responsibleRole: string;
  responsibleEmail?: string;
  responsibleName?: string;
  typicalDaysToObtain: number;
  description: string;
}

interface CollectionResult {
  dealId: string;
  gapsIdentified: DocumentGap[];
  requestsSent: number;
  requestsScheduled: number;
  completenessScore: number;
  estimatedCompletionDate: string;
  actions: Array<{
    type: string;
    recipient: string;
    documentType: string;
    status: string;
  }>;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { dealId, action, autoSend, escalationLevel } = await req.json();
    
    if (!dealId) {
      return new Response(
        JSON.stringify({ error: "Deal ID required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    console.log(`[Document Collector] Processing deal: ${dealId}, action: ${action}`);

    // Fetch deal details
    const { data: deal, error: dealError } = await supabase
      .from('deals')
      .select('*, deal_type, name, buyer_name, target_company')
      .eq('id', dealId)
      .single();

    if (dealError || !deal) {
      throw new Error(`Deal not found: ${dealId}`);
    }

    const dealType = deal.deal_type || 'stock_purchase';

    // Get required documents for this deal type
    const { data: requirements } = await supabase
      .from('document_requirements')
      .select('*')
      .eq('deal_type', dealType)
      .order('priority');

    // Get existing documents
    const { data: existingDocs } = await supabase
      .from('deal_documents')
      .select('category, file_name, extraction_status')
      .eq('deal_id', dealId);

    // Get existing requests
    const { data: existingRequests } = await supabase
      .from('document_requests')
      .select('*')
      .eq('deal_id', dealId)
      .in('status', ['pending', 'sent']);

    // Get parties for contact info
    const { data: parties } = await supabase
      .from('parties')
      .select('name, role, contact_email')
      .eq('deal_id', dealId);

    // Identify gaps
    const existingTypes = new Set(existingDocs?.map(d => d.category) || []);
    const pendingRequestTypes = new Set(existingRequests?.map(r => r.document_type) || []);
    
    const gaps: DocumentGap[] = (requirements || [])
      .filter(req => !existingTypes.has(req.document_type) && !pendingRequestTypes.has(req.document_type))
      .map(req => {
        // Find responsible party
        const responsibleParty = parties?.find(p => 
          p.role === req.default_responsible_role || 
          p.role?.includes(req.default_responsible_role?.split('_')[0] || '')
        );
        
        return {
          documentType: req.document_type,
          isRequired: req.is_required,
          priority: req.priority,
          responsibleRole: req.default_responsible_role,
          responsibleEmail: responsibleParty?.contact_email,
          responsibleName: responsibleParty?.name,
          typicalDaysToObtain: req.typical_days_to_obtain,
          description: req.description
        };
      });

    // Calculate completeness
    const totalRequired = (requirements || []).filter(r => r.is_required).length;
    const receivedRequired = (requirements || [])
      .filter(r => r.is_required && existingTypes.has(r.document_type)).length;
    const completenessScore = totalRequired > 0 ? Math.round((receivedRequired / totalRequired) * 100) : 0;

    // Estimate completion date
    const maxDays = gaps.reduce((max, g) => Math.max(max, g.typicalDaysToObtain), 0);
    const estimatedCompletion = new Date();
    estimatedCompletion.setDate(estimatedCompletion.getDate() + maxDays);

    const actions: CollectionResult['actions'] = [];
    let requestsSent = 0;
    let requestsScheduled = 0;

    // Generate and send requests if autoSend is true
    if (autoSend && gaps.length > 0) {
      for (const gap of gaps) {
        if (!gap.responsibleEmail) {
          console.log(`[Document Collector] No email for ${gap.documentType}, skipping`);
          continue;
        }

        // Generate personalized request email using AI
        const emailContent = await generateRequestEmail(
          LOVABLE_API_KEY!,
          deal.name,
          gap,
          escalationLevel || 0
        );

        // Create document request record
        const { data: request, error: reqError } = await supabase
          .from('document_requests')
          .insert({
            deal_id: dealId,
            document_type: gap.documentType,
            requested_from_email: gap.responsibleEmail,
            requested_from_name: gap.responsibleName,
            status: 'pending',
            request_message: emailContent,
            escalation_level: escalationLevel || 0,
            next_reminder_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString() // 3 days
          })
          .select()
          .single();

        if (!reqError && request) {
          requestsScheduled++;
          actions.push({
            type: 'request_created',
            recipient: gap.responsibleEmail,
            documentType: gap.documentType,
            status: 'scheduled'
          });

          // In production, this would send the actual email
          // For now, we log and mark as sent
          console.log(`[Document Collector] Request created for ${gap.documentType} to ${gap.responsibleEmail}`);
          
          // Update status to sent (simulating email send)
          await supabase
            .from('document_requests')
            .update({ status: 'sent', last_reminder_at: new Date().toISOString() })
            .eq('id', request.id);
          
          requestsSent++;
          actions[actions.length - 1].status = 'sent';
        }
      }
    }

    // Handle follow-up reminders
    if (action === 'send_reminders') {
      const { data: overdueRequests } = await supabase
        .from('document_requests')
        .select('*')
        .eq('deal_id', dealId)
        .eq('status', 'sent')
        .lt('next_reminder_at', new Date().toISOString());

      for (const request of overdueRequests || []) {
        const newEscalationLevel = (request.escalation_level || 0) + 1;
        
        // Generate escalation email
        const escalationEmail = await generateRequestEmail(
          LOVABLE_API_KEY!,
          deal.name,
          {
            documentType: request.document_type,
            isRequired: true,
            priority: 1,
            responsibleRole: '',
            responsibleEmail: request.requested_from_email,
            responsibleName: request.requested_from_name,
            typicalDaysToObtain: 2,
            description: ''
          },
          newEscalationLevel
        );

        // Update request
        await supabase
          .from('document_requests')
          .update({
            escalation_level: newEscalationLevel,
            reminder_count: (request.reminder_count || 0) + 1,
            last_reminder_at: new Date().toISOString(),
            next_reminder_at: new Date(Date.now() + (newEscalationLevel >= 2 ? 1 : 3) * 24 * 60 * 60 * 1000).toISOString(),
            request_message: escalationEmail
          })
          .eq('id', request.id);

        requestsSent++;
        actions.push({
          type: newEscalationLevel >= 2 ? 'escalation_sent' : 'reminder_sent',
          recipient: request.requested_from_email,
          documentType: request.document_type,
          status: 'sent'
        });
      }
    }

    const result: CollectionResult = {
      dealId,
      gapsIdentified: gaps,
      requestsSent,
      requestsScheduled,
      completenessScore,
      estimatedCompletionDate: estimatedCompletion.toISOString().split('T')[0],
      actions
    };

    console.log(`[Document Collector] Complete. Gaps: ${gaps.length}, Completeness: ${completenessScore}%`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("[Document Collector] Error:", error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function generateRequestEmail(
  apiKey: string,
  dealName: string,
  gap: DocumentGap,
  escalationLevel: number
): Promise<string> {
  const urgencyLevel = escalationLevel === 0 ? 'standard' : escalationLevel === 1 ? 'urgent' : 'critical';
  
  const prompt = `Generate a professional email requesting a document for an M&A transaction.

Deal: ${dealName}
Document Needed: ${gap.documentType.replace(/_/g, ' ').toUpperCase()}
Description: ${gap.description}
Recipient: ${gap.responsibleName || 'Legal Team'}
Urgency: ${urgencyLevel}
${escalationLevel > 0 ? `This is reminder #${escalationLevel + 1}` : ''}

Requirements:
- Professional, concise tone
- Clear call to action
- Specific document name
- ${escalationLevel >= 2 ? 'Emphasize closing timeline impact' : 'Polite but firm'}
- Include secure upload instructions placeholder

Return just the email body, no subject line.`;

  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "user", content: prompt }
        ],
        max_tokens: 500
      }),
    });

    if (!response.ok) {
      throw new Error('Email generation failed');
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || 'Please provide the requested document at your earliest convenience.';
  } catch (error) {
    console.error('Email generation error:', error);
    return `Dear ${gap.responsibleName || 'Team'},

We are writing regarding the ${dealName} transaction. We kindly request that you provide the following document:

${gap.documentType.replace(/_/g, ' ').toUpperCase()}
${gap.description ? `\nDescription: ${gap.description}` : ''}

${escalationLevel >= 2 ? 'This document is critical to our closing timeline. Please prioritize its delivery.\n' : ''}Please upload this document to our secure portal at your earliest convenience.

Best regards,
The PIVT Team`;
  }
}
