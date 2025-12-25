/**
 * Ontology Integration Hooks for Portfolio, Cash, and Close Tabs
 * Connects the deal-ontology-store to tab components
 */

import { useMemo, useCallback } from 'react';
import { useDealOntologyStore, OntologyNode } from '@/lib/pivt-ontology/deal-ontology-store';
import { useTemporalStore } from '@/lib/graph/temporal-versioning';

// ============================================================================
// TYPES
// ============================================================================

// Portfolio Types
export interface PortfolioSummary {
  totalObjects: number;
  totalRelationships: number;
  peScore: number;
  completeness: number;
  discrepancyCount: number;
  criticalDiscrepancies: number;
  dealValue: number;
  dealName: string;
}

export interface EntityBreakdown {
  parties: OntologyNode[];
  documents: OntologyNode[];
  metrics: OntologyNode[];
  money: OntologyNode[];
  discrepancies: OntologyNode[];
}

export interface DiscrepancyGroup {
  critical: OntologyNode[];
  high: OntologyNode[];
  medium: OntologyNode[];
  low: OntologyNode[];
}

export interface EntityCompleteness {
  type: string;
  total: number;
  complete: number;
  percentage: number;
}

// Cash Types
export interface CashSummary {
  totalConsideration: number;
  disbursed: number;
  pending: number;
  blocked: number;
  escrowTotal: number;
  holdbackTotal: number;
  currency: string;
}

export interface PaymentsByTier {
  [tier: number]: OntologyNode[];
}

export interface PaymentsByStatus {
  calculated: OntologyNode[];
  verified: OntologyNode[];
  approved: OntologyNode[];
  queued: OntologyNode[];
  pending: OntologyNode[];
  processing: OntologyNode[];
  completed: OntologyNode[];
  blocked: OntologyNode[];
  cancelled: OntologyNode[];
}

// Close Types
export interface CloseProgress {
  total: number;
  completed: number;
  inProgress: number;
  blocked: number;
  pending: number;
  percentage: number;
  daysToClose?: number;
  expectedCloseDate?: string;
}

export interface Blocker {
  id: string;
  type: 'discrepancy' | 'action' | 'payment';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description?: string;
  entity: OntologyNode;
  blockedAmount?: number;
  assignee?: string;
  dueDate?: string;
}

export interface ActionsByCategory {
  [category: string]: OntologyNode[];
}

export interface ActionsByStatus {
  pending: OntologyNode[];
  in_progress: OntologyNode[];
  blocked: OntologyNode[];
  completed: OntologyNode[];
  skipped: OntologyNode[];
}

// ============================================================================
// PORTFOLIO HOOK
// ============================================================================

/**
 * Hook for Portfolio tab data from ontology store
 */
