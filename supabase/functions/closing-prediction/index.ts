import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ClosingConditionNode {
  id: string;
  name: string;
  category: string;
  status: string;
  estimatedDays: number;
  dependencies: string[];
  isCriticalPath: boolean;
  riskLevel: 'low' | 'medium' | 'high';
}

interface PredictionResult {
  predictedCloseDate: string;
  confidenceIntervalDays: number;
  criticalPath: ClosingConditionNode[];
  bottlenecks: { condition: string; delayDays: number; reason: string }[];
  riskFactors: { factor: string; impact: string; probability: number }[];
  overallRisk: 'low' | 'medium' | 'high';
}

// Historical average days by condition category
const CATEGORY_BASELINES: Record<string, { avgDays: number; stdDev: number }> = {
  regulatory: { avgDays: 14, stdDev: 7 },
  legal: { avgDays: 5, stdDev: 3 },
  financial: { avgDays: 3, stdDev: 2 },
  compliance: { avgDays: 7, stdDev: 4 },
  operational: { avgDays: 2, stdDev: 1 },
};

async function analyzeHistoricalData(supabase: any): Promise<Record<string, number>> {
  // Get historical closing times by category from completed deals
  const { data: historicalDeals } = await supabase
    .from('deals')
    .select('id, closing_date, created_at')
    .eq('status', 'closed');
  
  const categoryTimes: Record<string, number[]> = {};
  
  // For each completed deal, analyze condition completion times
  for (const deal of historicalDeals || []) {
    const { data: conditions } = await supabase
      .from('closing_conditions')
      .select('category, satisfied_date, created_at')
      .eq('deal_id', deal.id)
      .eq('status', 'satisfied');
    
    for (const condition of conditions || []) {
      if (condition.satisfied_date && condition.created_at) {
        const days = Math.ceil(
          (new Date(condition.satisfied_date).getTime() - new Date(condition.created_at).getTime()) 
          / (1000 * 60 * 60 * 24)
        );
        if (!categoryTimes[condition.category]) categoryTimes[condition.category] = [];
        categoryTimes[condition.category].push(days);
      }
    }
  }
  
  // Calculate averages
  const averages: Record<string, number> = {};
  for (const [category, times] of Object.entries(categoryTimes)) {
    averages[category] = times.reduce((a, b) => a + b, 0) / times.length;
  }
  
  return averages;
}

async function buildDependencyGraph(supabase: any, dealId: string): Promise<ClosingConditionNode[]> {
  const { data: conditions } = await supabase
    .from('closing_conditions')
    .select('*')
    .eq('deal_id', dealId)
    .order('priority', { ascending: true });
  
  if (!conditions) return [];
  
  const historicalAverages = await analyzeHistoricalData(supabase);
  
  const nodes: ClosingConditionNode[] = conditions.map((c: any) => {
    const baseline = CATEGORY_BASELINES[c.category] || { avgDays: 5, stdDev: 3 };
    const historicalAvg = historicalAverages[c.category];
    const estimatedDays = c.status === 'satisfied' 
      ? 0 
      : historicalAvg || baseline.avgDays;
    
    // Determine dependencies based on category relationships
    const dependencies: string[] = [];
    if (c.category === 'financial' && conditions.some((oc: any) => oc.category === 'regulatory')) {
      dependencies.push(conditions.find((oc: any) => oc.category === 'regulatory')?.id);
    }
    if (c.category === 'operational') {
      // Operational usually depends on legal being done
      const legalCondition = conditions.find((oc: any) => oc.category === 'legal');
      if (legalCondition) dependencies.push(legalCondition.id);
    }
    
    return {
      id: c.id,
      name: c.condition_name,
      category: c.category,
      status: c.status,
      estimatedDays,
      dependencies: dependencies.filter(Boolean),
      isCriticalPath: c.priority === 1,
      riskLevel: c.status === 'satisfied' ? 'low' : (c.priority === 1 ? 'high' : 'medium')
    };
  });
  
  return nodes;
}

function calculateCriticalPath(nodes: ClosingConditionNode[]): ClosingConditionNode[] {
  // Simple critical path: longest chain of unsatisfied conditions
  const criticalPath: ClosingConditionNode[] = [];
  const visited = new Set<string>();
  
  function dfs(nodeId: string, path: ClosingConditionNode[]): ClosingConditionNode[] {
    if (visited.has(nodeId)) return path;
    visited.add(nodeId);
    
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return path;
    
    const newPath = [...path, node];
    
    // Find nodes that depend on this one
    const dependents = nodes.filter(n => n.dependencies.includes(nodeId));
    if (dependents.length === 0) return newPath;
    
    let longestPath = newPath;
    for (const dependent of dependents) {
      const resultPath = dfs(dependent.id, newPath);
      if (resultPath.length > longestPath.length) {
        longestPath = resultPath;
      }
    }
    
    return longestPath;
  }
  
  // Start from nodes with no dependencies
  const rootNodes = nodes.filter(n => n.dependencies.length === 0 && n.status !== 'satisfied');
  
  for (const root of rootNodes) {
    visited.clear();
    const path = dfs(root.id, []);
    if (path.length > criticalPath.length) {
      criticalPath.length = 0;
      criticalPath.push(...path);
    }
  }
  
  // Mark critical path nodes
  for (const node of criticalPath) {
    node.isCriticalPath = true;
  }
  
  return criticalPath;
}

