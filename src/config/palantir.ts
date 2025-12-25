/**
 * Palantir Foundry OSDK Configuration
 * 
 * These values should be configured via environment variables or secrets.
 * Get these values from your Palantir Developer Console.
 */

export const PALANTIR_CONFIG = {
  /** Foundry stack URL (e.g., "https://your-stack.palantirfoundry.com") */
  FOUNDRY_URL: import.meta.env.VITE_PALANTIR_FOUNDRY_URL || '',
  
  /** OAuth Client ID from Developer Console */
  CLIENT_ID: import.meta.env.VITE_PALANTIR_CLIENT_ID || '',
  
  /** Ontology RID from Developer Console */
  ONTOLOGY_RID: import.meta.env.VITE_PALANTIR_ONTOLOGY_RID || '',
  
  /** OAuth redirect URL for authentication callback */
  REDIRECT_URL: import.meta.env.VITE_PALANTIR_REDIRECT_URL || `${window.location.origin}/auth/callback`,
} as const;

/** Validate that required Palantir config is present */
export function validatePalantirConfig(): { valid: boolean; missing: string[] } {
  const missing: string[] = [];
  
  if (!PALANTIR_CONFIG.FOUNDRY_URL) missing.push('FOUNDRY_URL');
  if (!PALANTIR_CONFIG.CLIENT_ID) missing.push('CLIENT_ID');
  if (!PALANTIR_CONFIG.ONTOLOGY_RID) missing.push('ONTOLOGY_RID');
  
  return {
    valid: missing.length === 0,
    missing,
  };
}

/** Check if Palantir integration is configured */
export function isPalantirConfigured(): boolean {
  return validatePalantirConfig().valid;
}
