/**
 * Borrowing Base Calculate Edge Function
 * 
 * Calculates borrowing base availability for asset-based lending facilities.
 * Processes AR aging, inventory schedules, and applies eligibility criteria.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CalculationRequest {
  credit_agreement_id: string;
  calculation_date: string;
  ar_data?: ARData;
  inventory_data?: InventoryData;
  document_id?: string;
}

interface ARData {
  gross_ar: number;
  aging: {
    current: number;
    days_1_30: number;
    days_31_60: number;
    days_61_90: number;
    over_90_days: number;
  };
  concentration: {
    customer_name: string;
    amount: number;
    percentage: number;
  }[];
  ineligibles: {
    intercompany: number;
    foreign: number;
    government: number;
    contra: number;
    other: number;
  };
}

interface InventoryData {
  gross_inventory: number;
  by_category: {
    raw_materials: number;
    work_in_progress: number;
    finished_goods: number;
  };
  ineligibles: {
    slow_moving: number;
    obsolete: number;
    consignment: number;
    in_transit: number;
    other: number;
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { 
      credit_agreement_id, 
      calculation_date,
      ar_data,
      inventory_data,
      document_id,
    }: CalculationRequest = await req.json();

    if (!credit_agreement_id || !calculation_date) {
      return new Response(
        JSON.stringify({ error: 'credit_agreement_id and calculation_date are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get credit agreement and borrowing base terms
    const { data: creditAgreement } = await supabase
      .from('credit_agreements')
      .select('*')
      .eq('id', credit_agreement_id)
      .single();

    if (!creditAgreement) {
      return new Response(
        JSON.stringify({ error: 'Credit agreement not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const bbTerms = creditAgreement.extracted_terms?.borrowing_base_terms || {
      ar_advance_rate: 85,
      inventory_advance_rate: 50,
      concentration_limits: { single_customer: 20, top_5_customers: 50 },
    };

    // Use provided data or generate mock data
    const arInput = ar_data || generateMockARData();
    const invInput = inventory_data || generateMockInventoryData();

    // Calculate AR eligibility
    const arCalc = calculateARAvailability(arInput, bbTerms);
    
    // Calculate Inventory eligibility
    const invCalc = calculateInventoryAvailability(invInput, bbTerms);

    // Calculate totals
    const grossAvailability = arCalc.ar_availability + invCalc.inventory_availability;
    const reserves = calculateReserves(arCalc, invCalc, bbTerms);
    const netAvailability = grossAvailability - reserves;
    const currentOutstanding = creditAgreement.current_outstanding || 0;
    const excessAvailability = netAvailability - currentOutstanding;

    // Insert borrowing base calculation
    const { data: bbCalc, error: insertError } = await supabase
      .from('borrowing_base_calculations')
      .insert({
        credit_agreement_id,
        calculation_date,
        // AR
        gross_ar: arInput.gross_ar,
        ineligible_ar_over_90_days: arInput.aging.over_90_days,
        ineligible_ar_concentration: arCalc.concentration_excess,
        ineligible_ar_intercompany: arInput.ineligibles.intercompany,
        ineligible_ar_foreign: arInput.ineligibles.foreign,
        ineligible_ar_government: arInput.ineligibles.government,
        ineligible_ar_other: arInput.ineligibles.contra + arInput.ineligibles.other,
        eligible_ar: arCalc.eligible_ar,
        ar_advance_rate: bbTerms.ar_advance_rate,
        ar_availability: arCalc.ar_availability,
        // Inventory
        gross_inventory: invInput.gross_inventory,
        ineligible_inventory_slow_moving: invInput.ineligibles.slow_moving,
        ineligible_inventory_wip: invInput.by_category.work_in_progress,
        ineligible_inventory_obsolete: invInput.ineligibles.obsolete,
        ineligible_inventory_other: invInput.ineligibles.consignment + invInput.ineligibles.in_transit + invInput.ineligibles.other,
        eligible_inventory: invCalc.eligible_inventory,
        inventory_advance_rate: bbTerms.inventory_advance_rate,
        inventory_availability: invCalc.inventory_availability,
        // Totals
        gross_availability: grossAvailability,
        reserves,
        net_availability: netAvailability,
        current_outstanding: currentOutstanding,
        excess_availability: excessAvailability,
        // Details
        calculation_details: {
          ar_calculation: arCalc,
          inventory_calculation: invCalc,
          reserves_breakdown: {
            rent_reserve: reserves * 0.3,
            dilution_reserve: reserves * 0.5,
            other_reserves: reserves * 0.2,
          },
        },
        ar_aging_data: arInput.aging,
        inventory_data: invInput.by_category,
        concentration_analysis: arInput.concentration,
        document_id,
        certified_by: 'System',
        certified_at: new Date().toISOString(),
        is_demo: true,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    // Check for availability issues
    const alerts: any[] = [];

    if (excessAvailability < 0) {
      alerts.push({
        credit_agreement_id,
        alert_type: 'borrowing_base_breach',
        severity: 'critical',
        title: 'Borrowing Base Deficiency',
        description: `Current outstanding ($${currentOutstanding.toLocaleString()}) exceeds borrowing base availability ($${netAvailability.toLocaleString()}) by $${Math.abs(excessAvailability).toLocaleString()}`,
        related_entity_type: 'borrowing_base_calculation',
        related_entity_id: bbCalc.id,
        is_demo: true,
      });
    } else if (excessAvailability < netAvailability * 0.15) {
      alerts.push({
        credit_agreement_id,
        alert_type: 'availability_warning',
        severity: 'high',
        title: 'Low Availability Warning',
        description: `Excess availability ($${excessAvailability.toLocaleString()}) is below 15% of net availability`,
        related_entity_type: 'borrowing_base_calculation',
        related_entity_id: bbCalc.id,
        is_demo: true,
      });
    }

    if (alerts.length > 0) {
      await supabase.from('credit_alerts').insert(alerts);
    }

    // Create audit log
    await supabase.from('audit_log').insert({
      deal_id: creditAgreement.deal_id,
      event_type: 'borrowing_base_calculated',
      action: 'calculate',
      details: {
        credit_agreement_id,
        calculation_id: bbCalc.id,
        calculation_date,
        gross_ar: arInput.gross_ar,
        eligible_ar: arCalc.eligible_ar,
        gross_inventory: invInput.gross_inventory,
        eligible_inventory: invCalc.eligible_inventory,
        net_availability: netAvailability,
        excess_availability: excessAvailability,
      },
      is_demo: true,
    });

    return new Response(
      JSON.stringify({
        success: true,
        calculation_id: bbCalc.id,
        summary: {
          calculation_date,
          gross_ar: arInput.gross_ar,
          eligible_ar: arCalc.eligible_ar,
          ar_availability: arCalc.ar_availability,
          gross_inventory: invInput.gross_inventory,
          eligible_inventory: invCalc.eligible_inventory,
          inventory_availability: invCalc.inventory_availability,
          gross_availability: grossAvailability,
          reserves,
          net_availability: netAvailability,
          current_outstanding: currentOutstanding,
          excess_availability: excessAvailability,
          utilization_percentage: netAvailability > 0 
            ? ((currentOutstanding / netAvailability) * 100).toFixed(1)
            : 0,
        },
        alerts_created: alerts.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Borrowing base calculation error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function calculateARAvailability(arData: ARData, terms: any) {
  const grossAR = arData.gross_ar;
  
  // Calculate ineligibles
  const over90Ineligible = arData.aging.over_90_days;
  const intercompanyIneligible = arData.ineligibles.intercompany;
  const foreignIneligible = arData.ineligibles.foreign;
  const governmentIneligible = arData.ineligibles.government;
  const contraIneligible = arData.ineligibles.contra;
  const otherIneligible = arData.ineligibles.other;

  // Calculate concentration excess
  const concentrationLimit = terms.concentration_limits?.single_customer || 20;
  let concentrationExcess = 0;
  for (const customer of arData.concentration) {
    if (customer.percentage > concentrationLimit) {
      concentrationExcess += customer.amount * ((customer.percentage - concentrationLimit) / 100);
    }
  }

  const totalIneligible = 
    over90Ineligible + 
    intercompanyIneligible + 
    foreignIneligible + 
    governmentIneligible + 
    contraIneligible + 
    otherIneligible +
    concentrationExcess;

  const eligibleAR = Math.max(0, grossAR - totalIneligible);
  const advanceRate = (terms.ar_advance_rate || 85) / 100;
  const arAvailability = eligibleAR * advanceRate;

  return {
    gross_ar: grossAR,
    total_ineligible: totalIneligible,
    concentration_excess: concentrationExcess,
    eligible_ar: eligibleAR,
    advance_rate: advanceRate,
    ar_availability: arAvailability,
  };
}

function calculateInventoryAvailability(invData: InventoryData, terms: any) {
  const grossInventory = invData.gross_inventory;
  
  // WIP is typically ineligible
  const wipIneligible = invData.by_category.work_in_progress;
  const slowMovingIneligible = invData.ineligibles.slow_moving;
  const obsoleteIneligible = invData.ineligibles.obsolete;
  const consignmentIneligible = invData.ineligibles.consignment;
  const inTransitIneligible = invData.ineligibles.in_transit;
  const otherIneligible = invData.ineligibles.other;

  const totalIneligible = 
    wipIneligible + 
    slowMovingIneligible + 
    obsoleteIneligible + 
    consignmentIneligible + 
    inTransitIneligible + 
    otherIneligible;

  const eligibleInventory = Math.max(0, grossInventory - totalIneligible);
  const advanceRate = (terms.inventory_advance_rate || 50) / 100;
  const inventoryAvailability = eligibleInventory * advanceRate;

  return {
    gross_inventory: grossInventory,
    total_ineligible: totalIneligible,
    eligible_inventory: eligibleInventory,
    advance_rate: advanceRate,
    inventory_availability: inventoryAvailability,
  };
}

function calculateReserves(arCalc: any, invCalc: any, terms: any): number {
  // Typical reserves: rent, dilution, seasonal
  const rentReserve = 50000; // Fixed rent reserve
  const dilutionReserve = arCalc.gross_ar * 0.02; // 2% dilution reserve
  const otherReserves = 25000;

  return rentReserve + dilutionReserve + otherReserves;
}

function generateMockARData(): ARData {
  const grossAR = 8500000;
  return {
    gross_ar: grossAR,
    aging: {
      current: grossAR * 0.65,
      days_1_30: grossAR * 0.20,
      days_31_60: grossAR * 0.08,
      days_61_90: grossAR * 0.04,
      over_90_days: grossAR * 0.03,
    },
    concentration: [
      { customer_name: 'Acme Corp', amount: 1700000, percentage: 20 },
      { customer_name: 'Beta Industries', amount: 1275000, percentage: 15 },
      { customer_name: 'Gamma LLC', amount: 850000, percentage: 10 },
      { customer_name: 'Delta Co', amount: 680000, percentage: 8 },
      { customer_name: 'Other', amount: 3995000, percentage: 47 },
    ],
    ineligibles: {
      intercompany: 150000,
      foreign: 200000,
      government: 100000,
      contra: 75000,
      other: 50000,
    },
  };
}

function generateMockInventoryData(): InventoryData {
  const grossInventory = 4500000;
  return {
    gross_inventory: grossInventory,
    by_category: {
      raw_materials: grossInventory * 0.30,
      work_in_progress: grossInventory * 0.15,
      finished_goods: grossInventory * 0.55,
    },
    ineligibles: {
      slow_moving: 200000,
      obsolete: 100000,
      consignment: 50000,
      in_transit: 75000,
      other: 25000,
    },
  };
}
