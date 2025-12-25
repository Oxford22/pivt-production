import { useState, useEffect, useCallback } from "react";

interface CardInteraction {
  cardId: string;
  count: number;
  lastInteraction: number;
}

interface AdaptiveDashboardState {
  interactions: Record<string, CardInteraction>;
}

const STORAGE_KEY = "pivt_adaptive_dashboard";

export function useAdaptiveDashboard() {
  const [state, setState] = useState<AdaptiveDashboardState>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : { interactions: {} };
    } catch {
      return { interactions: {} };
    }
  });

  // Persist state
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const trackInteraction = useCallback((cardId: string) => {
    setState((prev) => ({
      interactions: {
        ...prev.interactions,
        [cardId]: {
          cardId,
          count: (prev.interactions[cardId]?.count || 0) + 1,
          lastInteraction: Date.now(),
        },
      },
    }));
  }, []);

  const getCardPriority = useCallback(
    (cardId: string): number => {
      const interaction = state.interactions[cardId];
      if (!interaction) return 0;

      // Combine frequency with recency
      const frequency = interaction.count;
      const recency = Date.now() - interaction.lastInteraction;
      const daysSinceInteraction = recency / (1000 * 60 * 60 * 24);

      // Higher score = more important
      // Frequency matters more than recency, but recent interactions get a boost
      const recencyBoost = Math.max(0, 10 - daysSinceInteraction);
      return frequency * 10 + recencyBoost;
    },
    [state.interactions]
  );

  const sortCardsByPriority = useCallback(
    <T extends { id: string }>(cards: T[]): T[] => {
      return [...cards].sort((a, b) => {
        const priorityA = getCardPriority(a.id);
        const priorityB = getCardPriority(b.id);
        return priorityB - priorityA;
      });
    },
    [getCardPriority]
  );

  const getInteractionCount = useCallback(
    (cardId: string): number => {
      return state.interactions[cardId]?.count || 0;
    },
    [state.interactions]
  );

  return {
    trackInteraction,
    getCardPriority,
    sortCardsByPriority,
    getInteractionCount,
  };
}
