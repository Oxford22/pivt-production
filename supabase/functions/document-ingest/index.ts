/**
 * Document Ingest Edge Function
 * 
 * Entry point for the autonomous document processing pipeline.
 * Triggered by Supabase Storage webhook on file upload.
 * Creates document record and triggers classification.
 * 
 * POST /document-ingest
 * Body: Storage webhook payload OR { deal_id, filename, storage_path, ... }
 * Returns: Document ID and pipeline status
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
} from '../_shared/utils.ts';

interface StorageWebhookPayload {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  record: {
    id: string;
    bucket_id: string;
    name: string;
    owner: string;
    created_at: string;
    updated_at: string;
    last_accessed_at: string;
    metadata: {
      mimetype?: string;
      size?: number;
      cacheControl?: string;
    };
  };
}

interface DirectUploadPayload {
  deal_id: string;
  filename: string;
  storage_path: string;
  mime_type?: string;
  size_bytes?: number;
  uploaded_by?: string;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const supabase = getSupabaseClient();
    const payload = await req.json();

    let dealId: string;
    let filename: string;
    let storagePath: string;
    let mimeType: string | undefined;
    let sizeBytes: number | undefined;
    let uploadedBy: string | undefined;

    // Determine if this is a storage webhook or direct API call
    if (payload.type === 'INSERT' && payload.record) {
      // Storage webhook payload
      const webhookPayload = payload as StorageWebhookPayload;
      const record = webhookPayload.record;
      
      // Extract deal_id from path: deals/{deal_id}/documents/{filename}
      const pathParts = record.name.split('/');
      if (pathParts.length < 3 || pathParts[0] !== 'deals') {
        console.log('Ignoring non-deal file upload:', record.name);
        return successResponse({ success: true, ignored: true, reason: 'Not a deal document' });
      }
      
      dealId = pathParts[1];
      filename = pathParts[pathParts.length - 1];
      storagePath = record.name;
      mimeType = record.metadata?.mimetype;
      sizeBytes = record.metadata?.size;
      uploadedBy = record.owner;
    } else {
      // Direct API call
      const directPayload = payload as DirectUploadPayload;
      
      if (!directPayload.deal_id || !directPayload.storage_path) {
        return errorResponse('Missing required fields: deal_id, storage_path');
      }
      
      dealId = directPayload.deal_id;
      filename = directPayload.filename || directPayload.storage_path.split('/').pop() || 'unknown';
      storagePath = directPayload.storage_path;
      mimeType = directPayload.mime_type;
      sizeBytes = directPayload.size_bytes;
      uploadedBy = directPayload.uploaded_by;
    }

    // Check if document already exists (idempotency)
    const { data: existingDoc } = await supabase
      .from('documents')
      .select('id')
      .eq('storage_path', storagePath)
      .single();

    if (existingDoc) {
      console.log('Document already exists:', existingDoc.id);
      return successResponse({ 
        success: true, 
        document_id: existingDoc.id, 
        already_exists: true 
      });
    }

    // Create document record
    const { data: document, error: insertError } = await supabase
      .from('documents')
      .insert({
        deal_id: dealId,
        filename,
        storage_path: storagePath,
        mime_type: mimeType,
        size_bytes: sizeBytes,
        uploaded_by: uploadedBy,
        processing_status: 'queued',
        uploaded_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertError) {
      console.error('Failed to create document:', insertError);
      return errorResponse('Failed to create document record', 500);
    }

    console.log('Document created:', document.id);

    // Initialize pipeline state
    await supabase.rpc('update_pipeline_stage', {
      p_document_id: document.id,
      p_deal_id: dealId,
      p_stage: 'ingested',
      p_metadata: { filename, mime_type: mimeType, size_bytes: sizeBytes },
    });

    // Create audit event
    await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/audit-create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({
        deal_id: dealId,
        event_type: 'document_uploaded',
        actor_id: uploadedBy || 'system',
        actor_name: 'Document Upload',
        actor_email: 'upload@pivt.com',
        action: `Document uploaded: ${filename}`,
        details: `File ${filename} (${mimeType || 'unknown type'}) uploaded and queued for processing`,
        entity_type: 'document',
        entity_id: document.id,
        entity_name: filename,
        metadata: { mime_type: mimeType, size_bytes: sizeBytes },
      }),
    });

    // Update pipeline state to classifying
    await supabase.rpc('update_pipeline_stage', {
      p_document_id: document.id,
      p_deal_id: dealId,
      p_stage: 'classifying',
      p_metadata: {},
    });

    // Trigger classification (async - don't wait for response)
    const classifyPromise = fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/document-classify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({
        document_id: document.id,
        deal_id: dealId,
        storage_path: storagePath,
        trigger_extraction: true, // Auto-trigger extraction after classification
        trigger_validation: true, // Auto-trigger cross-validation after extraction
      }),
    });

    // Fire and forget - don't wait for classification to complete
    classifyPromise.catch(err => {
      console.error('Classification trigger error:', err);
    });

    return successResponse({
      success: true,
      document_id: document.id,
      deal_id: dealId,
      filename,
      pipeline_status: 'classifying',
      message: 'Document ingested and classification started',
    });

  } catch (error) {
    console.error('Document ingest error:', error);
    return errorResponse('Internal server error', 500);
  }
});
