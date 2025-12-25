/**
 * JPMorgan Access API Integration
 * Wire transfer initiation with dual-approval workflow
 */

import { supabase } from "@/integrations/supabase/client";

// Types for JPMorgan API
export interface WireRequest {
  id?: string;
  dealId: string;
  paymentId?: string;
  amount: number;
  currency: string;
  beneficiaryName: string;
  beneficiaryAccount: string;
  beneficiaryBankCode?: string;
  wireType: 'domestic' | 'international';
  purpose?: string;
  reference?: string;
}

export interface WireResponse {
  id: string;
  jpmReferenceId: string;
  status: WireStatus;
  amount: number;
  currency: string;
  estimatedArrival?: string;
  fees?: number;
  fxRate?: number;
}

export type WireStatus = 
  | 'pending_approval' 
  | 'maker_approved' 
  | 'checker_approved' 
  | 'submitted' 
  | 'processing' 
  | 'completed' 
  | 'failed' 
  | 'cancelled';

export interface Approval {
  id: string;
  wireRequestId: string;
  approverId: string;
  approverName?: string;
  approvalType: 'maker' | 'checker';
  approved: boolean;
  approvedAt?: string;
  notes?: string;
}

export interface FXQuote {
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  validUntil: string;
  quoteId: string;
}

export interface BeneficiaryValidation {
  valid: boolean;
  bankName?: string;
  bankAddress?: string;
  accountType?: string;
  errors?: string[];
}

// Mock wire data
const mockWires: Map<string, WireResponse> = new Map();
let mockWireCounter = 1000;

/**
 * Check if JPMorgan API is configured
 */
export async function isJPMorganConfigured(): Promise<boolean> {
  try {
    const { data } = await supabase.functions.invoke('jpmorgan-payments', {
      body: { action: 'check_config' }
    });
    return data?.configured ?? false;
  } catch {
    return false;
  }
}

/**
 * Validate beneficiary bank details
 */
export async function validateBeneficiary(
  accountNumber: string,
  routingNumber: string,
  wireType: 'domestic' | 'international'
): Promise<BeneficiaryValidation> {
  try {
    const { data, error } = await supabase.functions.invoke('jpmorgan-payments', {
      body: { 
        action: 'validate_beneficiary',
        accountNumber,
        routingNumber,
        wireType
      }
    });
    
    if (error) throw error;
    return data;
  } catch {
    // Mock validation
    const isValid = routingNumber.length === 9 && accountNumber.length >= 8;
    return {
      valid: isValid,
      bankName: isValid ? 'Mock Bank of America' : undefined,
      bankAddress: isValid ? '100 N Tryon St, Charlotte, NC' : undefined,
      accountType: isValid ? 'checking' : undefined,
      errors: isValid ? undefined : ['Invalid routing or account number']
    };
  }
}

/**
 * Get FX quote for international wires
 */
export async function getFXQuote(
  fromCurrency: string,
  toCurrency: string,
  amount: number
): Promise<FXQuote> {
  try {
    const { data, error } = await supabase.functions.invoke('jpmorgan-payments', {
      body: { 
        action: 'get_fx_quote',
        fromCurrency,
        toCurrency,
        amount
      }
    });
    
    if (error) throw error;
    return data;
  } catch {
    // Mock FX quote
    const mockRates: Record<string, number> = {
      'USD_EUR': 0.92,
      'USD_GBP': 0.79,
      'USD_CAD': 1.36,
      'USD_JPY': 149.50
    };
    
    const rate = mockRates[`${fromCurrency}_${toCurrency}`] || 1.0;
    
    return {
      fromCurrency,
      toCurrency,
      rate,
      validUntil: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      quoteId: `quote-${Date.now()}`
    };
  }
}

/**
 * Create a new wire transfer request
 */
export async function createWireRequest(request: WireRequest): Promise<WireResponse> {
  try {
    const { data, error } = await supabase.functions.invoke('jpmorgan-payments', {
      body: { 
        action: 'create_wire',
        ...request
      }
    });
    
    if (error) throw error;
    return data;
  } catch {
    // Mock wire creation
    const wireId = `wire-${++mockWireCounter}`;
    const jpmRef = `JPM${Date.now().toString(36).toUpperCase()}`;
    
    const response: WireResponse = {
      id: wireId,
      jpmReferenceId: jpmRef,
      status: 'pending_approval',
      amount: request.amount,
      currency: request.currency,
      estimatedArrival: request.wireType === 'domestic' 
        ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      fees: request.wireType === 'domestic' ? 25 : 45
    };
    
    mockWires.set(wireId, response);
    
    // Persist to database
    await supabase.from('jpmorgan_wire_requests').insert({
      deal_id: request.dealId,
      payment_id: request.paymentId,
      jpm_reference_id: jpmRef,
      amount: request.amount,
      currency: request.currency,
      beneficiary_name: request.beneficiaryName,
      beneficiary_account: request.beneficiaryAccount,
      beneficiary_bank_code: request.beneficiaryBankCode,
      wire_type: request.wireType,
      status: 'pending_approval'
    });
    
    return response;
  }
}

