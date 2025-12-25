/**
 * Escrow.com API client for managing deal escrow transactions
 */

import { supabase } from "@/integrations/supabase/client";

// ============ Types ============

export type EscrowTransactionStatus = 
  | "pending" 
  | "buyer_agreed" 
  | "seller_agreed" 
  | "funded" 
  | "in_inspection" 
  | "disbursed" 
  | "cancelled"
  | "disputed";

export type EscrowType = "general" | "milestone" | "domain_name" | "motor_vehicle";

export interface EscrowParty {
  id: string;
  email: string;
  name: string;
  role: "buyer" | "seller" | "broker";
  agreed: boolean;
  agreedAt?: string;
}

export interface EscrowItem {
  id: string;
  description: string;
  quantity: number;
  price: {
    amount: number;
    currency: string;
  };
  inspectionPeriod?: number; // days
  status: "pending" | "accepted" | "rejected";
}

export interface EscrowMilestone {
  id: string;
  description: string;
  amount: number;
  dueDate: string;
  status: "pending" | "due" | "released" | "disputed";
  releasedAt?: string;
}

export interface EscrowTransaction {
  id: string;
  type: EscrowType;
  status: EscrowTransactionStatus;
  parties: {
    buyer: EscrowParty;
    seller: EscrowParty;
    broker?: EscrowParty & { commission: number };
  };
  items: EscrowItem[];
  milestones?: EscrowMilestone[];
  fees: {
    payer: "buyer" | "seller" | "split";
    amount: number;
    currency: string;
  };
  totalAmount: number;
  currency: string;
  fundedAmount: number;
  disbursedAmount: number;
  createdAt: string;
  updatedAt: string;
  metadata?: {
    dealId?: string;
    conditionId?: string;
  };
}

export interface CreateEscrowTransactionParams {
  dealId: string;
  escrowType: EscrowType;
  buyerPartyId: string;
  buyerEmail: string;
  buyerName: string;
  sellerPartyId: string;
  sellerEmail: string;
  sellerName: string;
  amount: number;
  currency: string;
  items: {
    description: string;
    price: number;
    quantity?: number;
    inspectionPeriod?: number;
  }[];
  milestones?: {
    description: string;
    amount: number;
    dueDate: string;
  }[];
  brokerCommission?: number;
}

// ============ API Client ============

async function callEscrowAPI<T>(
  endpoint: string,
  method: "GET" | "POST" | "PATCH" = "GET",
  body?: Record<string, unknown>
): Promise<T> {
  const { data, error } = await supabase.functions.invoke("escrow-com", {
    body: {
      endpoint,
      method,
      payload: body,
    },
  });

  if (error) {
    throw new Error(`Escrow.com API error: ${error.message}`);
  }

  if (!data.success) {
    throw new Error(data.error || "Unknown error");
  }

  return data.data as T;
}