export function usePortfolioOntology() {
  const {
    nodes,
    edges,
    peScore,
    dealId,
    dealName,
    discrepancyCount,
    partyCount,
    documentCount,
    metricCount,
    moneyCount,
  } = useDealOntologyStore();
  
  // Get nodes by type
  const getNodesByType = useCallback((type: string) => {
    return nodes.filter(n => n.type === type);
  }, [nodes]);
  
  // Portfolio summary
  const portfolioSummary = useMemo<PortfolioSummary>(() => {
    const dealNode = nodes.find(n => n.type === 'deal');
    const discrepancies = nodes.filter(n => n.type === 'discrepancy' && !n.resolved);
    const criticalDiscrepancies = discrepancies.filter(d => d.severity === 'critical');
    
    // Calculate completeness based on required fields
    const completeness = calculateCompleteness(nodes);
    
    return {
      totalObjects: nodes.length,
      totalRelationships: edges.length,
      peScore,
      completeness,
      discrepancyCount: discrepancies.length,
      criticalDiscrepancies: criticalDiscrepancies.length,
      dealValue: dealNode?.purchasePrice || dealNode?.enterpriseValue || 0,
      dealName: dealName || dealNode?.name || 'Unknown Deal',
    };
  }, [nodes, edges, peScore, dealName]);
  
  // Entity breakdown
  const entityBreakdown = useMemo<EntityBreakdown>(() => ({
    parties: getNodesByType('party'),
    documents: getNodesByType('document'),
    metrics: getNodesByType('metric'),
    money: getNodesByType('money'),
    discrepancies: getNodesByType('discrepancy'),
  }), [getNodesByType]);
  
  // Discrepancies grouped by severity
  const discrepanciesBySeverity = useMemo<DiscrepancyGroup>(() => {
    const discrepancies = nodes.filter(n => n.type === 'discrepancy' && !n.resolved);
    return {
      critical: discrepancies.filter(d => d.severity === 'critical'),
      high: discrepancies.filter(d => d.severity === 'high'),
      medium: discrepancies.filter(d => d.severity === 'medium'),
      low: discrepancies.filter(d => d.severity === 'low'),
    };
  }, [nodes]);
  
  // Entity completeness
  const entityCompleteness = useMemo<EntityCompleteness[]>(() => {
    const types = ['party', 'document', 'metric', 'money'];
    return types.map(type => {
      const typeNodes = nodes.filter(n => n.type === type);
      const completeNodes = typeNodes.filter(n => isNodeComplete(n));
      return {
        type,
        total: typeNodes.length,
        complete: completeNodes.length,
        percentage: typeNodes.length > 0 
          ? Math.round((completeNodes.length / typeNodes.length) * 100)
          : 100,
      };
    });
  }, [nodes]);
  
  // Recent activity
  const { getRecentChanges } = useTemporalStore();
  const recentActivity = useMemo(() => {
    return getRecentChanges(20);
  }, [getRecentChanges]);
  
  return {
    // Summary
    portfolioSummary,
    
    // Breakdown
    entityBreakdown,
    partyCount,
    documentCount,
    metricCount,
    moneyCount,
    discrepancyCount,
    
    // Discrepancies
    discrepanciesBySeverity,
    unresolvedDiscrepancies: discrepanciesBySeverity.critical.length + 
      discrepanciesBySeverity.high.length + 
      discrepanciesBySeverity.medium.length + 
      discrepanciesBySeverity.low.length,
    
    // Completeness
    entityCompleteness,
    
    // Activity
    recentActivity,
    
    // Raw data
    nodes,
    edges,
    peScore,
    dealId,
    dealName,
    
    // Utilities
    getNodesByType,
  };
}

// ============================================================================
// CASH HOOK
// ============================================================================

/**
 * Hook for Cash tab data from ontology store
 */
export function useCashOntology() {
  const { nodes, dealName } = useDealOntologyStore();
  
  // Get money nodes
  const moneyNodes = useMemo(() => {
    return nodes.filter(n => n.type === 'money');
  }, [nodes]);
  
  // Cash summary
  const cashSummary = useMemo<CashSummary>(() => {
    const dealNode = nodes.find(n => n.type === 'deal');
    
    const disbursed = moneyNodes
      .filter(m => m.status === 'completed' || m.status === 'paid')
      .reduce((sum, m) => sum + (m.amount || 0), 0);
    
    const pending = moneyNodes
      .filter(m => ['calculated', 'verified', 'approved', 'queued', 'pending', 'processing'].includes(m.status || ''))
      .reduce((sum, m) => sum + (m.amount || 0), 0);
    
    const blocked = moneyNodes
      .filter(m => m.status === 'blocked')
      .reduce((sum, m) => sum + (m.amount || 0), 0);
    
    const escrowTotal = moneyNodes
      .filter(m => m.category === 'escrow' || m.label?.toLowerCase().includes('escrow'))
      .reduce((sum, m) => sum + (m.amount || 0), 0);
    
    const holdbackTotal = moneyNodes
      .filter(m => m.category === 'holdback' || m.label?.toLowerCase().includes('holdback'))
      .reduce((sum, m) => sum + (m.amount || 0), 0);
    
    const totalConsideration = dealNode?.purchasePrice || 
      moneyNodes.reduce((sum, m) => sum + (m.amount || 0), 0);
    
    return {
      totalConsideration,
      disbursed,
      pending,
      blocked,
      escrowTotal,
      holdbackTotal,
      currency: 'USD',
    };
  }, [nodes, moneyNodes]);
  
  // Payments by tier
  const paymentsByTier = useMemo<PaymentsByTier>(() => {
    const grouped: PaymentsByTier = {};
    moneyNodes.forEach(m => {
      const tier = m.tier || 0;
      if (!grouped[tier]) grouped[tier] = [];
      grouped[tier].push(m);
    });
    // Sort each tier by amount descending
    Object.keys(grouped).forEach(tier => {
      grouped[Number(tier)].sort((a, b) => (b.amount || 0) - (a.amount || 0));
    });
    return grouped;
  }, [moneyNodes]);
  
  // Payments by status
  const paymentsByStatus = useMemo<PaymentsByStatus>(() => ({
    calculated: moneyNodes.filter(m => m.status === 'calculated'),
    verified: moneyNodes.filter(m => m.status === 'verified'),
    approved: moneyNodes.filter(m => m.status === 'approved'),
    queued: moneyNodes.filter(m => m.status === 'queued'),
    pending: moneyNodes.filter(m => m.status === 'pending'),
    processing: moneyNodes.filter(m => m.status === 'processing'),
    completed: moneyNodes.filter(m => m.status === 'completed' || m.status === 'paid'),
    blocked: moneyNodes.filter(m => m.status === 'blocked'),
    cancelled: moneyNodes.filter(m => m.status === 'cancelled'),
  }), [moneyNodes]);
  
  // Blocked payments
  const blockedPayments = useMemo(() => {
    return moneyNodes.filter(m => m.status === 'blocked');
  }, [moneyNodes]);
  
  // Total blocked amount
  const totalBlockedAmount = useMemo(() => {
    return blockedPayments.reduce((sum, m) => sum + (m.amount || 0), 0);
  }, [blockedPayments]);
  
  // Top recipients
  const topRecipients = useMemo(() => {
    return [...moneyNodes]
      .sort((a, b) => (b.amount || 0) - (a.amount || 0))
      .slice(0, 10);
  }, [moneyNodes]);
  
  return {
    // Summary
    cashSummary,
    
    // Grouped data
    paymentsByTier,
    paymentsByStatus,
    
    // Blocked
    blockedPayments,
    totalBlockedAmount,
    blockedCount: blockedPayments.length,
    
    // Top recipients
    topRecipients,
    
    // Raw data
    allPayments: moneyNodes,
    paymentCount: moneyNodes.length,
    dealName,
  };
}

