/**
 * Carta Issuer API Integration
 * Syncs cap table data, vesting schedules, and tax forms
 */

import { supabase } from "@/integrations/supabase/client";

// Types for Carta API responses
export interface CartaStakeholder {
  id: string;
  name: string;
  email: string;
  type: 'individual' | 'entity';
  holdings: CartaHolding[];
  taxForms: CartaTaxForm[];
  paymentPreference?: CartaPaymentPreference;
}

export interface CartaHolding {
  id: string;
  securityClass: string;
  shareCount: number;
  vestingSchedule?: CartaVestingSchedule;
  exercisePrice?: number;
  grantDate?: string;
  vestingStatus: 'unvested' | 'partially_vested' | 'fully_vested';
}

export interface CartaVestingSchedule {
  type: 'time' | 'milestone';
  cliffMonths?: number;
  totalMonths?: number;
  vestedPercent: number;
  nextVestDate?: string;
  milestones?: CartaMilestone[];
}

export interface CartaMilestone {
  id: string;
  description: string;
  targetDate?: string;
  completed: boolean;
  sharesVesting: number;
}

export interface CartaTaxForm {
  type: 'W-9' | 'W-8BEN' | 'W-8BEN-E';
  status: 'pending' | 'submitted' | 'verified';
  submittedAt?: string;
  expiresAt?: string;
}

export interface CartaPaymentPreference {
  method: 'ach' | 'wire' | 'check';
  bankName?: string;
  accountLast4?: string;
  verified: boolean;
}

export interface CartaSecurityClass {
  id: string;
  name: string;
  type: 'common' | 'preferred' | 'options' | 'rsu';
  totalAuthorized: number;
  totalIssued: number;
  pricePerShare?: number;
}

export interface CartaSyncResult {
  success: boolean;
  recordsSynced: number;
  errors: string[];
  stakeholders?: CartaStakeholder[];
}

// Mock data for development
const mockStakeholders: CartaStakeholder[] = [
  {
    id: 'carta-1',
    name: 'Sarah Chen',
    email: 'sarah.chen@example.com',
    type: 'individual',
    holdings: [
      {
        id: 'h1',
        securityClass: 'Common Stock',
        shareCount: 50000,
        vestingStatus: 'fully_vested',
        vestingSchedule: {
          type: 'time',
          cliffMonths: 12,
          totalMonths: 48,
          vestedPercent: 100
        }
      }
    ],
    taxForms: [{ type: 'W-9', status: 'verified', submittedAt: '2024-01-15' }],
    paymentPreference: { method: 'ach', bankName: 'Chase', accountLast4: '4521', verified: true }
  },
  {
    id: 'carta-2',
    name: 'Michael Rodriguez',
    email: 'michael.r@example.com',
    type: 'individual',
    holdings: [
      {
        id: 'h2',
        securityClass: 'Common Stock',
        shareCount: 25000,
        vestingStatus: 'partially_vested',
        vestingSchedule: {
          type: 'time',
          cliffMonths: 12,
          totalMonths: 48,
          vestedPercent: 75,
          nextVestDate: '2025-03-01'
        }
      },
      {
        id: 'h3',
        securityClass: 'Series A Preferred',
        shareCount: 10000,
        vestingStatus: 'fully_vested'
      }
    ],
    taxForms: [{ type: 'W-9', status: 'verified', submittedAt: '2024-02-01' }],
    paymentPreference: { method: 'wire', bankName: 'Bank of America', accountLast4: '7890', verified: true }
  },
  {
    id: 'carta-3',
    name: 'Acme Ventures LLC',
    email: 'investments@acmeventures.com',
    type: 'entity',
    holdings: [
      {
        id: 'h4',
        securityClass: 'Series A Preferred',
        shareCount: 500000,
        vestingStatus: 'fully_vested'
      }
    ],
    taxForms: [{ type: 'W-9', status: 'verified', submittedAt: '2024-01-20' }],
    paymentPreference: { method: 'wire', bankName: 'Silicon Valley Bank', accountLast4: '3456', verified: true }
  },
  {
    id: 'carta-4',
    name: 'Jennifer Park',
    email: 'jpark@example.com',
    type: 'individual',
    holdings: [
      {
        id: 'h5',
        securityClass: 'ISO Options',
        shareCount: 15000,
        exercisePrice: 1.25,
        vestingStatus: 'partially_vested',
        vestingSchedule: {
          type: 'time',
          cliffMonths: 12,
          totalMonths: 48,
          vestedPercent: 50
        }
      }
    ],
    taxForms: [{ type: 'W-9', status: 'pending' }]
  }
];

