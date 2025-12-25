/**
 * PIVT KYC Verification Service - Stubbed implementation
 */

export type KYCStatus = 'not_started' | 'pending' | 'in_review' | 'approved' | 'rejected';
export type KYCProvider = 'persona' | 'jumio' | 'onfido' | 'manual';
export type VerificationType = 'individual' | 'business' | 'trust' | 'estate';

export interface KYCRequest {
  recipientId: string;
  dealId: string;
  verificationType: VerificationType;
  provider?: KYCProvider;
  priority?: 'high' | 'normal' | 'low';
}

export interface KYCResult {
  recipientId: string;
  status: KYCStatus;
  provider: KYCProvider;
  verificationId: string;
  completedAt?: string;
  riskScore?: number;
  riskLevel?: 'low' | 'medium' | 'high';
  checks: KYCCheck[];
  documents: KYCDocument[];
  watchlistHits: WatchlistHit[];
}

export interface KYCCheck {
  type: 'identity' | 'address' | 'document' | 'selfie' | 'liveness' | 'watchlist' | 'pep' | 'sanctions';
  status: 'passed' | 'failed' | 'pending' | 'needs_review';
  score?: number;
  details?: string;
}

export interface KYCDocument {
  type: 'passport' | 'drivers_license' | 'national_id' | 'utility_bill' | 'bank_statement' | 'tax_form';
  status: 'uploaded' | 'verified' | 'rejected';
  documentNumber?: string;
  issuingCountry?: string;
}

export interface WatchlistHit {
  listName: string;
  matchType: 'exact' | 'fuzzy' | 'partial';
  matchScore: number;
  entityName: string;
  cleared: boolean;
}

// Stubbed KYC Service
class KYCService {
  async initiateVerification(request: KYCRequest): Promise<{ success: boolean; sessionUrl?: string; error?: string }> {
    return { success: true, sessionUrl: 'https://kyc.example.com/session' };
  }

  async getVerificationStatus(recipientId: string): Promise<KYCResult | null> {
    return null;
  }

  async getRecipientKYCStatus(dealId: string): Promise<Map<string, KYCStatus>> {
    return new Map();
  }

  async verifyDocument(documentId: string): Promise<{ verified: boolean; error?: string }> {
    return { verified: true };
  }

  async screenWatchlists(recipientId: string): Promise<WatchlistHit[]> {
    return [];
  }

  async clearWatchlistHit(hitId: string, reason: string): Promise<boolean> {
    return true;
  }

  async sendReminder(recipientId: string): Promise<boolean> {
    return true;
  }

  async expireVerification(recipientId: string): Promise<boolean> {
    return true;
  }
}

export const kycService = new KYCService();
export default kycService;
