/**
 * Demo Seed Edge Function
 * 
 * Creates a complete demo environment with realistic data.
 * - Creates demo deal with all metadata
 * - Creates 23 recipients with various verification statuses
 * - Pre-populates audit events showing deal history
 * - Sets realistic timestamps (deal started 2 weeks ago)
 * 
 * POST /demo-seed
 * Returns: { deal_id, message }
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
} from '../_shared/utils.ts';

// Demo deal configuration
const DEMO_DEAL = {
  name: 'Apex Technologies Acquisition',
  type: 'stock_purchase',
  description: 'Acquisition of Apex Technologies, Inc., a B2B SaaS company specializing in supply chain analytics',
  purchase_price: 75000000,
  escrow_amount: 7500000,
  net_disbursement: 64125000,
  phase: 'verification',
  status: 'needs_attention',
  readiness_score: 72,
  open_discrepancies_count: 4,
  total_financial_risk: 306000,
  estimated_delay_days: 2.5,
  is_demo: true,
  buyer_name: 'Growth Equity Partners VII, L.P.',
  buyer_counsel: 'Kirkland & Ellis LLP',
  seller_name: 'Apex Technologies, Inc.',
  seller_counsel: 'Cooley LLP',
};

// 23 recipients with various verification statuses
const DEMO_RECIPIENTS = [
  {
    legal_name: 'Michael Chen',
    entity_type: 'individual',
    role: 'Founder & CEO',
    ownership_percentage: 28.5,
    share_count: 2850000,
    gross_payment: 21375000,
    escrow_holdback: 2137500,
    tax_withholding: 5343750,
    net_payment: 13893750,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'JPMorgan Chase',
    account_holder: 'Michael Chen',
    routing_number: '021000021',
    account_number: '****4521',
    account_type: 'checking',
  },
  {
    legal_name: 'Sarah Johnson',
    entity_type: 'individual',
    role: 'Co-Founder & CTO',
    ownership_percentage: 22.0,
    share_count: 2200000,
    gross_payment: 16500000,
    escrow_holdback: 1650000,
    tax_withholding: 4125000,
    net_payment: 10725000,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'flagged', // Common name match
    documents_status: 'complete',
    bank_name: 'Bank of America',
    account_holder: 'Johnson Family Trust', // Intentional mismatch for discrepancy
    routing_number: '026009593',
    account_number: '****8832',
    account_type: 'checking',
  },
  {
    legal_name: 'David Kim',
    entity_type: 'individual',
    role: 'VP Engineering',
    ownership_percentage: 5.5,
    share_count: 550000,
    gross_payment: 4125000,
    escrow_holdback: 412500,
    tax_withholding: 1031250,
    net_payment: 2681250,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Wells Fargo',
    account_holder: 'David Kim',
    routing_number: '121042882',
    account_number: '****1156',
    account_type: 'checking',
  },
  {
    legal_name: 'Sequoia Capital Fund XIV',
    entity_type: 'partnership',
    role: 'Series A Lead',
    ownership_percentage: 15.0,
    share_count: 1500000,
    gross_payment: 11250000,
    escrow_holdback: 1125000,
    tax_withholding: 0,
    net_payment: 10125000,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Silicon Valley Bank',
    account_holder: 'Sequoia Capital Fund XIV, L.P.',
    routing_number: '121140399',
    account_number: '****7743',
    account_type: 'checking',
  },
  {
    legal_name: 'Jennifer Martinez',
    entity_type: 'individual',
    role: 'VP Product',
    ownership_percentage: 3.2,
    share_count: 320000,
    gross_payment: 2400000,
    escrow_holdback: 240000,
    tax_withholding: 600000,
    net_payment: 1560000,
    kyc_status: 'pending', // Pending KYC
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'partial',
    bank_name: 'Chase',
    account_holder: 'Jennifer Martinez',
    routing_number: '021000021',
    account_number: '****2298',
    account_type: 'checking',
  },
  {
    legal_name: 'Robert Thompson',
    entity_type: 'individual',
    role: 'VP Sales',
    ownership_percentage: 2.8,
    share_count: 280000,
    gross_payment: 2100000,
    escrow_holdback: 210000,
    tax_withholding: 525000,
    net_payment: 1365000,
    kyc_status: 'verified',
    bank_status: 'pending', // Bank verification pending
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'US Bank',
    account_holder: 'Robert Thompson',
    routing_number: '091000019',
    account_number: '****5567',
    account_type: 'checking',
  },
  {
    legal_name: 'Emily Watson',
    entity_type: 'individual',
    role: 'VP Marketing',
    ownership_percentage: 2.5,
    share_count: 250000,
    gross_payment: 1875000,
    escrow_holdback: 187500,
    tax_withholding: 468750,
    net_payment: 1218750,
    kyc_status: 'pending', // Pending KYC
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'partial',
    bank_name: 'Citibank',
    account_holder: 'Emily Watson',
    routing_number: '021000089',
    account_number: '****3341',
    account_type: 'checking',
  },
  {
    legal_name: 'Acme Ventures II, LP',
    entity_type: 'partnership',
    role: 'Series B Investor',
    ownership_percentage: 8.0,
    share_count: 800000,
    gross_payment: 6000000,
    escrow_holdback: 600000,
    tax_withholding: 0,
    net_payment: 5400000,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'First Republic',
    account_holder: 'Acme Ventures II, LP',
    routing_number: '321081669',
    account_number: '****9912',
    account_type: 'checking',
  },
  {
    legal_name: 'James Wilson',
    entity_type: 'individual',
    role: 'Board Member',
    ownership_percentage: 1.5,
    share_count: 150000,
    gross_payment: 1125000,
    escrow_holdback: 112500,
    tax_withholding: 281250,
    net_payment: 731250,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'PNC Bank',
    account_holder: 'James Wilson',
    routing_number: '043000096',
    account_number: '****6678',
    account_type: 'checking',
  },
  {
    legal_name: 'Lisa Anderson',
    entity_type: 'individual',
    role: 'Director of Engineering',
    ownership_percentage: 1.2,
    share_count: 120000,
    gross_payment: 900000,
    escrow_holdback: 90000,
    tax_withholding: 225000,
    net_payment: 585000,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'TD Bank',
    account_holder: 'Lisa Anderson',
    routing_number: '031101279',
    account_number: '****4423',
    account_type: 'checking',
  },
  {
    legal_name: 'Mark Davis',
    entity_type: 'individual',
    role: 'Senior Engineer',
    ownership_percentage: 0.8,
    share_count: 80000,
    gross_payment: 600000,
    escrow_holdback: 60000,
    tax_withholding: 150000,
    net_payment: 390000,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Capital One',
    account_holder: 'Mark Davis',
    routing_number: '056073502',
    account_number: '****7789',
    account_type: 'checking',
  },
  {
    legal_name: 'Rachel Green',
    entity_type: 'individual',
    role: 'Senior Designer',
    ownership_percentage: 0.6,
    share_count: 60000,
    gross_payment: 450000,
    escrow_holdback: 45000,
    tax_withholding: 112500,
    net_payment: 292500,
    kyc_status: 'pending', // Pending KYC
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'partial',
    bank_name: 'Ally Bank',
    account_holder: 'Rachel Green',
    routing_number: '124003116',
    account_number: '****8856',
    account_type: 'checking',
  },
  {
    legal_name: 'Thomas Brown',
    entity_type: 'individual',
    role: 'Engineering Manager',
    ownership_percentage: 0.9,
    share_count: 90000,
    gross_payment: 675000,
    escrow_holdback: 67500,
    tax_withholding: 168750,
    net_payment: 438750,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Schwab Bank',
    account_holder: 'Thomas Brown',
    routing_number: '121202211',
    account_number: '****1123',
    account_type: 'checking',
  },
  {
    legal_name: 'Acme Holdings LLC',
    entity_type: 'llc',
    role: 'Early Investor',
    ownership_percentage: 2.0,
    share_count: 200000,
    gross_payment: 1500000,
    escrow_holdback: 150000,
    tax_withholding: 0,
    net_payment: 1350000,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Bank of the West',
    account_holder: 'Acme Holdings LLC',
    routing_number: '121100782',
    account_number: '****5534',
    account_type: 'checking',
  },
  {
    legal_name: 'Patricia Miller',
    entity_type: 'individual',
    role: 'Product Manager',
    ownership_percentage: 0.5,
    share_count: 50000,
    gross_payment: 375000,
    escrow_holdback: 37500,
    tax_withholding: 93750,
    net_payment: 243750,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Huntington Bank',
    account_holder: 'Patricia Miller',
    routing_number: '044000024',
    account_number: '****6645',
    account_type: 'checking',
  },
  {
    legal_name: 'Christopher Lee',
    entity_type: 'individual',
    role: 'DevOps Lead',
    ownership_percentage: 0.4,
    share_count: 40000,
    gross_payment: 300000,
    escrow_holdback: 30000,
    tax_withholding: 75000,
    net_payment: 195000,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Fifth Third Bank',
    account_holder: 'Christopher Lee',
    routing_number: '042000314',
    account_number: '****7756',
    account_type: 'checking',
  },
  {
    legal_name: 'Nancy Taylor',
    entity_type: 'individual',
    role: 'HR Director',
    ownership_percentage: 0.3,
    share_count: 30000,
    gross_payment: 225000,
    escrow_holdback: 22500,
    tax_withholding: 56250,
    net_payment: 146250,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Regions Bank',
    account_holder: 'Nancy Taylor',
    routing_number: '062005690',
    account_number: '****8867',
    account_type: 'checking',
  },
  {
    legal_name: 'Daniel Harris',
    entity_type: 'individual',
    role: 'Senior Engineer',
    ownership_percentage: 0.35,
    share_count: 35000,
    gross_payment: 262500,
    escrow_holdback: 26250,
    tax_withholding: 65625,
    net_payment: 170625,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'KeyBank',
    account_holder: 'Daniel Harris',
    routing_number: '041001039',
    account_number: '****9978',
    account_type: 'checking',
  },
  {
    legal_name: 'Michelle Clark',
    entity_type: 'individual',
    role: 'Data Scientist',
    ownership_percentage: 0.25,
    share_count: 25000,
    gross_payment: 187500,
    escrow_holdback: 18750,
    tax_withholding: 46875,
    net_payment: 121875,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'M&T Bank',
    account_holder: 'Michelle Clark',
    routing_number: '022000046',
    account_number: '****1089',
    account_type: 'checking',
  },
  {
    legal_name: 'Steven White',
    entity_type: 'individual',
    role: 'QA Lead',
    ownership_percentage: 0.2,
    share_count: 20000,
    gross_payment: 150000,
    escrow_holdback: 15000,
    tax_withholding: 37500,
    net_payment: 97500,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Comerica Bank',
    account_holder: 'Steven White',
    routing_number: '072000096',
    account_number: '****2190',
    account_type: 'checking',
  },
  {
    legal_name: 'Angela Moore',
    entity_type: 'individual',
    role: 'UX Designer',
    ownership_percentage: 0.15,
    share_count: 15000,
    gross_payment: 112500,
    escrow_holdback: 11250,
    tax_withholding: 28125,
    net_payment: 73125,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Zions Bank',
    account_holder: 'Angela Moore',
    routing_number: '124000054',
    account_number: '****3201',
    account_type: 'checking',
  },
  {
    legal_name: 'Kevin Jackson',
    entity_type: 'individual',
    role: 'Backend Engineer',
    ownership_percentage: 0.18,
    share_count: 18000,
    gross_payment: 135000,
    escrow_holdback: 13500,
    tax_withholding: 33750,
    net_payment: 87750,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'BMO Harris',
    account_holder: 'Kevin Jackson',
    routing_number: '071000288',
    account_number: '****4312',
    account_type: 'checking',
  },
  {
    legal_name: 'Laura Martin',
    entity_type: 'individual',
    role: 'Frontend Engineer',
    ownership_percentage: 0.12,
    share_count: 12000,
    gross_payment: 90000,
    escrow_holdback: 9000,
    tax_withholding: 22500,
    net_payment: 58500,
    kyc_status: 'verified',
    bank_status: 'verified',
    sanctions_status: 'clear',
    documents_status: 'complete',
    bank_name: 'Webster Bank',
    account_holder: 'Laura Martin',
    routing_number: '211170114',
    account_number: '****5423',
    account_type: 'checking',
  },
];

// Pre-populated discrepancies (4 intentional)
const DEMO_DISCREPANCIES = [
  {
    type: 'name_mismatch',
    severity: 'critical',
    description: 'Name mismatch: "Michael Chen" in cap table vs "Mike Chen" in payout schedule',
    impact: 'Wire transfer will be rejected by receiving bank due to beneficiary name mismatch',
    source1_document_type: 'cap_table',
    source1_field: 'shareholder_name',
    source1_value: 'Michael Chen',
    source2_document_type: 'payout_schedule',
    source2_field: 'recipient_name',
    source2_value: 'Mike Chen',
    financial_impact: 13893750,
    status: 'open',
  },
  {
    type: 'amount_variance',
    severity: 'critical',
    description: 'Amount discrepancy: $2,340,000 in cap table vs $2,034,000 in payout schedule (transposition error)',
    impact: 'Recipient would receive $306,000 less than entitled amount, potential legal liability',
    source1_document_type: 'cap_table',
    source1_field: 'payment_amount',
    source1_value: '$2,340,000',
    source2_document_type: 'payout_schedule',
    source2_field: 'gross_amount',
    source2_value: '$2,034,000',
    financial_impact: 306000,
    status: 'open',
  },
  {
    type: 'missing_recipient',
    severity: 'high',
    description: 'Recipient "Acme Holdings LLC" appears in cap table but missing from payout schedule',
    impact: 'Shareholder will not receive payment, deal cannot close without resolution',
    source1_document_type: 'cap_table',
    source1_field: 'shareholder',
    source1_value: 'Acme Holdings LLC (2.0%, $1,500,000)',
    source2_document_type: 'payout_schedule',
    source2_field: 'recipient',
    source2_value: '(not found)',
    financial_impact: 1500000,
    status: 'open',
  },
  {
    type: 'bank_mismatch',
    severity: 'high',
    description: 'Bank account holder mismatch: KYC shows "Sarah Johnson" but wire instructions show "Johnson Family Trust"',
    impact: 'Wire may be rejected or flagged for fraud review, requires verification of trust ownership',
    source1_document_type: 'kyc_verification',
    source1_field: 'verified_name',
    source1_value: 'Sarah Johnson',
    source2_document_type: 'wire_instructions',
    source2_field: 'account_holder',
    source2_value: 'Johnson Family Trust',
    financial_impact: 10725000,
    status: 'open',
  },
];

// Audit events showing deal history (started 2 weeks ago)
function generateAuditEvents(dealId: string, recipientIds: string[]) {
  const now = new Date();
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  
  const events = [
    {
      deal_id: dealId,
      event_type: 'deal_created',
      actor_id: 'user_demo_admin',
      actor_name: 'Sarah Chen',
      actor_email: 'sarah.chen@lawfirm.com',
      description: 'Deal created: Apex Technologies Acquisition',
      metadata: { purchase_price: 75000000, buyer: 'Growth Equity Partners VII, L.P.' },
      created_at: new Date(twoWeeksAgo.getTime()).toISOString(),
      is_demo: true,
    },
    {
      deal_id: dealId,
      event_type: 'document_uploaded',
      actor_id: 'user_demo_admin',
      actor_name: 'Sarah Chen',
      actor_email: 'sarah.chen@lawfirm.com',
      description: 'Document uploaded: Apex_Technologies_Cap_Table.xlsx',
      metadata: { document_type: 'cap_table', file_size: 245000 },
      created_at: new Date(twoWeeksAgo.getTime() + 2 * 60 * 60 * 1000).toISOString(),
      is_demo: true,
    },
    {
      deal_id: dealId,
      event_type: 'recipients_extracted',
      actor_id: 'system',
      actor_name: 'PIVT System',
      actor_email: 'system@pivt.com',
      description: 'Extracted 23 recipients from cap table',
      metadata: { recipient_count: 23, confidence: 0.94 },
      created_at: new Date(twoWeeksAgo.getTime() + 2 * 60 * 60 * 1000 + 45000).toISOString(),
      is_demo: true,
    },
    {
      deal_id: dealId,
      event_type: 'kyc_batch_initiated',
      actor_id: 'user_demo_admin',
      actor_name: 'Sarah Chen',
      actor_email: 'sarah.chen@lawfirm.com',
      description: 'KYC verification initiated for 23 recipients',
      metadata: { provider: 'persona', batch_size: 23 },
      created_at: new Date(twoWeeksAgo.getTime() + 24 * 60 * 60 * 1000).toISOString(),
      is_demo: true,
    },
    {
      deal_id: dealId,
      event_type: 'kyc_completed',
      actor_id: 'system',
      actor_name: 'PIVT System',
      actor_email: 'system@pivt.com',
      description: 'KYC verification completed: 18 verified, 3 pending, 1 flagged',
      metadata: { verified: 18, pending: 3, flagged: 1 },
      created_at: new Date(twoWeeksAgo.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      is_demo: true,
    },
    {
      deal_id: dealId,
      event_type: 'document_uploaded',
      actor_id: 'user_demo_paralegal',
      actor_name: 'Mike Rodriguez',
      actor_email: 'mike.rodriguez@lawfirm.com',
      description: 'Document uploaded: Apex_Payout_Schedule.pdf',
      metadata: { document_type: 'payout_schedule', file_size: 189000 },
      created_at: new Date(twoWeeksAgo.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      is_demo: true,
    },
    {
      deal_id: dealId,
      event_type: 'discrepancies_detected',
      actor_id: 'system',
      actor_name: 'PIVT System',
      actor_email: 'system@pivt.com',
      description: 'Cross-validation detected 4 discrepancies requiring review',
      metadata: { critical: 2, high: 2, medium: 0, low: 0 },
      created_at: new Date(twoWeeksAgo.getTime() + 5 * 24 * 60 * 60 * 1000 + 60000).toISOString(),
      is_demo: true,
    },
    {
      deal_id: dealId,
      event_type: 'sanctions_flag',
      actor_id: 'system',
      actor_name: 'PIVT System',
      actor_email: 'system@pivt.com',
      description: 'Sanctions screening flagged: Sarah Johnson (common name match)',
      metadata: { recipient_name: 'Sarah Johnson', match_type: 'common_name', list: 'OFAC SDN' },
      created_at: new Date(twoWeeksAgo.getTime() + 6 * 24 * 60 * 60 * 1000).toISOString(),
      is_demo: true,
    },
  ];

  return events;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const supabase = getSupabaseClient();
    const startTime = Date.now();

    // 1. Create the demo deal
    const dealId = `demo_deal_${Date.now()}`;
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

    const { error: dealError } = await supabase
      .from('deals')
      .insert({
        id: dealId,
        ...DEMO_DEAL,
        created_at: twoWeeksAgo.toISOString(),
        updated_at: new Date().toISOString(),
      });

    if (dealError) {
      console.error('Failed to create deal:', dealError);
      return errorResponse('Failed to create demo deal', 500);
    }

    // 2. Create recipients
    const recipientIds: string[] = [];
    for (let i = 0; i < DEMO_RECIPIENTS.length; i++) {
      const recipient = DEMO_RECIPIENTS[i];
      const recipientId = `demo_recipient_${Date.now()}_${i}`;
      recipientIds.push(recipientId);

      const { error: recipientError } = await supabase
        .from('recipients')
        .insert({
          id: recipientId,
          deal_id: dealId,
          ...recipient,
          is_demo: true,
          created_at: new Date(twoWeeksAgo.getTime() + 2 * 60 * 60 * 1000).toISOString(),
        });

      if (recipientError) {
        console.error('Failed to create recipient:', recipientError);
      }
    }

    // 3. Create discrepancies
    for (const discrepancy of DEMO_DISCREPANCIES) {
      const { error: discrepancyError } = await supabase
        .from('discrepancies')
        .insert({
          id: `demo_discrepancy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          deal_id: dealId,
          ...discrepancy,
          is_demo: true,
          created_at: new Date(twoWeeksAgo.getTime() + 5 * 24 * 60 * 60 * 1000 + 60000).toISOString(),
        });

      if (discrepancyError) {
        console.error('Failed to create discrepancy:', discrepancyError);
      }
    }

    // 4. Create audit events
    const auditEvents = generateAuditEvents(dealId, recipientIds);
    for (const event of auditEvents) {
      const { error: auditError } = await supabase
        .from('audit_log')
        .insert({
          id: `demo_audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          ...event,
        });

      if (auditError) {
        console.error('Failed to create audit event:', auditError);
      }
    }

    const elapsed = Date.now() - startTime;

    return successResponse({
      success: true,
      deal_id: dealId,
      message: `Demo environment created successfully in ${elapsed}ms`,
      summary: {
        recipients: DEMO_RECIPIENTS.length,
        discrepancies: DEMO_DISCREPANCIES.length,
        audit_events: auditEvents.length,
        verification_status: {
          fully_verified: 18,
          pending_kyc: 3,
          pending_bank: 1,
          sanctions_flagged: 1,
        },
      },
    });

  } catch (error) {
    console.error('Demo seed error:', error);
    return errorResponse('Internal server error', 500);
  }
});
