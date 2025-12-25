/**
 * useCashData Hook
 * Data fetching and state management for the Cash tab
 * Provides access to cash position, amounts, payments, transactions, and flow data
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useOntologyStore } from '@/lib/ontology/store';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Currency codes supported by the platform
 */
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'CHF' | 'JPY';

/**
 * Amount types in the ontology
 */
export type AmountType = 
  | 'shareholder_payment'
  | 'escrow'
  | 'holdback'
  | 'expense'
  | 'fee'
  | 'tax_withholding'
  | 'adjustment'
  | 'rollover'
  | 'earnout'
  | 'working_capital';

/**
 * Amount status
 */
export type AmountStatus = 
  | 'calculated'
  | 'verified'
  | 'approved'
  | 'queued'
  | 'pending'
  | 'processing'
  | 'completed'
  | 'blocked'
  | 'cancelled';

/**
 * Payment status for tracking execution
 */
export type PaymentStatus = 
  | 'draft'
  | 'queued'
  | 'pending_approval'
  | 'approved'
  | 'processing'
  | 'sent'
  | 'confirmed'
  | 'completed'
  | 'failed'
  | 'blocked'
  | 'cancelled';

/**
 * Transaction types
 */
export type TransactionType = 
  | 'wire_in'
  | 'wire_out'
  | 'ach_in'
  | 'ach_out'
  | 'check'
  | 'escrow_fund'
  | 'escrow_release'
  | 'holdback_fund'
  | 'holdback_release'
  | 'fee_payment'
  | 'adjustment';

/**
 * Blocker types for payments
 */
export type BlockerType = 
  | 'missing_bank_verification'
  | 'missing_tax_documentation'
  | 'kyc_incomplete'
  | 'aml_hold'
  | 'signature_required'
  | 'approval_pending'
  | 'insufficient_funds'
  | 'compliance_review'
  | 'data_discrepancy'
  | 'manual_hold';

/**
 * Blocker severity
 */
export type BlockerSeverity = 'critical' | 'high' | 'medium' | 'low';

// ============================================================================
// INTERFACES
// ============================================================================

/**
 * Cash summary for the header banner
 */
export interface CashSummary {
  totalConsideration: number;
  disbursed: number;
  disbursedPercentage: number;
  pending: number;
  pendingPercentage: number;
  blocked: number;
  blockedPercentage: number;
  available: number;
  escrowTotal: number;
  holdbackTotal: number;
  feesTotal: number;
  currency: CurrencyCode;
  lastUpdated: string;
}

/**
 * Source of funds
 */
export interface FundingSource {
  id: string;
  name: string;
  type: 'equity' | 'debt' | 'rollover' | 'earnout' | 'other';
  amount: number;
  percentage: number;
  status: 'committed' | 'funded' | 'pending';
  fundedDate?: string;
  provider?: string;
}

/**
 * Use of funds
 */
export interface FundingUse {
  id: string;
  name: string;
  type: 'shareholder' | 'escrow' | 'holdback' | 'fees' | 'expenses' | 'taxes' | 'other';
  amount: number;
  percentage: number;
  status: 'allocated' | 'disbursed' | 'pending';
  recipientCount?: number;
}

/**
 * Sources and Uses combined
 */
export interface SourcesAndUses {
  sources: FundingSource[];
  uses: FundingUse[];
  totalSources: number;
  totalUses: number;
  variance: number;
  isBalanced: boolean;
}

/**
 * Amount node from ontology
 */