function identifyBottlenecks(nodes: ClosingConditionNode[], criticalPath: ClosingConditionNode[]): any[] {
  const bottlenecks = [];
  
  for (const node of criticalPath) {
    if (node.status !== 'satisfied' && node.estimatedDays > 5) {
      const baseline = CATEGORY_BASELINES[node.category] || { avgDays: 5, stdDev: 3 };
      const delayRisk = node.estimatedDays > baseline.avgDays + baseline.stdDev;
      
      if (delayRisk) {
        bottlenecks.push({
          condition: node.name,
          delayDays: node.estimatedDays - baseline.avgDays,
          reason: `${node.category} conditions typically take ${baseline.avgDays} days, but this is estimated at ${node.estimatedDays} days`
        });
      }
    }
  }
  
  return bottlenecks;
}

function assessRiskFactors(nodes: ClosingConditionNode[], dealData: any): any[] {
  const riskFactors = [];
  
  // Check for high-value deal risk
  if (dealData.total_consideration > 100000000) {
    riskFactors.push({
      factor: 'High-value transaction',
      impact: 'Additional regulatory scrutiny likely',
      probability: 0.7
    });
  }
  
  // Check for regulatory conditions
  const regulatoryPending = nodes.filter(n => n.category === 'regulatory' && n.status !== 'satisfied');
  if (regulatoryPending.length > 0) {
    riskFactors.push({
      factor: 'Pending regulatory approvals',
      impact: `${regulatoryPending.length} regulatory condition(s) may cause delays`,
      probability: 0.5
    });
  }
  
  // Check for many unsatisfied conditions
  const unsatisfiedCount = nodes.filter(n => n.status !== 'satisfied').length;
  if (unsatisfiedCount > 5) {
    riskFactors.push({
      factor: 'Multiple outstanding conditions',
      impact: `${unsatisfiedCount} conditions still pending may cause coordination challenges`,
      probability: 0.4
    });
  }
  
  // Check for compliance issues
  const compliancePending = nodes.filter(n => n.category === 'compliance' && n.status !== 'satisfied');
  if (compliancePending.length > 0) {
    riskFactors.push({
      factor: 'Compliance requirements pending',
      impact: 'KYC/AML checks may reveal issues',
      probability: 0.3
    });
  }
  
  return riskFactors;
}

async function generatePrediction(supabase: any, dealId: string): Promise<PredictionResult> {
  const { data: deal } = await supabase
    .from('deals')
    .select('*')
    .eq('id', dealId)
    .single();
  
  if (!deal) throw new Error('Deal not found');
  
  const nodes = await buildDependencyGraph(supabase, dealId);
  const criticalPath = calculateCriticalPath(nodes);
  const bottlenecks = identifyBottlenecks(nodes, criticalPath);
  const riskFactors = assessRiskFactors(nodes, deal);
  
  // Calculate total days on critical path
  const totalDays = criticalPath.reduce((sum, node) => sum + node.estimatedDays, 0);
  
  // Add buffer based on risk
  const riskMultiplier = riskFactors.length > 2 ? 1.3 : (riskFactors.length > 0 ? 1.15 : 1);
  const adjustedDays = Math.ceil(totalDays * riskMultiplier);
  
  // Calculate predicted close date
  const today = new Date();
  const predictedCloseDate = new Date(today.getTime() + adjustedDays * 24 * 60 * 60 * 1000);
  
  // Confidence interval based on variance
  const confidenceIntervalDays = Math.ceil(adjustedDays * 0.2);
  
  // Overall risk assessment
  const overallRisk = riskFactors.length > 2 ? 'high' : (riskFactors.length > 0 ? 'medium' : 'low');
  
  // Store prediction
  await supabase
    .from('closing_predictions')
    .insert({
      deal_id: dealId,
      predicted_close_date: predictedCloseDate.toISOString().split('T')[0],
      confidence_interval_days: confidenceIntervalDays,
      critical_path: criticalPath,
      bottleneck_conditions: bottlenecks,
      risk_factors: riskFactors,
      ml_model_version: 'v1.0-heuristic'
    });
  
  return {
    predictedCloseDate: predictedCloseDate.toISOString().split('T')[0],
    confidenceIntervalDays,
    criticalPath,
    bottlenecks,
    riskFactors,
    overallRisk
  };
}

async function getPredictionHistory(supabase: any, dealId: string): Promise<any[]> {
  const { data } = await supabase
    .from('closing_predictions')
    .select('*')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false })
    .limit(10);
  
  return data || [];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, deal_id } = await req.json();

    let result;
    switch (action) {
      case 'predict':
        result = await generatePrediction(supabase, deal_id);
        break;
      case 'history':
        result = await getPredictionHistory(supabase, deal_id);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Closing prediction error:', error);
    return new Response(JSON.stringify({ error: error?.message || 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
