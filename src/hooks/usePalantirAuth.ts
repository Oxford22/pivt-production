/**
 * React hook for Palantir OAuth authentication
 */

import { useState, useEffect, useCallback } from "react";
import {
  isAuthenticated as checkAuth,
  signIn as palantirSignIn,
  signOut as palantirSignOut,
  refreshToken,
  isPalantirConfigured,
} from "@/lib/palantir/auth";
import { PALANTIR_CONFIG } from "@/lib/palantir/config";

interface UsePalantirAuthReturn {
  isAuthenticated: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  signIn: () => void;
  signOut: () => void;
  error: string | null;
}

export function usePalantirAuth(): UsePalantirAuthReturn {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check auth state on mount
  useEffect(() => {
    const checkAuthState = async () => {
      setIsLoading(true);
      try {
        if (!isPalantirConfigured()) {
          setIsAuthenticated(false);
          return;
        }
        
        const authenticated = checkAuth();
        if (authenticated) {
          setIsAuthenticated(true);
        } else {
          // Try to refresh token
          const token = await refreshToken();
          setIsAuthenticated(!!token);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Authentication check failed");
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthState();
  }, []);

  // Handle OAuth callback
  useEffect(() => {
    const handleCallback = async () => {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const errorParam = url.searchParams.get("error");

      if (errorParam) {
        setError(url.searchParams.get("error_description") || errorParam);
        // Clean URL
        window.history.replaceState({}, "", url.pathname);
        return;
      }

      if (code) {
        setIsLoading(true);
        try {
          // The OSDK client handles the token exchange automatically via signIn callback
          setIsAuthenticated(checkAuth());
          setError(null);

          // Clean URL
          window.history.replaceState({}, "", url.pathname);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Token exchange failed");
          setIsAuthenticated(false);
        } finally {
          setIsLoading(false);
        }
      }
    };

    handleCallback();
  }, []);

  // Token refresh interval
  useEffect(() => {
    if (!isAuthenticated) return;

    // Refresh token every 25 minutes (tokens typically last 30 min)
    const interval = setInterval(async () => {
      const token = await refreshToken();
      if (!token) {
        setIsAuthenticated(false);
        setError("Session expired");
      }
    }, 25 * 60 * 1000);

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const signIn = useCallback(() => {
    if (!PALANTIR_CONFIG.isConfigured) {
      setError("Palantir is not configured");
      return;
    }
    palantirSignIn();
  }, []);

  const signOut = useCallback(() => {
    palantirSignOut();
    setIsAuthenticated(false);
  }, []);

  return {
    isAuthenticated,
    isLoading,
    isConfigured: PALANTIR_CONFIG.isConfigured,
    signIn,
    signOut,
    error,
  };
}
