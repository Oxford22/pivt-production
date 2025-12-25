import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// W-8BEN-E Chapter 4 Status Types
type Chapter4Status = 
  | 'FFI_PARTICIPATING'
  | 'FFI_DEEMED_COMPLIANT'
  | 'PUBLICLY_TRADED_NFFE'
  | 'ACTIVE_NFFE'
  | 'PASSIVE_NFFE'
  | 'EXCEPTED_NFFE'
  | 'DIRECT_REPORTING_NFFE'
  | 'SPONSORED_FFI';

interface W8Questions {
  // Entity Classification
  isFinancialInstitution: boolean;
  isBankOrSimilar: boolean;
  isInsuranceCompany: boolean;
  isInvestmentFund: boolean;
  
  // NFFE Classification
  isPubliclyTraded: boolean;
  stockExchange?: string;
  
  // Passive Income Test
  passiveIncomePercentage: number; // 0-100
  passiveAssetPercentage: number; // 0-100
  
  // US Owner Questions (for Passive NFFE)
  hasSubstantialUSOwners: boolean;
  substantialUSOwners?: USOwner[];
  
  // Entity Details
  countryOfIncorporation: string;
  entityName: string;
  entityType: string;
  
  // Treaty Claims
  claimsTreatyBenefits: boolean;
  treatyCountry?: string;
  treatyArticle?: string;
  withholdingRate?: number;
}

interface USOwner {
  name: string;
  address: string;
  tin: string; // Tax ID
  ownershipPercentage: number;
}

interface WizardResult {
  chapter4Status: Chapter4Status;
  withholdingRate: number;
  requiresUBODisclosure: boolean;
  uboThreshold: number;
  formSections: string[];
  validationMessages: string[];
  riskLevel: 'low' | 'medium' | 'high';
  nextSteps: string[];
}

