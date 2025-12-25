import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ABA Routing Number Validation using checksum algorithm
function validateABARoutingNumber(routingNumber: string): { valid: boolean; error?: string } {
  // Remove any non-digits
  const cleaned = routingNumber.replace(/\D/g, '');
  
  if (cleaned.length !== 9) {
    return { valid: false, error: 'Routing number must be exactly 9 digits' };
  }
  
  // Check that first two digits are valid Federal Reserve routing symbols
  const firstTwo = parseInt(cleaned.substring(0, 2));
  const validPrefixes = [
    ...Array.from({ length: 13 }, (_, i) => i), // 00-12
    21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32,
    61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 80
  ];
  
  if (!validPrefixes.includes(firstTwo)) {
    return { valid: false, error: 'Invalid Federal Reserve routing symbol' };
  }
  
  // ABA checksum algorithm: 3(d1 + d4 + d7) + 7(d2 + d5 + d8) + (d3 + d6 + d9) mod 10 = 0
  const digits = cleaned.split('').map(Number);
  const checksum = 
    3 * (digits[0] + digits[3] + digits[6]) +
    7 * (digits[1] + digits[4] + digits[7]) +
    (digits[2] + digits[5] + digits[8]);
  
  if (checksum % 10 !== 0) {
    return { valid: false, error: 'Invalid checksum - routing number may be incorrect' };
  }
  
  return { valid: true };
}

// SWIFT/BIC Code Validation
function validateSWIFT(swift: string): { valid: boolean; error?: string } {
  const cleaned = swift.replace(/\s/g, '').toUpperCase();
  
  // SWIFT codes are 8 or 11 characters
  if (cleaned.length !== 8 && cleaned.length !== 11) {
    return { valid: false, error: 'SWIFT code must be 8 or 11 characters' };
  }
  
  // First 4 characters: bank code (letters only)
  if (!/^[A-Z]{4}/.test(cleaned)) {
    return { valid: false, error: 'First 4 characters must be letters (bank code)' };
  }
  
  // Characters 5-6: country code (letters only)
  if (!/^[A-Z]{4}[A-Z]{2}/.test(cleaned)) {
    return { valid: false, error: 'Characters 5-6 must be letters (country code)' };
  }
  
  // Characters 7-8: location code (alphanumeric)
  if (!/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}/.test(cleaned)) {
    return { valid: false, error: 'Characters 7-8 must be alphanumeric (location code)' };
  }
  
  // Characters 9-11 (if present): branch code (alphanumeric)
  if (cleaned.length === 11 && !/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}[A-Z0-9]{3}$/.test(cleaned)) {
    return { valid: false, error: 'Characters 9-11 must be alphanumeric (branch code)' };
  }
  
  return { valid: true };
}

// IBAN Validation with checksum
function validateIBAN(iban: string): { valid: boolean; error?: string; country?: string } {
  const cleaned = iban.replace(/\s/g, '').toUpperCase();
  
  if (cleaned.length < 15 || cleaned.length > 34) {
    return { valid: false, error: 'IBAN must be between 15 and 34 characters' };
  }
  
  // Check country code format
  const countryCode = cleaned.substring(0, 2);
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    return { valid: false, error: 'Invalid country code' };
  }
  
  // Check digits (positions 3-4)
  const checkDigits = cleaned.substring(2, 4);
  if (!/^\d{2}$/.test(checkDigits)) {
    return { valid: false, error: 'Check digits must be numeric' };
  }
  
  // Rearrange: move first 4 chars to end
  const rearranged = cleaned.substring(4) + cleaned.substring(0, 4);
  
  // Convert letters to numbers (A=10, B=11, etc.)
  let numericString = '';
  for (const char of rearranged) {
    if (/[A-Z]/.test(char)) {
      numericString += (char.charCodeAt(0) - 55).toString();
    } else {
      numericString += char;
    }
  }
  
  // Perform mod 97 check
  let remainder = 0;
  for (let i = 0; i < numericString.length; i++) {
    remainder = (remainder * 10 + parseInt(numericString[i])) % 97;
  }
  
  if (remainder !== 1) {
    return { valid: false, error: 'Invalid IBAN checksum' };
  }
  
  return { valid: true, country: countryCode };
}

// Detect wire instruction changes (golden record comparison)
interface WireInstruction {
  bank_name: string;
  routing_number: string;
  account_number: string;
  swift_code?: string;
  account_holder_name: string;
}

