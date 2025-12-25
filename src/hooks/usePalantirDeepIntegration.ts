import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Autonomous Workflow Types
interface WorkflowRun {
  id: string;
  deal_id: string;
  workflow_type: string;
  trigger_type: string;
  status: string;
  requires_human_approval: boolean;
  actions_taken?: any[];
  created_at: string;
}

interface AvailableWorkflow {
  id: string;
  name: string;
  can_trigger?: boolean;
  trigger_type?: string;
  requires_approval: boolean;
}

// Closing Prediction Types
interface ClosingPrediction {
  predictedCloseDate: string;
  confidenceIntervalDays: number;
  criticalPath: any[];
  bottlenecks: { condition: string; delayDays: number; reason: string }[];
  riskFactors: { factor: string; impact: string; probability: number }[];
  overallRisk: 'low' | 'medium' | 'high';
}

// Network Intelligence Types
interface NetworkAnalysis {
  totalEntities: number;
  totalConnections: number;
  hubs: any[];
  suspiciousPatterns: { pattern: string; entities: string[]; severity: string }[];
  clusters: { id: string; entities: string[]; commonality: string }[];
}

// Simulation Types
interface SimulationResult {
  scenarioId: string;
  scenarioName: string;
  originalValues: Record<string, any>;
  simulatedValues: Record<string, any>;
  waterfallImpact: any[];
  recipientImpacts: any[];
  riskAssessment: string;
}

export function usePalantirDeepIntegration(dealId?: string) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ========== Autonomous Workflows ==========
  const [workflowRuns, setWorkflowRuns] = useState<WorkflowRun[]>([]);
  const [availableWorkflows, setAvailableWorkflows] = useState<AvailableWorkflow[]>([]);

  const getWorkflowStatus = useCallback(async () => {
    if (!dealId) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('aip-logic-orchestrator', {
        body: { action: 'get_status', deal_id: dealId }
      });
      if (error) throw error;
      setWorkflowRuns(data.runs || []);
      setAvailableWorkflows(data.available_workflows || []);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const runWorkflow = useCallback(async (workflowId: string) => {
    if (!dealId) return null;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('aip-logic-orchestrator', {
        body: { action: 'run_workflow', deal_id: dealId, workflow_id: workflowId }
      });
      if (error) throw error;
      await getWorkflowStatus();
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [dealId, getWorkflowStatus]);

  const approveWorkflow = useCallback(async (runId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('aip-logic-orchestrator', {
        body: { action: 'approve_workflow', run_id: runId }
      });
      if (error) throw error;
      await getWorkflowStatus();
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [getWorkflowStatus]);

  // ========== Closing Prediction ==========
  const [closingPrediction, setClosingPrediction] = useState<ClosingPrediction | null>(null);

  const predictClosing = useCallback(async () => {
    if (!dealId) return null;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('closing-prediction', {
        body: { action: 'predict', deal_id: dealId }
      });
      if (error) throw error;
      setClosingPrediction(data);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  // ========== Document Comparison ==========
  const [comparisonResult, setComparisonResult] = useState<any>(null);

  const compareDocuments = useCallback(async (documentAId: string, documentBId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('document-compare', {
        body: { action: 'compare', document_a_id: documentAId, document_b_id: documentBId }
      });
      if (error) throw error;
      setComparisonResult(data);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ========== Network Intelligence ==========
  const [networkAnalysis, setNetworkAnalysis] = useState<NetworkAnalysis | null>(null);

  const analyzeNetwork = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('network-intelligence', {
        body: { action: 'analyze' }
      });
      if (error) throw error;
      setNetworkAnalysis(data);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getEntityConnections = useCallback(async (entityId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('network-intelligence', {
        body: { action: 'connections', entity_id: entityId }
      });
      if (error) throw error;
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ========== Wire Monitoring ==========
  const [wireStatus, setWireStatus] = useState<any>(null);

  const getWireStatus = useCallback(async () => {
    if (!dealId) return null;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('wire-monitoring', {
        body: { action: 'get_status', deal_id: dealId }
      });
      if (error) throw error;
      setWireStatus(data);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const detectWireAnomalies = useCallback(async () => {
    if (!dealId) return null;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('wire-monitoring', {
        body: { action: 'detect_anomalies', deal_id: dealId }
      });
      if (error) throw error;
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  // ========== Regulatory Feed ==========
  const [regulatoryAlerts, setRegulatoryAlerts] = useState<any[]>([]);

  const screenDeal = useCallback(async () => {
    if (!dealId) return null;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('regulatory-feed', {
        body: { action: 'screen_deal', deal_id: dealId }
      });
      if (error) throw error;
      setRegulatoryAlerts(data.alerts || []);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const getRegulatoryAlerts = useCallback(async (status?: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('regulatory-feed', {
        body: { action: 'get_alerts', deal_id: dealId, status }
      });
      if (error) throw error;
      setRegulatoryAlerts(data || []);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  // ========== Compliance Remediation ==========
  const [remediations, setRemediations] = useState<any[]>([]);

  const checkRemediations = useCallback(async () => {
    if (!dealId) return null;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('compliance-remediation', {
        body: { action: 'check', deal_id: dealId }
      });
      if (error) throw error;
      setRemediations(data || []);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const sendRemediation = useCallback(async (remediationId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('compliance-remediation', {
        body: { action: 'send', remediation_id: remediationId }
      });
      if (error) throw error;
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ========== LP Performance ==========
  const [portfolioPerformance, setPortfolioPerformance] = useState<any>(null);

  const calculatePortfolioPerformance = useCallback(async (filters?: any) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('lp-performance', {
        body: { action: 'calculate_portfolio', filters }
      });
      if (error) throw error;
      setPortfolioPerformance(data);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getPerformanceByVintage = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('lp-performance', {
        body: { action: 'by_vintage' }
      });
      if (error) throw error;
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ========== Simulation Engine ==========
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);

  const runSimulation = useCallback(async (
    scenarioType: 'price_change' | 'escrow_claim' | 'regulatory_flag' | 'timeline_delay',
    parameters: Record<string, any>
  ) => {
    if (!dealId) return null;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('simulation-engine', {
        body: { action: 'simulate', deal_id: dealId, scenario_type: scenarioType, parameters }
      });
      if (error) throw error;
      setSimulationResult(data);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  const getSavedScenarios = useCallback(async () => {
    if (!dealId) return null;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('simulation-engine', {
        body: { action: 'list', deal_id: dealId }
      });
      if (error) throw error;
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  return {
    isLoading,
    error,
    
    // Autonomous Workflows
    workflowRuns,
    availableWorkflows,
    getWorkflowStatus,
    runWorkflow,
    approveWorkflow,
    
    // Closing Prediction
    closingPrediction,
    predictClosing,
    
    // Document Comparison
    comparisonResult,
    compareDocuments,
    
    // Network Intelligence
    networkAnalysis,
    analyzeNetwork,
    getEntityConnections,
    
    // Wire Monitoring
    wireStatus,
    getWireStatus,
    detectWireAnomalies,
    
    // Regulatory Feed
    regulatoryAlerts,
    screenDeal,
    getRegulatoryAlerts,
    
    // Compliance Remediation
    remediations,
    checkRemediations,
    sendRemediation,
    
    // LP Performance
    portfolioPerformance,
    calculatePortfolioPerformance,
    getPerformanceByVintage,
    
    // Simulation
    simulationResult,
    runSimulation,
    getSavedScenarios
  };
}
