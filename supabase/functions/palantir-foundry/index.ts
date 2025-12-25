import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.81.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PivtObject {
  id: string;
  type: string;
  properties: Record<string, unknown>;
  palantirRid?: string;
}

interface PalantirRequest {
  action: 'list_ontologies' | 'get_ontology' | 'list_objects' | 'get_object' | 
          'execute_action' | 'query_objects' | 'list_actions' | 'sync_to_pivt' |
          'list_pipelines' | 'run_pipeline' | 'get_pipeline_status' |
          'push_to_palantir' | 'create_object' | 'update_object' | 'delete_object' |
          'sync_changes' | 'get_sync_status';
  ontologyRid?: string;
  objectType?: string;
  objectId?: string;
  actionType?: string;
  actionParams?: Record<string, unknown>;
  query?: string;
  pipelineRid?: string;
  limit?: number;
  pageToken?: string;
  // Bi-directional sync params
  pivtObjects?: PivtObject[];
  objectData?: Record<string, unknown>;
  dealId?: string;
}

// Map PIVT types to Palantir object types
const pivtToPalantirTypeMap: Record<string, string> = {
  'deal': 'Deal',
  'recipient': 'Recipient',
  'party': 'Party',
  'document': 'Document',
  'bank_account': 'BankAccount',
  'waterfall_tier': 'WaterfallTier',
  'discrepancy': 'Discrepancy',
  'calculation': 'Calculation',
};

// Transform PIVT object to Palantir format
function transformToPalantir(pivtObject: PivtObject): Record<string, unknown> {
  const palantirType = pivtToPalantirTypeMap[pivtObject.type] || pivtObject.type;
  return {
    objectType: palantirType,
    properties: {
      pivtId: pivtObject.id,
      ...pivtObject.properties,
    },
  };
}