function detectWireChanges(
  golden: WireInstruction,
  current: WireInstruction
): { hasChanges: boolean; changes: Array<{ field: string; old: string; new: string; severity: string }> } {
  const changes: Array<{ field: string; old: string; new: string; severity: string }> = [];
  
  // Account number change is CRITICAL
  if (golden.account_number !== current.account_number) {
    changes.push({
      field: 'account_number',
      old: `****${golden.account_number.slice(-4)}`,
      new: `****${current.account_number.slice(-4)}`,
      severity: 'critical'
    });
  }
  
  // Routing number change is CRITICAL
  if (golden.routing_number !== current.routing_number) {
    changes.push({
      field: 'routing_number',
      old: golden.routing_number,
      new: current.routing_number,
      severity: 'critical'
    });
  }
  
  // Bank name change is HIGH
  if (golden.bank_name.toLowerCase() !== current.bank_name.toLowerCase()) {
    changes.push({
      field: 'bank_name',
      old: golden.bank_name,
      new: current.bank_name,
      severity: 'high'
    });
  }
  
  // Account holder name change is HIGH
  if (golden.account_holder_name.toLowerCase() !== current.account_holder_name.toLowerCase()) {
    changes.push({
      field: 'account_holder_name',
      old: golden.account_holder_name,
      new: current.account_holder_name,
      severity: 'high'
    });
  }
  
  // SWIFT change is MEDIUM
  if (golden.swift_code !== current.swift_code) {
    changes.push({
      field: 'swift_code',
      old: golden.swift_code || 'N/A',
      new: current.swift_code || 'N/A',
      severity: 'medium'
    });
  }
  
  return { hasChanges: changes.length > 0, changes };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { action, ...params } = await req.json();

    switch (action) {
      case "validate_aba": {
        const { routing_number } = params;
        const result = validateABARoutingNumber(routing_number);
        
        // Log validation attempt
        await supabase.from('audit_log').insert({
          action_type: 'bank_validation',
          action_description: `ABA routing number validation: ${result.valid ? 'passed' : 'failed'}`,
          entity_type: 'bank_account',
          metadata: { routing_number: `****${routing_number.slice(-4)}`, result }
        });
        
        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      case "validate_swift": {
        const { swift_code } = params;
        const result = validateSWIFT(swift_code);
        
        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      case "validate_iban": {
        const { iban } = params;
        const result = validateIBAN(iban);
        
        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      case "detect_changes": {
        const { golden_record, current_submission } = params;
        const result = detectWireChanges(golden_record, current_submission);
        
        if (result.hasChanges) {
          const criticalChanges = result.changes.filter(c => c.severity === 'critical');
          
          // Log wire instruction change detection
          await supabase.from('audit_log').insert({
            action_type: 'wire_change_detected',
            action_description: `Wire instruction change detected: ${criticalChanges.length} critical, ${result.changes.length - criticalChanges.length} other`,
            entity_type: 'bank_account',
            metadata: { changes: result.changes }
          });
        }
        
        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      case "verify_bank_account": {
        const { party_id, bank_details, verification_method } = params;
        
        // Validate routing number
        const abaResult = validateABARoutingNumber(bank_details.routing_number);
        if (!abaResult.valid) {
          return new Response(JSON.stringify({ 
            verified: false, 
            error: abaResult.error,
            step: 'aba_validation'
          }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        
        // If international, validate SWIFT
        if (bank_details.swift_code) {
          const swiftResult = validateSWIFT(bank_details.swift_code);
          if (!swiftResult.valid) {
            return new Response(JSON.stringify({ 
              verified: false, 
              error: swiftResult.error,
              step: 'swift_validation'
            }), {
              headers: { ...corsHeaders, "Content-Type": "application/json" }
            });
          }
        }
        
        // Update bank account verification status
        const { error: updateError } = await supabase
          .from('bank_accounts')
          .update({
            is_verified: true,
            verified_at: new Date().toISOString(),
            verification_method: verification_method || 'manual'
          })
          .eq('party_id', party_id);
        
        if (updateError) {
          throw updateError;
        }
        
        // Log verification
        await supabase.from('audit_log').insert({
          action_type: 'bank_account_verified',
          action_description: `Bank account verified via ${verification_method || 'manual'} method`,
          entity_type: 'bank_account',
          entity_id: party_id,
          metadata: { 
            bank_name: bank_details.bank_name,
            routing_last4: bank_details.routing_number.slice(-4),
            verification_method 
          }
        });
        
        return new Response(JSON.stringify({ 
          verified: true,
          verification_method,
          verified_at: new Date().toISOString()
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      case "initiate_plaid_verification": {
        const { party_id, recipient_email } = params;
        
        // Create a Plaid link token request (mock for now, real implementation needs Plaid API key)
        const linkToken = `link-sandbox-${crypto.randomUUID()}`;
        
        // Store verification request
        const { data: remediation, error: remediationError } = await supabase
          .from('compliance_remediations')
          .insert({
            entity_type: 'bank_account',
            entity_id: party_id,
            remediation_type: 'plaid_verification',
            status: 'pending',
            action_data: { 
              link_token: linkToken,
              recipient_email,
              expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
            },
            expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
          })
          .select()
          .single();
        
        if (remediationError) throw remediationError;
        
        return new Response(JSON.stringify({ 
          success: true,
          link_token: linkToken,
          remediation_id: remediation.id,
          expires_at: remediation.expires_at
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      case "complete_plaid_verification": {
        const { remediation_id, public_token, account_id, account_data } = params;
        
        // In production, exchange public_token for access_token and verify account
        // For now, mark as verified
        
        const { data: remediation, error: getError } = await supabase
          .from('compliance_remediations')
          .select('*')
          .eq('id', remediation_id)
          .single();
        
        if (getError) throw getError;
        
        // Update remediation status
        await supabase
          .from('compliance_remediations')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString(),
            action_data: {
              ...remediation.action_data,
              account_id,
              verified_at: new Date().toISOString()
            }
          })
          .eq('id', remediation_id);
        
        // Update bank account as verified
        await supabase
          .from('bank_accounts')
          .update({
            is_verified: true,
            verified_at: new Date().toISOString(),
            verification_method: 'plaid'
          })
          .eq('party_id', remediation.entity_id);
        
        return new Response(JSON.stringify({ 
          success: true,
          verified: true,
          verification_method: 'plaid'
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      default:
        return new Response(JSON.stringify({ error: "Invalid action" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
    }
  } catch (error) {
    console.error("Banking verification error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});