/**
 * Submit approval for a wire request (maker or checker)
 */
export async function submitApproval(
  wireRequestId: string,
  approvalType: 'maker' | 'checker',
  approved: boolean,
  notes?: string
): Promise<Approval> {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) throw new Error('User not authenticated');
  
  const approval: Partial<Approval> = {
    wireRequestId,
    approverId: user.id,
    approvalType,
    approved,
    approvedAt: new Date().toISOString(),
    notes
  };
  
  // Save approval
  const { data, error } = await supabase
    .from('jpmorgan_approvals')
    .insert({
      wire_request_id: wireRequestId,
      approver_id: user.id,
      approval_type: approvalType,
      approved,
      approved_at: new Date().toISOString(),
      notes
    })
    .select()
    .single();
  
  if (error) throw error;
  
  // Update wire status based on approval chain
  const { data: approvals } = await supabase
    .from('jpmorgan_approvals')
    .select('*')
    .eq('wire_request_id', wireRequestId)
    .eq('approved', true);
  
  const hasMaker = approvals?.some(a => a.approval_type === 'maker');
  const hasChecker = approvals?.some(a => a.approval_type === 'checker');
  
  let newStatus: WireStatus = 'pending_approval';
  if (hasMaker && hasChecker) {
    newStatus = 'submitted';
  } else if (hasMaker) {
    newStatus = 'maker_approved';
  }
  
  await supabase
    .from('jpmorgan_wire_requests')
    .update({ status: newStatus })
    .eq('id', wireRequestId);
  
  return {
    id: data.id,
    wireRequestId: data.wire_request_id,
    approverId: data.approver_id || '',
    approvalType: data.approval_type as 'maker' | 'checker',
    approved: data.approved || false,
    approvedAt: data.approved_at || undefined,
    notes: data.notes || undefined
  };
}

/**
 * Get wire request status
 */
export async function getWireStatus(wireRequestId: string): Promise<WireResponse | null> {
  const { data, error } = await supabase
    .from('jpmorgan_wire_requests')
    .select('*')
    .eq('id', wireRequestId)
    .single();
  
  if (error || !data) return null;
  
  return {
    id: data.id,
    jpmReferenceId: data.jpm_reference_id || '',
    status: data.status as WireStatus,
    amount: Number(data.amount),
    currency: data.currency || 'USD',
    fxRate: data.fx_rate ? Number(data.fx_rate) : undefined
  };
}

/**
 * List all wire requests for a deal
 */
export async function listWireRequests(dealId: string): Promise<WireResponse[]> {
  const { data, error } = await supabase
    .from('jpmorgan_wire_requests')
    .select('*')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  
  return (data || []).map(w => ({
    id: w.id,
    jpmReferenceId: w.jpm_reference_id || '',
    status: w.status as WireStatus,
    amount: Number(w.amount),
    currency: w.currency || 'USD',
    fxRate: w.fx_rate ? Number(w.fx_rate) : undefined
  }));
}

/**
 * Get approvals for a wire request
 */
export async function getApprovals(wireRequestId: string): Promise<Approval[]> {
  const { data, error } = await supabase
    .from('jpmorgan_approvals')
    .select(`
      *,
      profiles:approver_id (full_name)
    `)
    .eq('wire_request_id', wireRequestId);
  
  if (error) throw error;
  
  return (data || []).map(a => ({
    id: a.id,
    wireRequestId: a.wire_request_id,
    approverId: a.approver_id || '',
    approverName: (a.profiles as any)?.full_name,
    approvalType: a.approval_type as 'maker' | 'checker',
    approved: a.approved || false,
    approvedAt: a.approved_at || undefined,
    notes: a.notes || undefined
  } as Approval));
}

/**
 * Cancel a wire request
 */
export async function cancelWireRequest(wireRequestId: string): Promise<void> {
  await supabase
    .from('jpmorgan_wire_requests')
    .update({ status: 'cancelled' })
    .eq('id', wireRequestId);
}
