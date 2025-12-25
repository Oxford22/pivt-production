/**
 * Plaid API client for bank account verification and ownership confirmation
 */

import { supabase } from "@/integrations/supabase/client";

// ============ Types ============

export interface PlaidLinkToken {
  linkToken: string;
  expiration: string;
  requestId: string;
}

export interface PlaidAccount {
  accountId: string;
  name: string;
  officialName?: string;
  mask: string; // last 4 digits
  type: "depository" | "credit" | "loan" | "investment" | "other";
  subtype: string;
  balances: {
    available: number | null;
    current: number;
    limit?: number | null;
    isoCurrencyCode: string;
  };
  verificationStatus?: "pending_automatic_verification" | "pending_manual_verification" | "automatically_verified" | "manually_verified" | "verification_expired" | "verification_failed";
}

export interface PlaidIdentity {
  accountId: string;
  owners: {
    names: string[];
    phoneNumbers: { data: string; primary: boolean; type: string }[];
    emails: { data: string; primary: boolean; type: string }[];
    addresses: {
      data: {
        street: string;
        city: string;
        region: string;
        postalCode: string;
        country: string;
      };
      primary: boolean;
    }[];
  }[];
}

export interface PlaidInstitution {
  institutionId: string;
  name: string;
  logo?: string;
  primaryColor?: string;
  url?: string;
}

export interface PlaidItem {
  itemId: string;
  institutionId: string;
  institution?: PlaidInstitution;
  consentExpirationTime?: string;
  updateType: "background" | "user_present_required";
  error?: {
    errorType: string;
    errorCode: string;
    errorMessage: string;
  };
}

export type PlaidProduct = "auth" | "identity" | "balance" | "transactions" | "assets";

// ============ API Client ============

async function callPlaidAPI<T>(
  endpoint: string,
  method: "GET" | "POST" = "POST",
  body?: Record<string, unknown>
): Promise<T> {
  const { data, error } = await supabase.functions.invoke("plaid", {
    body: {
      endpoint,
      method,
      payload: body,
    },
  });

  if (error) {
    throw new Error(`Plaid API error: ${error.message}`);
  }

  if (!data.success) {
    throw new Error(data.error || "Unknown error");
  }

  return data.data as T;
}

export const plaidApi = {
  // Link Token
  async createLinkToken(
    partyId: string,
    products: PlaidProduct[] = ["auth", "identity"]
  ): Promise<PlaidLinkToken> {
    return callPlaidAPI<PlaidLinkToken>("/link/token/create", "POST", {
      user: { client_user_id: partyId },
      client_name: "PIVT M&A Platform",
      products,
      country_codes: ["US"],
      language: "en",
    });
  },

  async createLinkTokenForUpdate(
    partyId: string,
    accessToken: string
  ): Promise<PlaidLinkToken> {
    return callPlaidAPI<PlaidLinkToken>("/link/token/create", "POST", {
      user: { client_user_id: partyId },
      client_name: "PIVT M&A Platform",
      country_codes: ["US"],
      language: "en",
      access_token: accessToken,
    });
  },

  // Token Exchange
  async exchangePublicToken(
    publicToken: string,
    partyId: string
  ): Promise<{ accessToken: string; itemId: string }> {
    const result = await callPlaidAPI<{ access_token: string; item_id: string }>(
      "/item/public_token/exchange",
      "POST",
      { public_token: publicToken, party_id: partyId }
    );

    return {
      accessToken: result.access_token,
      itemId: result.item_id,
    };
  },

  // Auth (Bank Account & Routing Numbers)
  async getAuth(partyId: string): Promise<{
    accounts: PlaidAccount[];
    numbers: {
      ach: { accountId: string; account: string; routing: string; wireRouting?: string }[];
    };
  }> {
    return callPlaidAPI("/auth/get", "POST", { party_id: partyId });
  },

  // Identity (Account Ownership)
  async getIdentity(partyId: string): Promise<{
    accounts: (PlaidAccount & { owners: PlaidIdentity["owners"] })[];
  }> {
    return callPlaidAPI("/identity/get", "POST", { party_id: partyId });
  },

  // Account Balances
  async getBalances(partyId: string): Promise<{ accounts: PlaidAccount[] }> {
    return callPlaidAPI("/accounts/balance/get", "POST", { party_id: partyId });
  },

  // Accounts List
  async getAccounts(partyId: string): Promise<{ accounts: PlaidAccount[]; item: PlaidItem }> {
    return callPlaidAPI("/accounts/get", "POST", { party_id: partyId });
  },

  // Item Management
  async getItem(partyId: string): Promise<{ item: PlaidItem; institution?: PlaidInstitution }> {
    const result = await callPlaidAPI<{ item: PlaidItem; status: unknown }>(
      "/item/get",
      "POST",
      { party_id: partyId }
    );

    // Get institution details
    if (result.item.institutionId) {
      const instResult = await callPlaidAPI<{ institution: PlaidInstitution }>(
        "/institutions/get_by_id",
        "POST",
        {
          institution_id: result.item.institutionId,
          country_codes: ["US"],
        }
      );
      return { item: result.item, institution: instResult.institution };
    }

    return { item: result.item };
  },

  async removeItem(partyId: string): Promise<void> {
    await callPlaidAPI("/item/remove", "POST", { party_id: partyId });
  },

  // Identity Match (verify name matches account owner)
  async verifyIdentityMatch(
    partyId: string,
    legalName: string
  ): Promise<{
    match: boolean;
    score: number;
    accountId: string;
    matchedName?: string;
  }> {
    const identity = await this.getIdentity(partyId);
    
    // Find best match across all accounts
    let bestMatch = { match: false, score: 0, accountId: "", matchedName: "" };
    
    for (const account of identity.accounts) {
      for (const owner of account.owners) {
        for (const name of owner.names) {
          const score = calculateNameMatchScore(legalName, name);
          if (score > bestMatch.score) {
            bestMatch = {
              match: score >= 0.8,
              score,
              accountId: account.accountId,
              matchedName: name,
            };
          }
        }
      }
    }
    
    return bestMatch;
  },
};

// ============ Helpers ============

function calculateNameMatchScore(name1: string, name2: string): number {
  const normalize = (s: string) =>
    s.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).sort().join(" ");
  
  const n1 = normalize(name1);
  const n2 = normalize(name2);
  
  if (n1 === n2) return 1;
  
  // Check if one contains the other
  if (n1.includes(n2) || n2.includes(n1)) return 0.9;
  
  // Calculate Jaccard similarity on words
  const words1 = new Set(n1.split(" "));
  const words2 = new Set(n2.split(" "));
  const intersection = new Set([...words1].filter((x) => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  return intersection.size / union.size;
}

// ============ Hooks ============

export function usePlaid() {
  return {
    createLinkToken: plaidApi.createLinkToken,
    createLinkTokenForUpdate: plaidApi.createLinkTokenForUpdate,
    exchangePublicToken: plaidApi.exchangePublicToken,
    getAuth: plaidApi.getAuth,
    getIdentity: plaidApi.getIdentity,
    getBalances: plaidApi.getBalances,
    getAccounts: plaidApi.getAccounts,
    getItem: plaidApi.getItem,
    removeItem: plaidApi.removeItem,
    verifyIdentityMatch: plaidApi.verifyIdentityMatch,
  };
}
