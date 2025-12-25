/**
 * Reconciliation Engine
 * Matches BAI2 bank transactions to PIVT payments
 */

import { supabase } from "@/integrations/supabase/client";
import { BAI2Transaction, parseBAI2, getAllTransactions, getFileSummary } from "./bai2-parser";

export interface ReconciliationMatch {
  transactionId: string;
  paymentId: string;
  confidence: number;
  matchType: MatchType;
  bankAmount: number;
  paymentAmount: number;
  variance: number;
}

export type MatchType = 
  | 'exact_amount_reference'
  | 'exact_amount'
  | 'fuzzy_amount'
  | 'reference_only'
  | 'manual';

export interface ReconciliationResult {
  fileId: string;
  totalTransactions: number;
  matchedCount: number;
  unmatchedCount: number;
  totalMatched: number;
  totalUnmatched: number;
  matches: ReconciliationMatch[];
  exceptions: ReconciliationException[];
}

export interface ReconciliationException {
  transactionId: string;
  bankAmount: number;
  reason: string;
  suggestedAction: string;
  potentialMatches?: Array<{
    paymentId: string;
    amount: number;
    confidence: number;
  }>;
}

export interface PaymentForMatching {
  id: string;
  amount: number;
  recipientName: string;
  referenceNumber?: string;
  paymentDate: string;
  status: string;
}

/**
 * Process a BAI2 file and match transactions to payments
 */
export async function processBAI2File(
  fileContent: string,
  dealId: string
): Promise<ReconciliationResult> {
  // Parse the BAI2 file
  const bai2File = parseBAI2(fileContent);
  const transactions = getAllTransactions(bai2File);
  const summary = getFileSummary(bai2File);
  
  // Get unreconciled payments for the deal
  const { data: payments } = await supabase
    .from('payments')
    .select('id, amount, recipient_id, reference_number, payment_date, status')
    .eq('deal_id', dealId)
    .in('status', ['pending', 'processing', 'sent']);
  
  // Get recipient names
  const recipientIds = [...new Set(payments?.map(p => p.recipient_id) || [])];
  const { data: recipients } = await supabase
    .from('recipients')
    .select('id, full_name')
    .in('id', recipientIds);
  
  const recipientMap = new Map(recipients?.map(r => [r.id, r.full_name]) || []);
  
  const paymentsForMatching: PaymentForMatching[] = (payments || []).map(p => ({
    id: p.id,
    amount: Number(p.amount),
    recipientName: recipientMap.get(p.recipient_id) || '',
    referenceNumber: p.reference_number || undefined,
    paymentDate: p.payment_date,
    status: p.status
  }));
  
  // Run matching algorithm
  const matches: ReconciliationMatch[] = [];
  const exceptions: ReconciliationException[] = [];
  const matchedPaymentIds = new Set<string>();
  
  // Filter to outgoing wire transactions (debits)
  const outgoingTransactions = transactions.filter(t => !t.isCredit);
  
  for (const txn of outgoingTransactions) {
    const match = findBestMatch(txn, paymentsForMatching, matchedPaymentIds);
    
    if (match && match.confidence >= 0.7) {
      matches.push(match);
      matchedPaymentIds.add(match.paymentId);
    } else {
      exceptions.push({
        transactionId: txn.bankReference || `txn-${Date.now()}`,
        bankAmount: txn.amount,
        reason: match ? 'Low confidence match' : 'No matching payment found',
        suggestedAction: match ? 'Review potential match' : 'Investigate unmatched transaction',
        potentialMatches: match ? [{
          paymentId: match.paymentId,
          amount: match.paymentAmount,
          confidence: match.confidence
        }] : undefined
      });
    }
  }
  
  // Calculate totals
  const totalMatched = matches.reduce((sum, m) => sum + m.bankAmount, 0);
  const totalUnmatched = exceptions.reduce((sum, e) => sum + e.bankAmount, 0);
  
  return {
    fileId: bai2File.fileId,
    totalTransactions: outgoingTransactions.length,
    matchedCount: matches.length,
    unmatchedCount: exceptions.length,
    totalMatched,
    totalUnmatched,
    matches,
    exceptions
  };
}

/**
 * Find the best matching payment for a transaction
 */
function findBestMatch(
  transaction: BAI2Transaction & { typeDescription: string },
  payments: PaymentForMatching[],
  excludeIds: Set<string>
): ReconciliationMatch | null {
  const availablePayments = payments.filter(p => !excludeIds.has(p.id));
  
  if (availablePayments.length === 0) return null;
  
  let bestMatch: ReconciliationMatch | null = null;
  let bestScore = 0;
  
  for (const payment of availablePayments) {
    const { score, matchType } = calculateMatchScore(transaction, payment);
    
    if (score > bestScore) {
      bestScore = score;
      bestMatch = {
        transactionId: transaction.bankReference || `txn-${Date.now()}`,
        paymentId: payment.id,
        confidence: score,
        matchType,
        bankAmount: transaction.amount,
        paymentAmount: payment.amount,
        variance: Math.abs(transaction.amount - payment.amount)
      };
    }
  }
  
  return bestMatch;
}

