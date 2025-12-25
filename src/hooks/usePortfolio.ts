import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { PortfolioCompany, EntityHierarchy, EntityNode } from '@/lib/pe-law-firm/types';

export function usePortfolio() {
  const [companies, setCompanies] = useState<PortfolioCompany[]>([]);
  const [hierarchy, setHierarchy] = useState<EntityHierarchy[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fetchCompanies = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('portfolio_companies')
        .select('*')
        .order('acquisition_date', { ascending: false });

      if (error) throw error;
      setCompanies(data?.map(c => ({
        id: c.id,
        companyName: c.company_name,
        dealId: c.deal_id,
        acquisitionDate: c.acquisition_date,
        investmentAmount: c.investment_amount ? Number(c.investment_amount) : undefined,
        ownershipPercentage: c.ownership_percentage ? Number(c.ownership_percentage) : undefined,
        sector: c.sector,
        status: c.status as PortfolioCompany['status'],
        exitDate: c.exit_date,
        exitValue: c.exit_value ? Number(c.exit_value) : undefined,
        irr: c.irr ? Number(c.irr) : undefined,
        moic: c.moic ? Number(c.moic) : undefined,
        metadata: (c.metadata as Record<string, unknown>) || {},
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      })) || []);
    } catch (error) {
      console.error('Error fetching portfolio:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchHierarchy = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('entity_hierarchy').select('*');
      if (error) throw error;
      setHierarchy(data?.map(h => ({
        id: h.id,
        parentEntityId: h.parent_entity_id,
        childEntityId: h.child_entity_id,
        relationshipType: h.relationship_type as EntityHierarchy['relationshipType'],
        ownershipPercentage: Number(h.ownership_percentage),
        effectiveDate: h.effective_date,
        metadata: (h.metadata as Record<string, unknown>) || {},
        createdAt: h.created_at,
      })) || []);
    } catch (error) {
      console.error('Error fetching hierarchy:', error);
    }
  }, []);

  const addCompany = async (company: Partial<PortfolioCompany>) => {
    try {
      const { error } = await supabase.from('portfolio_companies').insert({
        company_name: company.companyName,
        deal_id: company.dealId,
        acquisition_date: company.acquisitionDate,
        investment_amount: company.investmentAmount,
        ownership_percentage: company.ownershipPercentage,
        sector: company.sector,
        status: company.status || 'active',
      });
      if (error) throw error;
      toast({ title: 'Success', description: 'Portfolio company added' });
      fetchCompanies();
    } catch (error) {
      console.error('Error adding company:', error);
      toast({ title: 'Error', description: 'Failed to add company', variant: 'destructive' });
    }
  };

  const updateCompany = async (id: string, updates: Partial<PortfolioCompany>) => {
    try {
      const { error } = await supabase.from('portfolio_companies').update({
        company_name: updates.companyName,
        investment_amount: updates.investmentAmount,
        ownership_percentage: updates.ownershipPercentage,
        sector: updates.sector,
        status: updates.status,
        exit_date: updates.exitDate,
        exit_value: updates.exitValue,
        irr: updates.irr,
        moic: updates.moic,
      }).eq('id', id);
      if (error) throw error;
      fetchCompanies();
    } catch (error) {
      console.error('Error updating company:', error);
      toast({ title: 'Error', description: 'Failed to update company', variant: 'destructive' });
    }
  };

  const addEntityRelationship = async (relationship: Partial<EntityHierarchy>) => {
    try {
      const { error } = await supabase.from('entity_hierarchy').insert({
        parent_entity_id: relationship.parentEntityId,
        child_entity_id: relationship.childEntityId,
        relationship_type: relationship.relationshipType,
        ownership_percentage: relationship.ownershipPercentage,
        effective_date: relationship.effectiveDate,
      });
      if (error) throw error;
      toast({ title: 'Success', description: 'Entity relationship added' });
      fetchHierarchy();
    } catch (error) {
      console.error('Error adding relationship:', error);
      toast({ title: 'Error', description: 'Failed to add relationship', variant: 'destructive' });
    }
  };

  // Build tree structure for visualization
  const buildEntityTree = useCallback((): EntityNode[] => {
    const companyMap = new Map(companies.map(c => [c.id, c]));
    const childrenMap = new Map<string, EntityHierarchy[]>();
    const rootIds = new Set(companies.map(c => c.id));

    hierarchy.forEach(h => {
      rootIds.delete(h.childEntityId);
      const children = childrenMap.get(h.parentEntityId || 'root') || [];
      children.push(h);
      childrenMap.set(h.parentEntityId || 'root', children);
    });

    const buildNode = (id: string): EntityNode | null => {
      const company = companyMap.get(id);
      if (!company) return null;

      const childRelations = childrenMap.get(id) || [];
      const children = childRelations
        .map(r => buildNode(r.childEntityId))
        .filter((n): n is EntityNode => n !== null);

      return {
        id: company.id,
        name: company.companyName,
        type: company.status,
        ownershipPercentage: company.ownershipPercentage,
        children,
      };
    };

    return Array.from(rootIds)
      .map(id => buildNode(id))
      .filter((n): n is EntityNode => n !== null);
  }, [companies, hierarchy]);

  useEffect(() => {
    fetchCompanies();
    fetchHierarchy();
  }, [fetchCompanies, fetchHierarchy]);

  const stats = {
    totalCompanies: companies.length,
    activeCompanies: companies.filter(c => c.status === 'active').length,
    totalInvested: companies.reduce((sum, c) => sum + (c.investmentAmount || 0), 0),
    totalExitValue: companies.filter(c => c.exitValue).reduce((sum, c) => sum + (c.exitValue || 0), 0),
    averageIRR: companies.filter(c => c.irr).reduce((sum, c) => sum + (c.irr || 0), 0) / 
                (companies.filter(c => c.irr).length || 1),
    averageMOIC: companies.filter(c => c.moic).reduce((sum, c) => sum + (c.moic || 0), 0) / 
                 (companies.filter(c => c.moic).length || 1),
  };

  return {
    companies,
    hierarchy,
    entityTree: buildEntityTree(),
    isLoading,
    stats,
    addCompany,
    updateCompany,
    addEntityRelationship,
    refresh: fetchCompanies,
  };
}
