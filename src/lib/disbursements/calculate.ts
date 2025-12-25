import { supabase } from "@/integrations/supabase/client";

export interface DisbursementInputs {
  purchasePrice: number;
  escrowAmount: number;
  indemnityEscrow: number;
  adjustmentEscrow: number;
  holdbackAmount: number;
  transactionExpenses: number;
  sellerTransactionExpenses: number;
  debtPayoff: number;
  closingCash: number;
  closingNwc: number;
  targetNwc: number;
}

export interface DisbursementCalculations {
  nwcAdjustment: number;
  cashDebtAdjustment: number;
  grossProceeds: number;
  totalEscrow: number;
  totalDeductions: number;
  netProceeds: number;
}

export interface DisbursementWarning {
  type: 'error' | 'warning' | 'info';
  message: string;
  field?: string;
}

export interface DisbursementBreakdown {
  inputs: DisbursementInputs;
  calculations: DisbursementCalculations;
  warnings: DisbursementWarning[];
  isComplete: boolean;
}

export interface CanonicalMetrics {
  [key: string]: number | boolean | undefined;
}

export async function getCanonicalMetrics(dealId: string): Promise<CanonicalMetrics> {
  const { data, error } = await supabase
    .from('deal_financials')
    .select('metric_type, value, is_verified')
    .eq('deal_id', dealId)
    .eq('is_canonical', true)
    .is('deleted_at', null);

  if (error) {
    console.error('Error fetching canonical metrics:', error);
    return {};
  }

  const metrics: CanonicalMetrics = {};
  
  for (const row of data || []) {
    metrics[row.metric_type] = row.value;
    metrics[`${row.metric_type}_verified`] = row.is_verified;
  }

  return metrics;
}

export async function calculateDisbursements(dealId: string): Promise<DisbursementBreakdown> {
  const metrics = await getCanonicalMetrics(dealId);
  
  const inputs: DisbursementInputs = {
    purchasePrice: (metrics.purchase_price as number) || 0,
    escrowAmount: (metrics.escrow_amount as number) || 0,
    indemnityEscrow: (metrics.indemnity_escrow as number) || 0,
    adjustmentEscrow: (metrics.adjustment_escrow as number) || 0,
    holdbackAmount: (metrics.holdback_amount as number) || 0,
    transactionExpenses: (metrics.transaction_expenses as number) || 0,
    sellerTransactionExpenses: (metrics.seller_transaction_expenses as number) || 0,
    debtPayoff: (metrics.debt_payoff as number) || (metrics.total_debt as number) || 0,
    closingCash: (metrics.closing_cash as number) || (metrics.cash as number) || 0,
    closingNwc: (metrics.closing_nwc as number) || (metrics.net_working_capital as number) || 0,
    targetNwc: (metrics.target_nwc as number) || 0,
  };

  const nwcAdjustment = inputs.closingNwc - inputs.targetNwc;
  const cashDebtAdjustment = inputs.closingCash - inputs.debtPayoff;
  const grossProceeds = inputs.purchasePrice + cashDebtAdjustment + nwcAdjustment;
  const totalEscrow = inputs.indemnityEscrow + inputs.adjustmentEscrow || inputs.escrowAmount;
  const totalDeductions = totalEscrow + inputs.holdbackAmount + inputs.sellerTransactionExpenses;
  const netProceeds = grossProceeds - totalDeductions;

  const calculations: DisbursementCalculations = {
    nwcAdjustment,
    cashDebtAdjustment,
    grossProceeds,
    totalEscrow,
    totalDeductions,
    netProceeds,
  };

  const warnings = generateDisbursementWarnings(inputs, metrics);
  const isComplete = inputs.purchasePrice > 0 && (inputs.targetNwc > 0 || inputs.closingNwc > 0);

  return { inputs, calculations, warnings, isComplete };
}

function generateDisbursementWarnings(
  inputs: DisbursementInputs, 
  metrics: CanonicalMetrics
): DisbursementWarning[] {
  const warnings: DisbursementWarning[] = [];

  if (!inputs.purchasePrice) {
    warnings.push({ type: 'error', message: 'Purchase price not extracted', field: 'purchasePrice' });
  }

  if (inputs.purchasePrice && !metrics.purchase_price_verified) {
    warnings.push({ type: 'warning', message: 'Purchase price has not been verified', field: 'purchasePrice' });
  }

  if (inputs.targetNwc && inputs.closingNwc) {
    const nwcVariance = Math.abs(inputs.closingNwc - inputs.targetNwc) / inputs.targetNwc;
    if (nwcVariance > 0.15) {
      warnings.push({ type: 'warning', message: `Large NWC variance (${(nwcVariance * 100).toFixed(1)}%)`, field: 'nwcAdjustment' });
    }
  }

  return warnings;
}

export function formatCurrency(value: number, options?: { compact?: boolean }): string {
  if (options?.compact && Math.abs(value) >= 1000000) {
    const sign = value < 0 ? '-' : '';
    return `${sign}$${(Math.abs(value) / 1000000).toFixed(1)}M`;
  }
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}
