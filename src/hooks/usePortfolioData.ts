/**
 * Portfolio Tab Data Hooks
 * Fetches ontology graph, statistics, and discrepancy data
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useOntologyStore } from '@/lib/pivt-ontology/ontology-store';
import type { 
  OntologyNode, 
  OntologyEdge, 
  OntologyGraph,
  DiscrepancyNode,
} from '@/lib/pivt-ontology/types';

// =============================================================================
// TYPES
// =============================================================================

export interface OntologyStats {
  totalNodes: number;
  totalEdges: number;
  byType: Record<string, number>;
  completeness: number;
  quality: number;
  lastUpdated: string;
}

export interface DiscrepancySummary {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface EntityCompleteness {
  type: string;
  total: number;
  complete: number;
  partial: number;
  missing: number;
  percentage: number;
}

export interface ActivityItem {
  id: string;
  type: 'created' | 'updated' | 'resolved' | 'extracted' | 'verified';
  objectType: string;
  objectId: string;
  objectName: string;
  description: string;
  details?: string;
  userId?: string;
  userName?: string;
  timestamp: string;
}

export interface PortfolioData {
  graph: OntologyGraph | null;
  stats: OntologyStats | null;
  discrepancies: DiscrepancyNode[];
  discrepancySummary: DiscrepancySummary;
  entityCompleteness: EntityCompleteness[];
  recentActivity: ActivityItem[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

// =============================================================================
// MAIN HOOK
// =============================================================================

export function usePortfolioData(dealId: string): PortfolioData {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [discrepancies, setDiscrepancies] = useState<DiscrepancyNode[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);

  const { currentGraph, loadGraphForDeal } = useOntologyStore();

  // Calculate stats from current graph
  const stats = useMemo<OntologyStats | null>(() => {
    if (!currentGraph) return null;

    const byType: Record<string, number> = {};
    currentGraph.nodes.forEach(node => {
      byType[node.type] = (byType[node.type] || 0) + 1;
    });

    // Calculate completeness (average of node completeness)
    const completenessValues = currentGraph.nodes
      .map(n => n.properties?.completeness as number)
      .filter(v => typeof v === 'number');
    const completeness = completenessValues.length > 0
      ? completenessValues.reduce((a, b) => a + b, 0) / completenessValues.length
      : 95; // Default

    // Calculate quality score
    const discrepancyCount = currentGraph.nodes.filter(n => n.type === 'discrepancy').length;
    const quality = Math.max(0, 100 - (discrepancyCount * 2));

    return {
      totalNodes: currentGraph.nodes.length,
      totalEdges: currentGraph.edges.length,
      byType,
      completeness,
      quality,
      lastUpdated: currentGraph.metadata?.updatedAt || new Date().toISOString(),
    };
  }, [currentGraph]);

  // Calculate discrepancy summary
  const discrepancySummary = useMemo<DiscrepancySummary>(() => {
    const summary = { total: 0, critical: 0, high: 0, medium: 0, low: 0 };
    discrepancies.forEach(d => {
      summary.total++;
      const severity = d.properties?.severity as string;
      if (severity === 'critical') summary.critical++;
      else if (severity === 'high') summary.high++;
      else if (severity === 'medium') summary.medium++;
      else summary.low++;
    });
    return summary;
  }, [discrepancies]);

  // Calculate entity completeness
  const entityCompleteness = useMemo<EntityCompleteness[]>(() => {
    if (!currentGraph) return [];

    const types = ['party', 'recipient', 'document', 'amount', 'action'];
    return types.map(type => {
      const nodes = currentGraph.nodes.filter(n => n.type === type);
      const total = nodes.length;
      const complete = nodes.filter(n => (n.properties?.completeness as number) >= 100).length;
      const partial = nodes.filter(n => {
        const c = n.properties?.completeness as number;
        return c >= 50 && c < 100;
      }).length;
      const missing = total - complete - partial;

      return {
        type,
        total,
        complete,
        partial,
        missing,
        percentage: total > 0 ? Math.round((complete / total) * 100) : 100,
      };
    }).filter(e => e.total > 0);
  }, [currentGraph]);

  // Fetch data
  const fetchData = useCallback(async () => {
    if (!dealId) return;

    setIsLoading(true);
    setError(null);

    try {
      // Load graph from store
      await loadGraphForDeal(dealId);

      // Fetch discrepancies from Supabase
      const { data: discrepancyData, error: discError } = await supabase
        .from('ontology_nodes')
        .select('*')
        .eq('deal_id', dealId)
        .eq('type', 'discrepancy')
        .order('created_at', { ascending: false });

      if (discError) throw discError;
      setDiscrepancies((discrepancyData || []) as unknown as DiscrepancyNode[]);

      // Fetch recent activity
      const { data: activityData, error: actError } = await supabase
        .from('ontology_nodes')
        .select('*')
        .eq('deal_id', dealId)
        .order('updated_at', { ascending: false })
        .limit(10);

      if (actError) throw actError;

      // Transform to activity items
      const activities: ActivityItem[] = (activityData || []).map(node => ({
        id: node.id,
        type: 'updated' as const,
        objectType: node.type,
        objectId: node.id,
        objectName: node.label || node.properties?.name || 'Unknown',
        description: `${node.type} updated`,
        timestamp: node.updated_at,
      }));
      setRecentActivity(activities);

    } catch (err) {
      console.error('Error fetching portfolio data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load portfolio data');
    } finally {
      setIsLoading(false);
    }
  }, [dealId, loadGraphForDeal]);

  // Initial fetch
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Real-time subscription
  useEffect(() => {
    if (!dealId) return;

    const channel = supabase
      .channel(`portfolio:${dealId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'ontology_nodes',
        filter: `deal_id=eq.${dealId}`,
      }, () => {
        // Refetch on changes
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [dealId, fetchData]);

  return {
    graph: currentGraph,
    stats,
    discrepancies,
    discrepancySummary,
    entityCompleteness,
    recentActivity,
    isLoading,
    error,
    refetch: fetchData,
  };
}

// =============================================================================
// INDIVIDUAL HOOKS
// =============================================================================

/**
 * Hook for ontology graph data only
 */
