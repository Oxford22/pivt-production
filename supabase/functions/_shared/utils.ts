/**
 * Shared Utilities for PIVT Supabase Edge Functions
 */

import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

// Types
export interface AuditEvent {
  id?: string;
  deal_id: string;
  event_type: string;
  actor_id: string;
  actor_name: string;
  actor_email: string;
  action: string;
  details: string;
  entity_type: string;
  entity_id: string;
  entity_name: string;
  metadata: Record<string, unknown>;
  sequence_number?: number;
  hash?: string;
  previous_hash?: string;
  created_at?: string;
}

export interface FraudCheckResult {
  recipient_id: string;
  deal_id: string;
  overall_status: 'pass' | 'review' | 'fail';
  risk_score: number;
  rules_evaluated: FraudRuleResult[];
  checked_at: string;
}

export interface FraudRuleResult {
  rule_id: string;
  rule_name: string;
  status: 'pass' | 'fail' | 'warning';
  score: number;
  details: string;
  data?: Record<string, unknown>;
}

export interface PaymentRequest {
  deal_id: string;
  recipient_id: string;
  amount: number;
  currency: string;
  payment_type: 'wire' | 'ach' | 'rtp';
  bank_account: {
    bank_name: string;
    routing_number: string;
    account_number: string;
    account_holder: string;
  };
  metadata?: Record<string, unknown>;
}

export interface PaymentRecord {
  id: string;
  deal_id: string;
  recipient_id: string;
  amount: number;
  currency: string;
  status: 'pending_approval' | 'approved' | 'initiated' | 'processing' | 'completed' | 'failed' | 'cancelled';
  wire_reference?: string;
  processor_reference?: string;
  estimated_settlement?: string;
  created_at: string;
  updated_at: string;
}

// Initialize Supabase client
export function getSupabaseClient(): SupabaseClient {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables');
  }
  
  return createClient(supabaseUrl, supabaseServiceKey);
}

// SHA-256 hash using Web Crypto API
export async function sha256(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Generate hash alias (for backward compatibility)
export const generateHash = sha256;

// Create canonical JSON (sorted keys, no whitespace)
export function canonicalJson(obj: unknown): string {
  return JSON.stringify(obj, Object.keys(obj as object).sort());
}

// Generate wire reference number
export function generateWireReference(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomUUID().split('-')[0].toUpperCase();
  return `PIVT-${timestamp}-${random}`;
}

// HMAC-SHA256 for webhook verification
export async function hmacSha256(key: string, data: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(key);
  const dataBuffer = encoder.encode(data);
  
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, dataBuffer);
  const hashArray = Array.from(new Uint8Array(signature));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Levenshtein distance for fuzzy name matching
export function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
}

// Normalize name for comparison
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Calculate name match score (0-1)
export function nameMatchScore(name1: string, name2: string): number {
  const n1 = normalizeName(name1);
  const n2 = normalizeName(name2);
  
  if (n1 === n2) return 1.0;
  
  const distance = levenshteinDistance(n1, n2);
  const maxLength = Math.max(n1.length, n2.length);
  
  if (maxLength === 0) return 1.0;
  
  return Math.max(0, 1 - (distance / maxLength));
}

// CORS headers for Edge Functions
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

// Standard error response
export function errorResponse(message: string, status: number = 400): Response {
  return new Response(
    JSON.stringify({ error: message }),
    {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  );
}

// Standard success response
export function successResponse(data: unknown, status: number = 200): Response {
  return new Response(
    JSON.stringify(data),
    {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  );
}

// Handle CORS preflight
export function handleCors(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }
  return null;
}