// Core decision tree logic
function determineChapter4Status(answers: W8Questions): WizardResult {
  const validationMessages: string[] = [];
  const formSections: string[] = ['Part I - Identification'];
  const nextSteps: string[] = [];
  
  // Step 1: Is it a Financial Institution (FFI)?
  if (answers.isFinancialInstitution || answers.isBankOrSimilar || 
      answers.isInsuranceCompany || answers.isInvestmentFund) {
    
    formSections.push('Part I, Line 5 - Chapter 4 Status (FFI)');
    formSections.push('Part IV - FFI Type');
    
    return {
      chapter4Status: 'FFI_PARTICIPATING',
      withholdingRate: 0, // Assuming GIIN provided
      requiresUBODisclosure: false,
      uboThreshold: 0,
      formSections,
      validationMessages: ['Entity classified as Financial Institution. GIIN required.'],
      riskLevel: 'medium',
      nextSteps: [
        'Provide Global Intermediary Identification Number (GIIN)',
        'Complete Part IV - Sponsored FFI or Certified Deemed-Compliant FFI',
        'Attach any required certifications'
      ]
    };
  }
  
  // Step 2: Is it publicly traded?
  if (answers.isPubliclyTraded) {
    if (!answers.stockExchange) {
      validationMessages.push('Stock exchange must be specified for publicly traded entities');
    }
    
    formSections.push('Part I, Line 5 - Chapter 4 Status (NFFE)');
    formSections.push('Part XXV - Active NFFE');
    
    return {
      chapter4Status: 'PUBLICLY_TRADED_NFFE',
      withholdingRate: 0,
      requiresUBODisclosure: false,
      uboThreshold: 0,
      formSections,
      validationMessages: validationMessages.length > 0 ? validationMessages : 
        ['Publicly traded entities qualify as Active NFFE'],
      riskLevel: 'low',
      nextSteps: [
        `Confirm stock exchange: ${answers.stockExchange || 'Required'}`,
        'No substantial US owner disclosure required'
      ]
    };
  }
  
  // Step 3: Passive Income Test (>50% from dividends, interest, rents, royalties, etc.)
  const isPassive = answers.passiveIncomePercentage > 50 || answers.passiveAssetPercentage > 50;
  
  if (isPassive) {
    formSections.push('Part I, Line 5 - Chapter 4 Status (Passive NFFE)');
    formSections.push('Part XXVI - Passive NFFE');
    formSections.push('Part XXIX - Substantial U.S. Owners');
    
    const result: WizardResult = {
      chapter4Status: 'PASSIVE_NFFE',
      withholdingRate: answers.hasSubstantialUSOwners ? 0 : 30, // 30% if US owners not disclosed
      requiresUBODisclosure: true,
      uboThreshold: 10, // 10% for Passive NFFE
      formSections,
      validationMessages: [
        'Entity classified as Passive NFFE based on income/asset test',
        'Must disclose all Substantial U.S. Owners (>10% ownership)'
      ],
      riskLevel: 'high',
      nextSteps: []
    };
    
    if (answers.hasSubstantialUSOwners) {
      if (!answers.substantialUSOwners || answers.substantialUSOwners.length === 0) {
        result.validationMessages.push('ERROR: Must provide details for all Substantial U.S. Owners');
        result.nextSteps.push('Complete Part XXIX with all US owner information');
      } else {
        // Validate each owner
        answers.substantialUSOwners.forEach((owner, idx) => {
          if (!owner.tin) {
            result.validationMessages.push(`Owner ${idx + 1}: TIN/SSN required`);
          }
          if (owner.ownershipPercentage < 10) {
            result.validationMessages.push(`Owner ${idx + 1}: Only owners with >10% need disclosure`);
          }
        });
        result.nextSteps.push('Verify all US owner TINs are valid');
      }
    } else {
      result.nextSteps.push('Certify no Substantial U.S. Owners exist');
      result.withholdingRate = 0; // No withholding if certified no US owners
    }
    
    return result;
  }
  
  // Step 4: Active NFFE (default for operating businesses)
  formSections.push('Part I, Line 5 - Chapter 4 Status (Active NFFE)');
  formSections.push('Part XXV - Active NFFE');
  
  return {
    chapter4Status: 'ACTIVE_NFFE',
    withholdingRate: 0,
    requiresUBODisclosure: false,
    uboThreshold: 25, // Standard 25% for non-passive
    formSections,
    validationMessages: ['Entity classified as Active NFFE - operating business'],
    riskLevel: 'low',
    nextSteps: [
      'Complete Part XXV certification',
      'No Substantial U.S. Owner disclosure required'
    ]
  };
}

