import { supabase } from "@/integrations/supabase/client";
import { getCanonicalMetrics, CanonicalMetrics } from "@/lib/disbursements/calculate";

export interface WaterfallRecipient {
  name: string;
  amount: number;
  percentage?: number;
  partyId?: string;
}

export interface WaterfallTranche {
  name: string;
  amount: number;
  recipients: WaterfallRecipient[];
  releaseConditions?: string;
}

export interface WaterfallModel {
  totalProceeds: number;
  tranches: WaterfallTranche[];
  earnout: { maxAmount: number; expectedAmount?: number } | null;
  metadata: { calculatedAt: string; dealId: string; missingData: string[] };
}

function getNumeric(metrics: CanonicalMetrics, key: string): number {
  const val = metrics[key];
  return typeof val === 'number' ? val : 0;
}

export async function buildWaterfallModel(dealId: string): Promise<WaterfallModel> {
  const metrics = await getCanonicalMetrics(dealId);
  const missingData: string[] = [];

  const enterpriseValue = getNumeric(metrics, 'enterprise_value');
  const purchasePrice = getNumeric(metrics, 'purchase_price');
  const totalDebt = getNumeric(metrics, 'total_debt') || getNumeric(metrics, 'debt_payoff');
  const cash = getNumeric(metrics, 'closing_cash') || getNumeric(metrics, 'cash');

  let totalProceeds = purchasePrice || (enterpriseValue - totalDebt + cash);
  if (!purchasePrice) missingData.push('purchase_price');

  const tranches: WaterfallTranche[] = [];

  if (totalDebt > 0) {
    tranches.push({ name: 'Debt Payoff', amount: totalDebt, recipients: [{ name: 'Lenders', amount: totalDebt }] });
  }

  const expenses = getNumeric(metrics, 'transaction_expenses') + getNumeric(metrics, 'seller_transaction_expenses');
  if (expenses > 0) {
    tranches.push({ name: 'Transaction Expenses', amount: expenses, recipients: [{ name: 'Advisors', amount: expenses }] });
  }

  const escrow = getNumeric(metrics, 'escrow_amount') || (getNumeric(metrics, 'indemnity_escrow') + getNumeric(metrics, 'adjustment_escrow'));
  if (escrow > 0) {
    tranches.push({ name: 'Escrow Holdback', amount: escrow, recipients: [{ name: 'Escrow Agent', amount: escrow }], releaseConditions: 'Per SPA schedule' });
  }

  const priorTotal = tranches.reduce((s, t) => s + t.amount, 0);
  const commonAmount = Math.max(0, totalProceeds - priorTotal);
  tranches.push({ name: 'Common Distribution', amount: commonAmount, recipients: [{ name: 'Shareholders', amount: commonAmount, percentage: 100 }] });

  const earnoutPotential = getNumeric(metrics, 'earnout_potential');
  const earnout = earnoutPotential > 0 ? { maxAmount: earnoutPotential, expectedAmount: getNumeric(metrics, 'earnout_expected') || undefined } : null;

  return { totalProceeds, tranches, earnout, metadata: { calculatedAt: new Date().toISOString(), dealId, missingData } };
}