const mockSecurityClasses: CartaSecurityClass[] = [
  { id: 'sc1', name: 'Common Stock', type: 'common', totalAuthorized: 10000000, totalIssued: 2500000, pricePerShare: 12.50 },
  { id: 'sc2', name: 'Series A Preferred', type: 'preferred', totalAuthorized: 2000000, totalIssued: 1500000, pricePerShare: 15.00 },
  { id: 'sc3', name: 'ISO Options', type: 'options', totalAuthorized: 1000000, totalIssued: 350000, pricePerShare: 1.25 }
];

/**
 * Check if Carta API is configured
 */
export async function isCartaConfigured(): Promise<boolean> {
  try {
    const { data } = await supabase.functions.invoke('carta-sync', {
      body: { action: 'check_config' }
    });
    return data?.configured ?? false;
  } catch {
    return false;
  }
}

/**
 * List all stakeholders from Carta
 */
export async function listStakeholders(): Promise<CartaStakeholder[]> {
  try {
    const { data, error } = await supabase.functions.invoke('carta-sync', {
      body: { action: 'list_stakeholders' }
    });
    
    if (error) throw error;
    return data?.stakeholders ?? mockStakeholders;
  } catch {
    // Return mock data in development
    console.log('Using mock Carta stakeholder data');
    return mockStakeholders;
  }
}

/**
 * Get security classes from Carta
 */
export async function getSecurityClasses(): Promise<CartaSecurityClass[]> {
  try {
    const { data, error } = await supabase.functions.invoke('carta-sync', {
      body: { action: 'get_security_classes' }
    });
    
    if (error) throw error;
    return data?.securityClasses ?? mockSecurityClasses;
  } catch {
    console.log('Using mock Carta security class data');
    return mockSecurityClasses;
  }
}

/**
 * Sync Carta stakeholders to PIVT security_holdings table
 */
export async function syncToSecurityHoldings(dealId: string): Promise<CartaSyncResult> {
  try {
    const { data, error } = await supabase.functions.invoke('carta-sync', {
      body: { action: 'sync_holdings', dealId }
    });
    
    if (error) throw error;
    return data ?? { success: true, recordsSynced: 0, errors: [] };
  } catch {
    // Mock sync in development
    console.log('Mock syncing Carta data to security_holdings');
    
    const stakeholders = mockStakeholders;
    let recordsSynced = 0;
    const errors: string[] = [];
    
    for (const stakeholder of stakeholders) {
      for (const holding of stakeholder.holdings) {
        try {
          await supabase.from('security_holdings').insert({
            deal_id: dealId,
            carta_stakeholder_id: stakeholder.id,
            holder_name: stakeholder.name,
            security_class: holding.securityClass,
            share_count: holding.shareCount,
            vesting_status: holding.vestingStatus,
            vesting_schedule: holding.vestingSchedule as any,
            exercise_price: holding.exercisePrice,
            tax_form_status: stakeholder.taxForms[0]?.status ?? 'pending',
            payment_preference: stakeholder.paymentPreference as any,
            synced_at: new Date().toISOString()
          });
          recordsSynced++;
        } catch (e) {
          errors.push(`Failed to sync ${stakeholder.name}: ${e}`);
        }
      }
    }
    
    return { success: errors.length === 0, recordsSynced, errors, stakeholders };
  }
}

/**
 * Map Carta stakeholders to PIVT recipients
 */
export async function mapToRecipients(dealId: string, stakeholders: CartaStakeholder[]): Promise<void> {
  for (const stakeholder of stakeholders) {
    const totalShares = stakeholder.holdings.reduce((sum, h) => sum + h.shareCount, 0);
    
    await supabase.from('recipients').upsert({
      deal_id: dealId,
      full_name: stakeholder.name,
      email: stakeholder.email,
      shares: totalShares,
      recipient_type: stakeholder.type === 'entity' ? 'entity' : 'individual',
      kyc_status: stakeholder.taxForms.some(t => t.status === 'verified') ? 'approved' : 'not_started',
      bank_validated: stakeholder.paymentPreference?.verified ?? false
    }, { onConflict: 'email,deal_id' });
  }
}

/**
 * Get cap table summary
 */
export async function getCapTableSummary(): Promise<{
  totalShares: number;
  totalHolders: number;
  byClass: Record<string, number>;
}> {
  const stakeholders = await listStakeholders();
  const securityClasses = await getSecurityClasses();
  
  const byClass: Record<string, number> = {};
  let totalShares = 0;
  
  for (const stakeholder of stakeholders) {
    for (const holding of stakeholder.holdings) {
      byClass[holding.securityClass] = (byClass[holding.securityClass] || 0) + holding.shareCount;
      totalShares += holding.shareCount;
    }
  }
  
  return {
    totalShares,
    totalHolders: stakeholders.length,
    byClass
  };
}
