import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { 
  DealSetupData, 
  UploadedDocument, 
  ExtractionResult, 
  Recipient, 
  Discrepancy,
  WaterfallTier
} from "@/components/deal-wizard/types";
import { Database } from "@/integrations/supabase/types";

type DiscrepancyType = Database["public"]["Enums"]["discrepancy_type"];
type DiscrepancySeverity = Database["public"]["Enums"]["discrepancy_severity"];
type TierType = Database["public"]["Enums"]["tier_type"];
type RelationshipType = Database["public"]["Enums"]["relationship_type"];

export const useDealPersistence = () => {
  // Create the initial deal record
  const createDeal = useCallback(async (dealId: string, dealSetup: DealSetupData, userId: string) => {
    const { error } = await supabase.from('deals').insert({
      id: dealId,
      name: dealSetup.dealName,
      total_consideration: dealSetup.purchasePrice,
      closing_date: dealSetup.expectedCloseDate || new Date().toISOString().split('T')[0],
      escrow_percentage: dealSetup.escrowPercentage,
      buyer_name: dealSetup.buyerName,
      target_company: dealSetup.targetName,
      status: 'setup',
      created_by: userId
    });

    if (error) throw error;

    // Create ontology relationship for the deal
    await createOntologyRelationship(dealId, 'deal', dealId, 'deal', 'PART_OF');

    return dealId;
  }, []);

  // Upload document to storage and create record
  const persistDocument = useCallback(async (
    dealId: string,
    doc: UploadedDocument,
    extraction: ExtractionResult | undefined,
    userId: string
  ) => {
    // Upload file to storage
    const filePath = `${dealId}/${doc.id}/${doc.file.name}`;
    const { error: uploadError } = await supabase.storage
      .from('deal-documents')
      .upload(filePath, doc.file, { upsert: true });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      // Continue even if storage fails - we can still save metadata
    }

    // Create document record (let DB generate the ID)
    const { data: docData, error: docError } = await supabase.from('deal_documents').insert([{
      deal_id: dealId,
      file_name: doc.file.name,
      file_path: filePath,
      file_type: doc.file.type,
      file_size: doc.file.size,
      category: doc.documentType,
      extracted_data: extraction?.extractedData as any || null,
      extraction_confidence: extraction?.confidence || null,
      extracted_fields_count: extraction?.fieldsExtracted || 0,
      extraction_status: doc.status,
      uploaded_by: userId
    }]).select().single();

    if (docError) throw docError;

    // Create ontology relationship: Deal -> Document
    await createOntologyRelationship(dealId, 'deal', docData.id, 'document', 'HAS_DOCUMENT');

    // Persist extracted data points
    if (extraction?.extractedData) {
      await persistDataPoints(dealId, docData.id, extraction.extractedData);
      
      // Also persist parties if extracted
      if (extraction.extractedData.parties && extraction.extractedData.parties.length > 0) {
        await persistParties(dealId, extraction.extractedData.parties);
      }
    }

    return docData;
  }, []);

  // Persist data points from extraction - comprehensive version
  const persistDataPoints = useCallback(async (
    dealId: string,
    documentId: string,
    extractedData: ExtractionResult['extractedData']
  ) => {
    const dataPoints: any[] = [];

    const addDataPoint = (fieldName: string, fieldValue: any, fieldType: string) => {
      if (fieldValue != null && fieldValue !== '') {
        dataPoints.push({
          deal_id: dealId,
          document_id: documentId,
          field_name: fieldName,
          field_value: String(fieldValue),
          field_type: fieldType
        });
      }
    };

    // Deal metadata fields - comprehensive extraction
    if (extractedData.dealMetadata) {
      const meta = extractedData.dealMetadata;
      addDataPoint('deal_name', meta.dealName, 'text');
      addDataPoint('buyer_name', meta.buyerName, 'text');
      addDataPoint('seller_name', meta.sellerName, 'text');
      addDataPoint('target_company', meta.targetCompany, 'text');
      addDataPoint('purchase_price', meta.purchasePrice, 'currency');
      addDataPoint('per_share_price', meta.perSharePrice, 'currency');
      addDataPoint('total_shares', meta.totalShares, 'number');
      addDataPoint('escrow_percentage', meta.escrowPercentage, 'percentage');
      addDataPoint('escrow_period_months', meta.escrowPeriodMonths, 'number');
      addDataPoint('closing_date', meta.closingDate, 'date');
      addDataPoint('signing_date', meta.signingDate, 'date');
      addDataPoint('deal_structure', meta.dealStructure, 'text');
      addDataPoint('exclusivity_period_days', meta.exclusivityPeriod, 'number');
      addDataPoint('due_diligence_period_days', meta.dueDiligencePeriod, 'number');
      addDataPoint('breakup_fee', meta.breakupFee, 'currency');
      addDataPoint('employee_retention', meta.employeeRetention, 'text');
      addDataPoint('non_compete_period_months', meta.nonCompetePeriod, 'number');
      addDataPoint('indemnification_cap', meta.indemnificationCap, 'currency');
      addDataPoint('indemnification_basket', meta.indemnificationBasket, 'currency');
      addDataPoint('rw_insurance', meta.rwInsurance, 'boolean');
      addDataPoint('earnout_amount', meta.earnoutAmount, 'currency');
      addDataPoint('earnout_terms', meta.earnoutTerms, 'text');
      addDataPoint('legal_fees', meta.legalFees, 'currency');
      addDataPoint('advisory_fees', meta.advisoryFees, 'currency');
      addDataPoint('transaction_expenses', meta.transactionExpenses, 'currency');
      
      // Key conditions as JSON
      if (meta.keyConditions && meta.keyConditions.length > 0) {
        addDataPoint('key_conditions', JSON.stringify(meta.keyConditions), 'json');
      }
      
      // Parties list
      if (meta.parties && meta.parties.length > 0) {
        addDataPoint('parties_list', JSON.stringify(meta.parties), 'json');
      }
    }

    // Timeline fields
    if (extractedData.timeline) {
      const timeline = extractedData.timeline;
      addDataPoint('signing_date', timeline.signingDate, 'date');
      addDataPoint('announcement_date', timeline.announcementDate, 'date');
      addDataPoint('due_diligence_start', timeline.dueDiligenceStart, 'date');
      addDataPoint('due_diligence_end', timeline.dueDiligenceEnd, 'date');
      addDataPoint('exclusivity_start', timeline.exclusivityStart, 'date');
      addDataPoint('exclusivity_end', timeline.exclusivityEnd, 'date');
      addDataPoint('regulatory_filing_date', timeline.regulatoryFilingDate, 'date');
      addDataPoint('shareholder_approval_date', timeline.shareholderApprovalDate, 'date');
      addDataPoint('expected_closing_date', timeline.expectedClosingDate, 'date');
      addDataPoint('actual_closing_date', timeline.actualClosingDate, 'date');
      addDataPoint('escrow_release_date', timeline.escrowReleaseDate, 'date');
      addDataPoint('first_closing_date', timeline.firstClosingDate, 'date');
      addDataPoint('second_closing_date', timeline.secondClosingDate, 'date');
    }

    // Financial fields
    if (extractedData.financials) {
      const fin = extractedData.financials;
      addDataPoint('escrow_amount', fin.escrowAmount, 'currency');
      addDataPoint('legal_fees', fin.legalFees, 'currency');
      addDataPoint('advisory_fees', fin.advisoryFees, 'currency');
      addDataPoint('accounting_fees', fin.accountingFees, 'currency');
      addDataPoint('transaction_expenses', fin.transactionExpenses, 'currency');
      addDataPoint('management_bonuses', fin.managementBonuses, 'currency');
      addDataPoint('earnout_amount', fin.earnoutAmount, 'currency');
      addDataPoint('indemnification_cap', fin.indemnificationCap, 'currency');
      addDataPoint('indemnification_basket', fin.indemnificationBasket, 'currency');
      addDataPoint('indemnification_deductible', fin.indemnificationDeductible, 'currency');
      addDataPoint('rw_insurance_premium', fin.rwInsurancePremium, 'currency');
      addDataPoint('breakup_fee', fin.breakupFee, 'currency');
      
      if (fin.escrowReleaseConditions && fin.escrowReleaseConditions.length > 0) {
        addDataPoint('escrow_release_conditions', JSON.stringify(fin.escrowReleaseConditions), 'json');
      }
      
      // Tax withholdings
      if (fin.taxWithholdings) {
        addDataPoint('federal_withholding', fin.taxWithholdings.federalWithholding, 'currency');
        addDataPoint('state_withholding', fin.taxWithholdings.stateWithholding, 'currency');
        addDataPoint('fica_withholding', fin.taxWithholdings.ficaWithholding, 'currency');
        addDataPoint('total_withholding', fin.taxWithholdings.totalWithholding, 'currency');
      }
    }

    // Conditions fields
    if (extractedData.conditions) {
      const cond = extractedData.conditions;
      addDataPoint('mac_clause', cond.materialAdverseChangeClause, 'text');
      addDataPoint('non_compete_period_months', cond.nonCompetePeriodMonths, 'number');
      addDataPoint('non_solicit_period_months', cond.nonSolicitPeriodMonths, 'number');
      addDataPoint('employee_retention_terms', cond.employeeRetentionTerms, 'text');
      addDataPoint('governing_law', cond.governingLaw, 'text');
      addDataPoint('dispute_resolution', cond.disputeResolution, 'text');
      
      if (cond.keyConditions && cond.keyConditions.length > 0) {
        addDataPoint('key_conditions', JSON.stringify(cond.keyConditions), 'json');
      }
      if (cond.closingConditions && cond.closingConditions.length > 0) {
        addDataPoint('closing_conditions', JSON.stringify(cond.closingConditions), 'json');
      }
    }

    if (dataPoints.length > 0) {
      const { error } = await supabase.from('data_points').insert(dataPoints);
      if (error) console.error('Error persisting data points:', error);
    }
  }, []);

  // Persist parties to database
  const persistParties = useCallback(async (dealId: string, parties: any[]) => {
    if (!parties || parties.length === 0) return [];

    const partyRecords = parties.map(p => ({
      deal_id: dealId,
      name: p.name,
      role: p.role || 'advisor',
      contact_email: p.contactEmail || null,
      contact_phone: p.contactPhone || null,
      address: p.address ? { full: p.address } : null,
      metadata: {
        contactName: p.contactName,
        source: p.source || 'extracted'
      }
    }));

    const { data: insertedParties, error } = await supabase
      .from('parties')
      .insert(partyRecords)
      .select();

    if (error) {
      console.error('Error persisting parties:', error);
      return [];
    }

    // Create ontology relationships for each party
    for (const party of insertedParties || []) {
      await createOntologyRelationship(dealId, 'deal', party.id, 'party', 'HAS_PARTY');
    }

    return insertedParties || [];
  }, []);

  // Persist recipients to database
  const persistRecipients = useCallback(async (dealId: string, recipients: Recipient[]) => {
    if (recipients.length === 0) return [];

    const recipientRecords = recipients.map(r => ({
      deal_id: dealId,
      full_name: r.name,
      email: r.email || `${r.name.toLowerCase().replace(/\s+/g, '.').replace(/[^a-z0-9.]/g, '')}@placeholder.com`,
      recipient_type: r.type || 'individual',
      shares: r.shares || null,
      percentage: r.ownershipPercentage || null,
      gross_amount: r.grossAmount || null,
      net_amount: r.netPayment || null,
      bank_name: r.bankName || null,
      routing_number: r.routingNumber || null,
      account_number: r.accountNumber || null,
      verification_status: r.status === 'verified' ? 'verified' : 'pending',
      verification_score: r.source === 'merged' ? 100 : 50
    }));

    const { data: insertedRecipients, error } = await supabase
      .from('recipients')
      .insert(recipientRecords)
      .select();
    
    if (error) throw error;

    // Create ontology relationships for each recipient
    for (const rec of insertedRecipients || []) {
      await createOntologyRelationship(dealId, 'deal', rec.id, 'recipient', 'HAS_RECIPIENT');
    }

    return insertedRecipients || [];
  }, []);

  // Persist waterfall tiers
  const persistWaterfallTiers = useCallback(async (dealId: string, tiers: WaterfallTier[]) => {
    if (!tiers || tiers.length === 0) {
      // Create default tiers if none extracted
      const defaultTiers = [
        { tier_number: 1, tier_name: 'Transaction Expenses', tier_type: 'other' as TierType, total_amount: 0 },
        { tier_number: 2, tier_name: 'Debt Payoff', tier_type: 'debt' as TierType, total_amount: 0 },
        { tier_number: 3, tier_name: 'Holdbacks', tier_type: 'other' as TierType, total_amount: 0 },
        { tier_number: 4, tier_name: 'Equity Distribution', tier_type: 'common_equity' as TierType, total_amount: 0 }
      ].map(t => ({ ...t, deal_id: dealId }));

      const { error } = await supabase.from('waterfall_tiers').insert(defaultTiers);
      if (error) console.error('Error creating default tiers:', error);
      return;
    }

    const tierRecords = tiers.map(t => ({
      deal_id: dealId,
      tier_number: t.tierNumber,
      tier_name: t.category,
      tier_type: mapTierType(t.category),
      total_amount: t.totalAmount,
      description: t.items?.map(i => i.description).join('; ') || null
    }));

    const { error } = await supabase.from('waterfall_tiers').insert(tierRecords);
    if (error) throw error;

    // Create ontology relationships
    for (const tier of tierRecords) {
      await createOntologyRelationship(dealId, 'deal', tier.tier_number.toString(), 'waterfall_tier', 'HAS_TIER');
    }
  }, []);

  // Persist discrepancies
  const persistDiscrepancies = useCallback(async (dealId: string, discrepancies: Discrepancy[], recipients: any[]) => {
    if (discrepancies.length === 0) return;

    const discrepancyRecords = discrepancies.map(d => {
      // Try to find recipient by name in persisted recipients
      const recipientId = recipients.find(r => r.full_name === d.recipientName)?.id || null;
      return {
        deal_id: dealId,
        type: d.type as DiscrepancyType,
        severity: d.severity as DiscrepancySeverity,
        field: d.field,
        description: d.description,
        source_a_label: d.sourceALabel,
        source_a_value: d.sourceAValue,
        source_b_label: d.sourceBLabel,
        source_b_value: d.sourceBValue,
        variance: d.variance || null,
        variance_description: d.varianceDescription || null,
        status: d.status === 'resolved' ? 'resolved' as const : d.status === 'ignored' ? 'ignored' as const : 'pending' as const,
        resolution_notes: d.resolution || null,
        recipient_id: recipientId
      };
    });

    const { data: insertedDiscrepancies, error } = await supabase
      .from('deal_discrepancies')
      .insert(discrepancyRecords)
      .select();
    
    if (error) throw error;

    // Create ontology relationships
    for (const d of insertedDiscrepancies || []) {
      await createOntologyRelationship(dealId, 'deal', d.id, 'discrepancy', 'HAS_DISCREPANCY');
    }
  }, []);

  // Update deal status
  const updateDealStatus = useCallback(async (dealId: string, status: 'setup' | 'in_progress' | 'ready' | 'executed' | 'completed') => {
    const { error } = await supabase.from('deals').update({ status }).eq('id', dealId);
    if (error) throw error;
  }, []);

  // Create ontology relationship
  const createOntologyRelationship = async (
    fromId: string,
    fromType: string,
    toId: string,
    toType: string,
    relationshipType: RelationshipType
  ) => {
    try {
      await supabase.from('ontology_relationships').insert({
        from_id: fromId,
        from_type: fromType,
        to_id: toId,
        to_type: toType,
        relationship_type: relationshipType
      });
    } catch (err) {
      console.error('Error creating ontology relationship:', err);
    }
  };

  // Helper to map tier category to tier type
  const mapTierType = (category: string): TierType => {
    const lower = category.toLowerCase();
    if (lower.includes('debt')) return 'debt';
    if (lower.includes('preferred')) return 'preferred_equity';
    if (lower.includes('common') || lower.includes('equity')) return 'common_equity';
    return 'other';
  };

  // Full persistence flow for approval
  const persistDealData = useCallback(async (
    dealId: string,
    dealSetup: DealSetupData,
    documents: UploadedDocument[],
    recipients: Recipient[],
    discrepancies: Discrepancy[],
    waterfallTiers: WaterfallTier[]
  ) => {
    // Persist recipients first - we need the DB IDs for discrepancy linking
    const insertedRecipients = await persistRecipients(dealId, recipients);

    // Persist waterfall tiers
    await persistWaterfallTiers(dealId, waterfallTiers);

    // Persist discrepancies with the inserted recipient IDs
    await persistDiscrepancies(dealId, discrepancies, insertedRecipients);

    // Update deal status to in_progress
    await updateDealStatus(dealId, 'in_progress');

    return { success: true };
  }, [persistRecipients, persistWaterfallTiers, persistDiscrepancies, updateDealStatus]);

  return {
    createDeal,
    persistDocument,
    persistRecipients,
    persistWaterfallTiers,
    persistDiscrepancies,
    persistDealData,
    updateDealStatus
  };
};
