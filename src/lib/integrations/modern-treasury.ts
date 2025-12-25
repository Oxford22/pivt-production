/**
 * Modern Treasury API client for M&A deal payments and escrow fund management
 */

import { supabase } from "@/integrations/supabase/client";

// ============ Types ============

export interface MTCounterparty {
  id: string;
  name: string;
  email?: string;
  accounts: {
    id: string;
    accountType: "checking" | "savings";
    routingNumber: string;
    accountNumber: string;
    bankName?: string;
  }[];
  metadata?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface MTPaymentOrder {
  id: string;
  amount: number;
  currency: string;
  direction: "credit" | "debit";
  status: "pending" | "processing" | "sent" | "completed" | "failed" | "cancelled";
  type: "ach" | "wire";
  counterpartyId: string;
  originatingAccountId: string;
  description?: string;
  metadata?: {
    dealId?: string;
    paymentType?: string;
    triggerId?: string;
  };
  effectiveDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface MTLedgerAccount {
  id: string;
  name: string;
  description?: string;
  normalBalance: "credit" | "debit";
  currency: string;
  ledgerId: string;
  metadata?: Record<string, string>;
}

export interface MTLedgerTransaction {
  id: string;
  description?: string;
  status: "pending" | "posted" | "archived";
  ledgerEntries: {
    ledgerAccountId: string;
    amount: number;
    direction: "credit" | "debit";
  }[];
  effectiveDate: string;
  metadata?: Record<string, string>;
}

export interface CreateCounterpartyParams {
  name: string;
  email?: string;
  partyId: string;
  accounts?: {
    accountType: "checking" | "savings";
    routingNumber: string;
    accountNumber: string;
  }[];
}

export interface CreatePaymentOrderParams {
  amount: number;
  currency: string;
  counterpartyId: string;
  dealId: string;
  paymentType: "closing" | "milestone" | "earnout" | "escrow_release" | "adjustment";
  type: "ach" | "wire";
  description?: string;
  effectiveDate?: string;
}

// ============ API Client ============

async function callModernTreasuryAPI<T>(
  endpoint: string,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  body?: Record<string, unknown>
): Promise<T> {
  const { data, error } = await supabase.functions.invoke("modern-treasury", {
    body: {
      endpoint,
      method,
      payload: body,
    },
  });

  if (error) {
    throw new Error(`Modern Treasury API error: ${error.message}`);
  }

  if (!data.success) {
    throw new Error(data.error || "Unknown error");
  }

  return data.data as T;
}

export const modernTreasuryApi = {
  // Counterparties
  async createCounterparty(params: CreateCounterpartyParams): Promise<MTCounterparty> {
    return callModernTreasuryAPI<MTCounterparty>("/counterparties", "POST", {
      name: params.name,
      email: params.email,
      accounts: params.accounts,
      metadata: { partyId: params.partyId },
    });
  },

  async getCounterparty(counterpartyId: string): Promise<MTCounterparty> {
    return callModernTreasuryAPI<MTCounterparty>(`/counterparties/${counterpartyId}`);
  },

  async listCounterparties(partyId?: string): Promise<MTCounterparty[]> {
    const query = partyId ? `?metadata[partyId]=${partyId}` : "";
    return callModernTreasuryAPI<MTCounterparty[]>(`/counterparties${query}`);
  },

  // Payment Orders
  async createPaymentOrder(params: CreatePaymentOrderParams): Promise<MTPaymentOrder> {
    return callModernTreasuryAPI<MTPaymentOrder>("/payment_orders", "POST", {
      amount: params.amount,
      currency: params.currency,
      counterparty_id: params.counterpartyId,
      type: params.type,
      direction: "credit",
      description: params.description,
      effective_date: params.effectiveDate,
      metadata: {
        dealId: params.dealId,
        paymentType: params.paymentType,
      },
    });
  },

  async getPaymentOrder(paymentOrderId: string): Promise<MTPaymentOrder> {
    return callModernTreasuryAPI<MTPaymentOrder>(`/payment_orders/${paymentOrderId}`);
  },

  async listPaymentOrders(dealId?: string): Promise<MTPaymentOrder[]> {
    const query = dealId ? `?metadata[dealId]=${dealId}` : "";
    return callModernTreasuryAPI<MTPaymentOrder[]>(`/payment_orders${query}`);
  },

  async cancelPaymentOrder(paymentOrderId: string): Promise<MTPaymentOrder> {
    return callModernTreasuryAPI<MTPaymentOrder>(
      `/payment_orders/${paymentOrderId}/actions/cancel`,
      "POST"
    );
  },

  // Ledger Accounts (for escrow tracking)
  async createLedgerAccount(params: {
    name: string;
    description?: string;
    currency: string;
    ledgerId: string;
    dealId: string;
  }): Promise<MTLedgerAccount> {
    return callModernTreasuryAPI<MTLedgerAccount>("/ledger_accounts", "POST", {
      name: params.name,
      description: params.description,
      currency: params.currency,
      ledger_id: params.ledgerId,
      normal_balance: "credit",
      metadata: { dealId: params.dealId },
    });
  },

  async getLedgerAccountBalance(ledgerAccountId: string): Promise<{
    pendingBalance: number;
    postedBalance: number;
    availableBalance: number;
  }> {
    const account = await callModernTreasuryAPI<{ balances: { pending_balance: number; posted_balance: number; available_balance: number } }>(
      `/ledger_accounts/${ledgerAccountId}`
    );
    return {
      pendingBalance: account.balances.pending_balance,
      postedBalance: account.balances.posted_balance,
      availableBalance: account.balances.available_balance,
    };
  },

  // Ledger Transactions (for escrow movements)
  async createLedgerTransaction(params: {
    description?: string;
    effectiveDate: string;
    entries: { ledgerAccountId: string; amount: number; direction: "credit" | "debit" }[];
    metadata?: Record<string, string>;
  }): Promise<MTLedgerTransaction> {
    return callModernTreasuryAPI<MTLedgerTransaction>("/ledger_transactions", "POST", {
      description: params.description,
      effective_date: params.effectiveDate,
      status: "pending",
      ledger_entries: params.entries.map((e) => ({
        ledger_account_id: e.ledgerAccountId,
        amount: e.amount,
        direction: e.direction,
      })),
      metadata: params.metadata,
    });
  },
};

// ============ Hooks ============

export function useModernTreasury() {
  return {
    createCounterparty: modernTreasuryApi.createCounterparty,
    getCounterparty: modernTreasuryApi.getCounterparty,
    listCounterparties: modernTreasuryApi.listCounterparties,
    createPaymentOrder: modernTreasuryApi.createPaymentOrder,
    getPaymentOrder: modernTreasuryApi.getPaymentOrder,
    listPaymentOrders: modernTreasuryApi.listPaymentOrders,
    cancelPaymentOrder: modernTreasuryApi.cancelPaymentOrder,
    createLedgerAccount: modernTreasuryApi.createLedgerAccount,
    getLedgerAccountBalance: modernTreasuryApi.getLedgerAccountBalance,
    createLedgerTransaction: modernTreasuryApi.createLedgerTransaction,
  };
}
