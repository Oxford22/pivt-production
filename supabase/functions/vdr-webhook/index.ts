import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createHmac } from "https://deno.land/std@0.168.0/node/crypto.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-datasite-signature, x-intralinks-signature",
};

// Filename patterns that trigger auto-ingestion
const CLOSING_DOCUMENT_PATTERNS = [
  /final.*funds.*flow/i,
  /closing.*statement/i,
  /cap.*table/i,
  /wire.*instructions/i,
  /payout.*schedule/i,
  /stock.*purchase.*agreement/i,
  /merger.*agreement/i,
  /spa.*final/i,
  /exhibit.*a.*shareholder/i,
  /consideration.*schedule/i,
];

interface VDREvent {
  event_type: string;
  document_id: string;
  file_name: string;
  file_path?: string;
  project_id: string;
  user?: string;
  timestamp: string;
  download_url?: string;
}

function isClosingDocument(fileName: string): boolean {
  return CLOSING_DOCUMENT_PATTERNS.some(pattern => pattern.test(fileName));
}

function verifyDatasiteSignature(payload: string, signature: string, secret: string): boolean {
  const hmac = createHmac("sha256", secret);
  hmac.update(payload);
  const expectedSignature = hmac.digest("hex");
  return signature === expectedSignature;
}

function verifyIntralinksSignature(payload: string, signature: string, secret: string): boolean {
  const hmac = createHmac("sha256", secret);
  hmac.update(payload);
  const expectedSignature = `sha256=${hmac.digest("hex")}`;
  return signature === expectedSignature;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const rawBody = await req.text();
    const datasiteSignature = req.headers.get("x-datasite-signature");
    const intralinksSignature = req.headers.get("x-intralinks-signature");
    
    // Determine provider from signature header
    const provider = datasiteSignature ? "datasite" : intralinksSignature ? "intralinks" : null;
    
    if (!provider) {
      console.log("No VDR signature found, treating as manual webhook test");
    }

    const event: VDREvent = JSON.parse(rawBody);
    console.log(`VDR webhook received: ${event.event_type} from ${provider || 'unknown'}`, event);

    // Find the VDR connection for this project
    const { data: connection, error: connError } = await supabase
      .from("vdr_connections")
      .select("*")
      .eq("project_id", event.project_id)
      .eq("provider", provider || "datasite")
      .eq("status", "active")
      .single();

    if (connError || !connection) {
      console.error("No active VDR connection found for project:", event.project_id);
      return new Response(
        JSON.stringify({ error: "VDR connection not found", project_id: event.project_id }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify signature if webhook secret is configured
    if (connection.webhook_secret) {
      const signature = datasiteSignature || intralinksSignature || "";
      const isValid = provider === "datasite" 
        ? verifyDatasiteSignature(rawBody, signature, connection.webhook_secret)
        : verifyIntralinksSignature(rawBody, signature, connection.webhook_secret);

      if (!isValid) {
        console.error("Invalid webhook signature");
        return new Response(
          JSON.stringify({ error: "Invalid signature" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Record the event
    const { data: eventRecord, error: eventError } = await supabase
      .from("vdr_document_events")
      .insert({
        connection_id: connection.id,
        vdr_document_id: event.document_id,
        event_type: event.event_type,
        file_name: event.file_name,
        file_path: event.file_path,
        processed: false,
      })
      .select()
      .single();

    if (eventError) {
      console.error("Failed to record VDR event:", eventError);
      throw eventError;
    }

    // Check if this is a closing document that should trigger auto-ingestion
    const shouldAutoIngest = isClosingDocument(event.file_name) && 
      ["file.uploaded", "file.version.created", "document.finalized"].includes(event.event_type);

    if (shouldAutoIngest) {
      console.log(`Auto-ingesting closing document: ${event.file_name}`);

      // Create an audit log entry
      await supabase.from("audit_log").insert({
        deal_id: connection.deal_id,
        user_id: connection.deal_id, // System action
        action_type: "vdr_auto_ingest",
        action_description: `Auto-ingesting ${event.file_name} from ${provider}`,
        entity_type: "vdr_document_event",
        entity_id: eventRecord.id,
        metadata: { 
          file_name: event.file_name, 
          provider, 
          download_url: event.download_url 
        },
      });

      // If we have a download URL, trigger document processing
      if (event.download_url) {
        try {
          // Call the document processing function
          const processResponse = await supabase.functions.invoke("process-deal-documents", {
            body: {
              dealId: connection.deal_id,
              documentUrl: event.download_url,
              fileName: event.file_name,
              source: `vdr_${provider}`,
              vdrEventId: eventRecord.id,
            },
          });

          if (processResponse.error) {
            throw processResponse.error;
          }

          // Update event as processed
          await supabase
            .from("vdr_document_events")
            .update({ 
              processed: true,
              pivt_document_id: processResponse.data?.documentId 
            })
            .eq("id", eventRecord.id);

          console.log(`Document processed successfully: ${event.file_name}`);
        } catch (processError: any) {
          console.error("Document processing failed:", processError);
          await supabase
            .from("vdr_document_events")
            .update({ 
              error_message: processError.message || "Processing failed" 
            })
            .eq("id", eventRecord.id);
        }
      }
    }

    // Update last sync time
    await supabase
      .from("vdr_connections")
      .update({ last_sync_at: new Date().toISOString() })
      .eq("id", connection.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        event_id: eventRecord.id,
        auto_ingested: shouldAutoIngest,
        file_name: event.file_name 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("VDR webhook error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