// ============================================================================
// CLOSE HOOK
// ============================================================================

/**
 * Hook for Close tab data from ontology store
 */
export function useCloseOntology() {
  const { nodes, dealName } = useDealOntologyStore();
  
  // Get action and milestone nodes
  const actionNodes = useMemo(() => {
    return nodes.filter(n => n.type === 'action');
  }, [nodes]);
  
  const milestoneNodes = useMemo(() => {
    return nodes.filter(n => n.type === 'milestone');
  }, [nodes]);
  
  // Close progress
  const closeProgress = useMemo<CloseProgress>(() => {
    const total = actionNodes.length;
    const completed = actionNodes.filter(a => a.status === 'completed').length;
    const inProgress = actionNodes.filter(a => a.status === 'in_progress').length;
    const blocked = actionNodes.filter(a => a.status === 'blocked').length;
    const pending = total - completed - inProgress - blocked;
    
    const dealNode = nodes.find(n => n.type === 'deal');
    const expectedCloseDate = dealNode?.expectedCloseDate;
    
    let daysToClose: number | undefined;
    if (expectedCloseDate) {
      const closeDate = new Date(expectedCloseDate);
      const today = new Date();
      daysToClose = Math.ceil((closeDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    }
    
    return {
      total,
      completed,
      inProgress,
      blocked,
      pending,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      daysToClose,
      expectedCloseDate,
    };
  }, [actionNodes, nodes]);
  
  // All blockers (discrepancies + blocked actions + blocked payments)
  const blockers = useMemo<Blocker[]>(() => {
    const result: Blocker[] = [];
    
    // Unresolved discrepancies
    const discrepancies = nodes.filter(n => n.type === 'discrepancy' && !n.resolved);
    discrepancies.forEach(d => {
      result.push({
        id: d.id,
        type: 'discrepancy',
        severity: d.severity || 'medium',
        title: d.displayField || d.field || 'Data Conflict',
        description: d.variance 
          ? `${(d.variance * 100).toFixed(1)}% variance between sources`
          : 'Values do not match across documents',
        entity: d,
      });
    });
    
    // Blocked actions
    const blockedActions = actionNodes.filter(a => a.status === 'blocked');
    blockedActions.forEach(a => {
      result.push({
        id: a.id,
        type: 'action',
        severity: a.priority === 'critical' ? 'critical' : a.priority === 'high' ? 'high' : 'medium',
        title: a.name || 'Blocked Action',
        description: a.description,
        entity: a,
        assignee: a.assignee,
        dueDate: a.dueDate,
      });
    });
    
    // Blocked payments
    const blockedPayments = nodes.filter(n => n.type === 'money' && n.status === 'blocked');
    blockedPayments.forEach(p => {
      result.push({
        id: p.id,
        type: 'payment',
        severity: 'high',
        title: `Blocked: ${p.recipientName || p.label || 'Payment'}`,
        description: p.blockerReason,
        entity: p,
        blockedAmount: p.amount,
      });
    });
    
    // Sort by severity
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    result.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
    
    return result;
  }, [nodes, actionNodes]);
  
  // Actions by category
  const actionsByCategory = useMemo<ActionsByCategory>(() => {
    const grouped: ActionsByCategory = {};
    actionNodes.forEach(a => {
      const category = a.category || 'other';
      if (!grouped[category]) grouped[category] = [];
      grouped[category].push(a);
    });
    return grouped;
  }, [actionNodes]);
  
  // Actions by status
  const actionsByStatus = useMemo<ActionsByStatus>(() => ({
    pending: actionNodes.filter(a => a.status === 'pending'),
    in_progress: actionNodes.filter(a => a.status === 'in_progress'),
    blocked: actionNodes.filter(a => a.status === 'blocked'),
    completed: actionNodes.filter(a => a.status === 'completed'),
    skipped: actionNodes.filter(a => a.status === 'skipped'),
  }), [actionNodes]);
  
  // Critical path (actions that must be completed)
  const criticalPath = useMemo(() => {
    return actionNodes
      .filter(a => a.status !== 'completed' && a.status !== 'skipped')
      .filter(a => a.priority === 'critical' || a.priority === 'high')
      .sort((a, b) => {
        const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        return (priorityOrder[a.priority as keyof typeof priorityOrder] || 3) - 
               (priorityOrder[b.priority as keyof typeof priorityOrder] || 3);
      });
  }, [actionNodes]);
  
  // Team workload
  const teamWorkload = useMemo(() => {
    const workload: Record<string, { total: number; completed: number; pending: number }> = {};
    
    actionNodes.forEach(a => {
      const assignee = a.assignee || 'Unassigned';
      if (!workload[assignee]) {
        workload[assignee] = { total: 0, completed: 0, pending: 0 };
      }
      workload[assignee].total++;
      if (a.status === 'completed') {
        workload[assignee].completed++;
      } else {
        workload[assignee].pending++;
      }
    });
    
    return workload;
  }, [actionNodes]);
  
  return {
    // Progress
    closeProgress,
    
    // Blockers
    blockers,
    blockerCount: blockers.length,
    criticalBlockers: blockers.filter(b => b.severity === 'critical'),
    
    // Actions
    actionsByCategory,
    actionsByStatus,
    criticalPath,
    
    // Milestones
    milestones: milestoneNodes,
    
    // Team
    teamWorkload,
    
    // Raw data
    allActions: actionNodes,
    actionCount: actionNodes.length,
    dealName,
  };
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Calculate overall completeness of ontology
 */
function calculateCompleteness(nodes: OntologyNode[]): number {
  if (nodes.length === 0) return 0;
  
  const completeNodes = nodes.filter(n => isNodeComplete(n));
  return Math.round((completeNodes.length / nodes.length) * 100);
}

/**
 * Check if a node has all required fields
 */
function isNodeComplete(node: OntologyNode): boolean {
  // Base required fields
  if (!node.id || !node.type) return false;
  
  // Type-specific required fields
  switch (node.type) {
    case 'deal':
      return !!(node.name && (node.purchasePrice || node.enterpriseValue));
    case 'party':
      return !!(node.name || node.displayName);
    case 'document':
      return !!(node.name || node.displayName);
    case 'metric':
      return !!(node.name && node.value !== undefined);
    case 'money':
      return !!(node.amount !== undefined && (node.recipientName || node.label));
    case 'discrepancy':
      return !!(node.field && node.severity);
    default:
      return true;
  }
}

/**
 * Combined hook for all tabs
 */
export function useOntologyTabs() {
  const portfolio = usePortfolioOntology();
  const cash = useCashOntology();
  const close = useCloseOntology();
  
  return {
    portfolio,
    cash,
    close,
    
    // Quick access to common data
    dealName: portfolio.dealName,
    peScore: portfolio.peScore,
    totalBlockers: portfolio.unresolvedDiscrepancies + close.blockerCount,
    isReady: portfolio.unresolvedDiscrepancies === 0 && close.blockerCount === 0,
  };
}

export default {
  usePortfolioOntology,
  useCashOntology,
  useCloseOntology,
  useOntologyTabs,
};
