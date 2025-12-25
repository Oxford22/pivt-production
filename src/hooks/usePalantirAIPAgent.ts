import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface AIPSession {
  id: string;
  dealId: string;
  sessionType: 'deal_memo' | 'due_diligence' | 'risk_assessment' | 'custom_query';
  query?: string;
  response: Record<string, unknown>;
  artifacts: Record<string, unknown>;
  createdAt: string;
}

interface DealMemo {
  executiveSummary: string;
  keyTerms: { purchasePrice: number; closingDate: string; escrowPercentage: number };
  parties: Array<{ name: string; role: string }>;
  riskFactors: string[];
  recommendations: string[];
}

interface DueDiligenceResult {
  overallScore: number;
  categories: Array<{ name: string; score: number; findings: string[]; recommendations: string[] }>;
  redFlags: string[];
  greenFlags: string[];
}

interface RiskAssessment {
  overallRisk: 'low' | 'medium' | 'high' | 'critical';
  riskScore: number;
  categories: Array<{ category: string; level: 'low' | 'medium' | 'high'; factors: string[]; mitigations: string[] }>;
  summary: string;
}

interface QueryResult {
  answer: string;
  confidence: number;
  sources: string[];
  suggestedActions: string[];
}

// New consideration types
interface SellerNoteSchedule {
  noteId: string;
  noteName: string;
  principal: number;
  rate: number;
  termMonths: number;
  monthlyPayment: number;
  totalInterest: number;
  schedule: Array<{ paymentNumber: number; principal: number; interest: number; total: number; balance: number }>;
}

interface ConsiderationBreakdown {
  totalConsideration: number;
  components: Array<{ type: string; amount: number; percentage: number; timing: string; details?: any }>;
  immediatePayable: number;
  deferredPayable: number;
  contingentConsideration: number;
  nonCashConsideration: number;
}

interface IndemnityExposure {
  escrowAmount: number;
  totalClaimed: number;
  totalApproved: number;
  escrowUtilization: string;
  exposureLevel: 'low' | 'medium' | 'high' | 'critical';
  claimsByType: Record<string, number>;
  pendingCount: number;
  pendingAmount: number;
  disputedCount: number;
  disputedAmount: number;
  remainingEscrow: number;
  atRisk: boolean;
}

interface ClaimPrediction {
  claimProbability: string;
  riskLevel: 'low' | 'medium' | 'high';
  potentialExposure: number;
  factors: Array<{ factor: string; impact: string; adjustment: number }>;
  recommendations: string[];
}

