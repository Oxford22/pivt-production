import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useOntology } from './useOntology';
import type { OntologyObject, ObjectGraph, ImpactResult } from '@/lib/ontology/types';

export interface ClassificationResult {
  objects: Array<{
    action: 'create' | 'update' | 'link';
    type: string;
    matchedId: string | null;
    properties: Record<string, unknown>;
    confidence: number;
  }>;
  relationships: Array<{
    fromType: string;
    fromId: string;
    toType: string;
    toId: string;
    relationshipType: string;
    evidence: string;
  }>;
  potentialMatches: Array<{
    newData: string;
    existingObjectId: string;
    existingValue: string;
    matchConfidence: number;
    reasoning: string;
  }>;
}

export interface ResolutionResult {
  bestMatch: string | null;
  confidence: number;
  reasoning: string;
  evidenceFor: string[];
  evidenceAgainst: string[];
  suggestedVerification: string;
}

export interface DiscoveryResult {
  discoveredRelationships: Array<{
    fromId: string;
    toId: string;
    relationshipType: string;
    subtype: string;
    confidence: number;
    evidence: string;
  }>;
  riskFlags: Array<{
    type: string;
    objectsInvolved: string[];
    description: string;
    severity: 'critical' | 'warning' | 'info';
  }>;
  suggestedInvestigations: string[];
}

export interface QueryResult {
  answer: string;
  supportingData: Array<{
    objectId: string;
    objectType: string;
    relevantFields: Record<string, unknown>;
  }>;
  traversalPath: string[];
  visualize: {
    type: 'table' | 'graph' | 'waterfall' | 'list' | 'none';
    data: any;
  };
  followUpSuggestions: string[];
}

export interface ImpactAnalysisResult {
  summary: string;
  impactedObjects: Array<{
    objectId: string;
    objectType: string;
    field: string;
    currentValue: string | number;
    newValue: string | number;
    changeAmount: number;
    changePercent: number;
    reason: string;
  }>;
  totalValueChange: number;
  recipientsAffected: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  warnings: string[];
  calculationChain: string[];
}

export function useOntologyAI(dealId?: string) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const ontology = useOntology(dealId);

  const classifyExtractedData = useCallback(async (
    extractedData: Record<string, unknown>
  ): Promise<ClassificationResult | null> => {
    if (!dealId) return null;
    setIsProcessing(true);
    setError(null);

    try {
      // Get existing objects for matching
      const existingObjects = Object.values(ontology.objects).flatMap(typeObjs =>
        Object.values(typeObjs as Record<string, OntologyObject>).map(obj => ({
          id: obj.id,
          type: obj.type,
          name: (obj as any).name || (obj as any).legalName || (obj as any).filename || obj.id,
        }))
      );

      const { data, error: fnError } = await supabase.functions.invoke('ontology-ai', {
        body: {
          action: 'classify',
          dealId,
          data: { extractedData, existingObjects },
        },
      });

      if (fnError) throw fnError;
      return data.result as ClassificationResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Classification failed';
      setError(message);
      console.error('Classification error:', err);
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, [dealId, ontology.objects]);

  const resolveEntity = useCallback(async (
    newValue: string,
    potentialMatches: Array<{ id: string; name: string; sources?: string[] }>,
    context?: Record<string, unknown>
  ): Promise<ResolutionResult | null> => {
    if (!dealId) return null;
    setIsProcessing(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('ontology-ai', {
        body: {
          action: 'resolve',
          dealId,
          data: { newValue, potentialMatches, context },
        },
      });

      if (fnError) throw fnError;
      return data.result as ResolutionResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Resolution failed';
      setError(message);
      console.error('Resolution error:', err);
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, [dealId]);

  const discoverRelationships = useCallback(async (
    focusObjectId: string
  ): Promise<DiscoveryResult | null> => {
    if (!dealId) return null;
    setIsProcessing(true);
    setError(null);

    try {
      const focusObject = ontology.findObjectById(focusObjectId);
      const dealGraph = ontology.getDealGraph(dealId);

      const { data, error: fnError } = await supabase.functions.invoke('ontology-ai', {
        body: {
          action: 'discover',
          dealId,
          data: { focusObject, dealGraph },
        },
      });

      if (fnError) throw fnError;
      return data.result as DiscoveryResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Discovery failed';
      setError(message);
      console.error('Discovery error:', err);
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, [dealId, ontology]);

  const queryOntology = useCallback(async (
    question: string
  ): Promise<QueryResult | null> => {
    if (!dealId) return null;
    setIsProcessing(true);
    setError(null);

    try {
      const dealGraph = ontology.getDealGraph(dealId);

      const { data, error: fnError } = await supabase.functions.invoke('ontology-ai', {
        body: {
          action: 'query',
          dealId,
          data: { question, dealGraph },
        },
      });

      if (fnError) throw fnError;
      return data.result as QueryResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Query failed';
      setError(message);
      console.error('Query error:', err);
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, [dealId, ontology]);

  const analyzeImpact = useCallback(async (
    objectId: string,
    proposedChange: Record<string, unknown>
  ): Promise<ImpactAnalysisResult | null> => {
    if (!dealId) return null;
    setIsProcessing(true);
    setError(null);

    try {
      const object = ontology.findObjectById(objectId);
      const dealGraph = ontology.getDealGraph(dealId);

      const { data, error: fnError } = await supabase.functions.invoke('ontology-ai', {
        body: {
          action: 'impact',
          dealId,
          data: { object, proposedChange, dealGraph },
        },
      });

      if (fnError) throw fnError;
      return data.result as ImpactAnalysisResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Impact analysis failed';
      setError(message);
      console.error('Impact analysis error:', err);
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, [dealId, ontology]);

  return {
    isProcessing,
    error,
    classifyExtractedData,
    resolveEntity,
    discoverRelationships,
    queryOntology,
    analyzeImpact,
  };
}
