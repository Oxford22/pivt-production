/**
 * React hooks for querying Palantir ontology objects
 * Uses the OSDK client patterns with proper TypeScript typing
 * 
 * Features:
 * - usePagination<T> - Generic hook for any ontology type with infinite scroll support
 * - useOntologySubscription<T> - Real-time updates via Palantir subscriptions
 * - useDeals(filters) - Fetch deals with status/type/confidentiality filtering
 * - useDealById(dealId) - Single deal with ALL linked entities fetched in parallel
 * - usePartiesByDeal(dealId) - Parties with KYC/AML filtering + compliance summary
 * - useEscrowConditions(dealId) - Escrows with aggregations + upcoming releases
 * - useComplianceStatus(dealId) - Compliance checks with optional real-time subscription
 * - useEarnouts(dealId) - Earnout tracking with at-risk detection
 * - usePaymentTriggers(dealId) - Payment workflow with ready-for-execution queue
 * - useDashboardMetrics() - Platform-wide KPIs aggregated across all deals
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { 
  dealApi, 
  partyApi, 
  escrowApi, 
  earnoutApi, 
  paymentTriggerApi, 
  complianceApi 
} from '@/lib/palantir/client';
import type {
  PalantirDeal,
  PalantirParty,
  PalantirEscrowCondition,
  PalantirEarnout,
  PalantirPaymentTrigger,
  PalantirComplianceCheck,
  DealStatus,
  DealType,
  ConfidentialityLevel,
  KYCStatus,
  AMLStatus,
} from '@/lib/palantir/types';

// ============ Generic Pagination Hook ============

interface PaginationOptions {
  pageSize?: number;
  initialPage?: number;
}

interface PaginationState<T> {
  items: T[];
  allItems: T[]; // For infinite scroll - accumulated items
  page: number;
  pageSize: number;
  totalCount: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

interface UsePaginationResult<T> extends PaginationState<T> {
  isLoading: boolean;
  isLoadingMore: boolean;
  error: Error | null;
  nextPage: () => void;
  prevPage: () => void;
  goToPage: (page: number) => void;
  loadMore: () => void; // For infinite scroll
  refetch: () => void;
  reset: () => void;
}

export function usePagination<T>(
  fetchFn: (page: number, pageSize: number) => Promise<{ data: T[]; total: number }>,
  options: PaginationOptions = {},
  deps: unknown[] = []
): UsePaginationResult<T> {
  const { pageSize = 20, initialPage = 1 } = options;
  
  const [state, setState] = useState<PaginationState<T>>({
    items: [],
    allItems: [],
    page: initialPage,
    pageSize,
    totalCount: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchPage = useCallback(async (page: number, append: boolean = false) => {
    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    setError(null);
    
    try {
      const { data, total } = await fetchFn(page, pageSize);
      setState(prev => ({
        items: data,
        allItems: append ? [...prev.allItems, ...data] : data,
        page,
        pageSize,
        totalCount: total,
        hasNextPage: page * pageSize < total,
        hasPrevPage: page > 1,
      }));
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [fetchFn, pageSize]);

  // Refetch when dependencies change
  useEffect(() => {
    setState(prev => ({ ...prev, allItems: [], page: initialPage }));
    fetchPage(initialPage);
  }, [...deps, fetchPage, initialPage]);

  const nextPage = useCallback(() => {
    if (state.hasNextPage) {
      fetchPage(state.page + 1);
    }
  }, [state.hasNextPage, state.page, fetchPage]);

  const prevPage = useCallback(() => {
    if (state.hasPrevPage) {
      fetchPage(state.page - 1);
    }
  }, [state.hasPrevPage, state.page, fetchPage]);

  const goToPage = useCallback((page: number) => {
    const maxPage = Math.ceil(state.totalCount / pageSize);
    if (page >= 1 && page <= maxPage) {
      fetchPage(page);
    }
  }, [state.totalCount, pageSize, fetchPage]);

  const loadMore = useCallback(() => {
    if (state.hasNextPage && !isLoadingMore) {
      fetchPage(state.page + 1, true);
    }
  }, [state.hasNextPage, state.page, isLoadingMore, fetchPage]);

  const reset = useCallback(() => {
    setState({
      items: [],
      allItems: [],
      page: initialPage,
      pageSize,
      totalCount: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });
    fetchPage(initialPage);
  }, [initialPage, pageSize, fetchPage]);

  return {
    ...state,
    isLoading,
    isLoadingMore,
    error,
    nextPage,
    prevPage,
    goToPage,
    loadMore,
    refetch: () => fetchPage(state.page),
    reset,
  };
}

// ============ Real-time Subscription Hook ============

interface SubscriptionOptions {
  enabled?: boolean;
  onUpdate?: (data: unknown) => void;
  onError?: (error: Error) => void;
}

export function useOntologySubscription<T>(
  subscriptionFn: () => { subscribe: (cb: (data: T[]) => void) => () => void } | null,
  options: SubscriptionOptions = {}
) {
  const { enabled = true, onUpdate, onError } = options;
  const [data, setData] = useState<T[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    try {
      const subscription = subscriptionFn();
      if (!subscription) return;

      setIsConnected(true);
      
      unsubscribeRef.current = subscription.subscribe((newData) => {
        setData(newData);
        onUpdate?.(newData);
      });
    } catch (err) {
      setIsConnected(false);
      onError?.(err as Error);
    }

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
      setIsConnected(false);
    };
  }, [enabled, subscriptionFn, onUpdate, onError]);

  return { data, isConnected };
}

// ============ Deal Queries ============

interface DealsFilter {
  status?: DealStatus | DealStatus[];
  dealType?: DealType | DealType[];
  confidentialityLevel?: ConfidentialityLevel;
  searchQuery?: string;
  minValue?: number;
  maxValue?: number;
  closingDateFrom?: string;
  closingDateTo?: string;
}

interface UseDealsOptions extends DealsFilter {
  pageSize?: number;
  orderBy?: 'updatedAt' | 'dealValue' | 'expectedClosingDate' | 'createdAt';
  orderDirection?: 'asc' | 'desc';
}

export function useDeals(options: UseDealsOptions = {}) {
  const {
    pageSize = 50,
    orderBy = 'updatedAt',
    orderDirection = 'desc',
    status,
    dealType,
    confidentialityLevel,
    searchQuery,
    minValue,
    maxValue,
    closingDateFrom,
    closingDateTo,
  } = options;

  const fetchDeals = useCallback(async (page: number, size: number) => {
    const result = await dealApi.list({ pageSize: size });
    let deals = result?.data || [];
    
    // Apply filters
    deals = deals.filter(deal => {
      // Status filter
      if (status) {
        const statuses = Array.isArray(status) ? status : [status];
        if (!statuses.includes(deal.status)) return false;
      }
      
      // Deal type filter
      if (dealType) {
        const types = Array.isArray(dealType) ? dealType : [dealType];
        if (!types.includes(deal.dealType)) return false;
      }
      
      // Confidentiality filter
      if (confidentialityLevel && deal.confidentialityLevel !== confidentialityLevel) {
        return false;
      }
      
      // Search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesDealName = deal.dealName.toLowerCase().includes(query);
        const matchesTarget = deal.targetCompanyName?.toLowerCase().includes(query);
        const matchesAcquirer = deal.acquirerCompanyName?.toLowerCase().includes(query);
        if (!matchesDealName && !matchesTarget && !matchesAcquirer) return false;
      }
      
      // Value range
      if (minValue !== undefined && deal.dealValue < minValue) return false;
      if (maxValue !== undefined && deal.dealValue > maxValue) return false;
      
      // Date range
      if (closingDateFrom && deal.expectedClosingDate) {
        if (new Date(deal.expectedClosingDate) < new Date(closingDateFrom)) return false;
      }
      if (closingDateTo && deal.expectedClosingDate) {
        if (new Date(deal.expectedClosingDate) > new Date(closingDateTo)) return false;
      }
      
      return true;
    });
    
    // Apply ordering
    deals.sort((a, b) => {
      let comparison = 0;
      switch (orderBy) {
        case 'dealValue':
          comparison = a.dealValue - b.dealValue;
          break;
        case 'expectedClosingDate':
          comparison = new Date(a.expectedClosingDate || 0).getTime() - 
                       new Date(b.expectedClosingDate || 0).getTime();
          break;
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        default:
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      }
      return orderDirection === 'desc' ? -comparison : comparison;
    });
    
    return { data: deals, total: result?.totalCount || deals.length };
  }, [status, dealType, confidentialityLevel, searchQuery, minValue, maxValue, closingDateFrom, closingDateTo, orderBy, orderDirection]);

  return usePagination(fetchDeals, { pageSize }, [
    status, dealType, confidentialityLevel, searchQuery, minValue, maxValue, closingDateFrom, closingDateTo, orderBy, orderDirection
  ]);
}

// ============ Single Deal with Full Context ============

interface DealWithContext extends PalantirDeal {
  parties: PalantirParty[];
  escrowConditions: PalantirEscrowCondition[];
  earnouts: PalantirEarnout[];
  paymentTriggers: PalantirPaymentTrigger[];
  complianceChecks: PalantirComplianceCheck[];
}

interface DealComputedProperties {
  totalEscrowHeld: number;
  totalEscrowReleased: number;
  totalEscrowRemaining: number;
  pendingPaymentAmount: number;
  completedPaymentAmount: number;
  activeEarnoutsCount: number;
  atRiskEarnoutsCount: number;
  complianceProgress: number; // 0-100
  hasComplianceBlockers: boolean;
  kycCompletionRate: number; // 0-100
  daysToClose: number | null;
  isOverdue: boolean;
}

export function useDealById(dealId: string | undefined) {
  const [deal, setDeal] = useState<DealWithContext | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchDeal = useCallback(async () => {
    if (!dealId) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      // Fetch ALL related entities in parallel for maximum efficiency
      const [
        dealResult,
        partiesResult,
        escrowResult,
        earnoutsResult,
        triggersResult,
        complianceResult,
      ] = await Promise.all([
        dealApi.get(dealId),
        partyApi.getByDeal(dealId),
        escrowApi.list(dealId),
        earnoutApi.list(dealId),
        paymentTriggerApi.list(dealId),
        complianceApi.list(dealId),
      ]);
      
      if (!dealResult) {
        throw new Error('Deal not found');
      }

      setDeal({
        ...dealResult,
        parties: partiesResult?.data || [],
        escrowConditions: escrowResult?.data || [],
        earnouts: earnoutsResult?.data || [],
        paymentTriggers: triggersResult?.data || [],
        complianceChecks: complianceResult?.data || [],
      });
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    fetchDeal();
  }, [fetchDeal]);

  // Computed properties
  const computed = useMemo<DealComputedProperties | null>(() => {
    if (!deal) return null;

    const escrows = deal.escrowConditions;
    const payments = deal.paymentTriggers;
    const earnouts = deal.earnouts;
    const compliance = deal.complianceChecks;
    const parties = deal.parties;

    // Escrow calculations
    const totalEscrowHeld = escrows.reduce((sum, e) => sum + e.escrowAmount, 0);
    const totalEscrowReleased = escrows.reduce((sum, e) => sum + e.releasedAmount, 0);
    const totalEscrowRemaining = escrows.reduce((sum, e) => sum + e.remainingAmount, 0);

    // Payment calculations
    const pendingPayments = payments.filter(p => 
      p.status === 'pending' || p.status === 'triggered' || p.status === 'approved'
    );
    const completedPayments = payments.filter(p => p.status === 'executed');
    const pendingPaymentAmount = pendingPayments.reduce((sum, p) => sum + p.paymentAmount, 0);
    const completedPaymentAmount = completedPayments.reduce((sum, p) => sum + p.paymentAmount, 0);

    // Earnout calculations
    const activeEarnouts = earnouts.filter(e => e.status === 'active');
    const atRiskEarnouts = earnouts.filter(e => {
      if (e.status !== 'active' || !e.currentProgress || !e.targetValue) return false;
      const progress = e.currentProgress / e.targetValue;
      const today = new Date();
      const endDate = new Date(e.measurementPeriodEnd);
      const startDate = new Date(e.measurementPeriodStart);
      const totalDays = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
      const elapsedDays = (today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
      const timeProgress = elapsedDays / totalDays;
      return progress < timeProgress - 0.1;
    });

    // Compliance calculations
    const completedChecks = compliance.filter(c => 
      c.status === 'approved' || c.status === 'withdrawn'
    );
    const complianceProgress = compliance.length > 0 
      ? Math.round((completedChecks.length / compliance.length) * 100)
      : 100;
    const hasComplianceBlockers = compliance.some(c => c.status === 'rejected');

    // KYC calculations
    const partiesRequiringKYC = parties.filter(p => 
      p.partyType !== 'advisor' && p.partyType !== 'lender'
    );
    const kycVerifiedParties = partiesRequiringKYC.filter(p => p.kycStatus === 'verified');
    const kycCompletionRate = partiesRequiringKYC.length > 0
      ? Math.round((kycVerifiedParties.length / partiesRequiringKYC.length) * 100)
      : 100;

    // Timeline calculations
    const today = new Date();
    const closingDate = deal.expectedClosingDate ? new Date(deal.expectedClosingDate) : null;
    const daysToClose = closingDate 
      ? Math.ceil((closingDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      : null;
    const isOverdue = closingDate !== null && closingDate < today && 
      deal.status !== 'closed' && deal.status !== 'terminated';

    return {
      totalEscrowHeld,
      totalEscrowReleased,
      totalEscrowRemaining,
      pendingPaymentAmount,
      completedPaymentAmount,
      activeEarnoutsCount: activeEarnouts.length,
      atRiskEarnoutsCount: atRiskEarnouts.length,
      complianceProgress,
      hasComplianceBlockers,
      kycCompletionRate,
      daysToClose,
      isOverdue,
    };
  }, [deal]);

  return { 
    deal, 
    computed,
    parties: deal?.parties || [],
    escrowConditions: deal?.escrowConditions || [],
    earnouts: deal?.earnouts || [],
    paymentTriggers: deal?.paymentTriggers || [],
    complianceChecks: deal?.complianceChecks || [],
    isLoading, 
    error, 
    refetch: fetchDeal 
  };
}

// ============ Party Queries with Compliance Summary ============

interface PartiesFilter {
  kycStatus?: KYCStatus | KYCStatus[];
  amlStatus?: AMLStatus | AMLStatus[];
  partyType?: string | string[];
}

interface ComplianceSummary {
  totalParties: number;
  kycPending: number;
  kycVerified: number;
  kycFailed: number;
  amlClear: number;
  amlFlagged: number;
  amlUnderReview: number;
}

export function usePartiesByDeal(dealId: string | undefined, filter: PartiesFilter = {}) {
  const [parties, setParties] = useState<PalantirParty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchParties = useCallback(async () => {
    if (!dealId) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await partyApi.getByDeal(dealId);
      let filteredParties = result?.data || [];
      
      // Apply KYC status filter
      if (filter.kycStatus) {
        const statuses = Array.isArray(filter.kycStatus) ? filter.kycStatus : [filter.kycStatus];
        filteredParties = filteredParties.filter(p => statuses.includes(p.kycStatus));
      }
      
      // Apply AML status filter
      if (filter.amlStatus) {
        const statuses = Array.isArray(filter.amlStatus) ? filter.amlStatus : [filter.amlStatus];
        filteredParties = filteredParties.filter(p => statuses.includes(p.amlScreeningStatus));
      }
      
      // Apply party type filter
      if (filter.partyType) {
        const types = Array.isArray(filter.partyType) ? filter.partyType : [filter.partyType];
        filteredParties = filteredParties.filter(p => types.includes(p.partyType));
      }
      
      setParties(filteredParties);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId, filter.kycStatus, filter.amlStatus, filter.partyType]);

  useEffect(() => {
    fetchParties();
  }, [fetchParties]);

  // Compute compliance summary
  const complianceSummary = useMemo<ComplianceSummary>(() => ({
    totalParties: parties.length,
    kycPending: parties.filter(p => p.kycStatus === 'pending' || p.kycStatus === 'in_progress').length,
    kycVerified: parties.filter(p => p.kycStatus === 'verified').length,
    kycFailed: parties.filter(p => p.kycStatus === 'failed' || p.kycStatus === 'expired').length,
    amlClear: parties.filter(p => p.amlScreeningStatus === 'clear').length,
    amlFlagged: parties.filter(p => p.amlScreeningStatus === 'flagged').length,
    amlUnderReview: parties.filter(p => p.amlScreeningStatus === 'under_review').length,
  }), [parties]);

  return { parties, complianceSummary, isLoading, error, refetch: fetchParties };
}

// ============ Escrow Conditions with Aggregations ============

interface EscrowAggregation {
  totalHeld: number;
  totalReleased: number;
  totalRemaining: number;
  conditionCount: number;
  pendingCount: number;
  releasedCount: number;
}

interface UpcomingRelease {
  condition: PalantirEscrowCondition;
  daysUntilExpiration: number;
}

export function useEscrowConditions(dealId: string | undefined) {
  const [conditions, setConditions] = useState<PalantirEscrowCondition[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchEscrow = useCallback(async () => {
    if (!dealId) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await escrowApi.list(dealId);
      setConditions(result?.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    fetchEscrow();
  }, [fetchEscrow]);

  // Aggregation calculations
  const aggregation = useMemo<EscrowAggregation>(() => ({
    totalHeld: conditions.reduce((sum, c) => sum + c.escrowAmount, 0),
    totalReleased: conditions.reduce((sum, c) => sum + c.releasedAmount, 0),
    totalRemaining: conditions.reduce((sum, c) => sum + c.remainingAmount, 0),
    conditionCount: conditions.length,
    pendingCount: conditions.filter(c => c.status === 'pending').length,
    releasedCount: conditions.filter(c => c.status === 'fully_released').length,
  }), [conditions]);

  // Upcoming releases (within 90 days)
  const upcomingReleases = useMemo<UpcomingRelease[]>(() => {
    const today = new Date();
    const ninetyDaysFromNow = new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000);
    
    return conditions
      .filter(c => {
        if (c.status === 'fully_released' || c.status === 'forfeited') return false;
        const expDate = new Date(c.expirationDate);
        return expDate >= today && expDate <= ninetyDaysFromNow;
      })
      .map(c => ({
        condition: c,
        daysUntilExpiration: Math.ceil(
          (new Date(c.expirationDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
        ),
      }))
      .sort((a, b) => a.daysUntilExpiration - b.daysUntilExpiration);
  }, [conditions]);

  return { 
    conditions, 
    aggregation, 
    upcomingReleases,
    isLoading, 
    error, 
    refetch: fetchEscrow 
  };
}

// ============ Compliance Status with Real-time ============

interface ComplianceStatusOptions {
  enableRealtime?: boolean;
}

interface BlockingItem {
  check: PalantirComplianceCheck;
  reason: string;
}

export function useComplianceStatus(dealId: string | undefined, options: ComplianceStatusOptions = {}) {
  const { enableRealtime = false } = options;
  const [checks, setChecks] = useState<PalantirComplianceCheck[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchCompliance = useCallback(async () => {
    if (!dealId) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await complianceApi.list(dealId);
      setChecks(result?.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    fetchCompliance();
  }, [fetchCompliance]);

  // Real-time subscription (when Palantir subscriptions are available)
  const { isConnected } = useOntologySubscription<PalantirComplianceCheck>(
    useCallback(() => {
      if (!dealId || !enableRealtime) return null;
      // Placeholder for Palantir subscription
      // return complianceApi.subscribe(dealId);
      return null;
    }, [dealId, enableRealtime]),
    {
      enabled: enableRealtime,
      onUpdate: (data) => setChecks(data as PalantirComplianceCheck[]),
    }
  );

  // Computed properties
  const pendingChecks = useMemo(() => 
    checks.filter(c => 
      c.status === 'not_started' || c.status === 'filed' || c.status === 'under_review'
    ), [checks]
  );

  const approvedChecks = useMemo(() => 
    checks.filter(c => c.status === 'approved'), [checks]
  );

  const blockingItems = useMemo<BlockingItem[]>(() => 
    checks
      .filter(c => c.status === 'rejected' || 
        (c.deadlineDate && new Date(c.deadlineDate) < new Date() && c.status !== 'approved'))
      .map(c => ({
        check: c,
        reason: c.status === 'rejected' 
          ? `${c.checkType} rejected by ${c.reviewingAuthority}`
          : `${c.checkType} deadline passed`,
      })), [checks]
  );

  const overallStatus = useMemo(() => {
    if (blockingItems.length > 0) return 'blocked';
    if (pendingChecks.length > 0) return 'in_progress';
    if (approvedChecks.length === checks.length && checks.length > 0) return 'complete';
    return 'not_started';
  }, [blockingItems, pendingChecks, approvedChecks, checks]);

  return { 
    checks, 
    pendingChecks,
    approvedChecks,
    blockingItems,
    overallStatus,
    isRealtimeConnected: isConnected,
    isLoading, 
    error, 
    refetch: fetchCompliance 
  };
}

// ============ Earnout Tracking ============

interface AtRiskEarnout {
  earnout: PalantirEarnout;
  progress: number;
  expectedProgress: number;
  gap: number;
  daysRemaining: number;
}

export function useEarnouts(dealId: string | undefined) {
  const [earnouts, setEarnouts] = useState<PalantirEarnout[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchEarnouts = useCallback(async () => {
    if (!dealId) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await earnoutApi.list(dealId);
      setEarnouts(result?.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    fetchEarnouts();
  }, [fetchEarnouts]);

  // Active and completed earnouts
  const activeEarnouts = useMemo(() => 
    earnouts.filter(e => e.status === 'active'), [earnouts]
  );

  const achievedEarnouts = useMemo(() => 
    earnouts.filter(e => e.status === 'achieved'), [earnouts]
  );

  const missedEarnouts = useMemo(() => 
    earnouts.filter(e => e.status === 'missed'), [earnouts]
  );

  // At-risk earnouts (behind expected pace)
  const atRiskEarnouts = useMemo<AtRiskEarnout[]>(() => {
    const today = new Date();
    
    return activeEarnouts
      .filter(e => e.currentProgress !== undefined && e.targetValue)
      .map(e => {
        const progress = (e.currentProgress || 0) / e.targetValue;
        const startDate = new Date(e.measurementPeriodStart);
        const endDate = new Date(e.measurementPeriodEnd);
        const totalDays = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
        const elapsedDays = (today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
        const expectedProgress = Math.min(elapsedDays / totalDays, 1);
        const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
        
        return {
          earnout: e,
          progress,
          expectedProgress,
          gap: expectedProgress - progress,
          daysRemaining,
        };
      })
      .filter(item => item.gap > 0.1) // Behind by more than 10%
      .sort((a, b) => b.gap - a.gap);
  }, [activeEarnouts]);

  // Total potential payout
  const totalMaxPayout = useMemo(() => 
    earnouts.reduce((sum, e) => sum + e.maxPayout, 0), [earnouts]
  );

  const totalAchievedPayout = useMemo(() => 
    achievedEarnouts.reduce((sum, e) => sum + e.maxPayout, 0), [achievedEarnouts]
  );

  return { 
    earnouts, 
    activeEarnouts,
    achievedEarnouts,
    missedEarnouts,
    atRiskEarnouts,
    totalMaxPayout,
    totalAchievedPayout,
    isLoading, 
    error, 
    refetch: fetchEarnouts 
  };
}

// ============ Payment Triggers ============

interface ReadyPayment {
  trigger: PalantirPaymentTrigger;
  priority: 'high' | 'medium' | 'low';
}

export function usePaymentTriggers(dealId: string | undefined) {
  const [triggers, setTriggers] = useState<PalantirPaymentTrigger[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchTriggers = useCallback(async () => {
    if (!dealId) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await paymentTriggerApi.list(dealId);
      setTriggers(result?.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    fetchTriggers();
  }, [fetchTriggers]);

  // Payment queues
  const pendingTriggers = useMemo(() => 
    triggers.filter(t => t.status === 'pending'), [triggers]
  );

  const triggeredPayments = useMemo(() => 
    triggers.filter(t => t.status === 'triggered'), [triggers]
  );

  const approvedPayments = useMemo(() => 
    triggers.filter(t => t.status === 'approved'), [triggers]
  );

  const executedPayments = useMemo(() => 
    triggers.filter(t => t.status === 'executed'), [triggers]
  );

  const failedPayments = useMemo(() => 
    triggers.filter(t => t.status === 'failed'), [triggers]
  );

  // Ready for execution queue
  const readyForExecution = useMemo<ReadyPayment[]>(() => {
    const today = new Date();
    
    return approvedPayments
      .map(t => {
        let priority: 'high' | 'medium' | 'low' = 'medium';
        
        // High priority if scheduled date is today or past
        if (t.scheduledDate && new Date(t.scheduledDate) <= today) {
          priority = 'high';
        }
        // Low priority if large amount (may need additional verification)
        else if (t.paymentAmount > 10000000) {
          priority = 'low';
        }
        
        return { trigger: t, priority };
      })
      .sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });
  }, [approvedPayments]);

  // Totals
  const totalPendingAmount = useMemo(() => 
    pendingTriggers.reduce((sum, t) => sum + t.paymentAmount, 0), [pendingTriggers]
  );

  const totalExecutedAmount = useMemo(() => 
    executedPayments.reduce((sum, t) => sum + t.paymentAmount, 0), [executedPayments]
  );

  const totalReadyAmount = useMemo(() => 
    readyForExecution.reduce((sum, r) => sum + r.trigger.paymentAmount, 0), [readyForExecution]
  );

  return { 
    triggers,
    pendingTriggers,
    triggeredPayments,
    approvedPayments,
    executedPayments,
    failedPayments,
    readyForExecution,
    totalPendingAmount,
    totalExecutedAmount,
    totalReadyAmount,
    isLoading, 
    error, 
    refetch: fetchTriggers 
  };
}

// ============ Dashboard Metrics ============

interface DashboardMetrics {
  // Deal pipeline
  totalDeals: number;
  activeDeals: number;
  closedDeals: number;
  terminatedDeals: number;
  
  // Financial
  totalDealValue: number;
  activeDealsValue: number;
  totalEscrowHeld: number;
  pendingPayments: number;
  executedPayments: number;
  
  // Compliance
  partiesAwaitingKYC: number;
  dealsWithComplianceIssues: number;
  
  // Earnouts
  activeEarnouts: number;
  atRiskEarnouts: number;
  
  // Timeline
  dealsClosingThisMonth: number;
  dealsClosingThisQuarter: number;
  overdueDeals: number;
}

export function useDashboardMetrics() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchMetrics = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Fetch all required data in parallel
      const [dealsResult, partiesResult, escrowResult, earnoutsResult, paymentsResult] = await Promise.all([
        dealApi.list({ pageSize: 1000 }),
        partyApi.list(undefined, { pageSize: 1000 }),
        escrowApi.list(),
        earnoutApi.list(),
        paymentTriggerApi.list(),
      ]);
      
      const deals = dealsResult?.data || [];
      const parties = partiesResult?.data || [];
      const escrows = escrowResult?.data || [];
      const earnouts = earnoutsResult?.data || [];
      const payments = paymentsResult?.data || [];
      
      const today = new Date();
      const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      const endOfQuarter = new Date(today.getFullYear(), Math.floor(today.getMonth() / 3) * 3 + 3, 0);
      
      const activeDeals = deals.filter(d => 
        !['closed', 'terminated'].includes(d.status)
      );
      
      const closingThisMonth = activeDeals.filter(d => {
        if (!d.expectedClosingDate) return false;
        const closeDate = new Date(d.expectedClosingDate);
        return closeDate >= today && closeDate <= endOfMonth;
      });
      
      const closingThisQuarter = activeDeals.filter(d => {
        if (!d.expectedClosingDate) return false;
        const closeDate = new Date(d.expectedClosingDate);
        return closeDate >= today && closeDate <= endOfQuarter;
      });
      
      const overdueDeals = activeDeals.filter(d => {
        if (!d.expectedClosingDate) return false;
        return new Date(d.expectedClosingDate) < today;
      });
      
      const activeEarnoutsList = earnouts.filter(e => e.status === 'active');
      const atRiskEarnoutsList = activeEarnoutsList.filter(e => {
        if (!e.currentProgress || !e.targetValue) return false;
        const progress = e.currentProgress / e.targetValue;
        const startDate = new Date(e.measurementPeriodStart);
        const endDate = new Date(e.measurementPeriodEnd);
        const totalDays = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
        const elapsedDays = (today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
        const expectedProgress = elapsedDays / totalDays;
        return progress < expectedProgress - 0.1;
      });

      setMetrics({
        // Deal pipeline
        totalDeals: deals.length,
        activeDeals: activeDeals.length,
        closedDeals: deals.filter(d => d.status === 'closed').length,
        terminatedDeals: deals.filter(d => d.status === 'terminated').length,
        
        // Financial
        totalDealValue: deals.reduce((sum, d) => sum + d.dealValue, 0),
        activeDealsValue: activeDeals.reduce((sum, d) => sum + d.dealValue, 0),
        totalEscrowHeld: escrows.reduce((sum, e) => sum + e.remainingAmount, 0),
        pendingPayments: payments
          .filter(p => ['pending', 'triggered', 'approved'].includes(p.status))
          .reduce((sum, p) => sum + p.paymentAmount, 0),
        executedPayments: payments
          .filter(p => p.status === 'executed')
          .reduce((sum, p) => sum + p.paymentAmount, 0),
        
        // Compliance
        partiesAwaitingKYC: parties.filter(p => 
          p.kycStatus === 'pending' || p.kycStatus === 'in_progress'
        ).length,
        dealsWithComplianceIssues: [...new Set(
          parties
            .filter(p => p.kycStatus === 'failed' || p.amlScreeningStatus === 'flagged')
            .map(p => p.dealId)
        )].length,
        
        // Earnouts
        activeEarnouts: activeEarnoutsList.length,
        atRiskEarnouts: atRiskEarnoutsList.length,
        
        // Timeline
        dealsClosingThisMonth: closingThisMonth.length,
        dealsClosingThisQuarter: closingThisQuarter.length,
        overdueDeals: overdueDeals.length,
      });
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  return { metrics, isLoading, error, refetch: fetchMetrics };
}

// ============ Legacy exports for backward compatibility ============

export const useOntologyDeals = useDeals;
export const useOntologyDeal = useDealById;
export const useOntologyParties = usePartiesByDeal;
export const useOntologyEscrow = useEscrowConditions;
export const useOntologyCompliance = useComplianceStatus;
export const useOntologyEarnouts = useEarnouts;
export const useOntologyPaymentTriggers = usePaymentTriggers;