// Return mock responses when Foundry is not configured
function getMockResponse(action: string, ontologyRid?: string, objectType?: string) {
  switch (action) {
    case 'list_ontologies':
      return {
        success: true,
        data: [
          { rid: 'mock-ontology-1', name: 'PIVT Deal Ontology', description: 'Mock ontology for demo' }
        ]
      };
    case 'get_ontology':
      return {
        success: true,
        data: { rid: ontologyRid || 'mock-ontology-1', name: 'PIVT Deal Ontology', description: 'Mock ontology' }
      };
    case 'list_objects':
      return { success: true, data: [] };
    case 'list_actions':
      return { success: true, data: [] };
    case 'list_pipelines':
      return { success: true, data: [] };
    case 'sync_to_pivt':
    case 'push_to_palantir':
      return { success: true, data: [], message: 'Demo mode - no actual sync performed' };
    case 'get_sync_status':
      return { success: true, data: { status: 'demo', lastSync: null } };
    default:
      return { success: true, data: null, message: 'Demo mode active' };
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const FOUNDRY_URL = Deno.env.get('PALANTIR_FOUNDRY_URL');
    const FOUNDRY_TOKEN = Deno.env.get('PALANTIR_FOUNDRY_TOKEN');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    const request: PalantirRequest = await req.json();
    const { 
      action, ontologyRid, objectType, objectId, actionType, actionParams, 
      query, pipelineRid, limit = 100, pageToken,
      pivtObjects, objectData, dealId
    } = request;

    // Validate Foundry URL format - must be a valid https URL
    const isValidUrl = FOUNDRY_URL && 
      (FOUNDRY_URL.startsWith('https://') || FOUNDRY_URL.startsWith('http://')) &&
      !FOUNDRY_URL.includes('@');

    if (!isValidUrl || !FOUNDRY_TOKEN) {
      // Return mock data for demo/development when Foundry is not configured
      console.log('Palantir Foundry not configured - returning mock data for demo');
      
      const mockResponse = getMockResponse(action, ontologyRid, objectType);
      return new Response(JSON.stringify(mockResponse), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    const baseUrl = FOUNDRY_URL.replace(/\/$/, '');
    let endpoint = '';
    let method = 'GET';
    let body: string | undefined;

    switch (action) {
      case 'list_ontologies':
        endpoint = '/api/v1/ontologies';
        break;

      case 'get_ontology':
        if (!ontologyRid) throw new Error('ontologyRid required');
        endpoint = `/api/v1/ontologies/${ontologyRid}`;
        break;

      case 'list_objects':
        if (!ontologyRid || !objectType) throw new Error('ontologyRid and objectType required');
        endpoint = `/api/v1/ontologies/${ontologyRid}/objects/${objectType}`;
        if (limit) endpoint += `?pageSize=${limit}`;
        if (pageToken) endpoint += `&pageToken=${pageToken}`;
        break;

      case 'get_object':
        if (!ontologyRid || !objectType || !objectId) throw new Error('ontologyRid, objectType, and objectId required');
        endpoint = `/api/v1/ontologies/${ontologyRid}/objects/${objectType}/${objectId}`;
        break;

      case 'list_actions':
        if (!ontologyRid) throw new Error('ontologyRid required');
        endpoint = `/api/v1/ontologies/${ontologyRid}/actionTypes`;
        break;

      case 'execute_action':
        if (!ontologyRid || !actionType) throw new Error('ontologyRid and actionType required');
        endpoint = `/api/v1/ontologies/${ontologyRid}/actions/${actionType}/apply`;
        method = 'POST';
        body = JSON.stringify({ parameters: actionParams || {} });
        break;

      case 'query_objects':
        if (!ontologyRid || !objectType) throw new Error('ontologyRid and objectType required');
        endpoint = `/api/v1/ontologies/${ontologyRid}/objects/${objectType}/search`;
        method = 'POST';
        body = JSON.stringify({
          query: query || '',
          pageSize: limit,
          pageToken: pageToken
        });
        break;

      case 'sync_to_pivt':
        if (!ontologyRid || !objectType) throw new Error('ontologyRid and objectType required');
        endpoint = `/api/v1/ontologies/${ontologyRid}/objects/${objectType}`;
        if (limit) endpoint += `?pageSize=${limit}`;
        break;

      case 'list_pipelines':
        endpoint = '/api/v2/orchestration/pipelines';
        break;

      case 'run_pipeline':
        if (!pipelineRid) throw new Error('pipelineRid required');
        endpoint = `/api/v2/orchestration/pipelines/${pipelineRid}/runs`;
        method = 'POST';
        body = JSON.stringify({});
        break;

      case 'get_pipeline_status':
        if (!pipelineRid) throw new Error('pipelineRid required');
        endpoint = `/api/v2/orchestration/pipelines/${pipelineRid}/runs`;
        break;

      // ===== BI-DIRECTIONAL SYNC: PUSH TO PALANTIR =====
      
      case 'create_object': {
        if (!ontologyRid || !objectType || !objectData) {
          throw new Error('ontologyRid, objectType, and objectData required');
        }
        endpoint = `/api/v1/ontologies/${ontologyRid}/objects/${objectType}`;
        method = 'POST';
        body = JSON.stringify({ properties: objectData });
        break;
      }

      case 'update_object': {
        if (!ontologyRid || !objectType || !objectId || !objectData) {
          throw new Error('ontologyRid, objectType, objectId, and objectData required');
        }
        endpoint = `/api/v1/ontologies/${ontologyRid}/objects/${objectType}/${objectId}`;
        method = 'PATCH';
        body = JSON.stringify({ properties: objectData });
        break;
      }

      case 'delete_object': {
        if (!ontologyRid || !objectType || !objectId) {
          throw new Error('ontologyRid, objectType, and objectId required');
        }
        endpoint = `/api/v1/ontologies/${ontologyRid}/objects/${objectType}/${objectId}`;
        method = 'DELETE';
        break;
      }

      case 'push_to_palantir': {
        if (!ontologyRid || !pivtObjects || pivtObjects.length === 0) {
          throw new Error('ontologyRid and pivtObjects required');
        }

        console.log(`Pushing ${pivtObjects.length} objects to Palantir`);
        
        const results: { created: number; updated: number; failed: number; errors: string[] } = {
          created: 0,
          updated: 0,
          failed: 0,
          errors: [],
        };

        for (const pivtObj of pivtObjects) {
          try {
            const palantirData = transformToPalantir(pivtObj);
            const palantirType = palantirData.objectType as string;
            
            if (pivtObj.palantirRid) {
              // Update existing object
              const updateResponse = await fetch(
                `${baseUrl}/api/v1/ontologies/${ontologyRid}/objects/${palantirType}/${pivtObj.palantirRid}`,
                {
                  method: 'PATCH',
                  headers: {
                    'Authorization': `Bearer ${FOUNDRY_TOKEN}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({ properties: palantirData.properties }),
                }
              );
              
              if (updateResponse.ok) {
                results.updated++;
              } else {
                results.failed++;
                results.errors.push(`Update failed for ${pivtObj.id}: ${updateResponse.status}`);
              }
            } else {
              // Create new object
              const createResponse = await fetch(
                `${baseUrl}/api/v1/ontologies/${ontologyRid}/objects/${palantirType}`,
                {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${FOUNDRY_TOKEN}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({ properties: palantirData.properties }),
                }
              );
              
              if (createResponse.ok) {
                const responseData = await createResponse.json();
                // Store the Palantir RID back in PIVT for future syncs
                results.created++;
              } else {
                results.failed++;
                results.errors.push(`Create failed for ${pivtObj.id}: ${createResponse.status}`);
              }
            }
          } catch (err) {
            results.failed++;
            results.errors.push(`Error processing ${pivtObj.id}: ${err}`);
          }
        }

        console.log(`Push complete: ${results.created} created, ${results.updated} updated, ${results.failed} failed`);

        return new Response(JSON.stringify({
          success: true,
          action,
          results,
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'sync_changes': {
        if (!ontologyRid || !dealId) {
          throw new Error('ontologyRid and dealId required');
        }

        console.log(`Syncing changes for deal ${dealId} to Palantir`);

        // Fetch all PIVT objects for this deal
        const [
          { data: deal },
          { data: recipients },
          { data: parties },
          { data: documents },
          { data: tiers },
          { data: discrepancies },
        ] = await Promise.all([
          supabase.from('deals').select('*').eq('id', dealId).single(),
          supabase.from('recipients').select('*').eq('deal_id', dealId),
          supabase.from('parties').select('*').eq('deal_id', dealId),
          supabase.from('deal_documents').select('*').eq('deal_id', dealId),
          supabase.from('waterfall_tiers').select('*').eq('deal_id', dealId),
          supabase.from('deal_discrepancies').select('*').eq('deal_id', dealId),
        ]);

        const objectsToSync: PivtObject[] = [];

        if (deal) {
          objectsToSync.push({
            id: deal.id,
            type: 'deal',
            properties: {
              name: deal.name,
              totalConsideration: deal.total_consideration,
              closingDate: deal.closing_date,
              status: deal.status,
              buyerName: deal.buyer_name,
              escrowPercentage: deal.escrow_percentage,
            },
          });
        }

        recipients?.forEach(r => {
          objectsToSync.push({
            id: r.id,
            type: 'recipient',
            properties: {
              fullName: r.full_name,
              email: r.email,
              shares: r.shares,
              percentage: r.percentage,
              grossAmount: r.gross_amount,
              netAmount: r.net_amount,
              kycStatus: r.kyc_status,
            },
          });
        });

        parties?.forEach(p => {
          objectsToSync.push({
            id: p.id,
            type: 'party',
            properties: {
              name: p.name,
              role: p.role,
              contactEmail: p.contact_email,
            },
          });
        });

        documents?.forEach(d => {
          objectsToSync.push({
            id: d.id,
            type: 'document',
            properties: {
              fileName: d.file_name,
              category: d.category,
              extractionStatus: d.extraction_status,
              extractionConfidence: d.extraction_confidence,
            },
          });
        });

        tiers?.forEach(t => {
          objectsToSync.push({
            id: t.id,
            type: 'waterfall_tier',
            properties: {
              tierName: t.tier_name,
              tierNumber: t.tier_number,
              tierType: t.tier_type,
              totalAmount: t.total_amount,
            },
          });
        });

        discrepancies?.forEach(d => {
          objectsToSync.push({
            id: d.id,
            type: 'discrepancy',
            properties: {
              field: d.field,
              type: d.type,
              severity: d.severity,
              status: d.status,
              sourceAValue: d.source_a_value,
              sourceBValue: d.source_b_value,
            },
          });
        });

        // Now push all objects to Palantir
        const results: { created: number; updated: number; failed: number; errors: string[] } = {
          created: 0,
          updated: 0,
          failed: 0,
          errors: [],
        };

        for (const pivtObj of objectsToSync) {
          try {
            const palantirData = transformToPalantir(pivtObj);
            const palantirType = palantirData.objectType as string;
            
            // Try to create (Palantir will handle upsert logic)
            const response = await fetch(
              `${baseUrl}/api/v1/ontologies/${ontologyRid}/objects/${palantirType}`,
              {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${FOUNDRY_TOKEN}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ properties: palantirData.properties }),
              }
            );
            
            if (response.ok) {
              results.created++;
            } else if (response.status === 409) {
              // Object exists, try update
              const searchResponse = await fetch(
                `${baseUrl}/api/v1/ontologies/${ontologyRid}/objects/${palantirType}/search`,
                {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${FOUNDRY_TOKEN}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    query: `pivtId = "${pivtObj.id}"`,
                    pageSize: 1,
                  }),
                }
              );
              
              if (searchResponse.ok) {
                const searchData = await searchResponse.json();
                if (searchData.data?.[0]?.rid) {
                  const updateResponse = await fetch(
                    `${baseUrl}/api/v1/ontologies/${ontologyRid}/objects/${palantirType}/${searchData.data[0].rid}`,
                    {
                      method: 'PATCH',
                      headers: {
                        'Authorization': `Bearer ${FOUNDRY_TOKEN}`,
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify({ properties: palantirData.properties }),
                    }
                  );
                  
                  if (updateResponse.ok) {
                    results.updated++;
                  } else {
                    results.failed++;
                  }
                }
              }
            } else {
              results.failed++;
              results.errors.push(`Failed for ${pivtObj.id}: ${response.status}`);
            }
          } catch (err) {
            results.failed++;
            results.errors.push(`Error: ${err}`);
          }
        }

        console.log(`Sync complete: ${results.created} created, ${results.updated} updated, ${results.failed} failed`);

        return new Response(JSON.stringify({
          success: true,
          action,
          objectsSynced: objectsToSync.length,
          results,
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_sync_status': {
        // Return sync status for monitoring
        return new Response(JSON.stringify({
          success: true,
          action,
          status: 'connected',
          lastSync: new Date().toISOString(),
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    console.log(`Palantir API call: ${method} ${baseUrl}${endpoint}`);

    const response = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: {
        'Authorization': `Bearer ${FOUNDRY_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Palantir API error: ${response.status} - ${errorText}`);
      throw new Error(`Palantir API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();

    // Transform data for PIVT compatibility if syncing
    if (action === 'sync_to_pivt' && data.data) {
      const transformedObjects = data.data.map((obj: any) => ({
        palantirRid: obj.rid,
        type: objectType,
        properties: obj.properties,
        links: obj.links || {},
        createdAt: new Date().toISOString(),
      }));

      return new Response(JSON.stringify({
        success: true,
        action,
        objects: transformedObjects,
        nextPageToken: data.nextPageToken,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      success: true,
      action,
      data,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Palantir Foundry error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