export const escrowApi = {
  // Transactions
  async createTransaction(params: CreateEscrowTransactionParams): Promise<EscrowTransaction> {
    return callEscrowAPI<EscrowTransaction>("/transaction", "POST", {
      type: params.escrowType,
      parties: [
        { role: "buyer", email: params.buyerEmail, customer: params.buyerName },
        { role: "seller", email: params.sellerEmail, customer: params.sellerName },
      ],
      items: params.items.map((item) => ({
        title: item.description,
        type: "general_merchandise",
        quantity: item.quantity || 1,
        schedule: [
          {
            payer_customer: params.buyerEmail,
            amount: item.price,
            beneficiary_customer: params.sellerEmail,
          },
        ],
        inspection_period: item.inspectionPeriod || 3,
      })),
      ...(params.milestones && {
        milestones: params.milestones.map((m) => ({
          description: m.description,
          amount: m.amount,
          due_date: m.dueDate,
        })),
      }),
      description: `PIVT Deal: ${params.dealId}`,
      currency: params.currency,
    });
  },

  async getTransaction(transactionId: string): Promise<EscrowTransaction> {
    return callEscrowAPI<EscrowTransaction>(`/transaction/${transactionId}`);
  },

  async listTransactions(dealId?: string): Promise<EscrowTransaction[]> {
    const transactions = await callEscrowAPI<EscrowTransaction[]>("/transaction");
    
    if (dealId) {
      return transactions.filter((t) => t.metadata?.dealId === dealId);
    }
    
    return transactions;
  },

  // Agreement
  async agreeToTransaction(
    transactionId: string,
    party: "buyer" | "seller"
  ): Promise<EscrowTransaction> {
    return callEscrowAPI<EscrowTransaction>(
      `/transaction/${transactionId}/agree`,
      "PATCH",
      { as: party }
    );
  },

  // Funding
  async getFundingInstructions(transactionId: string): Promise<{
    bankName: string;
    accountNumber: string;
    routingNumber: string;
    reference: string;
    amount: number;
    currency: string;
  }> {
    return callEscrowAPI(`/transaction/${transactionId}/funding`);
  },

  async markAsFunded(transactionId: string, amount: number): Promise<EscrowTransaction> {
    return callEscrowAPI<EscrowTransaction>(
      `/transaction/${transactionId}/fund`,
      "POST",
      { amount }
    );
  },

  // Inspection & Release
  async acceptItems(transactionId: string, itemIds?: string[]): Promise<EscrowTransaction> {
    return callEscrowAPI<EscrowTransaction>(
      `/transaction/${transactionId}/accept`,
      "POST",
      itemIds ? { items: itemIds } : undefined
    );
  },

  async rejectItems(
    transactionId: string,
    itemIds: string[],
    reason: string
  ): Promise<EscrowTransaction> {
    return callEscrowAPI<EscrowTransaction>(
      `/transaction/${transactionId}/reject`,
      "POST",
      { items: itemIds, reason }
    );
  },

  async requestDisbursement(
    transactionId: string,
    milestoneId?: string
  ): Promise<EscrowTransaction> {
    return callEscrowAPI<EscrowTransaction>(
      `/transaction/${transactionId}/disburse`,
      "POST",
      milestoneId ? { milestone_id: milestoneId } : undefined
    );
  },

  // Milestones
  async releaseMilestone(
    transactionId: string,
    milestoneId: string
  ): Promise<EscrowTransaction> {
    return callEscrowAPI<EscrowTransaction>(
      `/transaction/${transactionId}/milestones/${milestoneId}/release`,
      "POST"
    );
  },

  // Disputes
  async initiateDispute(
    transactionId: string,
    reason: string
  ): Promise<{ disputeId: string; status: string }> {
    return callEscrowAPI(
      `/transaction/${transactionId}/dispute`,
      "POST",
      { reason }
    );
  },

  // Cancellation
  async requestCancellation(
    transactionId: string,
    reason: string
  ): Promise<EscrowTransaction> {
    return callEscrowAPI<EscrowTransaction>(
      `/transaction/${transactionId}/cancel`,
      "POST",
      { reason }
    );
  },

  // Timeline & History
  async getTransactionHistory(transactionId: string): Promise<{
    events: {
      type: string;
      timestamp: string;
      actor: string;
      details?: Record<string, unknown>;
    }[];
  }> {
    return callEscrowAPI(`/transaction/${transactionId}/history`);
  },

  // Calculate Fees
  async calculateFees(params: {
    amount: number;
    currency: string;
    type: EscrowType;
    payer: "buyer" | "seller" | "split";
  }): Promise<{
    buyerFee: number;
    sellerFee: number;
    totalFee: number;
    currency: string;
  }> {
    return callEscrowAPI("/fees/calculate", "POST", params);
  },
};

// ============ Hooks ============

export function useEscrowCom() {
  return {
    createTransaction: escrowApi.createTransaction,
    getTransaction: escrowApi.getTransaction,
    listTransactions: escrowApi.listTransactions,
    agreeToTransaction: escrowApi.agreeToTransaction,
    getFundingInstructions: escrowApi.getFundingInstructions,
    markAsFunded: escrowApi.markAsFunded,
    acceptItems: escrowApi.acceptItems,
    rejectItems: escrowApi.rejectItems,
    requestDisbursement: escrowApi.requestDisbursement,
    releaseMilestone: escrowApi.releaseMilestone,
    initiateDispute: escrowApi.initiateDispute,
    requestCancellation: escrowApi.requestCancellation,
    getTransactionHistory: escrowApi.getTransactionHistory,
    calculateFees: escrowApi.calculateFees,
  };
}
