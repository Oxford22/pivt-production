import { useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  useOntologyStore,
  type OntologyObjects,
  type OntologyRelationship,
  type DealObject,
  type PartyObject,
  type RecipientObject,
  type DocumentObject,
  type DataPointObject,
  type WaterfallTierObject,
  type DiscrepancyObject,
  type CalculationObject,
  type ObjectType,
  type RelationshipType,
  getObjectsByType,
  getObject,
  findObjectById,
  getRelated,
  getRelationships,
  findPath,
  getObjectGraph,
  getImpactRadius,
  getDealGraph,
  getRelatedByType,
  getLineage,
  getDependents,
  searchObjects,
} from '@/lib/ontology';

export function useOntology(dealId?: string) {
  // Refs to prevent infinite loops and enable cleanup
  const isFetchingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const currentDealIdRef = useRef<string | undefined>(dealId);

  // Use individual selectors to prevent re-renders from progress updates
  const objects = useOntologyStore(state => state.objects);
  const relationships = useOntologyStore(state => state.relationships);
  const indexes = useOntologyStore(state => state.indexes);
  const isLoading = useOntologyStore(state => state.isLoading);
  const loadingProgress = useOntologyStore(state => state.loadingProgress);
  const error = useOntologyStore(state => state.error);
  const storeDealId = useOntologyStore(state => state.dealId);

  // Keep dealId ref updated
  useEffect(() => {
    currentDealIdRef.current = dealId;
  }, [dealId]);

  // Load data when dealId changes
  useEffect(() => {
    if (!dealId) {
      useOntologyStore.getState().reset();
      return;
    }

    // Prevent concurrent fetches
    if (isFetchingRef.current) {
      console.log('[Ontology] Fetch already in progress, skipping');
      return;
    }

    // Cancel any previous fetch
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const fetchOntologyData = async () => {
      const {
        setLoading,
        setError,
        setDealId,
        setLoadingProgress,
        setObjects,
        setRelationships,
      } = useOntologyStore.getState();

      isFetchingRef.current = true;
      setLoading(true);
      setError(null);
      setDealId(dealId);
      setLoadingProgress(5);

      try {
        // Check if aborted
        if (abortController.signal.aborted) {
          isFetchingRef.current = false;
          return;
        }

        // Check if user is authenticated
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (abortController.signal.aborted) {
          isFetchingRef.current = false;
          return;
        }

        if (sessionError) {
          console.error('Session error:', sessionError);
          setError('Authentication error. Please refresh and try again.');
          setLoading(false);
          isFetchingRef.current = false;
          return;
        }
        if (!session) {
          setError('Please sign in to view this deal.');
          setLoading(false);
          isFetchingRef.current = false;
          return;
        }

        setLoadingProgress(15);

        // Fetch all data in parallel with a hard timeout
        const timeoutMs = 30000; // 30 second timeout
        const fetchPromise = Promise.all([
          supabase.from('deals').select('*').eq('id', dealId).maybeSingle(),
          supabase.from('parties').select('*').eq('deal_id', dealId),
          supabase.from('recipients').select('*').eq('deal_id', dealId),
          supabase.from('deal_documents').select('*').eq('deal_id', dealId),
          supabase.from('data_points').select('*').eq('deal_id', dealId),
          supabase.from('waterfall_tiers').select('*').eq('deal_id', dealId),
          supabase.from('deal_discrepancies').select('*').eq('deal_id', dealId),
          supabase.from('calculations').select('*').eq('deal_id', dealId),
          supabase.from('ontology_relationships').select('*').or(`from_id.eq.${dealId},to_id.eq.${dealId}`),
        ] as const);

        let result;
        try {
          result = await Promise.race([
            fetchPromise,
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Ontology load timed out after 30 seconds')), timeoutMs)
            ),
          ]);
        } catch (fetchError) {
          if (abortController.signal.aborted) {
            isFetchingRef.current = false;
            return;
          }
          console.error('Ontology fetch error:', fetchError);
          const message = fetchError instanceof Error ? fetchError.message : 'Network error loading deal data.';
          setError(`Failed to load deal data: ${message}`);
          setLoading(false);
          isFetchingRef.current = false;
          return;
        }

        if (abortController.signal.aborted) {
          isFetchingRef.current = false;
          return;
        }

        if (!Array.isArray(result)) {
          setError('Unknown error loading deal data');
          setLoading(false);
          isFetchingRef.current = false;
          return;
        }

        const [
          dealResult,
          partiesResult,
          recipientsResult,
          documentsResult,
          dataPointsResult,
          waterfallTiersResult,
          discrepanciesResult,
          calculationsResult,
          relationshipsResult,
        ] = result;

        setLoadingProgress(50);

        // Check for query errors
        if (dealResult?.error) {
          console.error('Deal query error:', dealResult.error);
          setError(`Failed to load deal: ${dealResult.error.message}`);
          setLoading(false);
          isFetchingRef.current = false;
          return;
        }

        // Extract data, handling errors gracefully
        const deal = dealResult.data;
        const parties = partiesResult.data || [];
        const recipients = recipientsResult.data || [];
        const documents = documentsResult.data || [];
        const dataPoints = dataPointsResult.data || [];
        const waterfallTiers = waterfallTiersResult.data || [];
        const discrepancies = discrepanciesResult.data || [];
        const calculations = calculationsResult.data || [];
        const dbRelationships = relationshipsResult.data || [];

        setLoadingProgress(60);
        
        if (!deal) {
          setError('Deal not found or you do not have access. Please ensure you are signed in and have permission to view this deal.');
          setLoading(false);
          isFetchingRef.current = false;
          return;
        }

        // Transform to ontology objects
        const ontologyObjects: OntologyObjects = {
          deals: {},
          parties: {},
          recipients: {},
          bank_accounts: {},
          documents: {},
          data_points: {},
          waterfalls: {},
          waterfall_tiers: {},
          escrows: {},
          discrepancies: {},
          calculations: {},
        };

        // Add deal
        ontologyObjects.deals[deal.id] = {
          id: deal.id,
          type: 'deal',
          name: deal.name,
          purchasePrice: Number(deal.total_consideration),
          currency: 'USD',
          closingDate: new Date(deal.closing_date),
          status: deal.status,
          buyerName: deal.buyer_name || undefined,
          targetCompany: deal.target_company || undefined,
          escrowPercentage: deal.escrow_percentage ? Number(deal.escrow_percentage) : undefined,
          escrowPeriodMonths: deal.escrow_period_months || undefined,
          perSharePrice: deal.per_share_price ? Number(deal.per_share_price) : undefined,
          createdAt: new Date(deal.created_at),
          updatedAt: new Date(deal.updated_at),
        } as DealObject;

        // Add parties
        parties.forEach((p) => {
          ontologyObjects.parties[p.id] = {
            id: p.id,
            type: 'party',
            dealId: p.deal_id,
            name: p.name,
            role: p.role as PartyObject['role'],
            contactEmail: p.contact_email || undefined,
            contactPhone: p.contact_phone || undefined,
            address: p.address as Record<string, unknown> || undefined,
            metadata: p.metadata as Record<string, unknown> || undefined,
            createdAt: new Date(p.created_at),
            updatedAt: new Date(p.updated_at),
          } as PartyObject;
        });

        // Add recipients
        recipients.forEach((r) => {
          ontologyObjects.recipients[r.id] = {
            id: r.id,
            type: 'recipient',
            dealId: r.deal_id,
            legalName: r.full_name,
            displayName: r.full_name,
            nameVariations: (r as any).name_variations || [],
            email: r.email,
            totalShares: r.shares || undefined,
            ownershipPercentage: r.percentage ? Number(r.percentage) : undefined,
            grossProceeds: r.gross_amount ? Number(r.gross_amount) : undefined,
            netProceeds: r.net_amount ? Number(r.net_amount) : undefined,
            paymentStatus: (r.verification_status as any) || 'pending',
            verificationScore: (r as any).verification_score || 0,
            kycStatus: r.kyc_status,
            bankValidated: r.bank_validated || false,
            affiliatedRecipientIds: (r as any).affiliated_recipient_ids || [],
            createdAt: new Date(r.created_at),
            updatedAt: new Date(r.updated_at),
          } as RecipientObject;

          // Create bank account object if bank info exists
          if (r.bank_name || r.routing_number || r.account_number) {
            const bankId = `bank_${r.id}`;
            ontologyObjects.bank_accounts[bankId] = {
              id: bankId,
              type: 'bank_account',
              recipientId: r.id,
              bankName: r.bank_name || undefined,
              routingNumber: r.routing_number || undefined,
              accountNumber: r.account_number || undefined,
              verificationStatus: r.bank_validated ? 'bank_confirmed' : 'unverified',
              createdAt: new Date(r.created_at),
            };
          }
        });

        // Add documents
        documents.forEach((d) => {
          ontologyObjects.documents[d.id] = {
            id: d.id,
            type: 'document',
            dealId: d.deal_id,
            filename: d.file_name,
            documentType: d.category || undefined,
            uploadDate: new Date(d.uploaded_at),
            extractionStatus: (d.extraction_status as any) || 'pending',
            confidenceScore: d.extraction_confidence ? Number(d.extraction_confidence) : undefined,
            extractedFieldsCount: (d as any).extracted_fields_count || 0,
            sourceHash: (d as any).source_hash || undefined,
            filePath: d.file_path,
            fileSize: d.file_size,
            category: d.category || undefined,
            createdAt: new Date(d.created_at),
            updatedAt: new Date(d.updated_at),
          } as DocumentObject;
        });

        // Add data points
        dataPoints.forEach((dp) => {
          ontologyObjects.data_points[dp.id] = {
            id: dp.id,
            type: 'data_point',
            dealId: dp.deal_id,
            documentId: dp.document_id || undefined,
            fieldName: dp.field_name,
            fieldValue: dp.field_value,
            fieldType: dp.field_type,
            pageNumber: dp.page_number || undefined,
            locationInDocument: dp.location_in_document as any || undefined,
            extractionConfidence: dp.extraction_confidence ? Number(dp.extraction_confidence) : undefined,
            isVerified: dp.is_verified || false,
            verifiedBy: dp.verified_by || undefined,
            verifiedAt: dp.verified_at ? new Date(dp.verified_at) : undefined,
            refersToType: dp.refers_to_type || undefined,
            refersToId: dp.refers_to_id || undefined,
            createdAt: new Date(dp.created_at),
            updatedAt: new Date(dp.updated_at),
          } as DataPointObject;
        });

        // Add waterfall tiers
        waterfallTiers.forEach((wt) => {
          ontologyObjects.waterfall_tiers[wt.id] = {
            id: wt.id,
            type: 'waterfall_tier',
            dealId: wt.deal_id,
            tierNumber: wt.tier_number,
            tierName: wt.tier_name,
            tierType: wt.tier_type,
            priority: wt.tier_number,
            tierAmount: Number(wt.total_amount),
            amountRemaining: (wt as any).amount_remaining ? Number((wt as any).amount_remaining) : 0,
            distributionRule: ((wt as any).distribution_rule as any) || 'pro_rata',
            description: wt.description || undefined,
            createdAt: new Date(wt.created_at),
            updatedAt: new Date(wt.updated_at),
          } as WaterfallTierObject;
        });

        // Add discrepancies
        discrepancies.forEach((disc) => {
          ontologyObjects.discrepancies[disc.id] = {
            id: disc.id,
            type: 'discrepancy',
            dealId: disc.deal_id,
            discrepancyType: disc.type.toUpperCase().replace(/_/g, '_') as any,
            severity: disc.severity,
            status: disc.status === 'pending' ? 'detected' : disc.status as any,
            description: disc.description,
            riskAmount: disc.variance ? Number(disc.variance) : undefined,
            detectedAt: new Date(disc.created_at),
            resolvedAt: disc.resolved_at ? new Date(disc.resolved_at) : undefined,
            resolvedBy: disc.resolved_by || undefined,
            resolutionNotes: disc.resolution_notes || undefined,
            field: disc.field,
            sourceALabel: disc.source_a_label,
            sourceAValue: disc.source_a_value,
            sourceBLabel: disc.source_b_label,
            sourceBValue: disc.source_b_value,
            variance: disc.variance ? Number(disc.variance) : undefined,
            recipientId: disc.recipient_id || undefined,
            createdAt: new Date(disc.created_at),
            updatedAt: new Date(disc.updated_at),
          } as DiscrepancyObject;
        });

        // Add calculations
        calculations.forEach((calc) => {
          ontologyObjects.calculations[calc.id] = {
            id: calc.id,
            type: 'calculation',
            dealId: calc.deal_id,
            calculationType: calc.calculation_type,
            formula: calc.formula,
            result: Number(calc.result),
            inputs: calc.inputs as any || [],
            outputDataPointId: calc.output_data_point_id || undefined,
            waterfallTierId: calc.waterfall_tier_id || undefined,
            createdBy: calc.created_by || undefined,
            createdAt: new Date(calc.created_at),
          } as CalculationObject;
        });

        if (abortController.signal.aborted) {
          isFetchingRef.current = false;
          return;
        }

        setLoadingProgress(70);

        // Build relationships (from explicit table + inferred)
        const ontologyRelationships: OntologyRelationship[] = [];

        // Add explicit relationships from DB
        dbRelationships.forEach((rel) => {
          ontologyRelationships.push({
            id: rel.id,
            fromType: rel.from_type as ObjectType,
            fromId: rel.from_id,
            toType: rel.to_type as ObjectType,
            toId: rel.to_id,
            relationshipType: rel.relationship_type as RelationshipType,
            metadata: rel.metadata as Record<string, unknown> || {},
            createdAt: new Date(rel.created_at),
          });
        });

        // Infer relationships from foreign keys
        // Deal -> Recipients
        recipients.forEach((r) => {
          ontologyRelationships.push({
            id: `inferred_deal_recipient_${r.id}`,
            fromType: 'deal',
            fromId: dealId,
            toType: 'recipient',
            toId: r.id,
            relationshipType: 'HAS_RECIPIENT',
            createdAt: new Date(),
          });
        });

        // Deal -> Documents
        documents.forEach((d) => {
          ontologyRelationships.push({
            id: `inferred_deal_document_${d.id}`,
            fromType: 'deal',
            fromId: dealId,
            toType: 'document',
            toId: d.id,
            relationshipType: 'HAS_DOCUMENT',
            createdAt: new Date(),
          });
        });

        // Deal -> Parties
        parties.forEach((p) => {
          ontologyRelationships.push({
            id: `inferred_deal_party_${p.id}`,
            fromType: 'deal',
            fromId: dealId,
            toType: 'party',
            toId: p.id,
            relationshipType: 'HAS_PARTY',
            createdAt: new Date(),
          });
        });

        // Deal -> Waterfall Tiers
        waterfallTiers.forEach((wt) => {
          ontologyRelationships.push({
            id: `inferred_deal_tier_${wt.id}`,
            fromType: 'deal',
            fromId: dealId,
            toType: 'waterfall_tier',
            toId: wt.id,
            relationshipType: 'HAS_TIER',
            createdAt: new Date(),
          });
        });

        // Deal -> Discrepancies
        discrepancies.forEach((disc) => {
          ontologyRelationships.push({
            id: `inferred_deal_discrepancy_${disc.id}`,
            fromType: 'deal',
            fromId: dealId,
            toType: 'discrepancy',
            toId: disc.id,
            relationshipType: 'HAS_DISCREPANCY',
            createdAt: new Date(),
          });
        });

        // Document -> DataPoints
        dataPoints.forEach((dp) => {
          if (dp.document_id) {
            ontologyRelationships.push({
              id: `inferred_doc_datapoint_${dp.id}`,
              fromType: 'document',
              fromId: dp.document_id,
              toType: 'data_point',
              toId: dp.id,
              relationshipType: 'CONTAINS',
              createdAt: new Date(),
            });
          }
        });

        // Recipients -> Bank Accounts
        recipients.forEach((r) => {
          if (r.bank_name || r.routing_number || r.account_number) {
            ontologyRelationships.push({
              id: `inferred_recipient_bank_${r.id}`,
              fromType: 'recipient',
              fromId: r.id,
              toType: 'bank_account',
              toId: `bank_${r.id}`,
              relationshipType: 'HAS_BANK_ACCOUNT',
              createdAt: new Date(),
            });
          }
        });

        // Discrepancy -> Recipient
        discrepancies.forEach((disc) => {
          if (disc.recipient_id) {
            ontologyRelationships.push({
              id: `inferred_disc_recipient_${disc.id}`,
              fromType: 'discrepancy',
              fromId: disc.id,
              toType: 'recipient',
              toId: disc.recipient_id,
              relationshipType: 'AFFECTS',
              createdAt: new Date(),
            });
          }
        });

        if (abortController.signal.aborted) {
          isFetchingRef.current = false;
          return;
        }

        setLoadingProgress(90);

        // Update store
        setObjects(ontologyObjects);
        setRelationships(ontologyRelationships);
        setLoadingProgress(100);
        setLoading(false);
        isFetchingRef.current = false;

      } catch (err) {
        if (abortController.signal.aborted) {
          isFetchingRef.current = false;
          return;
        }
        console.error('Error fetching ontology data:', err);
        const { setError: storeSetError, setLoading: storeSetLoading } = useOntologyStore.getState();
        storeSetError(err instanceof Error ? err.message : 'Failed to load ontology data');
        storeSetLoading(false);
        isFetchingRef.current = false;
      }
    };

    fetchOntologyData();

    // Cleanup: abort fetch on unmount or dealId change
    return () => {
      abortController.abort();
      isFetchingRef.current = false;
    };
  }, [dealId]); // Only depend on dealId, not fetchOntologyData

  // Memoized traversal functions bound to current state
  const traversal = useMemo(() => ({
    getObjectsByType: (type: ObjectType) => 
      getObjectsByType(objects, indexes, type),
    
    getObject: (type: ObjectType, id: string) => 
      getObject(objects, type, id),
    
    findObjectById: (id: string) => 
      findObjectById(objects, id),
    
    getRelated: (objectId: string, relationshipType?: RelationshipType, direction?: 'outgoing' | 'incoming' | 'both') =>
      getRelated(objects, indexes, objectId, relationshipType, direction),
    
    getRelationships: (objectIdArg: string, direction?: 'outgoing' | 'incoming' | 'both') =>
      getRelationships(indexes, objectIdArg, direction),
    
    findPath: (fromId: string, toId: string) =>
      findPath(objects, indexes, fromId, toId),
    
    getObjectGraph: (objectId: string, depth?: number) =>
      getObjectGraph(objects, indexes, objectId, depth),
    
    getImpactRadius: (objectId: string) =>
      getImpactRadius(objects, indexes, objectId),
    
    getDealGraph: (graphDealId: string) =>
      getDealGraph(objects, indexes, graphDealId),
    
    getRelatedByType: (objectId: string, targetType: ObjectType) =>
      getRelatedByType(objects, indexes, objectId, targetType),
    
    getLineage: (objectId: string) =>
      getLineage(objects, indexes, objectId),
    
    getDependents: (objectId: string) =>
      getDependents(objects, indexes, objectId),
    
    searchObjects: (query: string, types?: ObjectType[]) =>
      searchObjects(objects, query, types),
  }), [objects, indexes]);

  // Refresh function
  const refresh = () => {
    if (dealId && !isFetchingRef.current) {
      // Reset and trigger re-fetch by forcing a new effect cycle
      useOntologyStore.getState().reset();
      // Small delay to ensure reset completes
      setTimeout(() => {
        if (currentDealIdRef.current) {
          // Manually trigger fetch by updating a dependency would be complex,
          // so we just call the effect logic directly here
          window.location.reload(); // Simple approach for refresh
        }
      }, 100);
    }
  };

  const cancelLoading = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    isFetchingRef.current = false;
    const { setLoading, setLoadingProgress } = useOntologyStore.getState();
    setLoading(false);
    setLoadingProgress(0);
  };

  return {
    // State
    objects,
    relationships,
    indexes,
    isLoading,
    loadingProgress,
    error,
    dealId: storeDealId,
    
    // Actions
    refresh,
    cancelLoading,
    
    // Traversal functions
    ...traversal,
  };
}
