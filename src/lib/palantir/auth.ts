/**
 * Palantir OAuth authentication using @osdk/oauth
 * Uses public OAuth client for browser-based authentication
 */

import { createPublicOauthClient, type PublicOauthClient } from "@osdk/oauth";
import { PALANTIR_CONFIG } from "./config";

// Create the OAuth client instance
let _palantirAuth: PublicOauthClient | null = null;

/**
 * Get or create the Palantir OAuth client
 * Lazily initialized to avoid errors when config is not set
 */
export function getPalantirAuth(): PublicOauthClient {
  if (!_palantirAuth) {
    if (!PALANTIR_CONFIG.clientId || !PALANTIR_CONFIG.foundryUrl) {
      throw new Error("Palantir OAuth is not configured. Please set VITE_PALANTIR_CLIENT_ID and VITE_PALANTIR_FOUNDRY_URL.");
    }
    _palantirAuth = createPublicOauthClient(
      PALANTIR_CONFIG.clientId,
      PALANTIR_CONFIG.foundryUrl,
      PALANTIR_CONFIG.redirectUrl
    );
  }
  return _palantirAuth;
}

/**
 * Check if Palantir is configured
 */
export function isPalantirConfigured(): boolean {
  return PALANTIR_CONFIG.isConfigured;
}

/**
 * Check if user is authenticated with valid token
 */
export function isAuthenticated(): boolean {
  if (!isPalantirConfigured()) return false;
  try {
    const auth = getPalantirAuth();
    return !!auth.getTokenOrUndefined();
  } catch {
    return false;
  }
}

/**
 * Get the current access token if valid
 */
export function getToken(): string | undefined {
  if (!isPalantirConfigured()) return undefined;
  try {
    const auth = getPalantirAuth();
    return auth.getTokenOrUndefined();
  } catch {
    return undefined;
  }
}

/**
 * Initiate OAuth sign in flow
 */
export function signIn(): void {
  const auth = getPalantirAuth();
  auth.signIn();
}

/**
 * Sign out and redirect to home
 */
export function signOut(): void {
  // Clear any local storage if needed
  localStorage.removeItem("palantir_user");
  window.location.href = "/";
}

/**
 * Refresh the access token
 */
export async function refreshToken(): Promise<string | undefined> {
  if (!isPalantirConfigured()) return undefined;
  try {
    const auth = getPalantirAuth();
    // The OSDK client handles token refresh automatically
    // This is a fallback for manual refresh
    return auth.getTokenOrUndefined();
  } catch {
    return undefined;
  }
}

// Export a getter for the auth client (for use with OSDK client)
export const palantirAuth = {
  get client() {
    return getPalantirAuth();
  },
  isAuthenticated,
  getToken,
  signIn,
  signOut,
  refreshToken,
  isPalantirConfigured,
};

export default palantirAuth;
