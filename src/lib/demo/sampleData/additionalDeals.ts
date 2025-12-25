/**
 * Additional Demo Deals
 * Secondary deals to populate the dashboard and show platform scale
 */

import type { DemoDeal, DemoRecipient } from '../demoStore';

export const HEALTHCARE_DEAL: DemoDeal = {
  id: 'demo_deal_healthcare',
  name: 'Healthcare Partners Platform Roll-Up',
  type: 'merger',
  description: 'Roll-up acquisition of 3 regional healthcare technology providers',
  purchasePrice: 125000000,
  escrowAmount: 18750000,
  phase: 'execution',
  status: 'on_track',
  buyer: {
    name: 'Vista Equity Partners Fund VIII',
    counsel: 'Latham & Watkins LLP',
  },
  seller: {
    name: 'Healthcare Partners Holdings, Inc.',
    counsel: 'Wilson Sonsini Goodrich & Rosati',
  },
};

export const HEALTHCARE_RECIPIENTS: DemoRecipient[] = [
  {
    id: 'hc_rec_001',
    legalName: 'Dr. Amanda Richards',
    entityType: 'individual',
    role: 'Founder & CEO',
    ownershipPercentage: 18.5,
    shareCount: 1850000,
    grossPayment: 23125000,
    escrowHoldback: 3468750,
    taxWithholding: 5781250,
    netPayment: 13875000,
    verificationStatus: {
      identity: 'verified',
      bank: 'verified',
      sanctions: 'clear',
      documents: 'complete',
    },
  },
  {
    id: 'hc_rec_002',
    legalName: 'MedTech Ventures II',
    entityType: 'partnership',
    role: 'Series B Lead',
    ownershipPercentage: 22.0,
    shareCount: 2200000,
    grossPayment: 27500000,
    escrowHoldback: 4125000,
    taxWithholding: 0,
    netPayment: 23375000,
    verificationStatus: {
      identity: 'verified',
      bank: 'verified',
      sanctions: 'clear',
      documents: 'complete',
    },
  },
  // ... 43 more recipients would be here in production
];

export const MANUFACTURING_DEAL: DemoDeal = {
  id: 'demo_deal_manufacturing',
  name: 'Precision Manufacturing Sale',
  type: 'asset_sale',
  description: 'Sale of family-owned precision manufacturing business to strategic acquirer',
  purchasePrice: 35000000,
  escrowAmount: 3500000,
  phase: 'document_collection',
  status: 'on_track',
  buyer: {
    name: 'Industrial Components Corp.',
    counsel: 'Baker McKenzie',
  },
  seller: {
    name: 'Thompson Precision Manufacturing, LLC',
    counsel: 'Foley & Lardner LLP',
  },
};

export const MANUFACTURING_RECIPIENTS: DemoRecipient[] = [
  {
    id: 'mfg_rec_001',
    legalName: 'William Thompson Sr.',
    entityType: 'individual',
    role: 'Founder & Owner',
    ownershipPercentage: 60.0,
    shareCount: 600000,
    grossPayment: 21000000,
    escrowHoldback: 2100000,
    taxWithholding: 5250000,
    netPayment: 13650000,
    verificationStatus: {
      identity: 'verified',
      bank: 'verified',
      sanctions: 'clear',
      documents: 'complete',
    },
  },
  {
    id: 'mfg_rec_002',
    legalName: 'William Thompson Jr.',
    entityType: 'individual',
    role: 'President',
    ownershipPercentage: 25.0,
    shareCount: 250000,
    grossPayment: 8750000,
    escrowHoldback: 875000,
    taxWithholding: 2187500,
    netPayment: 5687500,
    verificationStatus: {
      identity: 'verified',
      bank: 'pending',
      sanctions: 'clear',
      documents: 'partial',
    },
  },
  {
    id: 'mfg_rec_003',
    legalName: 'Thompson Family Trust',
    entityType: 'trust',
    role: 'Family Holdings',
    ownershipPercentage: 15.0,
    shareCount: 150000,
    grossPayment: 5250000,
    escrowHoldback: 525000,
    taxWithholding: 0,
    netPayment: 4725000,
    verificationStatus: {
      identity: 'verified',
      bank: 'verified',
      sanctions: 'clear',
      documents: 'complete',
    },
  },
];

