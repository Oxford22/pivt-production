/**
 * Demo Mode Detection and Utilities
 * 
 * Detects when user is in demo mode:
 * - Shows "Demo Mode" badge in header
 * - Shows "Reset Demo" button
 * - Disables features that would affect real data
 * - Tracks demo usage for analytics
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '@/integrations/supabase/client';

export interface DemoState {
  // State
  isDemo: boolean;
  dealId: string | null;
  isLoading: boolean;
  isResetting: boolean;
  error: string | null;
  lastResetAt: string | null;
  sessionStartedAt: string | null;

  // Actions
  startDemo: () => Promise<string | null>;
  resetDemo: () => Promise<string | null>;
  exitDemo: () => void;
  setDealId: (dealId: string) => void;
  clearError: () => void;
}

export const useDemoMode = create<DemoState>()(
  persist(
    (set, get) => ({
      // Initial state
      isDemo: false,
      dealId: null,
      isLoading: false,
      isResetting: false,
      error: null,
      lastResetAt: null,
      sessionStartedAt: null,

      // Start demo - seeds data and returns deal ID
      startDemo: async () => {
        set({ isLoading: true, error: null });
        
        try {
          const response = await supabase.functions.invoke('demo-seed', {
            method: 'POST',
          });

          if (response.error) {
            throw new Error(response.error.message || 'Failed to start demo');
          }

          const { deal_id } = response.data;
          
          set({
            isDemo: true,
            dealId: deal_id,
            isLoading: false,
            sessionStartedAt: new Date().toISOString(),
          });

          // Track demo start for analytics
          trackDemoEvent('demo_started', { deal_id });

          return deal_id;
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Failed to start demo';
          set({ isLoading: false, error: message });
          return null;
        }
      },

      // Reset demo - clears all data and re-seeds
      resetDemo: async () => {
        set({ isResetting: true, error: null });
        
        try {
          const response = await supabase.functions.invoke('demo-reset', {
            method: 'POST',
          });

          if (response.error) {
            throw new Error(response.error.message || 'Failed to reset demo');
          }

          const { deal_id } = response.data;
          
          set({
            dealId: deal_id,
            isResetting: false,
            lastResetAt: new Date().toISOString(),
          });

          // Track demo reset for analytics
          trackDemoEvent('demo_reset', { deal_id });

          return deal_id;
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Failed to reset demo';
          set({ isResetting: false, error: message });
          return null;
        }
      },

      // Exit demo mode
      exitDemo: () => {
        const state = get();
        
        // Track demo exit for analytics
        if (state.sessionStartedAt) {
          const duration = Date.now() - new Date(state.sessionStartedAt).getTime();
          trackDemoEvent('demo_exited', { 
            deal_id: state.dealId,
            duration_ms: duration,
          });
        }

        set({
          isDemo: false,
          dealId: null,
          sessionStartedAt: null,
        });
      },

      // Set deal ID (for navigation)
      setDealId: (dealId: string) => {
        set({ dealId });
      },

      // Clear error
      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'pivt-demo-mode',
      partialize: (state) => ({
        isDemo: state.isDemo,
        dealId: state.dealId,
        sessionStartedAt: state.sessionStartedAt,
      }),
    }
  )
);

// Track demo events for analytics
function trackDemoEvent(event: string, data?: Record<string, any>) {
  // In production, send to analytics service
  console.log('[Demo Analytics]', event, data);
  
  // Could integrate with:
  // - PostHog
  // - Mixpanel
  // - Amplitude
  // - Custom analytics endpoint
}

// Hook to check if current deal is a demo deal
export function useIsDemoDeal(dealId: string | undefined): boolean {
  const { isDemo, dealId: demoDealId } = useDemoMode();
  return isDemo && dealId === demoDealId;
}

// Demo mode badge component data
export function getDemoBadgeInfo() {
  return {
    text: 'Demo Mode',
    tooltip: 'You are viewing demo data. Changes will not affect real deals.',
    color: 'amber',
  };
}

// Check if a feature should be disabled in demo mode
export function isFeatureDisabledInDemo(feature: string): boolean {
  const disabledFeatures = [
    'real_payment_initiation',
    'external_api_calls',
    'email_notifications',
    'sms_notifications',
    'third_party_integrations',
  ];
  
  return disabledFeatures.includes(feature);
}

// Get demo restrictions message
export function getDemoRestrictionMessage(feature: string): string {
  const messages: Record<string, string> = {
    real_payment_initiation: 'Payment initiation is disabled in demo mode.',
    external_api_calls: 'External API calls are simulated in demo mode.',
    email_notifications: 'Email notifications are disabled in demo mode.',
    sms_notifications: 'SMS notifications are disabled in demo mode.',
    third_party_integrations: 'Third-party integrations are simulated in demo mode.',
  };
  
  return messages[feature] || 'This feature is limited in demo mode.';
}