export interface AmountNode {
  id: string;
  type: AmountType;
  label: string;
  value: number;
  currency: CurrencyCode;
  status: AmountStatus;
  recipientId?: string;
  recipientName?: string;
  recipientType?: string;
  percentage?: number;
  netAmount?: number;
  grossAmount?: number;
  withholdingAmount?: number;
  withholdingRate?: number;
  escrowId?: string;
  holdbackId?: string;
  dueDate?: string;
  paidDate?: string;
  paymentMethod?: string;
  bankAccountId?: string;
  bankAccountLast4?: string;
  bankVerified?: boolean;
  blockers?: PaymentBlocker[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Payment node from ontology
 */
export interface PaymentNode {
  id: string;
  amountId: string;
  recipientId: string;
  recipientName: string;
  amount: number;
  currency: CurrencyCode;
  status: PaymentStatus;
  paymentMethod: 'wire' | 'ach' | 'check';
  bankAccountId?: string;
  bankAccountLast4?: string;
  bankName?: string;
  routingNumber?: string;
  wireReference?: string;
  confirmationNumber?: string;
  scheduledDate?: string;
  sentDate?: string;
  confirmedDate?: string;
  completedDate?: string;
  failureReason?: string;
  retryCount?: number;
  blockers?: PaymentBlocker[];
  approvals?: PaymentApproval[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Payment blocker
 */
export interface PaymentBlocker {
  id: string;
  type: BlockerType;
  severity: BlockerSeverity;
  description: string;
  requiredAction: string;
  assignedTo?: string;
  dueDate?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolution?: string;
}

/**
 * Payment approval
 */
export interface PaymentApproval {
  id: string;
  approverId: string;
  approverName: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedAt?: string;
  comments?: string;
}

/**
 * Blocked payment with full context
 */
export interface BlockedPayment {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientType: string;
  amount: number;
  currency: CurrencyCode;
  blockers: PaymentBlocker[];
  primaryBlocker: PaymentBlocker;
  blockedSince: string;
  daysBlocked: number;
  estimatedResolution?: string;
  assignedTo?: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
}

/**
 * Transaction record
 */
export interface Transaction {
  id: string;
  type: TransactionType;
  direction: 'in' | 'out';
  amount: number;
  currency: CurrencyCode;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'reversed';
  counterparty: string;
  counterpartyType: string;
  description: string;
  reference?: string;
  bankAccount?: string;
  wireReference?: string;
  timestamp: string;
  completedAt?: string;
  failureReason?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Cash flow data point for timeline
 */
export interface CashFlowPoint {
  date: string;
  inflows: number;
  outflows: number;
  balance: number;
  cumulativeIn: number;
  cumulativeOut: number;
  transactions: number;
}

/**
 * Payment status counts for board
 */
export interface PaymentStatusCounts {
  draft: number;
  queued: number;
  pending: number;
  processing: number;
  completed: number;
  blocked: number;
  failed: number;
  total: number;
}

/**
 * Amount type summary
 */
export interface AmountTypeSummary {
  type: AmountType;
  label: string;
  count: number;
  totalAmount: number;
  readyAmount: number;
  pendingAmount: number;
  blockedAmount: number;
}

/**
 * Complete cash data for the tab
 */
export interface CashData {
  summary: CashSummary;
  sourcesAndUses: SourcesAndUses;
  amounts: AmountNode[];
  amountsByType: Record<AmountType, AmountNode[]>;
  amountTypeSummaries: AmountTypeSummary[];
  payments: PaymentNode[];
  paymentsByStatus: Record<PaymentStatus, PaymentNode[]>;
  paymentStatusCounts: PaymentStatusCounts;
  blockedPayments: BlockedPayment[];
  transactions: Transaction[];
  timeline: CashFlowPoint[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

// ============================================================================
// MOCK DATA GENERATORS
// ============================================================================

/**
 * Generate mock cash summary
 */
const generateMockCashSummary = (dealId: string): CashSummary => {
  const totalConsideration = 125000000;
  const disbursed = 98400000;
  const pending = 24200000;
  const blocked = 2400000;
  
  return {
    totalConsideration,
    disbursed,
    disbursedPercentage: (disbursed / totalConsideration) * 100,
    pending,
    pendingPercentage: (pending / totalConsideration) * 100,
    blocked,
    blockedPercentage: (blocked / totalConsideration) * 100,
    available: totalConsideration - disbursed - pending - blocked,
    escrowTotal: 10000000,
    holdbackTotal: 5000000,
    feesTotal: 3500000,
    currency: 'USD',
    lastUpdated: new Date().toISOString(),
  };
};

/**
 * Generate mock sources and uses
 */
const generateMockSourcesAndUses = (dealId: string): SourcesAndUses => {
  const sources: FundingSource[] = [
    {
      id: 'src-1',
      name: 'Equity Investment',
      type: 'equity',
      amount: 80000000,
      percentage: 64,
      status: 'funded',
      fundedDate: '2024-12-20T10:00:00Z',
      provider: 'Apex Capital Partners',
    },
    {
      id: 'src-2',
      name: 'Senior Debt',
      type: 'debt',
      amount: 35000000,
      percentage: 28,
      status: 'funded',
      fundedDate: '2024-12-20T14:00:00Z',
      provider: 'First Lien Lenders',
    },
    {
      id: 'src-3',
      name: 'Management Rollover',
      type: 'rollover',
      amount: 10000000,
      percentage: 8,
      status: 'committed',
      provider: 'Management Team',
    },
  ];

  const uses: FundingUse[] = [
    {
      id: 'use-1',
      name: 'Shareholder Payments',
      type: 'shareholder',
      amount: 95000000,
      percentage: 76,
      status: 'disbursed',
      recipientCount: 312,
    },
    {
      id: 'use-2',
      name: 'Indemnity Escrow',
      type: 'escrow',
      amount: 10000000,
      percentage: 8,
      status: 'allocated',
    },
    {
      id: 'use-3',
      name: 'Holdback Reserve',
      type: 'holdback',
      amount: 5000000,
      percentage: 4,
      status: 'allocated',
    },
    {
      id: 'use-4',
      name: 'Transaction Fees',
      type: 'fees',
      amount: 8500000,
      percentage: 6.8,
      status: 'disbursed',
    },
    {
      id: 'use-5',
      name: 'Working Capital Adjustment',
      type: 'expenses',
      amount: 3500000,
      percentage: 2.8,
      status: 'pending',
    },
    {
      id: 'use-6',
      name: 'Tax Withholdings',
      type: 'taxes',
      amount: 3000000,
      percentage: 2.4,
      status: 'allocated',
    },
  ];

  const totalSources = sources.reduce((sum, s) => sum + s.amount, 0);
  const totalUses = uses.reduce((sum, u) => sum + u.amount, 0);

  return {
    sources,
    uses,
    totalSources,
    totalUses,
    variance: totalSources - totalUses,
    isBalanced: Math.abs(totalSources - totalUses) < 1000,
  };
};

/**
 * Generate mock amount nodes
 */
const generateMockAmounts = (dealId: string): AmountNode[] => {
  const shareholders = [
    { name: 'John Smith Holdings LLC', amount: 12450000, status: 'completed' as AmountStatus },
    { name: 'Sarah Chen Family Trust', amount: 8200000, status: 'completed' as AmountStatus },
    { name: 'Acme Ventures Partners', amount: 5100000, status: 'pending' as AmountStatus },
    { name: 'Tech Ventures LLC', amount: 3800000, status: 'blocked' as AmountStatus },
    { name: 'Michael Wong', amount: 2100000, status: 'queued' as AmountStatus },
    { name: 'Raj Patel Trust', amount: 1800000, status: 'pending' as AmountStatus },
    { name: 'Beta Corporation', amount: 890000, status: 'processing' as AmountStatus },
    { name: 'Alpha LP', amount: 2500000, status: 'completed' as AmountStatus },
    { name: 'Gamma Holdings', amount: 1650000, status: 'completed' as AmountStatus },
    { name: 'Delta Partners', amount: 980000, status: 'queued' as AmountStatus },
    { name: 'Epsilon Fund', amount: 750000, status: 'pending' as AmountStatus },
    { name: 'Zeta Investments', amount: 620000, status: 'completed' as AmountStatus },
  ];

  const amounts: AmountNode[] = [];

  // Shareholder payments
  shareholders.forEach((sh, idx) => {
    const withholdingRate = Math.random() > 0.7 ? 0.24 : 0;
    const withholdingAmount = sh.amount * withholdingRate;
    
    amounts.push({
      id: `amt-sh-${idx + 1}`,
      type: 'shareholder_payment',
      label: sh.name,
      value: sh.amount,
      currency: 'USD',
      status: sh.status,
      recipientId: `rec-${idx + 1}`,
      recipientName: sh.name,
      recipientType: sh.name.includes('LLC') || sh.name.includes('Trust') || sh.name.includes('LP') 
        ? 'entity' : 'individual',
      percentage: (sh.amount / 95000000) * 100,
      grossAmount: sh.amount,
      netAmount: sh.amount - withholdingAmount,
      withholdingAmount,
      withholdingRate,
      bankVerified: sh.status !== 'blocked',
      bankAccountLast4: `${1000 + idx}`,
      blockers: sh.status === 'blocked' ? [{
        id: `blk-${idx}`,
        type: 'missing_bank_verification',
        severity: 'critical',
        description: 'Bank account not verified',
        requiredAction: 'Complete micro-deposit verification',
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      }] : undefined,
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });

  // Escrow amounts
  const escrows = [
    { name: 'Indemnity Escrow', amount: 5000000, status: 'verified' as AmountStatus },
    { name: 'Rep & Warranty Escrow', amount: 3000000, status: 'verified' as AmountStatus },
    { name: 'Working Capital Escrow', amount: 2000000, status: 'pending' as AmountStatus },
  ];

  escrows.forEach((esc, idx) => {
    amounts.push({
      id: `amt-esc-${idx + 1}`,
      type: 'escrow',
      label: esc.name,
      value: esc.amount,
      currency: 'USD',
      status: esc.status,
      escrowId: `esc-${idx + 1}`,
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });

  // Holdback amounts
  amounts.push({
    id: 'amt-hb-1',
    type: 'holdback',
    label: 'Purchase Price Holdback',
    value: 5000000,
    currency: 'USD',
    status: 'verified',
    holdbackId: 'hb-1',
    dueDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  });

  // Fee amounts
  const fees = [
    { name: 'Legal Fees - Buyer', amount: 2500000 },
    { name: 'Legal Fees - Seller', amount: 1800000 },
    { name: 'Investment Banking Fee', amount: 3500000 },
    { name: 'Accounting & Tax', amount: 450000 },
    { name: 'Escrow Agent Fee', amount: 75000 },
    { name: 'Wire Transfer Fees', amount: 25000 },
  ];

  fees.forEach((fee, idx) => {
    amounts.push({
      id: `amt-fee-${idx + 1}`,
      type: 'fee',
      label: fee.name,
      value: fee.amount,
      currency: 'USD',
      status: 'completed',
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });

  return amounts;
};

/**
 * Generate mock payments
 */
const generateMockPayments = (amounts: AmountNode[]): PaymentNode[] => {
  return amounts
    .filter(a => a.type === 'shareholder_payment')
    .map((amount, idx) => {
      const statusMap: Record<AmountStatus, PaymentStatus> = {
        calculated: 'draft',
        verified: 'queued',
        approved: 'approved',
        queued: 'queued',
        pending: 'pending_approval',
        processing: 'processing',
        completed: 'completed',
        blocked: 'blocked',
        cancelled: 'cancelled',
      };

      return {
        id: `pmt-${idx + 1}`,
        amountId: amount.id,
        recipientId: amount.recipientId || '',
        recipientName: amount.recipientName || amount.label,
        amount: amount.netAmount || amount.value,
        currency: amount.currency,
        status: statusMap[amount.status] || 'draft',
        paymentMethod: 'wire' as const,
        bankAccountId: `bank-${idx + 1}`,
        bankAccountLast4: amount.bankAccountLast4,
        bankName: ['Chase', 'Bank of America', 'Wells Fargo', 'Citi', 'First Republic'][idx % 5],
        wireReference: amount.status === 'completed' ? `WR${Date.now()}${idx}` : undefined,
        confirmationNumber: amount.status === 'completed' ? `CNF${Date.now()}${idx}` : undefined,
        scheduledDate: new Date(Date.now() + idx * 60 * 60 * 1000).toISOString(),
        sentDate: amount.status === 'completed' ? new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() : undefined,
        confirmedDate: amount.status === 'completed' ? new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString() : undefined,
        completedDate: amount.status === 'completed' ? new Date().toISOString() : undefined,
        blockers: amount.blockers,
        approvals: [{
          id: `appr-${idx}`,
          approverId: 'user-1',
          approverName: 'Deal Manager',
          status: amount.status === 'completed' || amount.status === 'processing' ? 'approved' : 'pending',
          approvedAt: amount.status === 'completed' ? new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() : undefined,
        }],
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });
};

/**
 * Generate mock blocked payments
 */
const generateMockBlockedPayments = (payments: PaymentNode[]): BlockedPayment[] => {
  return payments
    .filter(p => p.status === 'blocked' && p.blockers && p.blockers.length > 0)
    .map(payment => {
      const primaryBlocker = payment.blockers![0];
      const blockedSince = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
      
      return {
        id: payment.id,
        recipientId: payment.recipientId,
        recipientName: payment.recipientName,
        recipientType: 'entity',
        amount: payment.amount,
        currency: payment.currency,
        blockers: payment.blockers!,
        primaryBlocker,
        blockedSince: blockedSince.toISOString(),
        daysBlocked: Math.floor((Date.now() - blockedSince.getTime()) / (24 * 60 * 60 * 1000)),
        estimatedResolution: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        priority: primaryBlocker.severity === 'critical' ? 'critical' : 'high',
      };
    });
};

/**
 * Generate mock transactions
 */
const generateMockTransactions = (dealId: string): Transaction[] => {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  
  return [
    {
      id: 'txn-1',
      type: 'wire_out',
      direction: 'out',
      amount: 12450000,
      currency: 'USD',
      status: 'completed',
      counterparty: 'John Smith Holdings LLC',
      counterpartyType: 'shareholder',
      description: 'Shareholder payment - closing proceeds',
      reference: 'PMT-001-2024',
      wireReference: 'WR20241224001',
      timestamp: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      completedAt: new Date(now - 1.5 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'txn-2',
      type: 'wire_out',
      direction: 'out',
      amount: 8200000,
      currency: 'USD',
      status: 'completed',
      counterparty: 'Sarah Chen Family Trust',
      counterpartyType: 'shareholder',
      description: 'Shareholder payment - closing proceeds',
      reference: 'PMT-002-2024',
      wireReference: 'WR20241224002',
      timestamp: new Date(now - 2.5 * 60 * 60 * 1000).toISOString(),
      completedAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'txn-3',
      type: 'escrow_fund',
      direction: 'out',
      amount: 5000000,
      currency: 'USD',
      status: 'completed',
      counterparty: 'First Republic Bank - Escrow',
      counterpartyType: 'escrow_agent',
      description: 'Indemnity escrow funding',
      reference: 'ESC-001-2024',
      timestamp: new Date(now - 5 * 60 * 60 * 1000).toISOString(),
      completedAt: new Date(now - 4.5 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'txn-4',
      type: 'wire_in',
      direction: 'in',
      amount: 80000000,
      currency: 'USD',
      status: 'completed',
      counterparty: 'Apex Capital Partners',
      counterpartyType: 'investor',
      description: 'Equity investment funding',
      reference: 'INV-001-2024',
      wireReference: 'WR20241223001',
      timestamp: new Date(now - day - 8 * 60 * 60 * 1000).toISOString(),
      completedAt: new Date(now - day - 7 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'txn-5',
      type: 'wire_in',
      direction: 'in',
      amount: 35000000,
      currency: 'USD',
      status: 'completed',
      counterparty: 'First Lien Lenders',
      counterpartyType: 'lender',
      description: 'Senior debt funding',
      reference: 'DEBT-001-2024',
      wireReference: 'WR20241223002',
      timestamp: new Date(now - day - 6 * 60 * 60 * 1000).toISOString(),
      completedAt: new Date(now - day - 5.5 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'txn-6',
      type: 'fee_payment',
      direction: 'out',
      amount: 3500000,
      currency: 'USD',
      status: 'completed',
      counterparty: 'Goldman Sachs',
      counterpartyType: 'advisor',
      description: 'Investment banking fee',
      reference: 'FEE-001-2024',
      timestamp: new Date(now - day - 4 * 60 * 60 * 1000).toISOString(),
      completedAt: new Date(now - day - 3.5 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'txn-7',
      type: 'wire_out',
      direction: 'out',
      amount: 2500000,
      currency: 'USD',
      status: 'processing',
      counterparty: 'Alpha LP',
      counterpartyType: 'shareholder',
      description: 'Shareholder payment - closing proceeds',
      reference: 'PMT-003-2024',
      timestamp: new Date(now - 30 * 60 * 1000).toISOString(),
    },
    {
      id: 'txn-8',
      type: 'wire_out',
      direction: 'out',
      amount: 1650000,
      currency: 'USD',
      status: 'pending',
      counterparty: 'Gamma Holdings',
      counterpartyType: 'shareholder',
      description: 'Shareholder payment - closing proceeds',
      reference: 'PMT-004-2024',
      timestamp: new Date(now - 15 * 60 * 1000).toISOString(),
    },
  ];
};

/**
 * Generate mock cash flow timeline
 */
const generateMockTimeline = (dealId: string): CashFlowPoint[] => {
  const points: CashFlowPoint[] = [];
  const now = new Date();
  let cumulativeIn = 0;
  let cumulativeOut = 0;
  
  // Generate 14 days of data
  for (let i = 13; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    // Simulate realistic cash flows
    let inflows = 0;
    let outflows = 0;
    
    if (i === 7) {
      // Major funding day
      inflows = 115000000;
    } else if (i === 6) {
      // Start of disbursements
      outflows = 25000000;
    } else if (i >= 3 && i <= 5) {
      // Ongoing disbursements
      outflows = Math.random() * 15000000 + 5000000;
    } else if (i <= 2) {
      // Recent activity
      outflows = Math.random() * 8000000 + 2000000;
      if (i === 0) {
        outflows = 20650000; // Today's activity
      }
    }
    
    cumulativeIn += inflows;
    cumulativeOut += outflows;
    
    points.push({
      date: date.toISOString().split('T')[0],
      inflows,
      outflows,
      balance: cumulativeIn - cumulativeOut,
      cumulativeIn,
      cumulativeOut,
      transactions: inflows > 0 || outflows > 0 ? Math.floor(Math.random() * 20) + 1 : 0,
    });
  }
  
  return points;
};

/**
 * Calculate payment status counts
 */
const calculatePaymentStatusCounts = (payments: PaymentNode[]): PaymentStatusCounts => {
  const counts: PaymentStatusCounts = {
    draft: 0,
    queued: 0,
    pending: 0,
    processing: 0,
    completed: 0,
    blocked: 0,
    failed: 0,
    total: payments.length,
  };
  
  payments.forEach(p => {
    if (p.status === 'draft') counts.draft++;
    else if (p.status === 'queued') counts.queued++;
    else if (p.status === 'pending_approval' || p.status === 'approved') counts.pending++;
    else if (p.status === 'processing' || p.status === 'sent') counts.processing++;
    else if (p.status === 'completed' || p.status === 'confirmed') counts.completed++;
    else if (p.status === 'blocked') counts.blocked++;
    else if (p.status === 'failed') counts.failed++;
  });
  
  return counts;
};

/**
 * Group amounts by type
 */
const groupAmountsByType = (amounts: AmountNode[]): Record<AmountType, AmountNode[]> => {
  const grouped: Record<AmountType, AmountNode[]> = {
    shareholder_payment: [],
    escrow: [],
    holdback: [],
    expense: [],
    fee: [],
    tax_withholding: [],
    adjustment: [],
    rollover: [],
    earnout: [],
    working_capital: [],
  };
  
  amounts.forEach(amount => {
    if (grouped[amount.type]) {
      grouped[amount.type].push(amount);
    }
  });
  
  return grouped;
};

/**
 * Group payments by status
 */
const groupPaymentsByStatus = (payments: PaymentNode[]): Record<PaymentStatus, PaymentNode[]> => {
  const grouped: Partial<Record<PaymentStatus, PaymentNode[]>> = {};
  
  payments.forEach(payment => {
    if (!grouped[payment.status]) {
      grouped[payment.status] = [];
    }
    grouped[payment.status]!.push(payment);
  });
  
  return grouped as Record<PaymentStatus, PaymentNode[]>;
};

/**
 * Calculate amount type summaries
 */
const calculateAmountTypeSummaries = (amountsByType: Record<AmountType, AmountNode[]>): AmountTypeSummary[] => {
  const typeLabels: Record<AmountType, string> = {
    shareholder_payment: 'Shareholder Payments',
    escrow: 'Escrow',
    holdback: 'Holdback',
    expense: 'Expenses',
    fee: 'Fees',
    tax_withholding: 'Tax Withholdings',
    adjustment: 'Adjustments',
    rollover: 'Rollover',
    earnout: 'Earnout',
    working_capital: 'Working Capital',
  };
  
  return Object.entries(amountsByType)
    .filter(([_, amounts]) => amounts.length > 0)
    .map(([type, amounts]) => {
      const readyStatuses: AmountStatus[] = ['completed', 'verified', 'approved'];
      const pendingStatuses: AmountStatus[] = ['pending', 'processing', 'queued', 'calculated'];
      const blockedStatuses: AmountStatus[] = ['blocked'];
      
      return {
        type: type as AmountType,
        label: typeLabels[type as AmountType],
        count: amounts.length,
        totalAmount: amounts.reduce((sum, a) => sum + a.value, 0),
        readyAmount: amounts.filter(a => readyStatuses.includes(a.status)).reduce((sum, a) => sum + a.value, 0),
        pendingAmount: amounts.filter(a => pendingStatuses.includes(a.status)).reduce((sum, a) => sum + a.value, 0),
        blockedAmount: amounts.filter(a => blockedStatuses.includes(a.status)).reduce((sum, a) => sum + a.value, 0),
      };
    })
    .sort((a, b) => b.totalAmount - a.totalAmount);
};

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Main hook for all cash data
 */
export function useCashData(dealId: string): CashData {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Omit<CashData, 'isLoading' | 'error' | 'refetch'> | null>(null);
  
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Generate mock data
      const summary = generateMockCashSummary(dealId);
      const sourcesAndUses = generateMockSourcesAndUses(dealId);
      const amounts = generateMockAmounts(dealId);
      const amountsByType = groupAmountsByType(amounts);
      const amountTypeSummaries = calculateAmountTypeSummaries(amountsByType);
      const payments = generateMockPayments(amounts);
      const paymentsByStatus = groupPaymentsByStatus(payments);
      const paymentStatusCounts = calculatePaymentStatusCounts(payments);
      const blockedPayments = generateMockBlockedPayments(payments);
      const transactions = generateMockTransactions(dealId);
      const timeline = generateMockTimeline(dealId);
      
      setData({
        summary,
        sourcesAndUses,
        amounts,
        amountsByType,
        amountTypeSummaries,
        payments,
        paymentsByStatus,
        paymentStatusCounts,
        blockedPayments,
        transactions,
        timeline,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch cash data');
    } finally {
      setIsLoading(false);
    }
  }, [dealId]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  // Set up real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel(`cash:${dealId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'payments',
        filter: `deal_id=eq.${dealId}`,
      }, () => {
        fetchData();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'amounts',
        filter: `deal_id=eq.${dealId}`,
      }, () => {
        fetchData();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, [dealId, fetchData]);
  
  return {
    summary: data?.summary || generateMockCashSummary(dealId),
    sourcesAndUses: data?.sourcesAndUses || generateMockSourcesAndUses(dealId),
    amounts: data?.amounts || [],
    amountsByType: data?.amountsByType || {} as Record<AmountType, AmountNode[]>,
    amountTypeSummaries: data?.amountTypeSummaries || [],
    payments: data?.payments || [],
    paymentsByStatus: data?.paymentsByStatus || {} as Record<PaymentStatus, PaymentNode[]>,
    paymentStatusCounts: data?.paymentStatusCounts || { draft: 0, queued: 0, pending: 0, processing: 0, completed: 0, blocked: 0, failed: 0, total: 0 },
    blockedPayments: data?.blockedPayments || [],
    transactions: data?.transactions || [],
    timeline: data?.timeline || [],
    isLoading,
    error,
    refetch: fetchData,
  };
}

/**
 * Hook for cash summary only
 */
export function useCashSummary(dealId: string) {
  const { summary, isLoading, error, refetch } = useCashData(dealId);
  return { summary, isLoading, error, refetch };
}

/**
 * Hook for amounts with optional type filter
 */
export function useAmounts(dealId: string, type?: AmountType) {
  const { amounts, amountsByType, amountTypeSummaries, isLoading, error, refetch } = useCashData(dealId);
  
  const filteredAmounts = useMemo(() => {
    if (!type) return amounts;
    return amountsByType[type] || [];
  }, [amounts, amountsByType, type]);
  
  return { 
    amounts: filteredAmounts, 
    amountsByType, 
    amountTypeSummaries,
    isLoading, 
    error, 
    refetch 
  };
}

/**
 * Hook for payments with optional status filter
 */
export function usePayments(dealId: string, status?: PaymentStatus) {
  const { payments, paymentsByStatus, paymentStatusCounts, isLoading, error, refetch } = useCashData(dealId);
  
  const filteredPayments = useMemo(() => {
    if (!status) return payments;
    return paymentsByStatus[status] || [];
  }, [payments, paymentsByStatus, status]);
  
  return { 
    payments: filteredPayments, 
    paymentsByStatus, 
    paymentStatusCounts,
    isLoading, 
    error, 
    refetch 
  };
}

/**
 * Hook for blocked payments
 */
export function useBlockedPayments(dealId: string) {
  const { blockedPayments, isLoading, error, refetch } = useCashData(dealId);
  
  const totalBlockedAmount = useMemo(() => {
    return blockedPayments.reduce((sum, bp) => sum + bp.amount, 0);
  }, [blockedPayments]);
  
  const blockersByType = useMemo(() => {
    const byType: Record<BlockerType, number> = {} as Record<BlockerType, number>;
    blockedPayments.forEach(bp => {
      bp.blockers.forEach(b => {
        byType[b.type] = (byType[b.type] || 0) + 1;
      });
    });
    return byType;
  }, [blockedPayments]);
  
  return { 
    blockedPayments, 
    totalBlockedAmount,
    blockersByType,
    count: blockedPayments.length,
    isLoading, 
    error, 
    refetch 
  };
}

/**
 * Hook for transactions with optional limit
 */
export function useTransactions(dealId: string, limit?: number) {
  const { transactions, isLoading, error, refetch } = useCashData(dealId);
  
  const limitedTransactions = useMemo(() => {
    if (!limit) return transactions;
    return transactions.slice(0, limit);
  }, [transactions, limit]);
  
  const transactionsByDate = useMemo(() => {
    const byDate: Record<string, Transaction[]> = {};
    transactions.forEach(txn => {
      const date = txn.timestamp.split('T')[0];
      if (!byDate[date]) byDate[date] = [];
      byDate[date].push(txn);
    });
    return byDate;
  }, [transactions]);
  
  return { 
    transactions: limitedTransactions, 
    transactionsByDate,
    totalCount: transactions.length,
    isLoading, 
    error, 
    refetch 
  };
}

/**
 * Hook for sources and uses
 */
export function useSourcesAndUses(dealId: string) {
  const { sourcesAndUses, isLoading, error, refetch } = useCashData(dealId);
  return { sourcesAndUses, isLoading, error, refetch };
}

/**
 * Hook for cash flow timeline
 */
export function useCashTimeline(dealId: string) {
  const { timeline, isLoading, error, refetch } = useCashData(dealId);
  
  const totals = useMemo(() => {
    if (timeline.length === 0) return { totalIn: 0, totalOut: 0, netFlow: 0 };
    const last = timeline[timeline.length - 1];
    return {
      totalIn: last.cumulativeIn,
      totalOut: last.cumulativeOut,
      netFlow: last.balance,
    };
  }, [timeline]);
  
  return { 
    timeline, 
    totals,
    isLoading, 
    error, 
    refetch 
  };
}

export default useCashData;
