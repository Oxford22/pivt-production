import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface DealInsight {
  id: string;
  deal_id: string;
  insight_type: string;
  title: string;
  description: string;
  category: 'risk' | 'opportunity' | 'anomaly' | 'recommendation' | 'comparison';
  severity?: 'critical' | 'high' | 'medium' | 'low';
  confidence_score?: number;
  recommended_action?: string;
  related_metric_ids?: string[];
  related_discrepancy_ids?: string[];
  related_document_ids?: string[];
  evidence?: Record<string, unknown>;
  action_deadline?: string;
  assigned_to?: string;
  status: 'active' | 'acknowledged' | 'resolved' | 'dismissed';
  acknowledged_by?: string;
  acknowledged_at?: string;
  resolution_notes?: string;
  generated_by: string;
  generation_model?: string;
  generated_at: string;
  created_at: string;
  updated_at: string;
}

export function useDealInsights(dealId: string | undefined) {
  const queryClient = useQueryClient();

  // Fetch insights
  const { data: insights, isLoading, refetch } = useQuery({
    queryKey: ['deal-insights', dealId],
    queryFn: async () => {
      if (!dealId) return [];
      const { data, error } = await supabase
        .from('deal_insights')
        .select('*')
        .eq('deal_id', dealId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as DealInsight[];
    },
    enabled: !!dealId,
  });

  // Regenerate insights
  const regenerateMutation = useMutation({
    mutationFn: async () => {
      if (!dealId) throw new Error('No deal ID');
      
      const { data, error } = await supabase.functions.invoke('generate-deal-insights', {
        body: { dealId }
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['deal-insights', dealId] });
      toast.success(`Generated ${data.generated} insights`);
    },
    onError: (error) => {
      toast.error(`Failed to generate insights: ${error.message}`);
    },
  });

  // Acknowledge insight
  const acknowledgeMutation = useMutation({
    mutationFn: async (insightId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('deal_insights')
        .update({
          status: 'acknowledged',
          acknowledged_by: user.id,
          acknowledged_at: new Date().toISOString(),
        })
        .eq('id', insightId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deal-insights', dealId] });
      toast.success('Insight acknowledged');
    },
    onError: (error) => {
      toast.error(`Failed to acknowledge: ${error.message}`);
    },
  });

  // Dismiss insight
  const dismissMutation = useMutation({
    mutationFn: async ({ insightId, reason }: { insightId: string; reason?: string }) => {
      const { error } = await supabase
        .from('deal_insights')
        .update({
          status: 'dismissed',
          resolution_notes: reason,
        })
        .eq('id', insightId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deal-insights', dealId] });
      toast.success('Insight dismissed');
    },
    onError: (error) => {
      toast.error(`Failed to dismiss: ${error.message}`);
    },
  });

  // Resolve insight
  const resolveMutation = useMutation({
    mutationFn: async ({ insightId, notes }: { insightId: string; notes?: string }) => {
      const { error } = await supabase
        .from('deal_insights')
        .update({
          status: 'resolved',
          resolution_notes: notes,
        })
        .eq('id', insightId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deal-insights', dealId] });
      toast.success('Insight resolved');
    },
    onError: (error) => {
      toast.error(`Failed to resolve: ${error.message}`);
    },
  });

  const activeInsights = insights?.filter(i => i.status === 'active') || [];
  const riskInsights = activeInsights.filter(i => i.category === 'risk');
  const criticalRisks = riskInsights.filter(i => i.severity === 'critical' || i.severity === 'high');

  return {
    insights: insights || [],
    activeInsights,
    riskInsights,
    criticalRisks,
    isLoading,
    refetch,
    regenerate: regenerateMutation.mutateAsync,
    isRegenerating: regenerateMutation.isPending,
    acknowledgeInsight: acknowledgeMutation.mutate,
    dismissInsight: dismissMutation.mutate,
    resolveInsight: resolveMutation.mutate,
  };
}
