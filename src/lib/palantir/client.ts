/**
 * Palantir Foundry OSDK Client
 * Uses @osdk/client for ontology access
 */

import { createClient, type Client } from "@osdk/client";
import { getPalantirAuth, isPalantirConfigured, isAuthenticated, getToken } from "./auth";
import { PALANTIR_CONFIG } from "./config";
import { supabase } from "@/integrations/supabase/client";
import type {
  PalantirDeal,
  PalantirParty,
  PalantirEscrowCondition,
  PalantirEarnout,
  PalantirPaymentTrigger,
  PalantirComplianceCheck,
} from "./types";

// ============ Types ============

interface QueryOptions {
  pageSize?: number;
  orderBy?: { property: string; direction: "asc" | "desc" };
  where?: Record<string, { $eq?: unknown; $ne?: unknown; $gt?: unknown; $lt?: unknown; $in?: unknown[] }>;
}

interface PagedResult<T> {
  data: T[];
  nextPageToken?: string;
  totalCount?: number;
}

interface AggregationResult {
  [key: string]: number;
}

// ============ OSDK Client ============

let _palantirClient: Client | null = null;

/**
 * Get or create the Palantir OSDK client
 */
export function getPalantirClient(): Client {
  if (!_palantirClient) {
    if (!isPalantirConfigured()) {
      throw new Error("Palantir is not configured. Please set environment variables.");
    }
    const auth = getPalantirAuth();
    _palantirClient = createClient(
      PALANTIR_CONFIG.foundryUrl,
      PALANTIR_CONFIG.ontologyRid,
      auth
    );
  }
  return _palantirClient;
}

// Export the client getter for external use
export const palantirClient = {
  get instance() {
    return getPalantirClient();
  },
};

// ============ API Helpers ============

/**
 * Call Palantir API - uses direct OSDK when authenticated, falls back to edge function
 */
async function callPalantirAPI<T>(
  endpoint: string,
  method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
  body?: Record<string, unknown>
): Promise<T> {
  // Check if we should use direct API via OSDK
  const useDirect = isPalantirConfigured() && isAuthenticated();

  if (useDirect) {
    const token = getToken();
    if (!token) {
      throw new Error("Authentication required");
    }

    const response = await fetch(`${PALANTIR_CONFIG.foundryUrl}/api/v2${endpoint}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      throw new Error(`Palantir API error: ${response.statusText}`);
    }

    return response.json();
  }

  // Fall back to edge function proxy
  const { data, error } = await supabase.functions.invoke("palantir-foundry", {
    body: {
      endpoint,
      method,
      payload: body,
    },
  });

  if (error) {
    throw new Error(`Palantir proxy error: ${error.message}`);
  }

  if (!data.success) {
    throw new Error(data.error || "Palantir API error");
  }

  return data.data;
}

// ============ Deal Operations ============

export const dealApi = {
  async list(options?: QueryOptions): Promise<PagedResult<PalantirDeal>> {
    const params = new URLSearchParams();
    if (options?.pageSize) params.set("pageSize", options.pageSize.toString());
    if (options?.orderBy) {
      params.set("orderBy", `${options.orderBy.property}:${options.orderBy.direction}`);
    }

    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/Deal?${params}`);
  },

  async get(dealId: string): Promise<PalantirDeal> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/Deal/${dealId}`);
  },

  async create(deal: Omit<PalantirDeal, "dealId" | "createdAt" | "updatedAt">): Promise<PalantirDeal> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/actions/createDeal`, "POST", {
      parameters: deal,
    });
  },

  async update(dealId: string, updates: Partial<PalantirDeal>): Promise<PalantirDeal> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/actions/updateDeal`, "POST", {
      parameters: { dealId, ...updates },
    });
  },

  async aggregate(groupBy?: string): Promise<AggregationResult> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/Deal/aggregate`, "POST", {
      aggregation: [{ type: "count" }],
      groupBy: groupBy ? [{ field: groupBy }] : undefined,
    });
  },

  async search(query: string): Promise<PagedResult<PalantirDeal>> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/Deal/search`, "POST", {
      query,
      pageSize: 20,
    });
  },
};

// ============ Party Operations ============

export const partyApi = {
  async list(dealId?: string, options?: QueryOptions): Promise<PagedResult<PalantirParty>> {
    const params = new URLSearchParams();
    if (options?.pageSize) params.set("pageSize", options.pageSize.toString());
    if (dealId) params.set("dealId", dealId);

    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/Party?${params}`);
  },

  async get(partyId: string): Promise<PalantirParty> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/Party/${partyId}`);
  },

  async getByDeal(dealId: string): Promise<PagedResult<PalantirParty>> {
    return callPalantirAPI(
      `/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/Deal/${dealId}/linkedObjects/dealHasParty`
    );
  },

  async create(party: Omit<PalantirParty, "partyId">): Promise<PalantirParty> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/actions/createParty`, "POST", {
      parameters: party,
    });
  },

  async updateKycStatus(partyId: string, status: PalantirParty["kycStatus"]): Promise<PalantirParty> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/actions/updatePartyKyc`, "POST", {
      parameters: { partyId, kycStatus: status, kycVerificationDate: new Date().toISOString() },
    });
  },

  async updateAmlStatus(partyId: string, status: PalantirParty["amlScreeningStatus"]): Promise<PalantirParty> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/actions/updatePartyAml`, "POST", {
      parameters: { partyId, amlScreeningStatus: status },
    });
  },
};

