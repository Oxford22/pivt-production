import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  initiateJourney,
  getPersonaVerificationLink,
  startMidDeskVerification,
  runAMLScreening,
  getJourneyStatus,
  listDealJourneys,
  makeDecision,
  getDealComplianceSummary,
  isAlloyConfigured,
  type ComplianceJourney,
  type ComplianceDecision,
  type MidDeskVerification,
} from '@/lib/integrations/alloy';

interface ComplianceSummary {
  totalParties: number;
  approved: number;
  pending: number;
  denied: number;
  avgRiskScore: number;
}

interface AMLResult {
  amlStatus: string;
  sanctionsStatus: string;
  hits: Array<{ source: string; matchScore: number; details: string }>;
}

export function useAlloyCompliance(dealId?: string) {
  const { toast } = useToast();
  
  const [journeys, setJourneys] = useState<ComplianceJourney[]>([]);
  const [currentJourney, setCurrentJourney] = useState<ComplianceJourney | null>(null);
  const [complianceSummary, setComplianceSummary] = useState<ComplianceSummary | null>(null);
  const [decision, setDecision] = useState<ComplianceDecision | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const checkConfiguration = useCallback(async () => {
    try {
      const configured = await isAlloyConfigured();
      setIsConfigured(configured);
      return configured;
    } catch (error) {
      console.error('Failed to check Alloy configuration:', error);
      setIsConfigured(false);
      return false;
    }
  }, []);

  const startJourney = useCallback(async (
    partyId: string,
    targetDealId: string,
    entityType: 'individual' | 'business',
    partyData: {
      name: string;
      email?: string;
      dateOfBirth?: string;
      address?: {
        line1: string;
        city: string;
        state: string;
        postalCode: string;
        country: string;
      };
      businessName?: string;
      ein?: string;
    }
  ) => {
    setIsVerifying(true);
    try {
      const journey = await initiateJourney(partyId, targetDealId, entityType, partyData);
      setCurrentJourney(journey);
      setJourneys(prev => [...prev, journey]);
      
      toast({
        title: 'Journey Started',
        description: `Compliance journey initiated for ${partyData.name}`,
      });
      
      return journey;
    } catch (error) {
      console.error('Failed to start journey:', error);
      toast({
        title: 'Error',
        description: 'Failed to start compliance journey',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsVerifying(false);
    }
  }, [toast]);

  const getPersonaLink = useCallback(async (journeyId: string, redirectUrl?: string) => {
    setIsLoading(true);
    try {
      const result = await getPersonaVerificationLink(journeyId, redirectUrl);
      
      toast({
        title: 'Verification Link Ready',
        description: 'Persona verification link generated',
      });
      
      return result;
    } catch (error) {
      console.error('Failed to get Persona link:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate Persona verification link',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const startMidDesk = useCallback(async (
    journeyId: string,
    businessData: {
      legalName: string;
      state: string;
      dba?: string;
      taxId?: string;
      address?: Record<string, string>;
    }
  ): Promise<MidDeskVerification> => {
    setIsVerifying(true);
    try {
      const verification = await startMidDeskVerification(journeyId, businessData);
      
      toast({
        title: 'KYB Started',
        description: `Business verification started for ${businessData.legalName}`,
      });
      
      return verification;
    } catch (error) {
      console.error('Failed to start MidDesk:', error);
      toast({
        title: 'Error',
        description: 'Failed to start business verification',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsVerifying(false);
    }
  }, [toast]);

  const runAML = useCallback(async (
    journeyId: string,
    entityData: {
      name: string;
      dateOfBirth?: string;
      country?: string;
      entityType: 'individual' | 'business';
    }
  ): Promise<AMLResult> => {
    setIsVerifying(true);
    try {
      const result = await runAMLScreening(journeyId, entityData);
      
      const hasHits = result.hits.length > 0;
      toast({
        title: 'AML Screening Complete',
        description: hasHits 
          ? `Found ${result.hits.length} potential matches` 
          : 'No matches found',
        variant: hasHits ? 'destructive' : 'default',
      });
      
      return result;
    } catch (error) {
      console.error('Failed to run AML screening:', error);
      toast({
        title: 'Error',
        description: 'Failed to run AML screening',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsVerifying(false);
    }
  }, [toast]);

  const fetchJourneyStatus = useCallback(async (journeyId: string) => {
    setIsLoading(true);
    try {
      const journey = await getJourneyStatus(journeyId);
      if (journey) {
        setCurrentJourney(journey);
      }
      return journey;
    } catch (error) {
      console.error('Failed to fetch journey status:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch journey status',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const fetchJourneys = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) {
      console.warn('No dealId provided for fetching journeys');
      return [];
    }
    
    setIsLoading(true);
    try {
      const data = await listDealJourneys(id);
      setJourneys(data);
      return data;
    } catch (error) {
      console.error('Failed to fetch journeys:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch compliance journeys',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [dealId, toast]);

  const finalizeDecision = useCallback(async (journeyId: string) => {
    setIsVerifying(true);
    try {
      const result = await makeDecision(journeyId);
      setDecision(result);
      
      toast({
        title: result.approved ? 'Approved' : 'Denied',
        description: result.reasons.join(', '),
        variant: result.approved ? 'default' : 'destructive',
      });
      
      return result;
    } catch (error) {
      console.error('Failed to make decision:', error);
      toast({
        title: 'Error',
        description: 'Failed to finalize compliance decision',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsVerifying(false);
    }
  }, [toast]);

  const fetchDealSummary = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) {
      console.warn('No dealId provided for fetching summary');
      return null;
    }
    
    setIsLoading(true);
    try {
      const summary = await getDealComplianceSummary(id);
      setComplianceSummary(summary);
      return summary;
    } catch (error) {
      console.error('Failed to fetch deal summary:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch compliance summary',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [dealId, toast]);

  const selectJourney = useCallback((journey: ComplianceJourney | null) => {
    setCurrentJourney(journey);
  }, []);

  return {
    // State
    journeys,
    currentJourney,
    complianceSummary,
    decision,
    isConfigured,
    isLoading,
    isVerifying,
    
    // Functions
    checkConfiguration,
    startJourney,
    getPersonaLink,
    startMidDesk,
    runAML,
    fetchJourneyStatus,
    fetchJourneys,
    finalizeDecision,
    fetchDealSummary,
    selectJourney,
  };
}
