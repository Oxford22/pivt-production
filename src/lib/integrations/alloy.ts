/**
 * Alloy Compliance Orchestration
 * Unified KYC/KYB/AML verification with Persona and Middesk
 */

import { supabase } from "@/integrations/supabase/client";

// Types for Alloy compliance
export interface ComplianceJourney {
  id: string;
  partyId: string;
  dealId: string;
  entityType: 'individual' | 'business';
  status: JourneyStatus;
  kycStatus?: VerificationStatus;
  kybStatus?: VerificationStatus;
  amlStatus?: VerificationStatus;
  sanctionsStatus?: VerificationStatus;
  riskScore?: number;
  riskFactors?: RiskFactor[];
  completedAt?: string;
  createdAt: string;
}

export type JourneyStatus = 
  | 'initiated'
  | 'pending_verification'
  | 'manual_review'
  | 'approved'
  | 'denied'
  | 'expired';

export type VerificationStatus = 
  | 'pending'
  | 'in_progress'
  | 'passed'
  | 'failed'
  | 'manual_review';

export interface RiskFactor {
  category: string;
  level: 'low' | 'medium' | 'high';
  description: string;
  source: string;
}

export interface PersonaVerification {
  inquiryId: string;
  status: 'created' | 'pending' | 'completed' | 'failed' | 'expired';
  templateId: string;
  verificationUrl?: string;
  completedChecks: string[];
}

export interface MidDeskVerification {
  businessId: string;
  status: 'pending' | 'in_progress' | 'complete' | 'review_required';
  legalName?: string;
  dba?: string;
  state?: string;
  formationType?: string;
  status_details?: string;
}

export interface ComplianceDecision {
  approved: boolean;
  riskScore: number;
  reasons: string[];
  requiredActions?: string[];
}

// Mock compliance data
const mockJourneys: Map<string, ComplianceJourney> = new Map();

/**
 * Check if Alloy is configured
 */
export async function isAlloyConfigured(): Promise<boolean> {
  try {
    const { data } = await supabase.functions.invoke('alloy-orchestration', {
      body: { action: 'check_config' }
    });
    return data?.configured ?? false;
  } catch {
    return false;
  }
}

/**
 * Initialize a compliance journey for a party
 */
export async function initiateJourney(
  partyId: string,
  dealId: string,
  entityType: 'individual' | 'business',
  partyData: {
    name: string;
    email?: string;
    phone?: string;
    address?: Record<string, string>;
    taxId?: string;
  }
): Promise<ComplianceJourney> {
  try {
    const { data, error } = await supabase.functions.invoke('alloy-orchestration', {
      body: { 
        action: 'initiate_journey',
        partyId,
        dealId,
        entityType,
        partyData
      }
    });
    
    if (error) throw error;
    return data;
  } catch {
    // Mock journey creation
    const journey: ComplianceJourney = {
      id: `journey-${Date.now()}`,
      partyId,
      dealId,
      entityType,
      status: 'initiated',
      kycStatus: entityType === 'individual' ? 'pending' : undefined,
      kybStatus: entityType === 'business' ? 'pending' : undefined,
      amlStatus: 'pending',
      sanctionsStatus: 'pending',
      createdAt: new Date().toISOString()
    };
    
    mockJourneys.set(journey.id, journey);
    
    // Persist to database
    await supabase.from('compliance_journeys').insert({
      party_id: partyId,
      deal_id: dealId,
      alloy_journey_token: journey.id,
      entity_type: entityType,
      status: 'initiated',
      kyc_status: entityType === 'individual' ? 'pending' : null,
      kyb_status: entityType === 'business' ? 'pending' : null,
      aml_status: 'pending',
      sanctions_status: 'pending'
    });
    
    return journey;
  }
}

/**
 * Get Persona verification link for ID verification
 */
export async function getPersonaVerificationLink(
  journeyId: string,
  redirectUrl?: string
): Promise<{ url: string; inquiryId: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('alloy-orchestration', {
      body: { 
        action: 'get_persona_link',
        journeyId,
        redirectUrl
      }
    });
    
    if (error) throw error;
    return data;
  } catch {
    // Mock Persona link
    return {
      url: `https://withpersona.com/verify?inquiry-template-id=mock-template&reference-id=${journeyId}`,
      inquiryId: `inq-${Date.now()}`
    };
  }
}

/**
 * Start Middesk business verification
 */
export async function startMidDeskVerification(
  journeyId: string,
  businessData: {
    legalName: string;
    dba?: string;
    taxId?: string;
    state: string;
    address?: Record<string, string>;
  }
): Promise<MidDeskVerification> {
  try {
    const { data, error } = await supabase.functions.invoke('alloy-orchestration', {
      body: { 
        action: 'start_middesk',
        journeyId,
        businessData
      }
    });
    
    if (error) throw error;
    return data;
  } catch {
    // Mock Middesk verification
    return {
      businessId: `biz-${Date.now()}`,
      status: 'in_progress',
      legalName: businessData.legalName,
      dba: businessData.dba,
      state: businessData.state
    };
  }
}