// ============ Escrow Operations ============

export const escrowApi = {
  async list(dealId?: string): Promise<PagedResult<PalantirEscrowCondition>> {
    const params = dealId ? `?dealId=${dealId}` : "";
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/EscrowCondition${params}`);
  },

  async get(conditionId: string): Promise<PalantirEscrowCondition> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/EscrowCondition/${conditionId}`);
  },

  async release(conditionId: string, amount: number): Promise<PalantirEscrowCondition> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/actions/releaseEscrow`, "POST", {
      parameters: { conditionId, releaseAmount: amount, releaseDate: new Date().toISOString() },
    });
  },
};

// ============ Earnout Operations ============

export const earnoutApi = {
  async list(dealId?: string): Promise<PagedResult<PalantirEarnout>> {
    const params = dealId ? `?dealId=${dealId}` : "";
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/Earnout${params}`);
  },

  async get(earnoutId: string): Promise<PalantirEarnout> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/Earnout/${earnoutId}`);
  },

  async updateProgress(earnoutId: string, progress: number): Promise<PalantirEarnout> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/actions/updateEarnoutProgress`, "POST", {
      parameters: { earnoutId, currentProgress: progress },
    });
  },
};

// ============ Payment Trigger Operations ============

export const paymentTriggerApi = {
  async list(dealId?: string): Promise<PagedResult<PalantirPaymentTrigger>> {
    const params = dealId ? `?dealId=${dealId}` : "";
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/PaymentTrigger${params}`);
  },

  async get(triggerId: string): Promise<PalantirPaymentTrigger> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/PaymentTrigger/${triggerId}`);
  },

  async execute(triggerId: string): Promise<PalantirPaymentTrigger> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/actions/executePaymentTrigger`, "POST", {
      parameters: { triggerId, executedDate: new Date().toISOString() },
    });
  },

  async approve(triggerId: string, approver: string): Promise<PalantirPaymentTrigger> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/actions/approvePayment`, "POST", {
      parameters: { triggerId, approver },
    });
  },
};

// ============ Compliance Operations ============

export const complianceApi = {
  async list(dealId?: string, partyId?: string): Promise<PagedResult<PalantirComplianceCheck>> {
    const params = new URLSearchParams();
    if (dealId) params.set("dealId", dealId);
    if (partyId) params.set("partyId", partyId);
    const query = params.toString() ? `?${params}` : "";
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/ComplianceCheck${query}`);
  },

  async get(checkId: string): Promise<PalantirComplianceCheck> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/objects/ComplianceCheck/${checkId}`);
  },

  async updateStatus(
    checkId: string,
    status: PalantirComplianceCheck["status"],
    notes?: string
  ): Promise<PalantirComplianceCheck> {
    return callPalantirAPI(`/ontologies/${PALANTIR_CONFIG.ontologyRid}/actions/updateComplianceStatus`, "POST", {
      parameters: { checkId, status, notes },
    });
  },
};