// Generate form data hash for digital signature
async function generateFormHash(formData: Record<string, unknown>): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(JSON.stringify(formData, Object.keys(formData).sort()));
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const supabaseAnon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const { action, data } = body;

    switch (action) {
      case 'determine_status': {
        // Run decision tree
        const answers: W8Questions = data.answers;
        const result = determineChapter4Status(answers);
        
        console.log(`[tax-form-wizard] User ${user.id} determined status: ${result.chapter4Status}`);
        
        return new Response(
          JSON.stringify({ success: true, result }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'sign_form': {
        // Digital signature for tax form
        const { recipient_id, form_type, form_data, consent_checked } = data;
        
        if (!consent_checked) {
          return new Response(
            JSON.stringify({ error: 'Electronic signature consent required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Verify recipient belongs to user
        const { data: recipient } = await userClient
          .from('recipients')
          .select('id, user_id')
          .eq('id', recipient_id)
          .single();

        if (!recipient || recipient.user_id !== user.id) {
          return new Response(
            JSON.stringify({ error: 'Recipient not found or access denied' }),
            { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Generate form hash
        const formHash = await generateFormHash(form_data);
        
        // Get client info
        const clientIp = req.headers.get('x-forwarded-for') || 
                        req.headers.get('cf-connecting-ip') || 'unknown';
        const userAgent = req.headers.get('user-agent') || 'unknown';

        // Store signature
        const { data: signature, error: sigError } = await supabase
          .from('tax_form_signatures')
          .insert({
            recipient_id,
            form_type,
            form_data_hash: formHash,
            signature_timestamp: new Date().toISOString(),
            signer_ip_address: clientIp !== 'unknown' ? clientIp : '0.0.0.0',
            signer_user_agent: userAgent,
            consent_checkbox_checked: consent_checked
          })
          .select()
          .single();

        if (sigError) {
          console.error('[tax-form-wizard] Signature error:', sigError);
          return new Response(
            JSON.stringify({ error: 'Failed to store signature' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Update recipient tax status
        await supabase
          .from('recipients')
          .update({ 
            tax_status: 'submitted',
            w9_submitted_at: new Date().toISOString()
          })
          .eq('id', recipient_id);

        // Log to audit
        await supabase.from('audit_log').insert({
          user_id: user.id,
          action_type: 'tax_form_signed',
          action_description: `${form_type} signed electronically`,
          entity_type: 'tax_form_signature',
          entity_id: signature.id,
          metadata: {
            form_type,
            form_hash: formHash,
            ip_address: clientIp,
            recipient_id
          }
        });

        console.log(`[tax-form-wizard] ${form_type} signed for recipient ${recipient_id}`);

        return new Response(
          JSON.stringify({ 
            success: true, 
            signature_id: signature.id,
            form_hash: formHash,
            signed_at: signature.signature_timestamp
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'validate_w9': {
        // W-9 specific validation
        const { tin, name, entity_type, address } = data;
        const errors: string[] = [];
        
        // TIN format validation
        if (!tin) {
          errors.push('Tax Identification Number is required');
        } else if (entity_type === 'individual') {
          // SSN format: XXX-XX-XXXX
          const ssnRegex = /^\d{3}-?\d{2}-?\d{4}$/;
          if (!ssnRegex.test(tin.replace(/-/g, ''))) {
            errors.push('Invalid SSN format');
          }
        } else {
          // EIN format: XX-XXXXXXX
          const einRegex = /^\d{2}-?\d{7}$/;
          if (!einRegex.test(tin.replace(/-/g, ''))) {
            errors.push('Invalid EIN format');
          }
        }

        if (!name || name.length < 2) {
          errors.push('Legal name is required');
        }

        if (!address || !address.street || !address.city || !address.state || !address.zip) {
          errors.push('Complete address is required');
        }

        return new Response(
          JSON.stringify({ 
            valid: errors.length === 0, 
            errors 
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'store_ubo': {
        // Store Ultimate Beneficial Owner
        const { entity_recipient_id, ubo_data } = data;
        
        // Verify entity recipient exists and user has access
        const { data: entityRecipient } = await userClient
          .from('recipients')
          .select('id, deal_id, entity_type')
          .eq('id', entity_recipient_id)
          .single();

        if (!entityRecipient) {
          return new Response(
            JSON.stringify({ error: 'Entity recipient not found' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Create UBO as a linked recipient with parent reference
        const { data: uboRecipient, error: uboError } = await supabase
          .from('recipients')
          .insert({
            deal_id: entityRecipient.deal_id,
            name: ubo_data.name,
            email: ubo_data.email,
            entity_type: 'individual',
            ownership_percentage: ubo_data.ownership_percentage,
            kyc_status: 'pending',
            // Store parent entity reference in metadata or a new column
          })
          .select()
          .single();

        if (uboError) {
          console.error('[tax-form-wizard] UBO creation error:', uboError);
          return new Response(
            JSON.stringify({ error: 'Failed to create UBO record' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Log UBO creation
        await supabase.from('audit_log').insert({
          user_id: user.id,
          action_type: 'ubo_disclosed',
          action_description: `UBO ${ubo_data.name} disclosed for entity ${entity_recipient_id}`,
          entity_type: 'recipient',
          entity_id: uboRecipient.id,
          deal_id: entityRecipient.deal_id,
          metadata: {
            parent_entity_id: entity_recipient_id,
            ownership_percentage: ubo_data.ownership_percentage
          }
        });

        console.log(`[tax-form-wizard] UBO ${uboRecipient.id} created for entity ${entity_recipient_id}`);

        return new Response(
          JSON.stringify({ 
            success: true, 
            ubo_id: uboRecipient.id,
            verification_link: `/kyc/verify/${uboRecipient.id}` // For email invite
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

  } catch (error) {
    console.error('[tax-form-wizard] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
