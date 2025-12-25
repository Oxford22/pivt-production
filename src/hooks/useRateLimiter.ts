/**
 * Rate limiting hook for frontend API calls
 */

import { useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from '@/hooks/use-toast';

type RateLimitAction = 'login' | 'api' | 'payment' | 'upload' | 'default';

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfter?: number;
}

export function useRateLimiter() {
  const { user } = useAuth();
  const { toast } = useToast();
  const lastCheckRef = useRef<Map<string, RateLimitResult>>(new Map());

  // Check rate limit before action
  const checkRateLimit = useCallback(async (action: RateLimitAction): Promise<boolean> => {
    const identifier = user?.id || 'anonymous';
    
    try {
      const { data, error } = await supabase.functions.invoke('rate-limiter', {
        body: { action, identifier },
      });

      if (error) {
        // If rate limiter is unavailable, allow the action (fail open for non-critical)
        console.warn('[RateLimiter] Service unavailable:', error);
        return true;
      }

      const result = data as RateLimitResult;
      lastCheckRef.current.set(action, result);

      if (!result.allowed) {
        toast({
          title: 'Rate Limit Exceeded',
          description: `Please wait ${result.retryAfter} seconds before trying again.`,
          variant: 'destructive',
        });
        return false;
      }

      // Warn when getting close to limit
      if (result.remaining <= 5 && result.remaining > 0) {
        console.log(`[RateLimiter] Warning: ${result.remaining} requests remaining for ${action}`);
      }

      return true;
    } catch (error) {
      console.error('[RateLimiter] Error checking rate limit:', error);
      return true; // Fail open
    }
  }, [user?.id, toast]);

  // Get current rate limit status (from last check)
  const getRateLimitStatus = useCallback((action: RateLimitAction): RateLimitResult | null => {
    return lastCheckRef.current.get(action) || null;
  }, []);

  // Wrapper to execute action with rate limiting
  const withRateLimit = useCallback(async <T>(
    action: RateLimitAction,
    fn: () => Promise<T>
  ): Promise<T | null> => {
    const allowed = await checkRateLimit(action);
    if (!allowed) {
      return null;
    }
    return fn();
  }, [checkRateLimit]);

  return {
    checkRateLimit,
    getRateLimitStatus,
    withRateLimit,
  };
}