export function usePalantirAIPAgent(dealId?: string) {
  const { toast } = useToast();
  
  const [sessions, setSessions] = useState<AIPSession[]>([]);
  const [currentSession, setCurrentSession] = useState<AIPSession | null>(null);
  const [dealMemo, setDealMemo] = useState<DealMemo | null>(null);
  const [dueDiligence, setDueDiligence] = useState<DueDiligenceResult | null>(null);
  const [riskAssessment, setRiskAssessment] = useState<RiskAssessment | null>(null);
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // New state for consideration features
  const [sellerNoteSchedules, setSellerNoteSchedules] = useState<SellerNoteSchedule[]>([]);
  const [considerationBreakdown, setConsiderationBreakdown] = useState<ConsiderationBreakdown | null>(null);
  const [indemnityExposure, setIndemnityExposure] = useState<IndemnityExposure | null>(null);
  const [claimPrediction, setClaimPrediction] = useState<ClaimPrediction | null>(null);
  const [rolloverAnalysis, setRolloverAnalysis] = useState<string | null>(null);

  const callAIPAgent = useCallback(async (action: string, targetDealId: string, extra?: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('palantir-aip-agent', {
      body: { action, dealId: targetDealId, ...extra },
    });
    if (error) throw error;
    return data;
  }, []);

  const generateDealMemo = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID provided', variant: 'destructive' }); return null; }
    
    setIsGenerating(true);
    try {
      const result = await callAIPAgent('generate_memo', id);
      const memo: DealMemo = result.memo || { executiveSummary: result.executiveSummary || '', keyTerms: {}, parties: [], riskFactors: [], recommendations: [] };
      setDealMemo(memo);
      toast({ title: 'Deal Memo Generated' });
      return memo;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to generate memo', variant: 'destructive' });
      throw error;
    } finally { setIsGenerating(false); }
  }, [dealId, callAIPAgent, toast]);

  const runDueDiligence = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID provided', variant: 'destructive' }); return null; }
    
    setIsGenerating(true);
    try {
      const result = await callAIPAgent('due_diligence', id);
      const dd: DueDiligenceResult = { overallScore: result.score || 0, categories: result.checklist || [], redFlags: [], greenFlags: [] };
      setDueDiligence(dd);
      toast({ title: 'Due Diligence Complete', description: `Score: ${dd.overallScore}%` });
      return dd;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to run due diligence', variant: 'destructive' });
      throw error;
    } finally { setIsGenerating(false); }
  }, [dealId, callAIPAgent, toast]);

  const assessRisks = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID provided', variant: 'destructive' }); return null; }
    
    setIsGenerating(true);
    try {
      const result = await callAIPAgent('risk_assessment', id);
      const assessment: RiskAssessment = { overallRisk: result.riskLevel || 'medium', riskScore: result.overallScore || 50, categories: result.risks || [], summary: '' };
      setRiskAssessment(assessment);
      toast({ title: 'Risk Assessment Complete', description: `Risk: ${assessment.overallRisk}`, variant: assessment.overallRisk === 'high' ? 'destructive' : 'default' });
      return assessment;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to assess risks', variant: 'destructive' });
      throw error;
    } finally { setIsGenerating(false); }
  }, [dealId, callAIPAgent, toast]);

  const queryAIP = useCallback(async (query: string, targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id || !query.trim()) { toast({ title: 'Error', description: 'Deal ID and query required', variant: 'destructive' }); return null; }
    
    setIsGenerating(true);
    try {
      const result = await callAIPAgent('query', id, { query });
      const queryRes: QueryResult = { answer: result.answer || '', confidence: 0.8, sources: [], suggestedActions: [] };
      setQueryResult(queryRes);
      return queryRes;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to process query', variant: 'destructive' });
      throw error;
    } finally { setIsGenerating(false); }
  }, [dealId, callAIPAgent, toast]);

  // ============ NEW CONSIDERATION ACTIONS ============
  const generateSellerNoteSchedule = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID provided', variant: 'destructive' }); return null; }
    
    setIsGenerating(true);
    try {
      const result = await callAIPAgent('generate_seller_note_schedule', id);
      setSellerNoteSchedules(result.schedules || []);
      toast({ title: 'Amortization Schedules Generated', description: `${result.totalNotes} notes analyzed` });
      return result.schedules;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to generate schedules', variant: 'destructive' });
      throw error;
    } finally { setIsGenerating(false); }
  }, [dealId, callAIPAgent, toast]);

  const analyzeRolloverEquity = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID provided', variant: 'destructive' }); return null; }
    
    setIsGenerating(true);
    try {
      const result = await callAIPAgent('analyze_rollover_equity_terms', id);
      setRolloverAnalysis(result.analysis);
      toast({ title: 'Rollover Analysis Complete', description: `${result.holderCount} holders, $${(result.totalValue / 1e6).toFixed(1)}M value` });
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to analyze rollover', variant: 'destructive' });
      throw error;
    } finally { setIsGenerating(false); }
  }, [dealId, callAIPAgent, toast]);

  const assessIndemnityExposure = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID provided', variant: 'destructive' }); return null; }
    
    setIsGenerating(true);
    try {
      const result = await callAIPAgent('assess_indemnity_exposure', id) as IndemnityExposure;
      setIndemnityExposure(result);
      toast({ title: 'Indemnity Exposure Assessed', description: `${result.escrowUtilization}% escrow utilized`, variant: result.exposureLevel === 'high' || result.exposureLevel === 'critical' ? 'destructive' : 'default' });
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to assess exposure', variant: 'destructive' });
      throw error;
    } finally { setIsGenerating(false); }
  }, [dealId, callAIPAgent, toast]);

  const generateConsiderationBreakdown = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID provided', variant: 'destructive' }); return null; }
    
    setIsGenerating(true);
    try {
      const result = await callAIPAgent('generate_consideration_breakdown', id) as ConsiderationBreakdown;
      setConsiderationBreakdown(result);
      toast({ title: 'Consideration Breakdown Generated', description: `$${(result.totalConsideration / 1e6).toFixed(1)}M total` });
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to generate breakdown', variant: 'destructive' });
      throw error;
    } finally { setIsGenerating(false); }
  }, [dealId, callAIPAgent, toast]);

  const predictClaimLikelihood = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID provided', variant: 'destructive' }); return null; }
    
    setIsGenerating(true);
    try {
      const result = await callAIPAgent('predict_claim_likelihood', id) as ClaimPrediction;
      setClaimPrediction(result);
      toast({ title: 'Claim Prediction Complete', description: `${result.claimProbability}% probability`, variant: result.riskLevel === 'high' ? 'destructive' : 'default' });
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to predict claims', variant: 'destructive' });
      throw error;
    } finally { setIsGenerating(false); }
  }, [dealId, callAIPAgent, toast]);

  const fetchSessions = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) return [];
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase.from('aip_agent_sessions').select('*').eq('deal_id', id).order('created_at', { ascending: false });
      if (error) throw error;
      const mapped: AIPSession[] = (data || []).map(s => ({
        id: s.id, dealId: s.deal_id || '', sessionType: s.session_type as AIPSession['sessionType'],
        query: s.query || undefined, response: (s.response as Record<string, unknown>) || {},
        artifacts: (s.artifacts as Record<string, unknown>) || {}, createdAt: s.created_at || ''
      }));
      setSessions(mapped);
      return mapped;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to fetch sessions', variant: 'destructive' });
      throw error;
    } finally { setIsLoading(false); }
  }, [dealId, toast]);

  const selectSession = useCallback((session: AIPSession | null) => {
    setCurrentSession(session);
    if (session?.sessionType === 'deal_memo') setDealMemo(session.response as unknown as DealMemo);
    else if (session?.sessionType === 'due_diligence') setDueDiligence(session.response as unknown as DueDiligenceResult);
    else if (session?.sessionType === 'risk_assessment') setRiskAssessment(session.response as unknown as RiskAssessment);
    else if (session?.sessionType === 'custom_query') setQueryResult(session.response as unknown as QueryResult);
  }, []);

  const reset = useCallback(() => {
    setCurrentSession(null); setDealMemo(null); setDueDiligence(null); setRiskAssessment(null);
    setQueryResult(null); setSellerNoteSchedules([]); setConsiderationBreakdown(null);
    setIndemnityExposure(null); setClaimPrediction(null); setRolloverAnalysis(null);
  }, []);

  return {
    sessions, currentSession, dealMemo, dueDiligence, riskAssessment, queryResult,
    sellerNoteSchedules, considerationBreakdown, indemnityExposure, claimPrediction, rolloverAnalysis,
    isGenerating, isLoading,
    generateDealMemo, runDueDiligence, assessRisks, queryAIP,
    generateSellerNoteSchedule, analyzeRolloverEquity, assessIndemnityExposure,
    generateConsiderationBreakdown, predictClaimLikelihood,
    fetchSessions, selectSession, reset,
  };
}