/**
 * Calculate match score between transaction and payment
 */
function calculateMatchScore(
  transaction: BAI2Transaction,
  payment: PaymentForMatching
): { score: number; matchType: MatchType } {
  let score = 0;
  let matchType: MatchType = 'fuzzy_amount';
  
  // Exact amount match
  const amountDiff = Math.abs(transaction.amount - payment.amount);
  const amountTolerance = payment.amount * 0.001; // 0.1% tolerance for wire fees
  
  if (amountDiff === 0) {
    score += 0.5;
    matchType = 'exact_amount';
  } else if (amountDiff <= amountTolerance) {
    score += 0.4;
  } else if (amountDiff <= payment.amount * 0.01) {
    score += 0.2;
  }
  
  // Reference number match
  if (transaction.customerReference && payment.referenceNumber) {
    const refMatch = transaction.customerReference.toLowerCase().includes(
      payment.referenceNumber.toLowerCase()
    ) || payment.referenceNumber.toLowerCase().includes(
      transaction.customerReference.toLowerCase()
    );
    
    if (refMatch) {
      score += 0.4;
      matchType = amountDiff === 0 ? 'exact_amount_reference' : 'reference_only';
    }
  }
  
  // Name matching in transaction text
  if (transaction.text && payment.recipientName) {
    const textLower = transaction.text.toLowerCase();
    const nameParts = payment.recipientName.toLowerCase().split(/\s+/);
    
    const nameMatches = nameParts.filter(part => 
      part.length > 2 && textLower.includes(part)
    ).length;
    
    if (nameMatches >= 2) {
      score += 0.2;
    } else if (nameMatches >= 1) {
      score += 0.1;
    }
  }
  
  // Date proximity (if transaction date available)
  if (transaction.transactionDate) {
    const txnDate = new Date(transaction.transactionDate);
    const payDate = new Date(payment.paymentDate);
    const daysDiff = Math.abs(txnDate.getTime() - payDate.getTime()) / (1000 * 60 * 60 * 24);
    
    if (daysDiff <= 1) {
      score += 0.1;
    } else if (daysDiff <= 3) {
      score += 0.05;
    }
  }
  
  return { score: Math.min(score, 1), matchType };
}

/**
 * Confirm a match and update payment status
 */
export async function confirmMatch(
  bai2TransactionId: string,
  paymentId: string,
  confidence: number
): Promise<void> {
  // Update payment status to completed
  await supabase
    .from('payments')
    .update({ 
      status: 'completed',
      updated_at: new Date().toISOString()
    })
    .eq('id', paymentId);
  
  // Update BAI2 transaction match status
  await supabase
    .from('bai2_transactions')
    .update({
      matched_payment_id: paymentId,
      match_confidence: confidence,
      match_status: 'confirmed'
    })
    .eq('id', bai2TransactionId);
}

/**
 * Reject a match suggestion
 */
export async function rejectMatch(bai2TransactionId: string): Promise<void> {
  await supabase
    .from('bai2_transactions')
    .update({
      matched_payment_id: null,
      match_confidence: null,
      match_status: 'rejected'
    })
    .eq('id', bai2TransactionId);
}

/**
 * Manually match a transaction to a payment
 */
export async function manualMatch(
  bai2TransactionId: string,
  paymentId: string,
  notes?: string
): Promise<void> {
  await supabase
    .from('bai2_transactions')
    .update({
      matched_payment_id: paymentId,
      match_confidence: 1.0,
      match_status: 'manual'
    })
    .eq('id', bai2TransactionId);
  
  await supabase
    .from('payments')
    .update({ 
      status: 'completed',
      notes: notes || 'Manually reconciled',
      updated_at: new Date().toISOString()
    })
    .eq('id', paymentId);
}

/**
 * Get reconciliation summary for a deal
 */
export async function getReconciliationSummary(dealId: string): Promise<{
  totalPayments: number;
  reconciled: number;
  pending: number;
  totalAmount: number;
  reconciledAmount: number;
}> {
  const { data: payments } = await supabase
    .from('payments')
    .select('id, amount, status')
    .eq('deal_id', dealId);
  
  const total = payments?.length || 0;
  const reconciled = payments?.filter(p => p.status === 'completed').length || 0;
  const totalAmount = payments?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;
  const reconciledAmount = payments
    ?.filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + Number(p.amount), 0) || 0;
  
  return {
    totalPayments: total,
    reconciled,
    pending: total - reconciled,
    totalAmount,
    reconciledAmount
  };
}
