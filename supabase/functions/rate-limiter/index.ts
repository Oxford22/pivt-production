import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Rate limit configurations
const RATE_LIMITS: Record<string, { limit: number; windowSeconds: number }> = {
  'login': { limit: 5, windowSeconds: 60 },           // 5 per minute
  'api': { limit: 100, windowSeconds: 60 },           // 100 per minute
  'payment': { limit: 10, windowSeconds: 60 },        // 10 per minute
  'upload': { limit: 20, windowSeconds: 3600 },       // 20 per hour
  'default': { limit: 60, windowSeconds: 60 },        // 60 per minute
};

// In-memory rate limit store (would use Redis in production)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

interface RateLimitRequest {
  action: string;
  identifier: string; // user_id or IP address
}

function getRateLimitKey(action: string, identifier: string): string {
  return `${action}:${identifier}`;
}

function checkRateLimit(action: string, identifier: string): {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  limit: number;
} {
  const config = RATE_LIMITS[action] || RATE_LIMITS['default'];
  const key = getRateLimitKey(action, identifier);
  const now = Date.now();
  
  let entry = rateLimitStore.get(key);
  
  // Reset if window expired
  if (entry && entry.resetAt <= now) {
    entry = undefined;
    rateLimitStore.delete(key);
  }
  
  if (!entry) {
    // First request in window
    const resetAt = now + (config.windowSeconds * 1000);
    rateLimitStore.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: config.limit - 1,
      resetAt,
      limit: config.limit,
    };
  }
  
  // Check if limit exceeded
  if (entry.count >= config.limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
      limit: config.limit,
    };
  }
  
  // Increment counter
  entry.count++;
  rateLimitStore.set(key, entry);
  
  return {
    allowed: true,
    remaining: config.limit - entry.count,
    resetAt: entry.resetAt,
    limit: config.limit,
  };
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json() as RateLimitRequest;
    const { action, identifier } = body;

    if (!action || !identifier) {
      return new Response(
        JSON.stringify({ error: 'Missing action or identifier' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = checkRateLimit(action, identifier);

    // Set rate limit headers
    const headers = {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'X-RateLimit-Limit': result.limit.toString(),
      'X-RateLimit-Remaining': result.remaining.toString(),
      'X-RateLimit-Reset': Math.ceil(result.resetAt / 1000).toString(),
    };

    if (!result.allowed) {
      // Log rate limit violation
      console.log(`[RateLimiter] Rate limit exceeded: ${action} by ${identifier}`);
      
      return new Response(
        JSON.stringify({
          error: 'Rate limit exceeded',
          retryAfter: Math.ceil((result.resetAt - Date.now()) / 1000),
          limit: result.limit,
        }),
        { status: 429, headers }
      );
    }

    return new Response(
      JSON.stringify({
        allowed: true,
        remaining: result.remaining,
        resetAt: result.resetAt,
      }),
      { headers }
    );

  } catch (error: unknown) {
    console.error('[RateLimiter] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