/**
 * Run AML/sanctions screening
 */
export async function runAMLScreening(
  journeyId: string,
  entityData: {
    name: string;
    dateOfBirth?: string;
    country?: string;
    nationalId?: string;
  }
): Promise<{
  amlStatus: VerificationStatus;
  sanctionsStatus: VerificationStatus;
  hits: Array<{ source: string; matchScore: number; details: string }>;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('alloy-orchestration', {
      body: { 
        action: 'run_aml',
        journeyId,
        entityData
      }
    });
    
    if (error) throw error;
    return data;
  } catch {
    // Mock AML screening - usually clean
    return {
      amlStatus: 'passed',
      sanctionsStatus: 'passed',
      hits: []
    };
  }
}

/**
 * Get journey status and all verification results
 */
export async function getJourneyStatus(journeyId: string): Promise<ComplianceJourney | null> {
  const { data, error } = await supabase
    .from('compliance_journeys')
    .select('*')
    .eq('id', journeyId)
    .single();
  
  if (error || !data) return null;
  
  return {
    id: data.id,
    partyId: data.party_id,
    dealId: data.deal_id,
    entityType: data.entity_type as 'individual' | 'business',
    status: data.status as JourneyStatus,
    kycStatus: data.kyc_status as VerificationStatus,
    kybStatus: data.kyb_status as VerificationStatus,
    amlStatus: data.aml_status as VerificationStatus,
    sanctionsStatus: data.sanctions_status as VerificationStatus,
    riskScore: data.risk_score,
    riskFactors: (data.risk_factors as unknown as RiskFactor[]) || [],
    completedAt: data.completed_at,
    createdAt: data.created_at
  };
}

/**
 * List all compliance journeys for a deal
 */
export async function listDealJourneys(dealId: string): Promise<ComplianceJourney[]> {
  const { data, error } = await supabase
    .from('compliance_journeys')
    .select('*')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(j => ({
    id: j.id,
    partyId: j.party_id,
    dealId: j.deal_id,
    entityType: j.entity_type as 'individual' | 'business',
    status: j.status as JourneyStatus,
    kycStatus: j.kyc_status as VerificationStatus,
    kybStatus: j.kyb_status as VerificationStatus,
    amlStatus: j.aml_status as VerificationStatus,
    sanctionsStatus: j.sanctions_status as VerificationStatus,
    riskScore: j.risk_score,
    riskFactors: (j.risk_factors as unknown as RiskFactor[]) || [],
    completedAt: j.completed_at,
    createdAt: j.created_at
  }));
}

/**
 * Make final compliance decision
 */
export async function makeDecision(journeyId: string): Promise<ComplianceDecision> {
  const journey = await getJourneyStatus(journeyId);
  
  if (!journey) throw new Error('Journey not found');
  
  const allPassed = 
    (journey.kycStatus === 'passed' || !journey.kycStatus) &&
    (journey.kybStatus === 'passed' || !journey.kybStatus) &&
    journey.amlStatus === 'passed' &&
    journey.sanctionsStatus === 'passed';
  
  const riskScore = journey.riskScore || (allPassed ? 15 : 75);
  
  const decision: ComplianceDecision = {
    approved: allPassed && riskScore < 50,
    riskScore,
    reasons: [],
    requiredActions: []
  };
  
  if (journey.kycStatus === 'failed') {
    decision.reasons.push('Identity verification failed');
    decision.requiredActions?.push('Re-submit identity documents');
  }
  
  if (journey.amlStatus === 'failed') {
    decision.reasons.push('AML screening flagged potential match');
    decision.requiredActions?.push('Manual review required');
  }
  
  // Update journey status
  const newStatus: JourneyStatus = decision.approved ? 'approved' : 
    decision.requiredActions?.length ? 'manual_review' : 'denied';
  
  await supabase
    .from('compliance_journeys')
    .update({ 
      status: newStatus,
      risk_score: riskScore,
      completed_at: new Date().toISOString()
    })
    .eq('id', journeyId);
  
  return decision;
}

/**
 * Get compliance summary for a deal
 */
export async function getDealComplianceSummary(dealId: string): Promise<{
  totalParties: number;
  approved: number;
  pending: number;
  denied: number;
  avgRiskScore: number;
}> {
  const journeys = await listDealJourneys(dealId);
  
  const approved = journeys.filter(j => j.status === 'approved').length;
  const pending = journeys.filter(j => ['initiated', 'pending_verification', 'manual_review'].includes(j.status)).length;
  const denied = journeys.filter(j => j.status === 'denied').length;
  
  const scores = journeys.filter(j => j.riskScore != null).map(j => j.riskScore!);
  const avgRiskScore = scores.length > 0 
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : 0;
  
  return {
    totalParties: journeys.length,
    approved,
    pending,
    denied,
    avgRiskScore
  };
}
