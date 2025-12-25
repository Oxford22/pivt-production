import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface IntelligenceResult {
  type: 
    | "deals" 
    | "recipients" 
    | "payments" 
    | "discrepancies" 
    | "deal_context"
    | "platform_stats"
    | "fraud_detection"
    | "deal_memo"
    | "risk_assessment"
    | "lp_report"
    | "cash_flow"
    | "cross_deal"
    | "connections"
    | "lineage"
    | "impact"
    | "entity_resolution";
  data: any;
  timestamp: Date;
}

export interface FraudAlert {
  type: string;
  severity: "high" | "medium" | "low";
  description: string;
  affectedRecipients?: any[];
}

export interface RiskAssessment {
  overallRisk: number;
  riskLevel: "high" | "medium" | "low";
  categories: {
    fraud: number;
    compliance: number;
    operational: number;
    financial: number;
  };
  alerts: FraudAlert[];
  recommendations: string[];
}

export function useNewtonIntelligence() {
  const [isLoading, setIsLoading] = useState(false);
  const [lastResult, setLastResult] = useState<IntelligenceResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const executeAction = useCallback(async (action: string, params?: any): Promise<any> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("newton-intelligence", {
        body: { action, params },
      });

      if (fnError) throw fnError;
      if (!data.success) throw new Error(data.error);

      const result: IntelligenceResult = {
        type: action as IntelligenceResult["type"],
        data: data.data,
        timestamp: new Date(),
      };

      setLastResult(result);
      return data.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Intelligence query failed";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // === Database Queries ===
  const queryDeals = useCallback((params?: { status?: string; limit?: number }) => 
    executeAction("query_deals", params), [executeAction]);

  const queryRecipients = useCallback((params?: { dealId?: string; status?: string; limit?: number }) => 
    executeAction("query_recipients", params), [executeAction]);

  const queryPayments = useCallback((params?: { status?: string; dealId?: string; limit?: number }) => 
    executeAction("query_payments", params), [executeAction]);

  const queryDiscrepancies = useCallback((params?: { dealId?: string; status?: string; severity?: string; limit?: number }) => 
    executeAction("query_discrepancies", params), [executeAction]);

  const getDealContext = useCallback((dealId: string) => 
    executeAction("get_deal_context", { dealId }), [executeAction]);

  const getPlatformStats = useCallback(() => 
    executeAction("get_platform_stats"), [executeAction]);

  // === Palantir Intelligence ===
  const runFraudDetection = useCallback((dealId?: string) => 
    executeAction("run_fraud_detection", { dealId }), [executeAction]);

  const generateDealMemo = useCallback((dealId: string) => 
    executeAction("generate_deal_memo", { dealId }), [executeAction]);

  const runRiskAssessment = useCallback((dealId?: string): Promise<RiskAssessment> => 
    executeAction("run_risk_assessment", { dealId }), [executeAction]);

  const generateLPReport = useCallback((dealId: string) => 
    executeAction("generate_lp_report", { dealId }), [executeAction]);

  const analyzeCashFlow = useCallback((dealId: string) => 
    executeAction("analyze_cash_flow", { dealId }), [executeAction]);

  const crossDealAnalysis = useCallback(() => 
    executeAction("cross_deal_analysis"), [executeAction]);

  // === Ontology Operations ===
  const findConnections = useCallback((entityType: string, entityId: string) => 
    executeAction("find_connections", { entityType, entityId }), [executeAction]);

  const traceDataLineage = useCallback((fieldName: string, dealId: string) => 
    executeAction("trace_data_lineage", { fieldName, dealId }), [executeAction]);

  const impactAnalysis = useCallback((dealId: string, field: string, changeAmount: number) => 
    executeAction("impact_analysis", { dealId, field, changeAmount }), [executeAction]);

  const resolveEntity = useCallback((name1: string, name2: string) => 
    executeAction("resolve_entity", { name1, name2 }), [executeAction]);

  return {
    isLoading,
    lastResult,
    error,
    
    // Database
    queryDeals,
    queryRecipients,
    queryPayments,
    queryDiscrepancies,
    getDealContext,
    getPlatformStats,
    
    // Palantir Intelligence
    runFraudDetection,
    generateDealMemo,
    runRiskAssessment,
    generateLPReport,
    analyzeCashFlow,
    crossDealAnalysis,
    
    // Ontology
    findConnections,
    traceDataLineage,
    impactAnalysis,
    resolveEntity,
    
    // Raw access
    executeAction,
  };
}
