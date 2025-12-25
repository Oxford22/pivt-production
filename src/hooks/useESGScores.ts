import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { ESGScore, ESGFinding } from '@/lib/pe-law-firm/types';

export function useESGScores(dealId?: string, portfolioCompanyId?: string) {
  const [scores, setScores] = useState<ESGScore[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { toast } = useToast();

  const fetchScores = useCallback(async () => {
    setIsLoading(true);
    try {
      let query = supabase.from('esg_scores').select('*');
      if (dealId) query = query.eq('deal_id', dealId);
      if (portfolioCompanyId) query = query.eq('portfolio_company_id', portfolioCompanyId);
      
      const { data, error } = await query.order('assessment_date', { ascending: false });

      if (error) throw error;
      setScores(data?.map(s => ({
        id: s.id,
        dealId: s.deal_id,
        portfolioCompanyId: s.portfolio_company_id,
        environmentalScore: s.environmental_score ? Number(s.environmental_score) : undefined,
        socialScore: s.social_score ? Number(s.social_score) : undefined,
        governanceScore: s.governance_score ? Number(s.governance_score) : undefined,
        overallScore: s.overall_score ? Number(s.overall_score) : undefined,
        assessmentDate: s.assessment_date,
        assessor: s.assessor,
        methodology: s.methodology,
        keyFindings: (s.key_findings as unknown) as ESGFinding[],
        improvementAreas: (s.improvement_areas as unknown) as string[],
        createdAt: s.created_at,
        updatedAt: s.updated_at,
      })) || []);
    } catch (error) {
      console.error('Error fetching ESG scores:', error);
    } finally {
      setIsLoading(false);
    }
  }, [dealId, portfolioCompanyId]);

  const analyzeFromDocuments = async () => {
    if (!dealId) return;
    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke('analyze-esg-factors', {
        body: { dealId },
      });

      if (error) throw error;
      toast({ title: 'Success', description: 'ESG analysis complete' });
      fetchScores();
      return data;
    } catch (error) {
      console.error('Error analyzing ESG:', error);
      toast({ title: 'Error', description: 'Failed to analyze ESG factors', variant: 'destructive' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addScore = async (score: Partial<ESGScore>) => {
    try {
      const overall = score.overallScore || 
        ((score.environmentalScore || 0) + (score.socialScore || 0) + (score.governanceScore || 0)) / 3;

      const { error } = await (supabase.from('esg_scores') as any).insert({
        deal_id: dealId,
        portfolio_company_id: portfolioCompanyId,
        environmental_score: score.environmentalScore,
        social_score: score.socialScore,
        governance_score: score.governanceScore,
        overall_score: overall,
        assessment_date: score.assessmentDate || new Date().toISOString().split('T')[0],
        assessor: score.assessor,
        methodology: score.methodology,
        key_findings: score.keyFindings || [],
        improvement_areas: score.improvementAreas || [],
      });
      if (error) throw error;
      toast({ title: 'Success', description: 'ESG score added' });
      fetchScores();
    } catch (error) {
      console.error('Error adding ESG score:', error);
      toast({ title: 'Error', description: 'Failed to add ESG score', variant: 'destructive' });
    }
  };

  const updateScore = async (id: string, updates: Partial<ESGScore>) => {
    try {
      const overall = updates.overallScore || 
        ((updates.environmentalScore || 0) + (updates.socialScore || 0) + (updates.governanceScore || 0)) / 3;

      const { error } = await (supabase.from('esg_scores') as any).update({
        environmental_score: updates.environmentalScore,
        social_score: updates.socialScore,
        governance_score: updates.governanceScore,
        overall_score: overall,
        assessor: updates.assessor,
        methodology: updates.methodology,
        key_findings: updates.keyFindings as any,
        improvement_areas: updates.improvementAreas as any,
      }).eq('id', id);
      if (error) throw error;
      fetchScores();
    } catch (error) {
      console.error('Error updating ESG score:', error);
      toast({ title: 'Error', description: 'Failed to update ESG score', variant: 'destructive' });
    }
  };

  const deleteScore = async (id: string) => {
    try {
      const { error } = await supabase.from('esg_scores').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Success', description: 'ESG score removed' });
      fetchScores();
    } catch (error) {
      console.error('Error deleting:', error);
      toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
    }
  };

  useEffect(() => {
    fetchScores();
  }, [fetchScores]);

  const latestScore = scores[0];
  const stats = {
    hasScores: scores.length > 0,
    latestOverall: latestScore?.overallScore,
    latestE: latestScore?.environmentalScore,
    latestS: latestScore?.socialScore,
    latestG: latestScore?.governanceScore,
    assessmentCount: scores.length,
    avgOverall: scores.reduce((sum, s) => sum + (s.overallScore || 0), 0) / (scores.length || 1),
    positiveFindingsCount: scores.flatMap(s => s.keyFindings).filter(f => f.impact === 'positive').length,
    negativeFindingsCount: scores.flatMap(s => s.keyFindings).filter(f => f.impact === 'negative').length,
  };

  return {
    scores,
    latestScore,
    isLoading,
    isAnalyzing,
    stats,
    analyzeFromDocuments,
    addScore,
    updateScore,
    deleteScore,
    refresh: fetchScores,
  };
}
