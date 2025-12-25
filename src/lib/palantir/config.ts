/**
 * Palantir Foundry configuration
 * These values should be set via environment variables or Supabase secrets
 */

export interface PalantirConfig {
  /** Foundry instance URL */
  foundryUrl: string;
  /** OAuth Client ID from Developer Console */
  clientId: string;
  /** Ontology RID from Developer Console */
  ontologyRid: string;
  /** OAuth redirect URL */
  redirectUrl: string;
  /** Whether Palantir is configured */
  isConfigured: boolean;
}

// Configuration is stored in Supabase secrets and accessed via edge functions
// This client-side config is used for OAuth flow initialization
export const PALANTIR_CONFIG: PalantirConfig = {
  foundryUrl: import.meta.env.VITE_PALANTIR_FOUNDRY_URL || "",
  clientId: import.meta.env.VITE_PALANTIR_CLIENT_ID || "",
  ontologyRid: import.meta.env.VITE_PALANTIR_ONTOLOGY_RID || "",
  redirectUrl: `${window.location.origin}/auth/palantir/callback`,
  get isConfigured() {
    return Boolean(this.foundryUrl && this.clientId && this.ontologyRid);
  },
};

// Object type names in Palantir ontology
export const PALANTIR_OBJECT_TYPES = {
  DEAL: "Deal",
  PARTY: "Party",
  ESCROW_CONDITION: "EscrowCondition",
  EARNOUT: "Earnout",
  PAYMENT_TRIGGER: "PaymentTrigger",
  COMPLIANCE_CHECK: "ComplianceCheck",
} as const;

// Link type names for ontology relationships
export const PALANTIR_LINK_TYPES = {
  DEAL_HAS_PARTY: "dealHasParty",
  DEAL_HAS_ESCROW: "dealHasEscrowCondition",
  DEAL_HAS_EARNOUT: "dealHasEarnout",
  PARTY_HAS_PAYMENT_TRIGGER: "partyHasPaymentTrigger",
  DEAL_HAS_COMPLIANCE_CHECK: "dealHasComplianceCheck",
} as const;
