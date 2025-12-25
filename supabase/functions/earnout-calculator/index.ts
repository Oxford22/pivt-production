import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EarnoutMilestone {
  id: string;
  milestone_name: string;
  metric_type: string;
  target_value: number;
  current_value?: number;
  payout_amount: number;
  measurement_start_date: string;
  measurement_end_date: string;
  status: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json();
    const { action, dealId, milestoneId, metricData } = body;

    switch (action) {
      case 'create_milestones': {
        // Create earnout milestones from deal terms
        const { milestones } = body;

        const milestonesWithDealId = milestones.map((m: any) => ({
          ...m,
          deal_id: dealId,
          status: 'pending'
        }));

        const { data, error } = await supabase
          .from('earnout_milestones')
          .insert(milestonesWithDealId)
          .select();

        if (error) throw error;

        return new Response(JSON.stringify({
          success: true,
          milestones: data,
          message: `Created ${data.length} earnout milestones`
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'update_metrics': {
        // Update current metric values and check achievement
        const { data: milestone, error: fetchError } = await supabase
          .from('earnout_milestones')
          .select('*')
          .eq('id', milestoneId)
          .single();

        if (fetchError || !milestone) {
          throw new Error('Milestone not found');
        }

        const currentValue = metricData.current_value;
        const targetValue = milestone.target_value;
        const progressPercentage = (currentValue / targetValue) * 100;
        
        // Check if milestone is achieved
        const isAchieved = currentValue >= targetValue;
        const newStatus = isAchieved ? 'achieved' : 
          (progressPercentage >= 75 ? 'on_track' : 
           progressPercentage >= 50 ? 'at_risk' : 'behind');

        // Determine if at risk
        const measurementEnd = new Date(milestone.measurement_end_date);
        const now = new Date();
        const daysRemaining = Math.ceil((measurementEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        const isAtRisk = !isAchieved && daysRemaining < 30 && progressPercentage < 90;

        const { data, error } = await supabase
          .from('earnout_milestones')
          .update({
            current_value: currentValue,
            progress_percentage: Math.min(progressPercentage, 100),
            status: newStatus,
            is_at_risk: isAtRisk,
            updated_at: new Date().toISOString()
          })
          .eq('id', milestoneId)
          .select()
          .single();

        if (error) throw error;

        // Create schedule entry for tracking
        await supabase.from('earnout_schedules').insert({
          deal_id: dealId,
          milestone_id: milestoneId,
          schedule_date: new Date().toISOString().split('T')[0],
          projected_value: targetValue,
          actual_value: currentValue,
          variance: currentValue - targetValue,
          variance_percentage: ((currentValue - targetValue) / targetValue) * 100,
          data_source: metricData.source || 'manual_entry'
        });

        return new Response(JSON.stringify({
          success: true,
          milestone: data,
          isAchieved,
          progressPercentage,
          isAtRisk,
          daysRemaining
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'calculate_payout': {
        // Calculate earnout payout for achieved milestones
        const { data: milestone } = await supabase
          .from('earnout_milestones')
          .select('*')
          .eq('id', milestoneId)
          .single();

        if (!milestone || milestone.status !== 'achieved') {
          throw new Error('Milestone not achieved or not found');
        }

        // Get recipients for the deal
        const { data: recipients } = await supabase
          .from('recipients')
          .select('id, name, ownership_percentage')
          .eq('deal_id', milestone.deal_id);

        // Calculate pro-rata distribution
        const distributions = recipients?.map(r => ({
          recipient_id: r.id,
          name: r.name,
          ownership_percentage: r.ownership_percentage,
          payout_amount: milestone.payout_amount * (r.ownership_percentage / 100)
        }));

        return new Response(JSON.stringify({
          success: true,
          milestone: milestone.milestone_name,
          totalPayout: milestone.payout_amount,
          distributions,
          readyForDisbursement: true
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'get_milestone_status': {
        const { data: milestones } = await supabase
          .from('earnout_milestones')
          .select('*')
          .eq('deal_id', dealId)
          .order('measurement_end_date', { ascending: true });

        const summary = {
          total: milestones?.length || 0,
          achieved: milestones?.filter(m => m.status === 'achieved').length || 0,
          pending: milestones?.filter(m => m.status === 'pending').length || 0,
          atRisk: milestones?.filter(m => m.is_at_risk).length || 0,
          totalPotentialPayout: milestones?.reduce((sum, m) => sum + (m.payout_amount || 0), 0) || 0,
          achievedPayout: milestones?.filter(m => m.status === 'achieved')
            .reduce((sum, m) => sum + (m.payout_amount || 0), 0) || 0
        };

        return new Response(JSON.stringify({
          success: true,
          summary,
          milestones
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'forecast_achievement': {
        // Forecast likelihood of achieving remaining milestones
        const { data: milestones } = await supabase
          .from('earnout_milestones')
          .select('*')
          .eq('deal_id', dealId)
          .in('status', ['pending', 'on_track', 'at_risk', 'behind']);

        const forecasts = milestones?.map(m => {
          const currentProgress = m.progress_percentage || 0;
          const measurementEnd = new Date(m.measurement_end_date);
          const measurementStart = new Date(m.measurement_start_date);
          const now = new Date();
          
          const totalDays = (measurementEnd.getTime() - measurementStart.getTime()) / (1000 * 60 * 60 * 24);
          const elapsedDays = (now.getTime() - measurementStart.getTime()) / (1000 * 60 * 60 * 24);
          const timeProgressPercentage = (elapsedDays / totalDays) * 100;
          
          // Simple linear projection
          const projectedCompletion = (currentProgress / timeProgressPercentage) * 100;
          const achievementLikelihood = Math.min(projectedCompletion, 100);

          return {
            milestone_id: m.id,
            milestone_name: m.milestone_name,
            currentProgress,
            timeProgress: timeProgressPercentage,
            projectedCompletion,
            achievementLikelihood,
            riskLevel: achievementLikelihood >= 90 ? 'low' : 
                       achievementLikelihood >= 70 ? 'medium' : 'high',
            potentialPayout: m.payout_amount,
            expectedPayout: m.payout_amount * (achievementLikelihood / 100)
          };
        });

        const totalExpectedPayout = forecasts?.reduce((sum, f) => sum + f.expectedPayout, 0) || 0;

        return new Response(JSON.stringify({
          success: true,
          forecasts,
          totalExpectedPayout
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error('Earnout calculator error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