export function useOntologyGraph(dealId: string) {
  const { currentGraph, loadGraphForDeal } = useOntologyStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (dealId) {
      setIsLoading(true);
      loadGraphForDeal(dealId).finally(() => setIsLoading(false));
    }
  }, [dealId, loadGraphForDeal]);

  return { graph: currentGraph, isLoading };
}

/**
 * Hook for discrepancies with filtering
 */
export function useDiscrepancies(dealId: string, severity?: string) {
  const [discrepancies, setDiscrepancies] = useState<DiscrepancyNode[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setIsLoading(true);
      let query = supabase
        .from('ontology_nodes')
        .select('*')
        .eq('deal_id', dealId)
        .eq('type', 'discrepancy');

      if (severity) {
        query = query.eq('properties->severity', severity);
      }

      const { data } = await query.order('created_at', { ascending: false });
      setDiscrepancies((data || []) as unknown as DiscrepancyNode[]);
      setIsLoading(false);
    };

    if (dealId) fetch();
  }, [dealId, severity]);

  return { discrepancies, isLoading };
}

/**
 * Hook for entity completeness data
 */
export function useEntityCompleteness(dealId: string) {
  const { graph } = useOntologyGraph(dealId);

  return useMemo<EntityCompleteness[]>(() => {
    if (!graph) return [];

    const types = ['party', 'recipient', 'document', 'amount', 'action'];
    return types.map(type => {
      const nodes = graph.nodes.filter(n => n.type === type);
      const total = nodes.length;
      const complete = nodes.filter(n => (n.properties?.completeness as number) >= 100).length;
      const partial = nodes.filter(n => {
        const c = n.properties?.completeness as number;
        return c >= 50 && c < 100;
      }).length;

      return {
        type,
        total,
        complete,
        partial,
        missing: total - complete - partial,
        percentage: total > 0 ? Math.round((complete / total) * 100) : 100,
      };
    }).filter(e => e.total > 0);
  }, [graph]);
}

/**
 * Hook for recent activity
 */
export function useOntologyActivity(dealId: string, limit = 10) {
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setIsLoading(true);
      const { data } = await supabase
        .from('ontology_nodes')
        .select('*')
        .eq('deal_id', dealId)
        .order('updated_at', { ascending: false })
        .limit(limit);

      const activities: ActivityItem[] = (data || []).map(node => ({
        id: node.id,
        type: 'updated' as const,
        objectType: node.type,
        objectId: node.id,
        objectName: node.label || node.properties?.name || 'Unknown',
        description: `${node.type} updated`,
        timestamp: node.updated_at,
      }));
      setActivity(activities);
      setIsLoading(false);
    };

    if (dealId) fetch();
  }, [dealId, limit]);

  return { activity, isLoading };
}
