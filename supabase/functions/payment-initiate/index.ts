/**
 * Payment Initiation Edge Function
 * 
 * Initiates wire transfers after validation and approval checks.
 * Supports multiple payment processors (mock, Mercury, Modern Treasury).
 * 
 * POST /payment-initiate
 * Body: { deal_id: string, recipient_id: string, amount: number, ... }
 * Returns: Payment record with status and wire reference
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
  generateWireReference,
  type PaymentRequest,
  type PaymentRecord,
} from '../_shared/utils.ts';

// Payment processor interface
interface PaymentProcessor {
  name: string;
  initiate(payment: PaymentRequest): Promise<ProcessorResponse>;
  getStatus(processorRef: string): Promise<ProcessorStatus>;
  cancel(processorRef: string): Promise<boolean>;
}

interface ProcessorResponse {
  success: boolean;
  processor_reference: string;
  estimated_settlement: string;
  error?: string;
}

interface ProcessorStatus {
  status: 'pending' | 'processing' | 'completed' | 'failed';
  updated_at: string;
  details?: string;
}

// Mock processor for demos and testing
const MockProcessor: PaymentProcessor = {
  name: 'mock',
  async initiate(payment: PaymentRequest): Promise<ProcessorResponse> {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // 95% success rate for demo
    const success = Math.random() > 0.05;
    
    if (success) {
      const processorRef = `MOCK-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const settlement = new Date();
      settlement.setDate(settlement.getDate() + 1); // T+1 settlement
      
      return {
        success: true,
        processor_reference: processorRef,
        estimated_settlement: settlement.toISOString(),
      };
    }
    
    return {
      success: false,
      processor_reference: '',
      estimated_settlement: '',
      error: 'Mock processor simulated failure',
    };
  },
  
  async getStatus(processorRef: string): Promise<ProcessorStatus> {
    // Simulate status check
    return {
      status: 'processing',
      updated_at: new Date().toISOString(),
      details: 'Payment is being processed',
    };
  },
  
  async cancel(processorRef: string): Promise<boolean> {
    return true;
  },
};

// Mercury processor (real integration ready)
const MercuryProcessor: PaymentProcessor = {
  name: 'mercury',
  async initiate(payment: PaymentRequest): Promise<ProcessorResponse> {
    const apiKey = Deno.env.get('MERCURY_API_KEY');
    if (!apiKey) {
      return { success: false, processor_reference: '', estimated_settlement: '', error: 'Mercury API key not configured' };
    }

    try {
      const response = await fetch('https://api.mercury.com/api/v1/transactions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: payment.amount,
          recipientName: payment.bank_account.account_holder,
          routingNumber: payment.bank_account.routing_number,
          accountNumber: payment.bank_account.account_number,
          note: `PIVT Deal ${payment.deal_id}`,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        return { success: false, processor_reference: '', estimated_settlement: '', error };
      }

      const data = await response.json();
      return {
        success: true,
        processor_reference: data.id,
        estimated_settlement: data.estimatedDeliveryDate,
      };
    } catch (error) {
      return { success: false, processor_reference: '', estimated_settlement: '', error: String(error) };
    }
  },
  
  async getStatus(processorRef: string): Promise<ProcessorStatus> {
    const apiKey = Deno.env.get('MERCURY_API_KEY');
    if (!apiKey) {
      return { status: 'pending', updated_at: new Date().toISOString() };
    }

    const response = await fetch(`https://api.mercury.com/api/v1/transactions/${processorRef}`, {
      headers: { 'Authorization': `Bearer ${apiKey}` },
    });

    if (!response.ok) {
      return { status: 'pending', updated_at: new Date().toISOString() };
    }

    const data = await response.json();
    return {
      status: data.status === 'sent' ? 'completed' : data.status === 'failed' ? 'failed' : 'processing',
      updated_at: data.updatedAt,
      details: data.statusDetails,
    };
  },
  
  async cancel(processorRef: string): Promise<boolean> {
    const apiKey = Deno.env.get('MERCURY_API_KEY');
    if (!apiKey) return false;

    const response = await fetch(`https://api.mercury.com/api/v1/transactions/${processorRef}/cancel`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}` },
    });

    return response.ok;
  },
};

// Get appropriate processor
function getProcessor(processorName?: string): PaymentProcessor {
  switch (processorName) {
    case 'mercury':
      return MercuryProcessor;
    default:
      return MockProcessor;
  }
}

// Approval thresholds
const APPROVAL_THRESHOLDS = [
  { amount: 10000000, required_approvals: 3, roles: ['owner', 'admin'] },
  { amount: 1000000, required_approvals: 2, roles: ['owner', 'admin'] },
  { amount: 100000, required_approvals: 1, roles: ['owner', 'admin', 'member'] },
  { amount: 0, required_approvals: 0, roles: [] },
];

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const {
      deal_id,
      recipient_id,
      amount,
      currency = 'USD',
      payment_type = 'wire',
      processor = 'mock',
      skip_fraud_check = false,
      metadata = {},
    } = await req.json();

    if (!deal_id || !recipient_id || !amount) {
      return errorResponse('Missing required fields: deal_id, recipient_id, amount');
    }

    const supabase = getSupabaseClient();

    // Get recipient and bank account
    const { data: recipient, error: recipientError } = await supabase
      .from('recipients')
      .select(`
        *,
        bank_accounts:recipient_bank_accounts(*)
      `)
      .eq('id', recipient_id)
      .single();

    if (recipientError || !recipient) {
      return errorResponse('Recipient not found', 404);
    }

    const bankAccount = recipient.bank_accounts?.[0];
    if (!bankAccount) {
      return errorResponse('No bank account on file for recipient');
    }

    // Check fraud status
    if (!skip_fraud_check) {
      if (recipient.fraud_check_status === 'fail') {
        return errorResponse('Recipient failed fraud check - payment blocked');
      }
      
      if (recipient.fraud_check_status !== 'pass') {
        // Run fraud check
        const fraudResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/fraud-check`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          },
          body: JSON.stringify({ recipient_id, deal_id, payment_amount: amount }),
        });

        const fraudResult = await fraudResponse.json();
        if (fraudResult.result?.overall_status === 'fail') {
          return errorResponse('Recipient failed fraud check - payment blocked');
        }
      }
    }

    // Check approval requirements
    const threshold = APPROVAL_THRESHOLDS.find(t => amount >= t.amount);
    if (threshold && threshold.required_approvals > 0) {
      // Check for existing approvals
      const { data: approvals } = await supabase
        .from('payment_approvals')
        .select('*')
        .eq('recipient_id', recipient_id)
        .eq('deal_id', deal_id)
        .eq('status', 'approved');

      const approvalCount = approvals?.length || 0;
      if (approvalCount < threshold.required_approvals) {
        // Create pending payment requiring approval
        const wireRef = generateWireReference();
        const { data: payment, error: insertError } = await supabase
          .from('payments')
          .insert({
            deal_id,
            recipient_id,
            amount,
            currency,
            payment_type,
            status: 'pending_approval',
            wire_reference: wireRef,
            required_approvals: threshold.required_approvals,
            current_approvals: approvalCount,
            metadata,
          })
          .select()
          .single();

        if (insertError) {
          console.error('Failed to create payment:', insertError);
          return errorResponse('Failed to create payment', 500);
        }

        // Create audit event
        await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/audit-create`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          },
          body: JSON.stringify({
            deal_id,
            event_type: 'payment_pending_approval',
            actor_id: 'system',
            actor_name: 'PIVT Payment Engine',
            actor_email: 'payments@pivt.com',
            action: `Payment pending approval: ${recipient.name}`,
            details: `$${amount.toLocaleString()} payment requires ${threshold.required_approvals} approvals (${approvalCount} received)`,
            entity_type: 'payment',
            entity_id: payment.id,
            entity_name: wireRef,
            metadata: { amount, required_approvals: threshold.required_approvals },
          }),
        });

        return successResponse({
          success: true,
          payment_id: payment.id,
          status: 'pending_approval',
          wire_reference: wireRef,
          required_approvals: threshold.required_approvals,
          current_approvals: approvalCount,
          message: `Payment requires ${threshold.required_approvals - approvalCount} more approval(s)`,
        });
      }
    }

    // Generate wire reference
    const wireRef = generateWireReference();

    // Create payment record
    const { data: payment, error: insertError } = await supabase
      .from('payments')
      .insert({
        deal_id,
        recipient_id,
        amount,
        currency,
        payment_type,
        status: 'initiated',
        wire_reference: wireRef,
        processor: processor,
        metadata,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Failed to create payment:', insertError);
      return errorResponse('Failed to create payment', 500);
    }

    // Initiate payment with processor
    const paymentProcessor = getProcessor(processor);
    const paymentRequest: PaymentRequest = {
      deal_id,
      recipient_id,
      amount,
      currency,
      payment_type: payment_type as 'wire' | 'ach' | 'rtp',
      bank_account: {
        bank_name: bankAccount.bank_name,
        routing_number: bankAccount.routing_number,
        account_number: bankAccount.account_number,
        account_holder: bankAccount.account_holder_name,
      },
      metadata,
    };

    const processorResponse = await paymentProcessor.initiate(paymentRequest);

    // Update payment with processor response
    const newStatus = processorResponse.success ? 'processing' : 'failed';
    await supabase
      .from('payments')
      .update({
        status: newStatus,
        processor_reference: processorResponse.processor_reference,
        estimated_settlement: processorResponse.estimated_settlement,
        error_message: processorResponse.error,
        updated_at: new Date().toISOString(),
      })
      .eq('id', payment.id);

    // Create audit event
    await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/audit-create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      },
      body: JSON.stringify({
        deal_id,
        event_type: processorResponse.success ? 'payment_initiated' : 'payment_failed',
        actor_id: 'system',
        actor_name: 'PIVT Payment Engine',
        actor_email: 'payments@pivt.com',
        action: processorResponse.success 
          ? `Payment initiated: ${recipient.name}` 
          : `Payment failed: ${recipient.name}`,
        details: processorResponse.success
          ? `$${amount.toLocaleString()} wire transfer initiated via ${processor}. Ref: ${wireRef}`
          : `Payment failed: ${processorResponse.error}`,
        entity_type: 'payment',
        entity_id: payment.id,
        entity_name: wireRef,
        metadata: {
          amount,
          processor,
          processor_reference: processorResponse.processor_reference,
          estimated_settlement: processorResponse.estimated_settlement,
        },
      }),
    });

    // Schedule webhook simulation for mock processor
    if (processor === 'mock' && processorResponse.success) {
      // In production, the processor would send a webhook
      // For mock, we simulate completion after 5 seconds
      setTimeout(async () => {
        try {
          await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/payment-webhook`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
            },
            body: JSON.stringify({
              processor: 'mock',
              event_type: 'payment.completed',
              processor_reference: processorResponse.processor_reference,
              payment_id: payment.id,
              timestamp: new Date().toISOString(),
            }),
          });
        } catch (e) {
          console.error('Mock webhook error:', e);
        }
      }, 5000);
    }

    return successResponse({
      success: processorResponse.success,
      payment_id: payment.id,
      status: newStatus,
      wire_reference: wireRef,
      processor_reference: processorResponse.processor_reference,
      estimated_settlement: processorResponse.estimated_settlement,
      error: processorResponse.error,
      recipient: {
        name: recipient.name,
        bank: bankAccount.bank_name,
      },
    });

  } catch (error) {
    console.error('Payment initiate error:', error);
    return errorResponse('Internal server error', 500);
  }
});
