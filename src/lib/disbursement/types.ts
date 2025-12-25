// Disbursement Provider Types

export type DisbursementProvider = 'mercury' | 'stripe_treasury' | 'wise' | 'manual';

export type PaymentRail = 'ach' | 'wire' | 'instant' | 'international';

export type PaymentStatus = 
  | 'pending'
  | 'initiated'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface DisbursementConfig {
  provider: DisbursementProvider;
  apiKeyConfigured: boolean;
  supportedRails: PaymentRail[];
  maxAmount?: number;
  currencies: string[];
}

export interface RecipientPaymentInfo {
  id: string;
  name: string;
  email: string;
  amount: number;
  currency: string;
  bankName?: string;
  routingNumber?: string;
  accountNumber?: string;
  swiftCode?: string;
  iban?: string;
  country?: string;
}

export interface PaymentRequest {
  recipientId: string;
  dealId: string;
  amount: number;
  currency: string;
  provider: DisbursementProvider;
  rail: PaymentRail;
  idempotencyKey: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentResult {
  id: string;
  recipientId: string;
  paymentId: string;
  provider: DisbursementProvider;
  rail: PaymentRail;
  amount: number;
  currency: string;
  status: PaymentStatus;
  estimatedArrival?: string;
  trackingUrl?: string;
  error?: string;
  createdAt: string;
}

export interface DisbursementBatch {
  id: string;
  dealId: string;
  totalAmount: number;
  recipientCount: number;
  status: 'preparing' | 'executing' | 'completed' | 'partial_failure';
  payments: PaymentResult[];
  startedAt: string;
  completedAt?: string;
}

export interface ProviderCapabilities {
  mercury: {
    maxWireAmount: number;
    achCutoffTime: string;
    wireCutoffTime: string;
  };
  stripe_treasury: {
    instantPaymentLimit: number;
    supportedCountries: string[];
  };
  wise: {
    supportedCurrencies: string[];
    estimatedDelivery: Record<string, string>;
  };
}

// Provider selection logic
export function selectOptimalProvider(
  recipient: RecipientPaymentInfo,
  availableProviders: DisbursementProvider[]
): { provider: DisbursementProvider; rail: PaymentRail; reason: string } {
  const amount = recipient.amount;
  const isInternational = recipient.country && recipient.country !== 'US';
  const hasSwift = !!recipient.swiftCode || !!recipient.iban;

  // International payments → Wise
  if (isInternational && hasSwift && availableProviders.includes('wise')) {
    return {
      provider: 'wise',
      rail: 'international',
      reason: 'International transfer via Wise for optimal FX rates'
    };
  }

  // Large US payments → Wire via Mercury
  if (amount > 100000 && availableProviders.includes('mercury')) {
    return {
      provider: 'mercury',
      rail: 'wire',
      reason: 'Wire transfer for amounts over $100,000'
    };
  }

  // Instant payments → Stripe Treasury
  if (availableProviders.includes('stripe_treasury')) {
    return {
      provider: 'stripe_treasury',
      rail: 'instant',
      reason: 'Instant payment via Stripe Treasury'
    };
  }

  // Default to Mercury ACH
  if (availableProviders.includes('mercury')) {
    return {
      provider: 'mercury',
      rail: 'ach',
      reason: 'ACH transfer via Mercury (1-2 business days)'
    };
  }

  // Fallback to manual
  return {
    provider: 'manual',
    rail: 'wire',
    reason: 'Manual wire file generation required'
  };
}

export function getEstimatedArrival(rail: PaymentRail): string {
  const now = new Date();
  switch (rail) {
    case 'instant':
      return new Date(now.getTime() + 30 * 60 * 1000).toISOString(); // 30 minutes
    case 'ach':
      return new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(); // 2 days
    case 'wire':
      return new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString(); // 4 hours
    case 'international':
      return new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(); // 3 days
    default:
      return new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString();
  }
}
