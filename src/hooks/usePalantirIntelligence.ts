import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface FraudAlert {
  type: string;
  severity: 'info' | 'medium' | 'high' | 'critical';
  description: string;
  affectedParties: string[];
  recommendation: string;
}

interface FraudDetectionResult {
  alerts: FraudAlert[];
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  entities: Array<{ id: string; type: string; label: string }>;
  relationships: Array<{ from: string; to: string; type: string; amount?: number; role?: string }>;
  analysisTimestamp: string;
}

interface WireFraudCheck {
  recipientId: string;
  checks: Array<{ check: string; passed: boolean; detail: string }>;
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  recommendation: string;
}

interface PortfolioAnalytics {
  totalAUM: number;
  totalDeals: number;
  activeDeals: number;
  closedDeals: number;
  totalDisbursed: number;
  pendingDisbursements: number;
  disbursementRate: string;
  last30Days: { newDeals: number; payments: number; volume: number };
  dealsByStatus: { setup: number; active: number; closing: number; closed: number };
}

interface CrossDealRecipient {
  identifier: string;
  dealCount: number;
  totalValue: number;
  deals: Array<{ dealId: string; amount: number }>;
}

interface LPReport {
  reportDate: string;
  executiveSummary: string;
  deal: { name: string; target: string; buyer: string; closingDate: string };
  financials: { totalConsideration: number; escrowHeld: number; disbursed: number; remaining: number; sellerNotes: number; earnoutsPending: number };
  recipients: { total: number; paid: number; pending: number };
  risks: { openDiscrepancies: number; activeClaims: number };
}

interface CashFlowForecast {
  forecast: Array<{ month: string; outflow: number; items: any[]; cumulative: number }>;
  totalProjected: number;
}

interface OntologySyncResult {
  success: boolean;
  objectsSynced: number;
  timestamp: string;
  ontologyObjects: any;
}

export function usePalantirIntelligence(dealId?: string) {
  const { toast } = useToast();
  
  const [fraudDetection, setFraudDetection] = useState<FraudDetectionResult | null>(null);
  const [wireFraudCheck, setWireFraudCheck] = useState<WireFraudCheck | null>(null);
  const [portfolioAnalytics, setPortfolioAnalytics] = useState<PortfolioAnalytics | null>(null);
  const [crossDealAnalysis, setCrossDealAnalysis] = useState<{ crossDealRecipients: CrossDealRecipient[]; totalCrossDeal: number; aggregateValue: number } | null>(null);
  const [lpReport, setLpReport] = useState<LPReport | null>(null);
  const [cashFlowForecast, setCashFlowForecast] = useState<CashFlowForecast | null>(null);
  const [ontologySync, setOntologySync] = useState<OntologySyncResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const callAgent = useCallback(async (action: string, extra?: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('palantir-aip-agent', {
      body: { action, dealId, ...extra },
    });
    if (error) throw error;
    return data;
  }, [dealId]);

  // Gotham-style Fraud Detection
  const runFraudDetection = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID', variant: 'destructive' }); return null; }
    
    setIsLoading(true);
    try {
      const result = await callAgent('fraud_detection');
      setFraudDetection(result);
      toast({ 
        title: 'Fraud Analysis Complete', 
        description: `Risk Score: ${result.riskScore} (${result.riskLevel})`,
        variant: result.riskLevel === 'high' ? 'destructive' : 'default'
      });
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'Fraud detection failed', variant: 'destructive' });
      throw error;
    } finally { setIsLoading(false); }
  }, [dealId, callAgent, toast]);

  const checkWireFraud = useCallback(async (recipientId: string) => {
    setIsLoading(true);
    try {
      const result = await callAgent('wire_fraud_check', { recipientId });
      setWireFraudCheck(result);
      toast({ 
        title: 'Wire Check Complete', 
        description: result.recommendation,
        variant: result.riskLevel === 'high' ? 'destructive' : 'default'
      });
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'Wire fraud check failed', variant: 'destructive' });
      throw error;
    } finally { setIsLoading(false); }
  }, [callAgent, toast]);

  // Portfolio Intelligence
  const fetchPortfolioAnalytics = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await callAgent('portfolio_analytics');
      setPortfolioAnalytics(result);
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to fetch analytics', variant: 'destructive' });
      throw error;
    } finally { setIsLoading(false); }
  }, [callAgent, toast]);

  const runCrossDealAnalysis = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await callAgent('cross_deal_analysis');
      setCrossDealAnalysis(result);
      toast({ title: 'Cross-Deal Analysis Complete', description: `${result.totalCrossDeal} recipients across multiple deals` });
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'Cross-deal analysis failed', variant: 'destructive' });
      throw error;
    } finally { setIsLoading(false); }
  }, [callAgent, toast]);

  // LP Reporting
  const generateLPReport = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID', variant: 'destructive' }); return null; }
    
    setIsLoading(true);
    try {
      const result = await callAgent('generate_lp_report');
      setLpReport(result);
      toast({ title: 'LP Report Generated' });
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'LP report generation failed', variant: 'destructive' });
      throw error;
    } finally { setIsLoading(false); }
  }, [dealId, callAgent, toast]);

  const generateCashFlowForecast = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID', variant: 'destructive' }); return null; }
    
    setIsLoading(true);
    try {
      const result = await callAgent('cash_flow_forecast');
      setCashFlowForecast(result);
      toast({ title: 'Cash Flow Forecast Generated', description: `$${(result.totalProjected / 1e6).toFixed(1)}M projected over 12 months` });
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'Cash flow forecast failed', variant: 'destructive' });
      throw error;
    } finally { setIsLoading(false); }
  }, [dealId, callAgent, toast]);

  // Foundry Ontology Sync
  const syncToFoundry = useCallback(async (targetDealId?: string) => {
    const id = targetDealId || dealId;
    if (!id) { toast({ title: 'Error', description: 'No deal ID', variant: 'destructive' }); return null; }
    
    setIsLoading(true);
    try {
      const result = await callAgent('sync_to_foundry');
      setOntologySync(result);
      toast({ title: 'Foundry Sync Complete', description: `${result.objectsSynced} objects synced` });
      return result;
    } catch (error) {
      toast({ title: 'Error', description: 'Foundry sync failed', variant: 'destructive' });
      throw error;
    } finally { setIsLoading(false); }
  }, [dealId, callAgent, toast]);

  const reset = useCallback(() => {
    setFraudDetection(null);
    setWireFraudCheck(null);
    setPortfolioAnalytics(null);
    setCrossDealAnalysis(null);
    setLpReport(null);
    setCashFlowForecast(null);
    setOntologySync(null);
  }, []);

  return {
    fraudDetection,
    wireFraudCheck,
    portfolioAnalytics,
    crossDealAnalysis,
    lpReport,
    cashFlowForecast,
    ontologySync,
    isLoading,
    runFraudDetection,
    checkWireFraud,
    fetchPortfolioAnalytics,
    runCrossDealAnalysis,
    generateLPReport,
    generateCashFlowForecast,
    syncToFoundry,
    reset,
  };
}
