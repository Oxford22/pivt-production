/**
 * PIVT Event Store React Hooks - Stubbed implementation
 */

import { useEffect, useState, useCallback } from 'react';
import { useQueryClient, useQuery, useMutation } from '@tanstack/react-query';
import eventStore, { DealEvent, DealCurrentState, DealEventType, DealPhase } from './eventStore';

export const eventStoreKeys = {
  all: ['event-store'] as const,
  deal: (dealId: string) => [...eventStoreKeys.all, 'deal', dealId] as const,
  events: (dealId: string) => [...eventStoreKeys.deal(dealId), 'events'] as const,
  state: (dealId: string) => [...eventStoreKeys.deal(dealId), 'state'] as const,
};

export function useDealEvents(dealId: string) {
  const queryClient = useQueryClient();
  const [realtimeEvents, setRealtimeEvents] = useState<DealEvent[]>([]);

  const { data: events, isLoading, error } = useQuery({
    queryKey: eventStoreKeys.events(dealId),
    queryFn: () => eventStore.getEvents(dealId),
    enabled: !!dealId,
  });

  useEffect(() => {
    if (!dealId) return;
    const unsubscribe = eventStore.subscribeToEvents(dealId, (newEvent) => {
      setRealtimeEvents(prev => [...prev, newEvent]);
      queryClient.invalidateQueries({ queryKey: eventStoreKeys.state(dealId) });
    });
    return () => {
      unsubscribe();
      setRealtimeEvents([]);
    };
  }, [dealId, queryClient]);

  const allEvents = [...(events || []), ...realtimeEvents];

  return {
    events: allEvents,
    isLoading,
    error,
    latestEvent: allEvents[allEvents.length - 1] || null,
  };
}

export function useDealState(dealId: string) {
  const queryClient = useQueryClient();

  const { data: state, isLoading, error, refetch } = useQuery({
    queryKey: eventStoreKeys.state(dealId),
    queryFn: () => eventStore.getCurrentState(dealId),
    enabled: !!dealId,
  });

  useEffect(() => {
    if (!dealId) return;
    const unsubscribe = eventStore.subscribeToState(dealId, () => {
      refetch();
    });
    return unsubscribe;
  }, [dealId, refetch]);

  return { state, isLoading, error };
}

export function useApplyEvent() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      dealId,
      eventType,
      eventData,
      userId,
    }: {
      dealId: string;
      eventType: DealEventType;
      eventData: Record<string, any>;
      userId?: string;
    }) => {
      return eventStore.applyEvent(dealId, eventType, eventData, userId);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: eventStoreKeys.deal(variables.dealId) });
    },
  });

  return {
    applyEvent: mutation.mutateAsync,
    isApplying: mutation.isPending,
    error: mutation.error,
  };
}

export function usePhaseTransition() {
  const { applyEvent, isApplying } = useApplyEvent();

  const advancePhase = useCallback(async (
    dealId: string,
    targetPhase: DealPhase,
    userId?: string
  ) => {
    const validation = await eventStore.validateTransition(dealId, targetPhase);
    if (!validation.valid) {
      return { success: false, error: validation.reason };
    }
    return applyEvent({
      dealId,
      eventType: 'PHASE_ADVANCED',
      eventData: { new_phase: targetPhase },
      userId,
    });
  }, [applyEvent]);

  return {
    advancePhase,
    isTransitioning: isApplying,
  };
}

export function useEventTimeline(dealId: string, limit = 50) {
  return useDealEvents(dealId);
}
