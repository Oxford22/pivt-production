import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface BlockerChainItem {
  id: string;
  type: string;
  reason: string;
  severity: string;
  blockingEntity?: {
    id: string;
    type: string;
    name: string;
  };
  resolutionSteps: string[];
  causalChain: string[];
}

export interface BlockerChain {
  recipientId: string;
  recipientName: string;
  blockers: BlockerChainItem[];
  totalBlockers: number;
  criticalBlockers: number;
}

export interface SourceConflict {
  id: string;
  entityType: string;
  entityId: string;
  entityName: string;
  field: string;
  sources: Array<{
    source: string;
    value: string | number;
    authorityRank: number;
    timestamp: string;
  }>;
  severity: 'critical' | 'high' | 'medium' | 'low';
  recommendedValue: string | number;
  recommendedSource: string;
}

export interface ImpactRecipient {
  id: string;
  name: string;
  currentAmount: number;
  projectedAmount: number;
  delta: number;
  deltaPercent: number;
}

export interface ImpactResult {
  changeType: string;
  changeValue: any;
  affectedRecipients: ImpactRecipient[];
  totalDelta: number;
  warnings: string[];
}

export interface PathNode {
  id: string;
  type: string;
  name: string;
  relationship: string;
}

export interface PathResult {
  found: boolean;
  path: PathNode[];
  pathLength: number;
  relationships: string[];
}

export interface NLQueryResult {
  queryUnderstood: boolean;
  suggestion?: string;
  dealSummary?: {
    name: string;
    consideration: number;
    recipientCount: number;
    pendingDiscrepancies: number;
    criticalIssues: number;
  };
  entity?: any;
  connections?: any[];
  connectedEntities?: any[];
}

interface UseGraphIntelligenceReturn {
  // State
  isLoading: boolean;
  isTracing: boolean;
  isAnalyzing: boolean;
  isFindingPath: boolean;
  error: string | null;
  
  // Results
  blockerChains: BlockerChain[];
  sourceConflicts: SourceConflict[];
  impactResult: ImpactResult | null;
  pathResult: PathResult | null;
  nlQueryResult: NLQueryResult | null;
  
  // Actions
  traceBlockers: (recipientId?: string, recipientName?: string) => Promise<BlockerChain[]>;
  detectSourceConflicts: (entityType?: string) => Promise<SourceConflict[]>;
  analyzeImpact: (changeType: string, changeValue: any) => Promise<ImpactResult>;
  findPath: (fromId: string, toId: string) => Promise<PathResult>;
  askNewton: (query: string) => Promise<any>;
  clearResults: () => void;
}

export function useGraphIntelligence(dealId: string): UseGraphIntelligenceReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [isTracing, setIsTracing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isFindingPath, setIsFindingPath] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [blockerChains, setBlockerChains] = useState<BlockerChain[]>([]);
  const [sourceConflicts, setSourceConflicts] = useState<SourceConflict[]>([]);
  const [impactResult, setImpactResult] = useState<ImpactResult | null>(null);
  const [pathResult, setPathResult] = useState<PathResult | null>(null);
  const [nlQueryResult, setNlQueryResult] = useState<NLQueryResult | null>(null);

  const invokeEngine = useCallback(async (action: string, params: Record<string, any> = {}) => {
    const { data, error } = await supabase.functions.invoke('deal-graph-engine', {
      body: { action, dealId, ...params },
    });

    if (error) {
      throw new Error(error.message || 'Graph engine request failed');
    }

    if (!data.success) {
      throw new Error(data.error || 'Unknown error');
    }

    return data.data;
  }, [dealId]);

  const traceBlockers = useCallback(async (recipientId?: string, recipientName?: string): Promise<BlockerChain[]> => {
    setIsTracing(true);
    setError(null);
    
    try {
      const result = await invokeEngine('trace_blockers', { recipientId, recipientName });
      setBlockerChains(result);
      
      const totalBlockers = result.reduce((sum: number, r: BlockerChain) => sum + r.totalBlockers, 0);
      if (totalBlockers > 0) {
        toast.warning(`Found ${totalBlockers} blocker${totalBlockers > 1 ? 's' : ''} preventing payment`);
      } else {
        toast.success('No blockers found');
      }
      
      return result;
    } catch (err: any) {
      const message = err.message || 'Failed to trace blockers';
      setError(message);
      toast.error(message);
      return [];
    } finally {
      setIsTracing(false);
    }
  }, [invokeEngine]);

  const detectSourceConflicts = useCallback(async (entityType?: string): Promise<SourceConflict[]> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await invokeEngine('detect_source_conflicts', { entityType });
      setSourceConflicts(result);
      
      const critical = result.filter((c: SourceConflict) => c.severity === 'critical').length;
      if (critical > 0) {
        toast.error(`${critical} critical source conflict${critical > 1 ? 's' : ''} detected`);
      } else if (result.length > 0) {
        toast.warning(`${result.length} source conflict${result.length > 1 ? 's' : ''} found`);
      } else {
        toast.success('No source conflicts detected');
      }
      
      return result;
    } catch (err: any) {
      const message = err.message || 'Failed to detect conflicts';
      setError(message);
      toast.error(message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [invokeEngine]);

  const analyzeImpact = useCallback(async (changeType: string, changeValue: any): Promise<ImpactResult> => {
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const result = await invokeEngine('analyze_impact', { changeType, changeValue });
      setImpactResult(result);
      
      const affected = result.affectedRecipients.length;
      const delta = Math.abs(result.totalDelta);
      toast.info(`${affected} recipient${affected !== 1 ? 's' : ''} affected, $${delta.toLocaleString()} total impact`);
      
      return result;
    } catch (err: any) {
      const message = err.message || 'Failed to analyze impact';
      setError(message);
      toast.error(message);
      return { changeType, changeValue, affectedRecipients: [], totalDelta: 0, warnings: [] };
    } finally {
      setIsAnalyzing(false);
    }
  }, [invokeEngine]);

  const findPath = useCallback(async (fromId: string, toId: string): Promise<PathResult> => {
    setIsFindingPath(true);
    setError(null);
    
    try {
      const result = await invokeEngine('find_path', { fromId, toId });
      setPathResult(result);
      
      if (result.found) {
        toast.success(`Path found: ${result.pathLength} step${result.pathLength !== 1 ? 's' : ''}`);
      } else {
        toast.warning('No path found between entities');
      }
      
      return result;
    } catch (err: any) {
      const message = err.message || 'Failed to find path';
      setError(message);
      toast.error(message);
      return { found: false, path: [], pathLength: 0, relationships: [] };
    } finally {
      setIsFindingPath(false);
    }
  }, [invokeEngine]);

  const askNewton = useCallback(async (query: string): Promise<any> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await invokeEngine('natural_language_query', { query });
      setNlQueryResult(result);
      return result;
    } catch (err: any) {
      const message = err.message || 'Failed to process query';
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [invokeEngine]);

  const clearResults = useCallback(() => {
    setBlockerChains([]);
    setSourceConflicts([]);
    setImpactResult(null);
    setPathResult(null);
    setNlQueryResult(null);
    setError(null);
  }, []);

  return {
    isLoading,
    isTracing,
    isAnalyzing,
    isFindingPath,
    error,
    blockerChains,
    sourceConflicts,
    impactResult,
    pathResult,
    nlQueryResult,
    traceBlockers,
    detectSourceConflicts,
    analyzeImpact,
    findPath,
    askNewton,
    clearResults,
  };
}