export const FINTECH_DEAL: DemoDeal = {
  id: 'demo_deal_fintech',
  name: 'PayFlow Technologies Merger',
  type: 'merger',
  description: 'Strategic merger between two fintech payment platforms',
  purchasePrice: 200000000,
  escrowAmount: 20000000,
  phase: 'complete',
  status: 'on_track',
  buyer: {
    name: 'Global Payments, Inc.',
    counsel: 'Skadden, Arps, Slate, Meagher & Flom',
  },
  seller: {
    name: 'PayFlow Technologies, Inc.',
    counsel: 'Goodwin Procter LLP',
  },
};

export const FINTECH_RECIPIENTS: DemoRecipient[] = [
  {
    id: 'fin_rec_001',
    legalName: 'Marcus Williams',
    entityType: 'individual',
    role: 'Founder & CEO',
    ownershipPercentage: 15.0,
    shareCount: 1500000,
    grossPayment: 30000000,
    escrowHoldback: 3000000,
    taxWithholding: 7500000,
    netPayment: 19500000,
    verificationStatus: {
      identity: 'verified',
      bank: 'verified',
      sanctions: 'clear',
      documents: 'complete',
    },
  },
  // ... 66 more recipients would be here in production
];

// Dashboard metrics aggregation
export function getDashboardMetrics() {
  const deals = [
    { ...HEALTHCARE_DEAL, recipientCount: 45 },
    { ...MANUFACTURING_DEAL, recipientCount: 8 },
    { ...FINTECH_DEAL, recipientCount: 67 },
  ];
  
  return {
    activeDeals: 3,
    totalValueUnderManagement: deals.reduce((sum, d) => sum + d.purchasePrice, 0),
    totalRecipients: deals.reduce((sum, d) => sum + d.recipientCount, 0),
    discrepanciesCaught: 12,
    averageTimeToClose: 14, // days
    errorsPrevented: 8,
    deals,
  };
}

// Get all demo deals
export function getAllDemoDeals(): DemoDeal[] {
  return [HEALTHCARE_DEAL, MANUFACTURING_DEAL, FINTECH_DEAL];
}

// SAMPLE_DEALS object for easy access by key
import { APEX_DEAL, APEX_RECIPIENTS, APEX_DISCREPANCIES, APEX_DOCUMENTS, APEX_AUDIT_EVENTS } from './apexDeal';

export const SAMPLE_DEALS = {
  apex: {
    ...APEX_DEAL,
    dealValue: APEX_DEAL.purchasePrice,
    recipients: APEX_RECIPIENTS,
    discrepancies: APEX_DISCREPANCIES,
    documents: APEX_DOCUMENTS,
    auditEvents: APEX_AUDIT_EVENTS,
  },
  healthcare: {
    ...HEALTHCARE_DEAL,
    dealValue: HEALTHCARE_DEAL.purchasePrice,
    recipients: HEALTHCARE_RECIPIENTS,
    discrepancies: [],
    documents: [],
    auditEvents: [],
  },
  manufacturing: {
    ...MANUFACTURING_DEAL,
    dealValue: MANUFACTURING_DEAL.purchasePrice,
    recipients: MANUFACTURING_RECIPIENTS,
    discrepancies: [],
    documents: [],
    auditEvents: [],
  },
  fintech: {
    ...FINTECH_DEAL,
    dealValue: FINTECH_DEAL.purchasePrice,
    recipients: FINTECH_RECIPIENTS,
    discrepancies: [],
    documents: [],
    auditEvents: [],
  },
} as const;
